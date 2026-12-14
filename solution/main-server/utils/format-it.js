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

function translate(map, value) {
    if (value === null || value === undefined || value === '') return value;
    return map[String(value).trim()] || map[String(value).trim().toLowerCase()] || value;
}

const ROLE_IT = { main: 'Protagonista', supporting: 'Secondario' };
const roleIt = (value) => translate(ROLE_IT, value);

const LANGUAGE_IT = {
    japanese: 'Giapponese', italian: 'Italiano', english: 'Inglese',
    spanish: 'Spagnolo', french: 'Francese', german: 'Tedesco',
    portuguese: 'Portoghese', korean: 'Coreano', chinese: 'Cinese',
    mandarin: 'Mandarino', cantonese: 'Cantonese', russian: 'Russo',
    arabic: 'Arabo', hindi: 'Hindi', dutch: 'Olandese', polish: 'Polacco',
    turkish: 'Turco', thai: 'Thailandese', indonesian: 'Indonesiano',
    tagalog: 'Tagalog', hebrew: 'Ebraico', hungarian: 'Ungherese'
};
const languageIt = (value) => translate(LANGUAGE_IT, value);

const STATUS_IT = {
    'finished airing': 'Conclusa',
    'currently airing': 'In corso',
    'not yet aired': 'Non ancora uscito'
};
const statusIt = (value) => translate(STATUS_IT, value);

const TYPE_IT = {
    tv: 'Serie TV', movie: 'Film', ova: 'OVA', ona: 'ONA',
    special: 'Speciale', music: 'Video musicale', cm: 'Spot', pv: 'Video promozionale'
};
const typeIt = (value) => translate(TYPE_IT, value);

const GENDER_IT = {
    male: 'Maschile', female: 'Femminile', 'non-binary': 'Non binario', other: 'Altro'
};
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
const positionIt = (value) => translate(POSITION_IT, value);

// Classificazione per eta' del dataset (formato MyAnimeList, es.
// "R - 17+ (violence & profanity)", "Rx - Hentai", "PG-13 - Teens 13 or older").
// "Per adulti" = R, R+ e Rx. Se il dato manca o e' sconosciuto non si
// inventa nessuna classificazione.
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

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// Pagina di errore minima ma completa: titolo della scheda del browser,
// intestazione e link alle sezioni. Le rotte /api/... restano in JSON.
function sendErrorPage(res, status, heading, message) {
    res.status(status).type('html').send(`<!DOCTYPE html>
<html lang="it">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(heading)} · Anime Hub Gateway</title>
    <style>
        body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; margin: 0; background: #f8f9fa; color: #212529; }
        main { max-width: 40rem; margin: 4rem auto; padding: 0 1rem; text-align: center; }
        nav a { margin: 0 .5rem; color: #0d6efd; }
    </style>
</head>
<body>
    <main>
        <h1>${escapeHtml(heading)}</h1>
        <p>${escapeHtml(message)}</p>
        <nav>
            <a href="/">Anime</a>
            <a href="/characters">Personaggi</a>
            <a href="/people">Persone</a>
            <a href="/caseproduttrici">Case Produttrici</a>
        </nav>
    </main>
</body>
</html>`);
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
