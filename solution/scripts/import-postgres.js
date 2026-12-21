'use strict';

/**
 * Popolamento riproducibile di PostgreSQL dai CSV locali del docente.
 *
 * Uso:
 *   node import-postgres.js <cartella-csv> [--dry-run] [--append]
 *                           [--only=details,characters,...]
 * La cartella puo' anche essere indicata con TWEB_CSV_DIR (o CSV_DIR).
 * Connessione: PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
 * (in alternativa POSTGRES_PASSWORD, come in application.properties).
 * Valori predefiniti identici ad application.properties:
 * localhost:5432, database tweb_anime_DB, utente postgres.
 *
 * Tabelle e colonne NON sono inventate: derivano dalle entita' JPA
 * (AnimeDetails, AnimeCharacter, Person, UserProfile) e dalle query native dei
 * repository (character_anime_works, character_nicknames,
 * person_anime_works, person_voice_works, person_alternate_names).
 * Le colonne CSV in piu' vengono ignorate; quelle mancanti non
 * obbligatorie diventano NULL. Dettagli e assunzioni nel README in root.
 *
 * Riesecuzione: senza --append ogni tabella viene svuotata e ricaricata
 * (TRUNCATE + INSERT in transazione), quindi lo script e' idempotente:
 * rieseguirlo con gli stessi CSV produce lo stesso contenuto.
 * ATTENZIONE: il ricaricamento cancella le righe gia' presenti nelle
 * tabelle elencate. Con --append invece aggiunge senza svuotare e le
 * righe duplicate nelle tabelle senza chiave primaria si accumulano.
 */

const { Client } = require('pg');
const {
    findCsvFile,
    readCsvHeaders,
    streamCsvRows,
    pickValue,
    hasAnyHeader,
    cleanText,
    toIntegerOrNull,
    toNumberOrNull,
    parseCliArgs,
    requireCsvDir
} = require('./lib/csv');

const BATCH_SIZE = 500;

/**
 * Definizione di una colonna di destinazione.
 * type: 'bigint' | 'integer' | 'double' | 'text' (dai tipi Java dell'entita':
 * Long -> BIGINT, Integer -> INTEGER, Double -> DOUBLE PRECISION, String -> TEXT).
 * aliases: intestazioni CSV accettate, in ordine di preferenza.
 * required: se true, le righe senza valore valido vengono saltate e contate.
 */
