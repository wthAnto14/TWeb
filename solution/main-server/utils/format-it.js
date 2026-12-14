// Formattazione e traduzione delle sole etichette di presentazione.
//
// I dataset restano invariati: qui si traducono solo valori chiusi e noti
// (ruoli, lingue, stato, classificazione per eta') e si formattano date e
// numeri in italiano. Trame, biografie, generi, temi e nomi propri del
// dataset non vengono toccati; un valore sconosciuto viene mostrato com'e'.

const numberFormatter = new Intl.NumberFormat('it-IT');
const dateFormatter = new Intl.DateTimeFormat('it-IT', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
});
const monthFormatter = new Intl.DateTimeFormat('it-IT', {
    month: 'long', year: 'numeric', timeZone: 'UTC'
});

// Numero con separatori italiani (1.234,5). Restituisce null se non numerico.
/**
 * Formatta un numero con separatori italiani (1.234,5).
 * @param {number|string|null|undefined} value - Valore da formattare.
 * @param {Intl.NumberFormatOptions} options - Opzioni di formattazione.
 * @returns {string|null} Numero formattato, oppure null se il valore non e numerico.
 */
function formatNumberIt(value, options = {}) {
    if (value === null || value === undefined || value === '') return null;
    const num = typeof value === 'number'
        ? value
        : Number(String(value).trim().replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(num)) return null;
    return new Intl.NumberFormat('it-IT', options).format(num);
}

// Data in italiano (es. "12 gennaio 2020"). Accetta ISO (2020-01-12, anche
// con orario), anno-mese (2020-01), solo anno, gg/mm/aaaa e le date testuali
// inglesi del dataset (es. "Jan 12, 2020"). Se non la riconosce, restituisce
// il valore originale senza inventare nulla.
/**
 * Formatta una data in italiano (es. 12 gennaio 2020).
 * Accetta ISO, anno-mese, solo anno, gg/mm/aaaa e le date testuali
 * inglesi del dataset; se non la riconosce restituisce il valore originale.
 * @param {string|null|undefined} value - Data da formattare.
 * @returns {string|null} Data formattata, valore originale se non riconosciuta, null se assente.
 */
function formatDateIt(value) {
    if (value === null || value === undefined || value === '') return null;
    const raw = String(value).trim();
    if (!raw || raw === 'null' || raw === 'N/A') return null;

    let match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
        return Number.isNaN(date.getTime()) ? raw : dateFormatter.format(date);
    }
    match = raw.match(/^(\d{4})-(\d{2})$/);
    if (match) {
        const date = new Date(Date.UTC(+match[1], +match[2] - 1, 1));
        return Number.isNaN(date.getTime()) ? raw : monthFormatter.format(date);
    }
    if (/^\d{4}$/.test(raw)) return raw;
    match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (match) {
        const date = new Date(Date.UTC(+match[3], +match[2] - 1, +match[1]));
        return Number.isNaN(date.getTime()) ? raw : dateFormatter.format(date);
    }
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
        return dateFormatter.format(new Date(Date.UTC(
            parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()
        )));
    }
    return raw;
}

/**
 * Traduce un valore chiuso tramite la mappa indicata.
 * Un valore sconosciuto viene restituito com'e.
 * @param {Object<string,string>} map - Mappa valore originale -> etichetta italiana.
 * @param {string|null|undefined} value - Valore da tradurre.
 * @returns {string|null|undefined} Etichetta italiana oppure valore originale.
 */
function translate(map, value) {
    if (value === null || value === undefined || value === '') return value;
    return map[String(value).trim()] || map[String(value).trim().toLowerCase()] || value;
}

const ROLE_IT = { main: 'Protagonista', supporting: 'Secondario' };
/**
 * Etichetta italiana del ruolo di un personaggio (Main/Supporting).
 * @param {string|null|undefined} value - Ruolo dal dataset.
 * @returns {string|null|undefined} Ruolo in italiano o valore originale.
 */
const roleIt = (value) => translate(ROLE_IT, value);

