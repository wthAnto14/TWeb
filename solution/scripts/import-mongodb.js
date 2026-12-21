'use strict';

/**
 * Popolamento riproducibile di MongoDB dai CSV locali del docente.
 *
 * Uso:
 *   node import-mongodb.js <cartella-csv> [--dry-run] [--append]
 *                          [--only=ratings,favs,recommendations,stats]
 * La cartella puo' anche essere indicata con TWEB_CSV_DIR (o CSV_DIR).
 * Connessione: MONGODB_URI, default mongodb://127.0.0.1:27017/tweb_anime_db
 * (lo stesso usato da solution/backend-mongodb/databases/database.js).
 *
 * Collezioni dai modelli Mongoose esistenti (models/Fav.js, Rating.js,
 * Recommendation.js, Stats.js): favs, ratings, recommendations, stats.
 * I nomi campo vengono normalizzati con la mappa esplicita qui sotto
 * (es. USERNAME -> username, Anime_ID -> anime_id, ReviewText ->
 * reviewText), cosi' le query dei controller trovano i campi anche se
 * le intestazioni del CSV usano maiuscole, spazi o trattini diversi.
 * Le colonne non note vengono conservate con nome normalizzato e
 * segnalate con un avviso; solo i campi numerici noti vengono
 * convertiti in numeri, il resto resta testo.
 *
 * Profiles.csv NON sta qui: e un dataset statico e viene importato in
 * PostgreSQL da import-postgres.js (tabella profiles, entita JPA
 * UserProfile), come previsto dalle regole del corso.
 *
 * Riesecuzione: senza --append ogni collezione viene ricaricata in una
 * collezione temporanea di staging (<collezione>__staging_import),
 * validata nel conteggio e poi sostituita alla collezione vera con una
 * rinomina atomica (dropTarget): se l'inserimento fallisce a meta', la
 * collezione precedente resta intatta e lo staging viene ripulito.
 * Lo script resta idempotente. Con --append invece aggiunge alla
 * collezione vera e i duplicati si accumulano.
 */

const mongoose = require('mongoose');
const {
    findCsvFile,
    readCsvHeaders,
    streamCsvRows,
    hasAnyHeader,
    cleanText,
    toNumberOrNull,
    parseCliArgs,
    requireCsvDir
} = require('./lib/csv');

const BATCH_SIZE = 1000;
const STAGING_SUFFIX = '__staging_import';

/**
 * Mappa esplicita intestazione CSV -> nome campo usato da modelli e
 * controller. La chiave e' l'intestazione ridotta a sole lettere e
 * cifre minuscole (via spazi, trattini e underscore), cosi' USERNAME,
 * User Name e user_name cadono tutti su username, e Anime_ID su
 * anime_id. reviewText mantiene la grafia camelCase cercata dai
 * controller delle recensioni.
 */
const FIELD_ALIASES = {
    username: 'username',
    userid: 'user_id',
    profile: 'profile',
    animeid: 'anime_id',
    animeuid: 'anime_uid',
    animemalid: 'anime_mal_id',
    malid: 'mal_id',
    recommendedanimeid: 'recommended_anime_id',
    recommendedid: 'recommended_id',
    rating: 'rating',
    score: 'score',
    reviewtext: 'reviewText',
    text: 'text',
    comment: 'comment',
    favtype: 'fav_type',
    id: 'id',
    dayswatched: 'days_watched',
    watching: 'watching',
    completed: 'completed',
    onhold: 'on_hold',
    dropped: 'dropped',
    plantowatch: 'plan_to_watch',
    totalentries: 'total_entries',
    episodeswatched: 'episodes_watched',
    rewatched: 'rewatched',
    meanscore: 'mean_score'
};

/**
 * Normalizza il nome di una colonna CSV nel nome campo salvato in
 * MongoDB: alias noti dalla mappa esplicita, altrimenti snake_case
 * minuscolo (spazi e trattini diventano underscore).
 *
 * @param {string} header - Intestazione grezza del CSV.
 * @returns {string} Nome campo normalizzato.
 */