const DATASETS = [
    {
        key: 'details',
        label: 'Details (anime)',
        files: ['Details.csv'],
        targets: [{
            table: 'anime_details',
            primaryKey: 'mal_id',
            ddl: `CREATE TABLE IF NOT EXISTS anime_details (
                mal_id BIGINT PRIMARY KEY,
                title TEXT NOT NULL,
                title_japanese TEXT,
                type TEXT,
                status TEXT,
                year TEXT,
                episodes TEXT,
                synopsis TEXT,
                image_url TEXT,
                genres TEXT,
                studios TEXT,
                start_date TEXT,
                end_date TEXT,
                producers TEXT,
                licensors TEXT,
                streaming TEXT,
                rating TEXT,
                themes TEXT
            )`,
            columns: [
                { name: 'mal_id', type: 'bigint', required: true, aliases: ['mal_id', 'anime_mal_id', 'anime_id', 'id'] },
                { name: 'title', type: 'text', required: true, aliases: ['title', 'title_english', 'name'] },
                { name: 'title_japanese', type: 'text', aliases: ['title_japanese'] },
                { name: 'type', type: 'text', aliases: ['type'] },
                { name: 'status', type: 'text', aliases: ['status'] },
                { name: 'year', type: 'text', aliases: ['year'] },
                { name: 'episodes', type: 'text', aliases: ['episodes'] },
                { name: 'synopsis', type: 'text', aliases: ['synopsis'] },
                { name: 'image_url', type: 'text', aliases: ['image_url', 'image', 'main_picture'] },
                { name: 'genres', type: 'text', aliases: ['genres', 'genre'] },
                { name: 'studios', type: 'text', aliases: ['studios', 'studio'] },
                { name: 'start_date', type: 'text', aliases: ['start_date', 'aired_from', 'from'] },
                { name: 'end_date', type: 'text', aliases: ['end_date', 'aired_to', 'to'] },
                { name: 'producers', type: 'text', aliases: ['producers', 'producer'] },
                { name: 'licensors', type: 'text', aliases: ['licensors', 'licensor'] },
                { name: 'streaming', type: 'text', aliases: ['streaming'] },
                { name: 'rating', type: 'text', aliases: ['rating'] },
                { name: 'themes', type: 'text', aliases: ['themes', 'theme'] }
            ]
        }]
    },
    {
        key: 'characters',
        label: 'Characters (personaggi)',
        files: ['Characters.csv'],
        targets: [{
            table: 'characters',
            primaryKey: 'character_mal_id',
            ddl: `CREATE TABLE IF NOT EXISTS characters (
                character_mal_id BIGINT PRIMARY KEY,
                url TEXT,
                name TEXT,
                name_kanji TEXT,
                image TEXT,
                favorites INTEGER,
                about TEXT
            )`,
            columns: [
                { name: 'character_mal_id', type: 'bigint', required: true, aliases: ['character_mal_id', 'mal_id', 'character_id', 'id'] },
                { name: 'url', type: 'text', aliases: ['url'] },
                { name: 'name', type: 'text', aliases: ['name'] },
                { name: 'name_kanji', type: 'text', aliases: ['name_kanji'] },
                { name: 'image', type: 'text', aliases: ['image', 'image_url'] },
                { name: 'favorites', type: 'integer', aliases: ['favorites', 'favourites'] },
                { name: 'about', type: 'text', aliases: ['about'] }
            ]
        }]
    },
    {
        key: 'character_anime_works',
        label: 'Character_anime_works (apparizioni dei personaggi)',
        files: ['Character_anime_works.csv'],
        targets: [{
            table: 'character_anime_works',
            primaryKey: null,
            ddl: `CREATE TABLE IF NOT EXISTS character_anime_works (
                character_id BIGINT,
                anime_id BIGINT,
                role TEXT
            )`,
            columns: [
                { name: 'character_id', type: 'bigint', required: true, aliases: ['character_id', 'character_mal_id'] },
                { name: 'anime_id', type: 'bigint', required: true, aliases: ['anime_id', 'anime_mal_id', 'mal_id'] },
                { name: 'role', type: 'text', aliases: ['role'] }
            ]
        }]
    },
    {
        key: 'character_nicknames',
        label: 'Character_nicknames (soprannomi dei personaggi)',
        files: ['Character_nicknames.csv'],
        targets: [{
            table: 'character_nicknames',
            primaryKey: null,
            ddl: `CREATE TABLE IF NOT EXISTS character_nicknames (
                character_mal_id BIGINT,
                nickname TEXT
            )`,
            columns: [
                { name: 'character_mal_id', type: 'bigint', required: true, aliases: ['character_mal_id', 'character_id', 'mal_id'] },
                { name: 'nickname', type: 'text', required: true, aliases: ['nickname', 'nicknames', 'alt_name', 'name'] }
            ]
        }]
    },
    {
        key: 'person_details',
        label: 'Person_details (doppiatori e staff)',
        files: ['Person_details.csv'],
        targets: [{
            table: 'person_details',
            primaryKey: 'person_mal_id',
            ddl: `CREATE TABLE IF NOT EXISTS person_details (
                person_mal_id BIGINT PRIMARY KEY,
                website_url TEXT,
                image_url TEXT,
                name TEXT,
                given_name TEXT,
                family_name TEXT,
                birthday TEXT,
                favorites INTEGER,
                relevant_location TEXT
            )`,
            columns: [
                { name: 'person_mal_id', type: 'bigint', required: true, aliases: ['person_mal_id', 'mal_id', 'person_id', 'id'] },
                { name: 'website_url', type: 'text', aliases: ['website_url', 'url', 'website'] },
                { name: 'image_url', type: 'text', aliases: ['image_url', 'image'] },
                { name: 'name', type: 'text', aliases: ['name'] },
                { name: 'given_name', type: 'text', aliases: ['given_name'] },
                { name: 'family_name', type: 'text', aliases: ['family_name'] },
                { name: 'birthday', type: 'text', aliases: ['birthday'] },
                { name: 'favorites', type: 'integer', aliases: ['favorites', 'favourites'] },
                { name: 'relevant_location', type: 'text', aliases: ['relevant_location', 'location'] }
            ]
        }]
    },
    {
        // Le regole elencano un solo CSV Person_anime_works, ma il codice
        // usa due tabelle: person_anime_works (staff, colonna position) e
        // person_voice_works (doppiaggio: character, role, language).
        // Lo script popola ciascuna tabella solo se il CSV contiene le
        // colonne corrispondenti; se mancano entrambe si ferma con errore.
        key: 'person_anime_works',
        label: 'Person_anime_works (staff e doppiaggio)',
        files: ['Person_anime_works.csv'],
        targets: [
            {
                table: 'person_anime_works',
                primaryKey: null,
                optional: true,
                isPresent: (headers) => hasAnyHeader(headers, ['position', 'staff_position']),
                ddl: `CREATE TABLE IF NOT EXISTS person_anime_works (
                    person_mal_id BIGINT,
                    anime_mal_id BIGINT,
                    position TEXT
                )`,
                columns: [
                    { name: 'person_mal_id', type: 'bigint', required: true, aliases: ['person_mal_id', 'person_id'] },
                    { name: 'anime_mal_id', type: 'bigint', required: true, aliases: ['anime_mal_id', 'anime_id', 'mal_id'] },
                    { name: 'position', type: 'text', required: true, aliases: ['position', 'staff_position'] }
                ]
            },
            {
                table: 'person_voice_works',
                primaryKey: null,
                optional: true,
                isPresent: (headers) => hasAnyHeader(headers, ['language', 'lang', 'character_mal_id', 'character_id']),
                ddl: `CREATE TABLE IF NOT EXISTS person_voice_works (
                    person_mal_id BIGINT,
                    character_mal_id BIGINT,
                    anime_mal_id BIGINT,
                    role TEXT,
                    language TEXT
                )`,
                // Una riga di solo staff (position valorizzata, niente
                // doppiaggio) non deve finire anche tra i doppiaggi.
                requiredAny: ['character_mal_id', 'role', 'language'],
                columns: [
                    { name: 'person_mal_id', type: 'bigint', required: true, aliases: ['person_mal_id', 'person_id'] },
                    { name: 'character_mal_id', type: 'bigint', aliases: ['character_mal_id', 'character_id'] },
                    { name: 'anime_mal_id', type: 'bigint', required: true, aliases: ['anime_mal_id', 'anime_id', 'mal_id'] },
                    { name: 'role', type: 'text', aliases: ['role'] },
                    { name: 'language', type: 'text', aliases: ['language', 'lang'] }
                ]
            }
        ]
    },
    {
        key: 'person_alternate_names',
        label: 'Person_alternate_names (nomi alternativi)',
        files: ['Person_alternate_names.csv'],
        targets: [{
            table: 'person_alternate_names',
            primaryKey: null,
            ddl: `CREATE TABLE IF NOT EXISTS person_alternate_names (
                person_mal_id BIGINT,
                alt_name TEXT
            )`,
            columns: [
                { name: 'person_mal_id', type: 'bigint', required: true, aliases: ['person_mal_id', 'person_id', 'mal_id'] },
                { name: 'alt_name', type: 'text', required: true, aliases: ['alt_name', 'alternate_name', 'alternative_name', 'name'] }
            ]
        }]
    },
    {
        // Profiles.csv e un dataset statico: sta in PostgreSQL, servito
        // dall'entita JPA UserProfile (tabella profiles), come previsto
        // dalle regole del corso. Preferiti e lista personale restano in MongoDB.
        key: 'profiles',
        label: 'Profiles (profili utente statici)',
        files: ['Profiles.csv', 'Profile.csv'],
        targets: [{
            table: 'profiles',
            primaryKey: 'username',
            ddl: `CREATE TABLE IF NOT EXISTS profiles (
                username TEXT PRIMARY KEY,
                joined TEXT,
                location TEXT,
                gender TEXT,
                birthday TEXT,
                watching INTEGER,
                completed INTEGER,
                on_hold INTEGER,
                dropped INTEGER,
                plan_to_watch INTEGER
            )`,
            columns: [
                { name: 'username', type: 'text', required: true, aliases: ['username'] },
                { name: 'joined', type: 'text', aliases: ['joined'] },
                { name: 'location', type: 'text', aliases: ['location'] },
                { name: 'gender', type: 'text', aliases: ['gender'] },
                { name: 'birthday', type: 'text', aliases: ['birthday'] },
                { name: 'watching', type: 'integer', aliases: ['watching'] },
                { name: 'completed', type: 'integer', aliases: ['completed'] },
                { name: 'on_hold', type: 'integer', aliases: ['on_hold'] },
                { name: 'dropped', type: 'integer', aliases: ['dropped'] },
                { name: 'plan_to_watch', type: 'integer', aliases: ['plan_to_watch'] }
            ]
        }]
    }
];

