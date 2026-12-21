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
 * Collezioni dai modelli Mongoose esistenti (Fav, UserAnimeListEntry,
 * AnimeRecommendation, AnimeStats): favs, ratings, recommendations, stats.
 * Ogni CSV ha un contratto esplicito di intestazioni e tipi. Ratings e
 * una lista personale senza recensioni testuali, Recommendations e una
 * relazione anime-anime e Stats contiene aggregati per anime. Colonne
 * mancanti o sconosciute bloccano l'import: non vengono inventati alias
 * semantici per campi che la sorgente non contiene.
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
 * Lo script resta idempotente. Con --append, Recommendations e Stats
 * (chiave univoca dichiarata) vengono aggiornati con upsert: righe gia'
 * presenti non duplicano e non danno errore. Ratings e Favs non hanno
 * unicita' verificata nella sorgente, quindi --append puo' duplicarli.
 */

const mongoose = require('mongoose');
const {
    findCsvFile,
    readCsvHeaders,
    streamCsvRows,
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
 * cifre minuscole (via spazi, trattini e underscore), cosi' USERNAME e
 * Anime_ID cadono sui nomi del contratto. Nessun alias crea campi assenti.
 */
const FIELD_ALIASES = {
    username: 'username',
    animeid: 'anime_id',
    status: 'status',
    score: 'score',
    isrewatching: 'is_rewatching',
    numwatchedepisodes: 'num_watched_episodes',
    favtype: 'fav_type',
    id: 'id',
    malid: 'mal_id',
    recommendationmalid: 'recommendation_mal_id',
    watching: 'watching',
    completed: 'completed',
    onhold: 'on_hold',
    dropped: 'dropped',
    plantowatch: 'plan_to_watch',
    total: 'total'
};
for (let score = 1; score <= 10; score += 1) {
    FIELD_ALIASES[`score${score}votes`] = `score_${score}_votes`;
    FIELD_ALIASES[`score${score}percentage`] = `score_${score}_percentage`;
}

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
const STATS_NUMERIC_FIELDS = ['mal_id', 'watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch', 'total'];
for (let score = 1; score <= 10; score += 1) {
    STATS_NUMERIC_FIELDS.push(`score_${score}_votes`, `score_${score}_percentage`);
}

const DATASETS = [
    {
        key: 'ratings',
        label: 'Ratings (lista personale e voti)',
        files: ['Ratings.csv', 'Rating.csv'],
        collection: 'ratings',
        numericFields: ['anime_id', 'score', 'num_watched_episodes'],
        booleanFields: ['is_rewatching'],
        enumFields: { status: ['watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch'] },
        requiredHeaders: ['username', 'anime_id', 'status', 'score', 'is_rewatching', 'num_watched_episodes'],
        indexes: [{ username: 1, _id: 1, score: 1, status: 1 }, { anime_id: 1, _id: 1, score: 1, status: 1 }]
    },
    {
        key: 'favs',
        label: 'Favs (preferiti)',
        files: ['Favs.csv', 'Favorites.csv', 'Favourites.csv'],
        collection: 'favs',
        numericFields: ['id'],
        booleanFields: [],
        enumFields: {},
        requiredHeaders: ['username', 'fav_type', 'id'],
        indexes: [{ username: 1, fav_type: 1, id: 1 }]
    },
    {
        key: 'recommendations',
        label: 'Recommendations (relazione anime-anime)',
        files: ['Recommendations.csv', 'Recommendation.csv'],
        collection: 'recommendations',
        numericFields: ['mal_id', 'recommendation_mal_id'],
        booleanFields: [],
        enumFields: {},
        requiredHeaders: ['mal_id', 'recommendation_mal_id'],
        uniqueKey: ['mal_id', 'recommendation_mal_id'],
        indexes: [
            { key: { mal_id: 1, recommendation_mal_id: 1 }, options: { unique: true } }
        ]
    },
    {
        key: 'stats',
        label: 'Stats (statistiche aggregate per anime)',
        files: ['Stats.csv', 'Statistics.csv'],
        collection: 'stats',
        numericFields: STATS_NUMERIC_FIELDS,
        booleanFields: [],
        enumFields: {},
        requiredHeaders: STATS_NUMERIC_FIELDS,
        uniqueKey: ['mal_id'],
        indexes: [{ key: { mal_id: 1 }, options: { unique: true } }]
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
        let value;
        if (dataset.numericFields.includes(field)) {
            value = toNumberOrNull(rawValue);
            if (value === null && cleanText(rawValue) !== null) {
                throw new Error(`${dataset.label}: valore numerico non valido in ${field}: ${rawValue}`);
            }
        } else if ((dataset.booleanFields || []).includes(field)) {
            const text = String(rawValue ?? '').trim().toLowerCase();
            if (['true', '1', 'yes'].includes(text)) value = true;
            else if (['false', '0', 'no', ''].includes(text)) value = false;
            else throw new Error(`${dataset.label}: valore booleano non valido in ${field}: ${rawValue}`);
        } else {
            value = cleanText(rawValue);
        }
        const allowed = (dataset.enumFields || {})[field];
        if (allowed && value !== null && !allowed.includes(value)) {
            throw new Error(`${dataset.label}: valore non ammesso in ${field}: ${value}`);
        }
        if (Object.prototype.hasOwnProperty.call(document, field)
                && document[field] !== null && document[field] !== undefined) {
            continue;
        }
        document[field] = value;
    }
    return document;
}

/**
 * Controllo preliminare di un dataset: file presente e intestazioni
 * esattamente conformi al contratto dichiarato. Colonne mancanti,
 * sconosciute o duplicate bloccano import e dry-run.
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
    const unknownHeaders = normalizedHeaders.filter((field) => !dataset.requiredHeaders.includes(field));
    const missingHeaders = dataset.requiredHeaders.filter((field) => !normalizedHeaders.includes(field));
    const duplicateFields = normalizedHeaders.filter(
        (field, index) => normalizedHeaders.indexOf(field) !== index
    );
    if (unknownHeaders.length > 0 || missingHeaders.length > 0 || duplicateFields.length > 0) {
        throw new Error(
            `${dataset.label}: intestazioni non conformi al contratto. ` +
            `Mancanti: ${missingHeaders.join(', ') || 'nessuna'}; ` +
            `sconosciute: ${unknownHeaders.join(', ') || 'nessuna'}; ` +
            `duplicate: ${[...new Set(duplicateFields)].join(', ') || 'nessuna'}. ` +
            `Intestazioni trovate: ${headers.join(', ')}`
        );
    }
    return { dataset, filePath, headers, normalizedHeaders };
}

/**
 * Inserisce le righe CSV a blocchi. In append su dataset con chiave
 * univoca usa upsert: inserisce le nuove, aggiorna le cambiate e conta
 * separatamente quelle gia' presenti identiche, senza duplicati ne'
 * errori di chiave duplicata. Negli altri casi inserisce e valida che
 * i documenti inseriti siano tanti quante le righe lette.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @param {import('mongodb').Collection} collection - Collezione di destinazione.
 * @param {boolean} [append] - True per append idempotente se c'e' chiave univoca.
 * @returns {Promise<{rowCount:number, inserted:number, updated:number, unchanged:number}>} Conteggi.
 */
async function loadIntoCollection(plan, collection, append = false) {
    const { dataset, filePath } = plan;
    const upsert = append && Array.isArray(dataset.uniqueKey) && dataset.uniqueKey.length > 0;
    let batch = [];
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    const insertBatch = async () => {
        if (batch.length === 0) return;
        if (upsert) {
            const operations = batch.map(document => {
                const filter = {};
                dataset.uniqueKey.forEach(field => { filter[field] = document[field]; });
                return { updateOne: { filter, update: { $set: document }, upsert: true } };
            });
            const result = await collection.bulkWrite(operations, { ordered: false });
            inserted += result.upsertedCount || 0;
            updated += result.modifiedCount || 0;
            unchanged += Math.max((result.matchedCount || 0) - (result.modifiedCount || 0), 0);
        } else {
            const result = await collection.insertMany(batch, { ordered: false });
            inserted += result.insertedCount;
        }
        batch = [];
    };
    const { rowCount } = await streamCsvRows(filePath, async (row) => {
        batch.push(rowToDocument(dataset, row));
        if (batch.length >= BATCH_SIZE) await insertBatch();
    }, true);
    await insertBatch();
    if (inserted + updated + unchanged !== rowCount) {
        throw new Error(
            `${dataset.label}: elaborati ${inserted + updated + unchanged} documenti su ${rowCount} righe lette: ` +
            'import annullato o incompleto.'
        );
    }
    return { rowCount, inserted, updated, unchanged };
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
        // Indici prima dell'upsert: la chiave univoca deve proteggere l'append.
        for (const index of dataset.indexes) {
            await collection.createIndex(index.key || index, index.options || {});
        }
        const { rowCount, inserted, updated, unchanged } = await loadIntoCollection(plan, collection, true);
        console.log(
            `${dataset.label}: ${rowCount} righe lette da ${filePath}, ` +
            `${inserted} nuovi, ${updated} aggiornati, ${unchanged} gia' presenti identici ` +
            `nella collezione ${dataset.collection}`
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
            await staging.createIndex(index.key || index, index.options || {});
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
 * Simulazione (--dry-run): valida intestazioni, tipi e domini e conta
 * le righe senza connettersi a MongoDB.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @returns {Promise<void>}
 */
async function dryRunDataset(plan) {
    const { dataset, filePath, headers } = plan;
    const { rowCount } = await streamCsvRows(filePath, async (row) => { rowToDocument(dataset, row); }, true);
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
        '  --append         aggiunge senza sostituire: upsert idempotente per recommendations/stats; ratings/favs possono duplicarsi',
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
