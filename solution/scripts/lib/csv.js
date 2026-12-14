'use strict';

/**
 * Utilita' condivise dagli script di popolamento (PostgreSQL e MongoDB).
 *
 * I CSV del docente NON stanno nel repository: gli script li leggono da una
 * cartella locale indicata come argomento oppure con la variabile
 * d'ambiente TWEB_CSV_DIR (in alternativa CSV_DIR).
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

/**
 * Normalizza un'intestazione CSV: via BOM e spazi, tutto minuscolo.
 * Serve a confrontare le intestazioni reali con gli alias attesi senza
 * dipendere da maiuscole/minuscole o da spazi accidentali.
 *
 * @param {string} header - Intestazione grezza letta dal CSV.
 * @returns {string} Intestazione normalizzata.
 */
function normalizeHeader(header) {
    return String(header || '').replace(/^\uFEFF/, '').trim().toLowerCase();
}

/**
 * Cerca nella cartella dei CSV un file tra i nomi candidati, senza
 * distinguere maiuscole/minuscole (es. "Details.csv" o "details.csv").
 *
 * @param {string} csvDir - Cartella locale che contiene i CSV.
 * @param {string[]} candidateNames - Nomi di file accettati, in ordine di preferenza.
 * @returns {string|null} Percorso completo del file trovato, oppure null.
 */
