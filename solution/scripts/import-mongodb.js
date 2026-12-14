'use strict';

/**
 * Popolamento riproducibile di MongoDB dai CSV locali del docente.
 *
 * Uso:
 *   node import-mongodb.js <cartella-csv> [--dry-run] [--append]
 *                          [--only=profiles,ratings,favs,recommendations,stats]
 * La cartella puo' anche essere indicata con TWEB_CSV_DIR (o CSV_DIR).
 * Connessione: MONGODB_URI, default mongodb://127.0.0.1:27017/tweb_anime_db
 * (lo stesso usato da solution/backend-mongodb/databases/database.js).
 *
 * Collezioni dai modelli Mongoose esistenti (models/Profile.js, Fav.js,
 * Rating.js, tutti con strict: false): profiles, favs, ratings.
 * I documenti conservano TUTTE le colonne del CSV con il loro nome
 * originale; solo i campi numerici noti (quelli letti dai controller)
 * vengono convertiti in numeri, il resto resta testo.
 *
 * Due casi particolari, segnalati anche nel README:
 * - Profiles: le regole lo elencano tra i CSV statici di PostgreSQL, ma
 *   nel codice non esiste nessuna entita' JPA per i profili mentre il
 *   server MongoDB li legge dalla collezione profiles. Per non creare
 *   una tabella PostgreSQL inutilizzata inventando uno schema, Profiles
 *   viene importato in MongoDB, dove l'applicazione lo usa davvero.
 * - Recommendations e Stats: non hanno ne' modello Mongoose ne' route che
 *   li leggano (le statistiche del profilo sono oggi una lista vuota nel
 *   controller). Vengono comunque importati nelle collezioni
 *   recommendations e stats, con tutti i campi del CSV, cosi' i dati ci
 *   sono e il meccanismo e' riproducibile; finche' non esisteranno
 *   modello e route, l'applicazione non li mostrera'.
 *
 * Riesecuzione: senza --append ogni collezione viene svuotata e
 * ricaricata, quindi lo script e' idempotente. ATTENZIONE: il
 * ricaricamento cancella i documenti gia' presenti nelle collezioni
 * elencate. Con --append invece aggiunge e i duplicati si accumulano.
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

/**
 * Dataset MongoDB: nome collezione (dai modelli esistenti), file CSV
 * attesi, campi da convertire in numero (solo quelli che i controller
 * confrontano o sommano come numeri) e indici utili alle query reali.
 */
const DATASETS = [
    {
        key: 'profiles',
        label: 'Profiles (profili utente)',
        files: ['Profiles.csv', 'Profile.csv'],
        collection: 'profiles',
        numericFields: ['days_watched', 'mean_score', 'watching', 'score'],
        expectedHeaders: [['username']],
        indexes: [{ username: 1 }]
    },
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
        label: 'Recommendations (nessun modello/route nel codice: import grezzo)',
        files: ['Recommendations.csv', 'Recommendation.csv'],
        collection: 'recommendations',
        numericFields: [],
        expectedHeaders: [],
        indexes: []
    },
    {
        key: 'stats',
        label: 'Stats (nessun modello/route nel codice: import grezzo)',
        files: ['Stats.csv', 'Statistics.csv'],
        collection: 'stats',
        numericFields: [],
        expectedHeaders: [],
        indexes: []
    }
];

/**
 * Trasforma una riga CSV in documento MongoDB: conserva tutte le colonne
 * con nome originale, converte in numero i soli campi numerici noti e
 * trasforma i valori vuoti (o "null"/"nan") in null.
 *
 * @param {Object} dataset - Dataset con l'elenco dei campi numerici.
 * @param {Object} row - Riga CSV con intestazioni normalizzate.
 * @returns {Object} Documento da inserire.
 */
function rowToDocument(dataset, row) {
    const document = {};
    for (const [field, rawValue] of Object.entries(row)) {
        if (dataset.numericFields.includes(field.toLowerCase())) {
            document[field] = toNumberOrNull(rawValue);
        } else {
            document[field] = cleanText(rawValue);
        }
    }
    return document;
}

/**
 * Controllo preliminare di un dataset: file presente e intestazioni lette.
 * Le intestazioni attese dai controller producono solo un avviso se
 * mancano: i modelli sono strict: false e i dati grezzi restano validi,
 * ma l'applicazione potrebbe non trovare i campi che cerca.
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
    for (const aliases of dataset.expectedHeaders) {
        if (!hasAnyHeader(headers.map((h) => h.toLowerCase()), aliases)) {
            console.warn(
                `AVVISO: ${dataset.label}: nel CSV manca ${aliases.join(' / ')}, ` +
                'campo cercato dai controller: i dati verranno importati comunque, ' +
                `ma l'applicazione potrebbe non trovarli. Intestazioni trovate: ${headers.join(', ')}`
            );
        }
    }
    return { dataset, filePath, headers };
}

/**
 * Importa un dataset: svuota la collezione (salvo --append), inserisce a
 * blocchi e crea gli indici usati dalle query dei controller.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @param {boolean} append - True per aggiungere senza svuotare.
 * @returns {Promise<void>}
 */
async function importDataset(plan, append) {
    const { dataset, filePath } = plan;
    const collection = mongoose.connection.collection(dataset.collection);
    if (!append) {
        await collection.deleteMany({});
    }
    let batch = [];
    let inserted = 0;
    const { rowCount } = await streamCsvRows(filePath, async (row) => {
        batch.push(rowToDocument(dataset, row));
        if (batch.length >= BATCH_SIZE) {
            const result = await collection.insertMany(batch, { ordered: false });
            inserted += result.insertedCount;
            batch = [];
        }
    }, true);
    if (batch.length > 0) {
        const result = await collection.insertMany(batch, { ordered: false });
        inserted += result.insertedCount;
    }
    for (const index of dataset.indexes) {
        await collection.createIndex(index);
    }
    console.log(
        `${dataset.label}: ${rowCount} righe lette da ${filePath}, ` +
        `${inserted} documenti inseriti nella collezione ${dataset.collection}`
    );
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
        '  --append         aggiunge senza svuotare le collezioni (default: ricarica tutto)',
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
            'AVVISO: ricaricamento completo: le collezioni elencate verranno svuotate ' +
            'e ripopolate dai CSV (usa --append per aggiungere senza svuotare).'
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

main().catch((error) => {
    console.error(`Errore: ${error.message}`);
    process.exit(1);
});