/**
 * Converte il valore grezzo di una colonna nel tipo di destinazione.
 *
 * @param {Object} column - Definizione della colonna.
 * @param {string|undefined} rawValue - Valore letto dal CSV.
 * @returns {number|string|null} Valore pronto per l'INSERT.
 */
function convertValue(column, rawValue) {
    if (column.type === 'bigint' || column.type === 'integer') {
        return toIntegerOrNull(rawValue);
    }
    if (column.type === 'double') {
        return toNumberOrNull(rawValue);
    }
    return cleanText(rawValue);
}

/**
 * Trasforma una riga CSV nei valori di una tabella di destinazione.
 * Restituisce null se manca una colonna obbligatoria (riga da saltare).
 *
 * @param {Object} target - Tabella di destinazione con le sue colonne.
 * @param {Object} row - Riga CSV con intestazioni normalizzate.
 * @returns {Array<number|string|null>|null} Valori nell'ordine delle colonne.
 */
function rowToValues(target, row) {
    const values = [];
    for (const column of target.columns) {
        const value = convertValue(column, pickValue(row, column.aliases));
        if (column.required && value === null) {
            return null;
        }
        values.push(value);
    }
    if (target.requiredAny) {
        const byName = new Map(target.columns.map((column, index) => [column.name, values[index]]));
        if (!target.requiredAny.some((name) => byName.get(name) !== null)) {
            return null;
        }
    }
    return values;
}