function findCsvFile(csvDir, candidateNames) {
    const entries = fs.readdirSync(csvDir, { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);
    for (const candidate of candidateNames) {
        const found = entries.find(
            (name) => name.toLowerCase() === candidate.toLowerCase()
        );
        if (found) {
            return path.join(csvDir, found);
        }
    }
    return null;
}

/**
 * Legge solo la riga di intestazione di un CSV, senza caricare i dati.
 * Usata nella fase di controllo preliminare: se manca una colonna
 * obbligatoria lo script si ferma prima di toccare il database.
 *
 * @param {string} filePath - Percorso del file CSV.
 * @param {boolean} [preserveCase] - True per mantenere le maiuscole originali
 *   (MongoDB: i controller cercano campi come reviewText con quella grafia).
 * @returns {Promise<string[]>} Intestazioni, nell'ordine del file.
 */
function readCsvHeaders(filePath, preserveCase = false) {
    return new Promise((resolve, reject) => {
        const stream = fs.createReadStream(filePath).pipe(
            csv({
                mapHeaders: ({ header }) => preserveCase
                    ? String(header || '').replace(/^\uFEFF/, '').trim()
                    : normalizeHeader(header)
            })
        );
        stream.on('headers', (headers) => {
            stream.destroy();
            resolve(headers);
        });
        stream.on('error', reject);
    });
}

/**
 * Legge un CSV riga per riga in streaming (i file possono essere grandi:
 * mai caricarli interamente in memoria) e chiama la callback per ogni riga.
 * Le chiavi di ogni riga sono le intestazioni normalizzate.
 *
 * @param {string} filePath - Percorso del file CSV.
 * @param {(row: Object) => Promise<void>} onRow - Callback asincrona per riga.
 * @param {boolean} [preserveCase] - True per mantenere le maiuscole originali delle intestazioni.
 * @returns {Promise<{headers: string[], rowCount: number}>} Intestazioni e righe lette.
 */
async function streamCsvRows(filePath, onRow, preserveCase = false) {
    const stream = fs.createReadStream(filePath).pipe(
        csv({
            mapHeaders: ({ header }) => preserveCase
                ? String(header || '').replace(/^\uFEFF/, '').trim()
                : normalizeHeader(header)
        })
    );
    let headers = [];
    stream.on('headers', (readHeaders) => {
        headers = readHeaders;
    });
    let rowCount = 0;
    for await (const row of stream) {
        rowCount += 1;
        await onRow(row);
    }
    return { headers, rowCount };
}

/**
 * Restituisce il primo valore non vuoto tra le intestazioni alias di una
 * colonna. Gli alias permettono di accettare le varianti di nome piu'
 * probabili nei CSV (es. "mal_id", "anime_id", "anime_mal_id") senza
 * modificare i file del docente.
 *
 * @param {Object} row - Riga CSV con intestazioni normalizzate.
 * @param {string[]} aliases - Intestazioni accettate, in ordine di preferenza.
 * @returns {string|undefined} Valore grezzo, oppure undefined se assente/vuoto.
 */
function pickValue(row, aliases) {
    for (const alias of aliases) {
        const value = row[alias];
        if (value !== undefined && String(value).trim() !== '') {
            return value;
        }
    }
    return undefined;
}

/**
 * Verifica se almeno uno degli alias e' presente tra le intestazioni.
 *
 * @param {string[]} headers - Intestazioni normalizzate del CSV.
 * @param {string[]} aliases - Intestazioni accettate.
 * @returns {boolean} True se un alias e' presente.
 */
function hasAnyHeader(headers, aliases) {
    return aliases.some((alias) => headers.includes(alias));
}

/**
 * Pulisce un valore testuale: stringhe vuote e i segnaposto "null"/"nan"
 * (tipici delle esportazioni da fogli di calcolo o pandas) diventano null,
 * cosi' nel database non finiscono testi finti al posto dei valori mancanti.
 *
 * @param {string|undefined} value - Valore grezzo dal CSV.
 * @returns {string|null} Testo originale oppure null.
 */
function cleanText(value) {
    if (value === undefined) {
        return null;
    }
    const text = String(value);
    const trimmed = text.trim();
    if (trimmed === '' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'nan') {
        return null;
    }
    return text;
}

/**
 * Converte un valore in intero, accettando separatori delle migliaia
 * (virgola o punto) e un eventuale ".0" finale. Restituisce null se il
 * valore manca o non e' un numero: la riga non viene scartata per questo,
 * salvo che la colonna sia una chiave obbligatoria.
 *
 * @param {string|undefined} value - Valore grezzo dal CSV.
 * @returns {number|null} Intero convertito oppure null.
 */
function toIntegerOrNull(value) {
    const text = cleanText(value);
    if (text === null) {
        return null;
    }
    const normalized = text.trim().replace(/[,\s]/g, '').replace(/\.0+$/, '');
    if (!/^-?\d+$/.test(normalized)) {
        return null;
    }
    const parsed = Number(normalized);
    return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Converte un valore in numero decimale (accetta la virgola come separatore
 * decimale solo se non c'e' gia' un punto). Restituisce null se il valore
 * manca o non e' numerico.
 *
 * @param {string|undefined} value - Valore grezzo dal CSV.
 * @returns {number|null} Numero convertito oppure null.
 */
function toNumberOrNull(value) {
    const text = cleanText(value);
    if (text === null) {
        return null;
    }
    let normalized = text.trim().replace(/\s/g, '');
    if (!normalized.includes('.') && normalized.includes(',')) {
        normalized = normalized.replace(',', '.');
    } else {
        normalized = normalized.replace(/,/g, '');
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Interpreta gli argomenti da riga di comando comuni ai due script.
 * Forme accettate:
 *   node import-*.js <cartella-csv> [--dry-run] [--append] [--only=nome1,nome2]
 * La cartella puo' anche arrivare da TWEB_CSV_DIR o CSV_DIR.
 *
 * @param {string[]} argv - Argomenti (process.argv.slice(2)).
 * @returns {{csvDir: string|null, dryRun: boolean, append: boolean,
 *            only: Set<string>|null, help: boolean}} Opzioni interpretate.
 */
function parseCliArgs(argv) {
    const options = {
        csvDir: null,
        dryRun: false,
        append: false,
        only: null,
        help: false
    };
    for (const arg of argv) {
        if (arg === '--dry-run') {
            options.dryRun = true;
        } else if (arg === '--append') {
            options.append = true;
        } else if (arg === '--help' || arg === '-h') {
            options.help = true;
        } else if (arg.startsWith('--only=')) {
            options.only = new Set(
                arg.slice('--only='.length)
                    .split(',')
                    .map((name) => name.trim().toLowerCase())
                    .filter(Boolean)
            );
        } else if (arg.startsWith('--')) {
            throw new Error(`Opzione non riconosciuta: ${arg} (usa --help per l'elenco)`);
        } else if (options.csvDir === null) {
            options.csvDir = arg;
        } else {
            throw new Error(`Argomento inatteso: ${arg} (una sola cartella CSV alla volta)`);
        }
    }
    if (options.csvDir === null) {
        options.csvDir = process.env.TWEB_CSV_DIR || process.env.CSV_DIR || null;
    }
    return options;
}

/**
 * Controlla che la cartella dei CSV sia indicata ed esista davvero,
 * con un messaggio d'errore che spiega come correggere.
 *
 * @param {string|null} csvDir - Cartella indicata da argomento o ambiente.
 * @param {string} usage - Riga di esempio da mostrare in caso di errore.
 * @returns {string} Cartella valida.
 */
function requireCsvDir(csvDir, usage) {
    if (!csvDir) {
        throw new Error(
            'Cartella dei CSV non indicata.\n' +
            `Esempio: ${usage}\n` +
            'In alternativa imposta la variabile d\'ambiente TWEB_CSV_DIR.'
        );
    }
    if (!fs.existsSync(csvDir) || !fs.statSync(csvDir).isDirectory()) {
        throw new Error(`Cartella dei CSV non trovata o non e' una cartella: ${csvDir}`);
    }
    return csvDir;
}

module.exports = {
    normalizeHeader,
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
};