function normalizeFieldName(header) {
    const raw = String(header || '').replace(/^\uFEFF/, '').trim();
    const compact = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (Object.prototype.hasOwnProperty.call(FIELD_ALIASES, compact)) {
        return FIELD_ALIASES[compact];
    }
    return raw.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/**
 * Indica se un'intestazione corrisponde a un campo noto (modelli e
 * controller). Le colonne ignote vengono conservate comunque, ma
 * segnalate in fase di controllo preliminare.
 *
 * @param {string} header - Intestazione grezza del CSV.
 * @returns {boolean} True se il campo e' noto.
 */
function isKnownField(header) {
    const compact = String(header || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    return Object.prototype.hasOwnProperty.call(FIELD_ALIASES, compact);
}

/**
 * Dataset MongoDB: nome collezione (dai modelli esistenti), file CSV
 * attesi, campi da convertire in numero (solo quelli che i controller
 * confrontano o sommano come numeri) e indici utili alle query reali.
 */
const DATASETS = [
    {
        key: 'ratings',
        label: 'Ratings (voti e recensioni)',
        files: ['Ratings.csv', 'Rating.csv'],
        collection: 'ratings',
        numericFields: ['user_id', 'anime_id', 'anime_uid', 'anime_mal_id', 'rating', 'score'],
        expectedHeaders: [['anime_id', 'anime_uid', 'anime_mal_id']],
        indexes: [{ anime_id: 1 }, { anime_uid: 1 }, { anime_mal_id: 1 }]
    },
    {
        key: 'favs',
        label: 'Favs (preferiti)',
        files: ['Favs.csv', 'Favorites.csv', 'Favourites.csv'],
        collection: 'favs',
        numericFields: ['id'],
        expectedHeaders: [['username'], ['fav_type']],
        indexes: [{ username: 1 }]
    },
    {
        key: 'recommendations',
        label: 'Recommendations (raccomandazioni)',
        files: ['Recommendations.csv', 'Recommendation.csv'],
        collection: 'recommendations',
        numericFields: ['user_id', 'anime_id', 'recommended_anime_id', 'mal_id'],
        expectedHeaders: [],
        indexes: [{ username: 1 }, { anime_id: 1 }, { recommended_anime_id: 1 }]
    },
    {
        key: 'stats',
        label: 'Stats (statistiche utente)',
        files: ['Stats.csv', 'Statistics.csv'],
        collection: 'stats',
        numericFields: ['user_id', 'days_watched', 'watching', 'mean_score', 'score'],
        expectedHeaders: [],
        indexes: [{ username: 1 }]
    }
];

/**
 * Trasforma una riga CSV in documento MongoDB: normalizza i nomi campo
 * con la mappa esplicita (USERNAME -> username, Anime_ID -> anime_id),
 * converte in numero i soli campi numerici noti e trasforma i valori
 * vuoti (o "null"/"nan") in null. Se due intestazioni normalizzano
 * sullo stesso campo vince il primo valore non vuoto.
 *
 * @param {Object} dataset - Dataset con l'elenco dei campi numerici.
 * @param {Object} row - Riga CSV con intestazioni originali.
 * @returns {Object} Documento da inserire.
 */
function rowToDocument(dataset, row) {
    const document = {};
    for (const [header, rawValue] of Object.entries(row)) {
        const field = normalizeFieldName(header);
        if (field === '') {
            continue;
        }
        const value = dataset.numericFields.includes(field)
            ? toNumberOrNull(rawValue)
            : cleanText(rawValue);
        if (Object.prototype.hasOwnProperty.call(document, field)
                && document[field] !== null && document[field] !== undefined) {
            continue;
        }
        document[field] = value;
    }
    return document;
}

/**
 * Controllo preliminare di un dataset: file presente e intestazioni lette.
 * Le intestazioni attese dai controller producono solo un avviso se
 * mancano: gli schemi Mongoose dichiarano i campi usati e scartano
 * le colonne extra, quindi l'applicazione potrebbe non trovare i campi che cerca.
 *
 * @param {Object} dataset - Dataset da controllare.
 * @param {string} csvDir - Cartella locale dei CSV.
 * @returns {Promise<{dataset: Object, filePath: string, headers: string[]}>}
 */
async function preflightDataset(dataset, csvDir) {
    const filePath = findCsvFile(csvDir, dataset.files);
    if (!filePath) {
        throw new Error(
            `File mancante per ${dataset.label}: cercavo ${dataset.files.join(' oppure ')} in ${csvDir}. ` +
            'Controlla il nome del file oppure usa --only per importare solo alcuni dataset.'
        );
    }
    const headers = await readCsvHeaders(filePath, true);
    const normalizedHeaders = headers.map(normalizeFieldName);
    const unknownHeaders = headers.filter((header) => !isKnownField(header));
    if (unknownHeaders.length > 0) {
        console.warn(
            `AVVISO: ${dataset.label}: colonne non note conservate con nome normalizzato: ` +
            unknownHeaders.map((header) => `${header} -> ${normalizeFieldName(header)}`).join(', ')
        );
    }
    const duplicateFields = normalizedHeaders.filter(
        (field, index) => normalizedHeaders.indexOf(field) !== index
    );
    if (duplicateFields.length > 0) {
        console.warn(
            `AVVISO: ${dataset.label}: intestazioni duplicate dopo la normalizzazione ` +
            `(${[...new Set(duplicateFields)].join(', ')}): vince il primo valore non vuoto.`
        );
    }
    for (const aliases of dataset.expectedHeaders) {
        if (!hasAnyHeader(normalizedHeaders, aliases)) {
            console.warn(
                `AVVISO: ${dataset.label}: nel CSV manca ${aliases.join(' / ')}, ` +
                'campo cercato dai controller: i dati verranno importati comunque, ' +
                `ma l'applicazione potrebbe non trovarli. Intestazioni trovate: ${headers.join(', ')}`
            );
        }
    }
    return { dataset, filePath, headers, normalizedHeaders };
}

/**
 * Inserisce tutte le righe del CSV nella collezione indicata a blocchi,
 * verificando che i documenti inseriti siano tanti quante le righe lette.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @param {import('mongodb').Collection} collection - Collezione di destinazione.
 * @returns {Promise<{rowCount: number, inserted: number}>} Conteggi validati.
 */
async function loadIntoCollection(plan, collection) {
    const { dataset, filePath } = plan;
    let batch = [];
    let inserted = 0;
    const insertBatch = async () => {
        if (batch.length === 0) {
            return;
        }
        const result = await collection.insertMany(batch, { ordered: false });
        inserted += result.insertedCount;
        batch = [];
    };
    const { rowCount } = await streamCsvRows(filePath, async (row) => {
        batch.push(rowToDocument(dataset, row));
        if (batch.length >= BATCH_SIZE) {
            await insertBatch();
        }
    }, true);
    await insertBatch();
    if (inserted !== rowCount) {
        throw new Error(
            `${dataset.label}: inseriti ${inserted} documenti su ${rowCount} righe lette: ` +
            'import annullato, collezione precedente intatta.'
        );
    }
    return { rowCount, inserted };
}

/**
 * Importa un dataset in sicurezza. Senza --append carica prima una
 * collezione temporanea di staging, la valida nel conteggio, ci crea
 * gli indici e solo alla fine la sostituisce alla collezione vera con
 * una rinomina atomica (dropTarget): un errore a meta' lascia la
 * collezione precedente intatta e lo staging viene ripulito. Con
 * --append inserisce direttamente nella collezione vera.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @param {boolean} append - True per aggiungere senza sostituire.
 * @returns {Promise<void>}
 */
async function importDataset(plan, append) {
    const { dataset, filePath } = plan;
    const db = mongoose.connection.db;
    if (append) {
        const collection = mongoose.connection.collection(dataset.collection);
        const { rowCount, inserted } = await loadIntoCollection(plan, collection);
        for (const index of dataset.indexes) {
            await collection.createIndex(index);
        }
        console.log(
            `${dataset.label}: ${rowCount} righe lette da ${filePath}, ` +
            `${inserted} documenti aggiunti alla collezione ${dataset.collection}`
        );
        return;
    }
    const stagingName = dataset.collection + STAGING_SUFFIX;
    const staging = mongoose.connection.collection(stagingName);
    try {
        // Eventuale staging residuo di un import interrotto: si riparte
        // puliti, la collezione vera non viene ancora toccata.
        await staging.drop().catch(() => {});
        // Crea subito lo staging: anche con zero righe la rinomina finale deve riuscire.
        await db.createCollection(stagingName);
        const { rowCount, inserted } = await loadIntoCollection(plan, staging);
        for (const index of dataset.indexes) {
            await staging.createIndex(index);
        }
        const stagedCount = await staging.countDocuments();
        if (stagedCount !== inserted) {
            throw new Error(
                `${dataset.label}: staging con ${stagedCount} documenti, attesi ${inserted}: ` +
                'sostituzione annullata, collezione precedente intatta.'
            );
        }
        // Sostituzione atomica: da qui la collezione vera e' quella nuova.
        await staging.rename(dataset.collection, { dropTarget: true });
        console.log(
            `${dataset.label}: ${rowCount} righe lette da ${filePath}, ` +
            `${inserted} documenti nella collezione ${dataset.collection} (staging validato e sostituito)`
        );
    } catch (error) {
        await mongoose.connection.collection(stagingName).drop().catch(() => {});
        throw error;
    }
}

/**
 * Simulazione (--dry-run): legge i CSV e conta le righe senza connettersi
 * a MongoDB.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @returns {Promise<void>}
 */
async function dryRunDataset(plan) {
    const { dataset, filePath, headers } = plan;
    const { rowCount } = await streamCsvRows(filePath, async () => {}, true);
    console.log(`${dataset.label}: ${rowCount} righe lette da ${filePath}`);
    console.log(`  intestazioni: ${headers.join(', ')}`);
    console.log(`  campi normalizzati: ${headers.map(normalizeFieldName).join(', ')}`);
    console.log(`  destinazione: collezione ${dataset.collection}`);
}

/**
 * Mostra le istruzioni d'uso.
 *
 * @returns {void}
 */
function printUsage() {
    console.log([
        'Popolamento MongoDB dai CSV locali del docente.',
        '',
        'Uso: node import-mongodb.js <cartella-csv> [opzioni]',
        '  --dry-run        legge e valida i CSV senza toccare il database',
        '  --append         aggiunge senza sostituire le collezioni (default: staging + sostituzione atomica)',
        '  --only=a,b       importa solo i dataset indicati:',
        `                   ${DATASETS.map((dataset) => dataset.key).join(', ')}`,
        '',
        'Cartella CSV anche da variabile TWEB_CSV_DIR (o CSV_DIR).',
        'Connessione da MONGODB_URI; default mongodb://127.0.0.1:27017/tweb_anime_db.'
    ].join('\n'));
}

/**
 * Punto di ingresso dello script.
 *
 * @returns {Promise<void>}
 */
async function main() {
    const options = parseCliArgs(process.argv.slice(2));
    if (options.help) {
        printUsage();
        return;
    }
    const csvDir = requireCsvDir(
        options.csvDir,
        'node import-mongodb.js /percorso/cartella-csv'
    );
    const selected = DATASETS.filter(
        (dataset) => options.only === null || options.only.has(dataset.key)
    );
    if (selected.length === 0) {
        throw new Error(
            `--only non corrisponde a nessun dataset. Valori validi: ${DATASETS.map((d) => d.key).join(', ')}`
        );
    }

    // Controllo preliminare completo prima di modificare il database.
    const plans = [];
    for (const dataset of selected) {
        plans.push(await preflightDataset(dataset, csvDir));
    }

    if (options.dryRun) {
        console.log('Modalita\' --dry-run: nessun dato verra\' scritto in MongoDB.');
        for (const plan of plans) {
            await dryRunDataset(plan);
        }
        return;
    }

    if (!options.append) {
        console.warn(
            'AVVISO: ricaricamento completo tramite staging: ogni collezione viene ' +
            'sostituita solo dopo caricamento e validazione (usa --append per aggiungere).'
        );
    }
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tweb_anime_db';
    try {
        await mongoose.connect(uri);
    } catch (error) {
        throw new Error(
            `Connessione a MongoDB fallita (${error.message}). ` +
            'Verifica che MongoDB sia avviato sulla porta 27017 oppure imposta MONGODB_URI.'
        );
    }
    try {
        for (const plan of plans) {
            await importDataset(plan, options.append);
        }
    } finally {
        await mongoose.disconnect();
    }
    console.log('Popolamento MongoDB completato.');
}

if (require.main === module) {
    main().catch((error) => {
        console.error(`Errore: ${error.message}`);
        process.exit(1);
    });
}

module.exports = {
    DATASETS,
    FIELD_ALIASES,
    STAGING_SUFFIX,
    normalizeFieldName,
    isKnownField,
    rowToDocument,
    loadIntoCollection,
    importDataset
};