/**
 * Costruisce ed esegue un INSERT multi-riga parametrizzato.
 * Nelle tabelle con chiave primaria i duplicati nel CSV vengono ignorati
 * (ON CONFLICT DO NOTHING) invece di far fallire l'intero import.
 *
 * @param {import('pg').Client} client - Client PostgreSQL connesso.
 * @param {Object} target - Tabella di destinazione.
 * @param {Array<Array<number|string|null>>} batch - Righe da inserire.
 * @returns {Promise<number>} Righe effettivamente inserite.
 */
async function insertBatch(client, target, batch) {
    if (batch.length === 0) {
        return 0;
    }
    const columnNames = target.columns.map((column) => column.name).join(', ');
    const placeholders = batch.map((values, rowIndex) =>
        `(${values.map((_, columnIndex) =>
            `$${rowIndex * target.columns.length + columnIndex + 1}`).join(', ')})`
    ).join(', ');
    const conflict = target.primaryKey
        ? ` ON CONFLICT (${target.primaryKey}) DO NOTHING`
        : '';
    const sql = `INSERT INTO ${target.table} (${columnNames}) VALUES ${placeholders}${conflict}`;
    const result = await client.query(sql, batch.flat());
    return result.rowCount;
}

/**
 * Controllo preliminare di un dataset: file presente, intestazioni lette,
 * colonne obbligatorie disponibili. Non tocca il database.
 *
 * @param {Object} dataset - Dataset da controllare.
 * @param {string} csvDir - Cartella locale dei CSV.
 * @returns {Promise<{dataset: Object, filePath: string, headers: string[],
 *                    activeTargets: Object[]}>} Esito del controllo.
 */