const LANGUAGE_IT = {
    japanese: 'Giapponese', italian: 'Italiano', english: 'Inglese',
    spanish: 'Spagnolo', french: 'Francese', german: 'Tedesco',
    portuguese: 'Portoghese', korean: 'Coreano', chinese: 'Cinese',
    mandarin: 'Mandarino', cantonese: 'Cantonese', russian: 'Russo',
    arabic: 'Arabo', hindi: 'Hindi', dutch: 'Olandese', polish: 'Polacco',
    turkish: 'Turco', thai: 'Thailandese', indonesian: 'Indonesiano',
    tagalog: 'Tagalog', hebrew: 'Ebraico', hungarian: 'Ungherese',
    'portuguese (br)': 'Portoghese (BR)',
    'portuguese (brazil)': 'Portoghese (Brasile)',
    'spanish (latin america)': 'Spagnolo (America Latina)',
    'spanish (spain)': 'Spagnolo (Spagna)',
    'english (us)': 'Inglese (USA)',
    'english (uk)': 'Inglese (Regno Unito)'
};
/**
 * Etichetta italiana di una singola lingua di doppiaggio.
 * Le varianti con parentesi non elencate (es. "Portuguese (PT)") vengono
 * tradotte nella parte principale mantenendo la precisazione tra parentesi.
 * @param {string} value - Singola lingua dal dataset.
 * @returns {string} Lingua in italiano o valore originale.
 */
function singleLanguageIt(value) {
    const translated = translate(LANGUAGE_IT, value);
    if (translated !== value) return translated;
    const match = String(value).trim().match(/^(.+?)\s*\((.+)\)$/);
    if (match) {
        const base = translate(LANGUAGE_IT, match[1].trim());
        if (base !== match[1].trim()) return `${base} (${match[2].trim()})`;
    }
    return value;
}
/**
 * Etichetta italiana di una lingua di doppiaggio.
 * Solo presentazione: il valore usato dai filtri resta quello del dataset.
 * Le lingue aggregate (es. "English, Japanese") vengono tradotte una a una.
 * @param {string|null|undefined} value - Lingua dal dataset.
 * @returns {string|null|undefined} Lingua in italiano o valore originale.
 */
function languageIt(value) {
    if (value === null || value === undefined || value === '') return value;
    return String(value).split(',').map((part) => singleLanguageIt(part.trim())).join(', ');
}

const STATUS_IT = {
    'finished airing': 'Conclusa',
    'currently airing': 'In corso',
    'not yet aired': 'Non ancora uscito'
};
/**
 * Etichetta italiana dello stato di uscita di un anime.
 * @param {string|null|undefined} value - Stato dal dataset.
 * @returns {string|null|undefined} Stato in italiano o valore originale.
 */
const statusIt = (value) => translate(STATUS_IT, value);

const TYPE_IT = {
    tv: 'Serie TV', movie: 'Film', ova: 'OVA', ona: 'ONA',
    special: 'Speciale', music: 'Video musicale', cm: 'Spot', pv: 'Video promozionale'
};
/**
 * Etichetta italiana del tipo di un anime (TV, Movie, OVA...).
 * @param {string|null|undefined} value - Tipo dal dataset.
 * @returns {string|null|undefined} Tipo in italiano o valore originale.
 */
const typeIt = (value) => translate(TYPE_IT, value);

const GENDER_IT = {
    male: 'Maschile', female: 'Femminile', 'non-binary': 'Non binario', other: 'Altro'
};
/**
 * Etichetta italiana del genere dichiarato in un profilo.
 * @param {string|null|undefined} value - Genere dal dataset.
 * @returns {string|null|undefined} Genere in italiano o valore originale.
 */
const genderIt = (value) => translate(GENDER_IT, value);

// Mansioni dello staff: tradotte solo quelle note, le altre restano originali.
const POSITION_IT = {
    'director': 'Regia',
    'episode director': 'Regia di episodio',
    'producer': 'Produttore',
    'executive producer': 'Produttore esecutivo',
    'music': 'Musiche',
    'sound director': 'Direzione del suono',
    'animation director': 'Direzione dell\'animazione',
    'chief animation director': 'Direzione capo dell\'animazione',
    'character design': 'Design dei personaggi',
    'original character design': 'Design originale dei personaggi',
    'art director': 'Direzione artistica',
    'script': 'Sceneggiatura',
    'screenplay': 'Sceneggiatura',
    'series composition': 'Composizione della serie',
    'original creator': 'Creatore originale',
    'key animation': 'Animazione chiave',
    'storyboard': 'Storyboard',
    'color design': 'Design dei colori',
    'director of photography': 'Direzione della fotografia',
    'editing': 'Montaggio',
    'background art': 'Sfondi',
    'mechanical design': 'Design meccanico',
    'theme song performance': 'Interpretazione sigla',
    'theme song composition': 'Composizione sigla',
    'theme song lyrics': 'Testo sigla',
    'theme song arrangement': 'Arrangiamento sigla'
};
/**
 * Etichetta italiana di una mansione dello staff.
 * @param {string|null|undefined} value - Mansione dal dataset.
 * @returns {string|null|undefined} Mansione in italiano o valore originale.
 */
const positionIt = (value) => translate(POSITION_IT, value);