async function preflightDataset(dataset, csvDir) {
    const filePath = findCsvFile(csvDir, dataset.files);
    if (!filePath) {
        throw new Error(
            `File mancante per ${dataset.label}: cercavo ${dataset.files.join(' oppure ')} in ${csvDir}. ` +
            'Controlla il nome del file oppure usa --only per importare solo alcuni dataset.'
        );
    }
    const headers = await readCsvHeaders(filePath);
    const activeTargets = dataset.targets.filter(
        (target) => !target.isPresent || target.isPresent(headers)
    );
    if (activeTargets.length === 0) {
        throw new Error(
            `${dataset.label}: il CSV ${filePath} non contiene ne' la colonna position (staff) ` +
            'ne\' le colonne di doppiaggio (language/character_mal_id). ' +
            `Intestazioni trovate: ${headers.join(', ')}`
        );
    }
    for (const target of activeTargets) {
        for (const column of target.columns) {
            if (column.required && !hasAnyHeader(headers, column.aliases)) {
                throw new Error(
                    `${dataset.label}: nel CSV ${filePath} manca la colonna obbligatoria ` +
                    `${column.name} (intestazioni accettate: ${column.aliases.join(', ')}). ` +
                    `Intestazioni trovate: ${headers.join(', ')}`
                );
            }
        }
    }
    const skippedTargets = dataset.targets.filter((target) => !activeTargets.includes(target));
    for (const target of skippedTargets) {
        console.warn(
            `AVVISO: ${dataset.label}: nessuna colonna per la tabella ${target.table}, ` +
            'la tabella non verra\' popolata da questo CSV.'
        );
    }
    return { dataset, filePath, headers, activeTargets };
}

/**
 * Importa un dataset in una transazione: svuota le tabelle (salvo --append),
 * poi inserisce a blocchi. In caso di errore la transazione viene annullata
 * e le tabelle restano come prima dell'import di questo dataset.
 *
 * @param {import('pg').Client} client - Client PostgreSQL connesso.
 * @param {Object} plan - Esito del controllo preliminare.
 * @param {boolean} append - True per aggiungere senza svuotare.
 * @returns {Promise<void>}
 */
async function importDataset(client, plan, append) {
    const { dataset, filePath, activeTargets } = plan;
    const stats = new Map(activeTargets.map((target) => [
        target.table, { inserted: 0, skipped: 0 }
    ]));
    const batches = new Map(activeTargets.map((target) => [target.table, []]));

    await client.query('BEGIN');
    try {
        for (const target of activeTargets) {
            await client.query(target.ddl);
            if (!append) {
                await client.query(`TRUNCATE TABLE ${target.table}`);
            }
        }
        const { rowCount } = await streamCsvRows(filePath, async (row) => {
            for (const target of activeTargets) {
                const values = rowToValues(target, row);
                if (values === null) {
                    stats.get(target.table).skipped += 1;
                    continue;
                }
                const batch = batches.get(target.table);
                batch.push(values);
                if (batch.length >= BATCH_SIZE) {
                    stats.get(target.table).inserted += await insertBatch(client, target, batch);
                    batches.set(target.table, []);
                }
            }
        });
        for (const target of activeTargets) {
            stats.get(target.table).inserted +=
                await insertBatch(client, target, batches.get(target.table));
        }
        await client.query('COMMIT');
        console.log(`${dataset.label}: ${rowCount} righe lette da ${filePath}`);
        for (const target of activeTargets) {
            const { inserted, skipped } = stats.get(target.table);
            console.log(`  ${target.table}: ${inserted} righe inserite, ${skipped} saltate (valori obbligatori mancanti; eventuali chiavi duplicate nel CSV sono ignorate)`);
        }
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw new Error(`Import di ${dataset.label} annullato (ROLLBACK): ${error.message}`);
    }
}