// Classificazione per eta' del dataset (formato MyAnimeList, es.
// "R - 17+ (violence & profanity)", "Rx - Hentai", "PG-13 - Teens 13 or older").
// "Per adulti" = R, R+ e Rx. Se il dato manca o e' sconosciuto non si
// inventa nessuna classificazione.
/**
 * Interpreta la classificazione per eta del dataset (formato MyAnimeList).
 * Per adulti significa R, R+ o Rx; se il dato manca o e sconosciuto
 * non viene inventata nessuna classificazione.
 * @param {string|null|undefined} rating - Classificazione dal dataset, es. R - 17+.
 * @returns {{isAdult: boolean, badgeLabel: string|null, labelIt: string|null}} Flag adulti, etichetta badge ed etichetta italiana.
 */
function ratingInfo(rating) {
    if (!rating || typeof rating !== 'string') {
        return { isAdult: false, badgeLabel: null, labelIt: rating || null };
    }
    const raw = rating.trim();
    if (/^Rx\b/i.test(raw)) {
        return { isAdult: true, badgeLabel: 'Per adulti (18+)', labelIt: 'Vietato ai minori di 18 anni (Rx)' };
    }
    if (/^R\+/i.test(raw)) {
        return { isAdult: true, badgeLabel: 'Per adulti (17+)', labelIt: 'Vietato ai minori di 17 anni, nudita\' lieve (R+)' };
    }
    if (/^R\b/i.test(raw)) {
        return { isAdult: true, badgeLabel: 'Per adulti (17+)', labelIt: 'Vietato ai minori di 17 anni (R)' };
    }
    if (/^PG-13\b/i.test(raw)) {
        return { isAdult: false, badgeLabel: null, labelIt: 'Dai 13 anni in su (PG-13)' };
    }
    if (/^PG\b/i.test(raw)) {
        return { isAdult: false, badgeLabel: null, labelIt: 'Bambini, con guida dei genitori (PG)' };
    }
    if (/^G\b/i.test(raw)) {
        return { isAdult: false, badgeLabel: null, labelIt: 'Per tutti (G)' };
    }
    if (/^(none|unknown)$/i.test(raw)) {
        return { isAdult: false, badgeLabel: null, labelIt: 'Non indicata' };
    }
    return { isAdult: false, badgeLabel: null, labelIt: raw };
}

/**
 * Neutralizza i caratteri speciali HTML in un testo.
 * @param {string} text - Testo da neutralizzare.
 * @returns {string} Testo sicuro da inserire in HTML.
 */
function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// Pagina di errore renderizzata con la vista "error" dentro il layout
// principale: header, menu e footer restano visibili anche su 404 e 500,
// e gli stili arrivano solo dai CSS esterni del layout (Bootstrap e
// comune.css). Se anche il rendering della vista fallisse, si ripiega su
// una pagina minima autonoma con il solo CSS esterno errore.css: niente
// blocchi o attributi di stile inline in nessun caso. Le rotte /api/...
// restano in JSON e non usano questa funzione.
/**
 * Invia una pagina di errore HTML con layout e menu del sito.
 * @param {import('express').Response} res - Risposta Express.
 * @param {number} status - Codice HTTP di errore (404, 500, ...).
 * @param {string} heading - Titolo della pagina.
 * @param {string} message - Messaggio mostrato all'utente.
 * @returns {void} Nessun valore: scrive la risposta.
 */
function sendErrorPage(res, status, heading, message) {
    res.status(status).render('error', {
        title: heading,
        status: status,
        heading: heading,
        message: message
    }, (err, html) => {
        if (!err) {
            res.send(html);
            return;
        }
        // Ripiego autonomo (vista/layout non renderizzabili): stessa
        // pagina minima di prima, ma stili solo dal CSS esterno.
        res.status(status).type('html').send(`<!DOCTYPE html>
<html lang="it">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(heading)} · Anime Hub Gateway</title>
    <link rel="stylesheet" href="/css/errore.css">
</head>
<body class="pagina-errore">
    <main class="contenuto-errore">
        <h1>${escapeHtml(heading)}</h1>
        <p>${escapeHtml(message)}</p>
        <nav class="navigazione-errore">
            <a href="/">Anime</a>
            <a href="/characters">Personaggi</a>
            <a href="/people">Persone</a>
            <a href="/caseproduttrici">Case Produttrici</a>
        </nav>
    </main>
</body>
</html>`);
    });
}

module.exports = {
    formatNumberIt,
    formatDateIt,
    roleIt,
    languageIt,
    statusIt,
    typeIt,
    genderIt,
    positionIt,
    ratingInfo,
    sendErrorPage
};