/**
 * Simulazione (--dry-run): legge i CSV, applica le stesse conversioni e
 * conta righe valide/saltate senza connettersi al database.
 *
 * @param {Object} plan - Esito del controllo preliminare.
 * @returns {Promise<void>}
 */
async function dryRunDataset(plan) {
    const { dataset, filePath, headers, activeTargets } = plan;
    const stats = new Map(activeTargets.map((target) => [
        target.table, { valid: 0, skipped: 0 }
    ]));
    const { rowCount } = await streamCsvRows(filePath, async (row) => {
        for (const target of activeTargets) {
            if (rowToValues(target, row) === null) {
                stats.get(target.table).skipped += 1;
            } else {
                stats.get(target.table).valid += 1;
            }
        }
    });
    console.log(`${dataset.label}: ${rowCount} righe lette da ${filePath}`);
    console.log(`  intestazioni: ${headers.join(', ')}`);
    for (const target of activeTargets) {
        const { valid, skipped } = stats.get(target.table);
        console.log(`  ${target.table}: ${valid} righe valide, ${skipped} da saltare`);
    }
}

/**
 * Mostra le istruzioni d'uso.
 *
 * @returns {void}
 */
function printUsage() {
    console.log([
        'Popolamento PostgreSQL dai CSV locali del docente.',
        '',
        'Uso: node import-postgres.js <cartella-csv> [opzioni]',
        '  --dry-run        legge e valida i CSV senza toccare il database',
        '  --append         aggiunge senza svuotare le tabelle (default: ricarica tutto)',
        '  --only=a,b       importa solo i dataset indicati:',
        `                   ${DATASETS.map((dataset) => dataset.key).join(', ')}`,
        '',
        'Cartella CSV anche da variabile TWEB_CSV_DIR (o CSV_DIR).',
        'Connessione da PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD',
        '(o POSTGRES_PASSWORD); default: localhost:5432/tweb_anime_DB, utente postgres.'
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
        'node import-postgres.js /percorso/cartella-csv'
    );
    const selected = DATASETS.filter(
        (dataset) => options.only === null || options.only.has(dataset.key)
    );
    if (selected.length === 0) {
        throw new Error(
            `--only non corrisponde a nessun dataset. Valori validi: ${DATASETS.map((d) => d.key).join(', ')}`
        );
    }

    // Controllo preliminare completo prima di modificare il database:
    // se manca un file o una colonna obbligatoria, non viene toccato nulla.
    const plans = [];
    for (const dataset of selected) {
        plans.push(await preflightDataset(dataset, csvDir));
    }

    if (options.dryRun) {
        console.log('Modalita\' --dry-run: nessun dato verra\' scritto in PostgreSQL.');
        for (const plan of plans) {
            await dryRunDataset(plan);
        }
        return;
    }

    if (!options.append) {
        console.warn(
            'AVVISO: ricaricamento completo: le tabelle elencate verranno svuotate ' +
            'e ripopolate dai CSV (usa --append per aggiungere senza svuotare).'
        );
    }
    const client = new Client({
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5432),
        database: process.env.PGDATABASE || 'tweb_anime_DB',
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || process.env.POSTGRES_PASSWORD
    });
    try {
        await client.connect();
    } catch (error) {
        throw new Error(
            `Connessione a PostgreSQL fallita (${error.message}). ` +
            'Verifica che PostgreSQL sia avviato, che il database esista ' +
            '(vedi README: CREATE DATABASE "tweb_anime_DB";) e che la password ' +
            'sia impostata con POSTGRES_PASSWORD o PGPASSWORD.'
        );
    }
    try {
        for (const plan of plans) {
            await importDataset(client, plan, options.append);
        }
    } finally {
        await client.end();
    }
    console.log('Popolamento PostgreSQL completato.');
    console.log('Passo successivo consigliato: eseguire una volta db/indexes.sql (vedi README).');
}

main().catch((error) => {
    console.error(`Errore: ${error.message}`);
    process.exit(1);
});
