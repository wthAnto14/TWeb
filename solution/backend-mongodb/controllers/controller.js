const mongoose = require('mongoose');
const Fav = require('../models/Fav');
const Rating = require('../models/Rating');
const Recommendation = require('../models/Recommendation');
const Stats = require('../models/Stats');

// Testi segnaposto che nel dataset possono occupare il campo commento
// senza essere un commento vero: valgono come "solo voto".
const TESTI_SEGNAPOSTO = [
    "Nessun commento lasciato dall'utente.",
    'Recensione rilasciata senza un commento testuale.'
];

/**
 * Espressione di aggregazione con il testo del commento ripulito:
 * primo campo stringa tra reviewText, text e comment, senza spazi ai
 * bordi. Campi assenti o non stringa danno stringa vuota.
 * @returns {object} Espressione MongoDB che produce una stringa.
 */
function testoCommentoExpr() {
    return {
        $trim: {
            input: {
                $cond: [
                    { $eq: [{ $type: '$reviewText' }, 'string'] }, '$reviewText',
                    {
                        $cond: [
                            { $eq: [{ $type: '$text' }, 'string'] }, '$text',
                            { $cond: [{ $eq: [{ $type: '$comment' }, 'string'] }, '$comment', ''] }
                        ]
                    }
                ]
            }
        }
    };
}

/**
 * Espressione di aggregazione vera solo se il documento ha un commento
 * testuale vero: non vuoto e diverso dai testi segnaposto. Chi lascia
 * solo il voto (stelle) non entra nell'elenco dei commenti, ma resta
 * conteggiato in totale valutazioni e media.
 * @returns {object} Espressione MongoDB booleana.
 */
function haCommentoExpr() {
    const testo = testoCommentoExpr();
    return {
        $and: [
            { $gt: [{ $strLenCP: testo }, 0] },
            { $not: [{ $in: [testo, TESTI_SEGNAPOSTO] }] }
        ]
    };
}

/**
 * Testo del commento di un documento gia' caricato, con la stessa
 * regola dell'aggregazione: primo campo stringa non vuoto tra
 * reviewText, text e comment, segnaposto esclusi.
 * @param {object} r - Documento Rating.
 * @returns {string|null} Testo ripulito, o null se senza commento.
 */
function testoCommento(r) {
    for (const campo of ['reviewText', 'text', 'comment']) {
        if (typeof r[campo] === 'string') {
            const testo = r[campo].trim();
            if (testo !== '' && !TESTI_SEGNAPOSTO.includes(testo)) return testo;
        }
    }
    return null;
}

/**
 * Valida limit ed exclude delle rotte recensioni: limit intero 1-20
 * (predefinito 5), exclude lista di id gia' mostrati separati da
 * virgola, al massimo 1000, cosi' "Mostra altri" non ripete le
 * recensioni del campione iniziale. Parametri non validi danno 400.
 * @param {import('express').Request} req - Richiesta con query limit ed exclude opzionali.
 * @param {import('express').Response} res - Risposta Express per il 400.
 * @returns {{limit: number, excludeIds: import('mongoose').Types.ObjectId[]}|null} Parametri validi, o null dopo aver risposto 400.
 */
function parametriRecensioni(req, res) {
    const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        res.status(400).json({ error: "Parametro limit non valido: intero tra 1 e 20." });
        return null;
    }
    const excludeIds = [];
    if (req.query.exclude !== undefined && req.query.exclude !== '') {
        const parti = String(req.query.exclude).split(',').map(parte => parte.trim()).filter(Boolean);
        if (parti.length > 1000 || parti.some(parte => !/^[a-f\d]{24}$/i.test(parte))) {
            res.status(400).json({ error: "Parametro exclude non valido: id separati da virgola, al massimo 1000." });
            return null;
        }
        parti.forEach(parte => excludeIds.push(new mongoose.Types.ObjectId(parte)));
    }
    return { limit: limit, excludeIds: excludeIds };
}

/**
 * Totali e media delle valutazioni che soddisfano il filtro: totale
 * valutazioni (solo voto incluso), totale con commento e media su
 * tutte le valutazioni numeriche, commento o no.
 * @param {object} match - Filtro MongoDB su anime o utente.
 * @returns {Promise<{totalRatings: number, totalComments: number, averageRating: number|null}>} Totali e media, zeri e null se nessuna valutazione.
 */
async function riepilogoValutazioni(match) {
    const [riepilogo] = await Rating.aggregate([
        { $match: match },
        {
            $group: {
                _id: null,
                totalRatings: { $sum: 1 },
                totalComments: { $sum: { $cond: [haCommentoExpr(), 1, 0] } },
                averageRating: {
                    $avg: {
                        $cond: [
                            { $isNumber: '$rating' }, '$rating',
                            { $cond: [{ $isNumber: '$score' }, '$score', null] }
                        ]
                    }
                }
            }
        }
    ]);
    if (!riepilogo) return { totalRatings: 0, totalComments: 0, averageRating: null };
    return {
        totalRatings: riepilogo.totalRatings,
        totalComments: riepilogo.totalComments,
        averageRating: riepilogo.averageRating
    };
}

/**
 * Recensioni con commento per il filtro indicato, escludendo quelle
 * senza commento e gli id gia' mostrati. A campione casuale per la
 * scheda anime, in ordine stabile per il profilo.
 * @param {object} match - Filtro MongoDB su anime o utente.
 * @param {number} limit - Numero massimo di recensioni.
 * @param {import('mongoose').Types.ObjectId[]} excludeIds - Id gia' mostrati da escludere.
 * @param {boolean} aCampione - True per estrazione casuale, false per ordine stabile.
 * @returns {Promise<object[]>} Documenti Rating con commento.
 */
async function recensioniConCommento(match, limit, excludeIds, aCampione) {
    const filtro = { ...match, $expr: haCommentoExpr() };
    if (excludeIds.length > 0) filtro._id = { $nin: excludeIds };
    const pipeline = [{ $match: filtro }];
    if (aCampione) pipeline.push({ $sample: { size: limit } });
    else pipeline.push({ $sort: { _id: 1 } }, { $limit: limit });
    return Rating.aggregate(pipeline);
}

/**
 * Filtro delle recensioni di un utente: lo username puo' stare in
 * username o in profile (grafie del dataset); se il nome cliccato e'
 * numerico puo' essere lo user_id mostrato al posto del nome.
 * @param {string} username - Nome utente richiesto.
 * @returns {object} Filtro MongoDB.
 */
function filtroRecensioniUtente(username) {
    const query = { $or: [{ username: username }, { profile: username }] };
    if (/^\d+$/.test(username)) {
        query.$or.push({ user_id: Number(username) });
    }
    return query;
}

/**
 * Restituisce le recensioni con commento di un anime a campione
 * (predefinito 5), con totale valutazioni, totale commenti e media
 * calcolata su tutte le valutazioni, anche quelle senza commento:
 * chi lascia solo il voto conta nella media ma non compare
 * nell'elenco. Con exclude si chiedono le successive senza ripetere
 * quelle gia' mostrate ("Mostra altri"). Un id non numerico o non
 * positivo da 400; un id senza valutazioni da 200 con totali a zero.
 * @param {import('express').Request} req - Richiesta con parametro id e query limit/exclude opzionali.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getRatingsByAnimeId = async (req, res) => {
    try {
        const idDaCercare = Number(req.params.id);
        if (!Number.isInteger(idDaCercare) || idDaCercare < 1) {
            return res.status(400).json({ error: "Parametro id non valido: intero positivo." });
        }
        const parametri = parametriRecensioni(req, res);
        if (!parametri) return;
        const match = {
            $or: [
                { anime_id: idDaCercare },
                { anime_uid: idDaCercare },
                { anime_mal_id: idDaCercare }
            ]
        };
        const [riepilogo, ratingsDB] = await Promise.all([
            riepilogoValutazioni(match),
            recensioniConCommento(match, parametri.limit, parametri.excludeIds, true)
        ]);
        const reviews = ratingsDB.map(r => ({
            id: String(r._id),
            username: r.username || r.profile || r.user_id || 'Utente_Sconosciuto',
            rating: r.rating !== undefined && r.rating !== null ? r.rating : (r.score !== undefined && r.score !== null ? r.score : 0),
            reviewText: testoCommento(r)
        }));
        res.json({
            reviews: reviews,
            totalRatings: riepilogo.totalRatings,
            totalComments: riepilogo.totalComments,
            averageRating: riepilogo.averageRating
        });
    } catch (error) {
        console.error("Errore nel recupero delle recensioni:", error);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce le recensioni con commento di un utente in ordine
 * stabile (predefinito 5), con totale valutazioni, totale commenti e
 * media su tutte le valutazioni: quelle senza commento contano nei
 * totali e nella media ma non nell'elenco. Con exclude si chiedono
 * le successive senza ripetere quelle gia' mostrate ("Mostra
 * altri" del profilo). Utente senza valutazioni: 200 con totali a
 * zero, nessun 404.
 * @param {import('express').Request} req - Richiesta con parametro username e query limit/exclude opzionali.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getRatingsByUsername = async (req, res) => {
    try {
        const parametri = parametriRecensioni(req, res);
        if (!parametri) return;
        const match = filtroRecensioniUtente(req.params.username);
        const [riepilogo, ratingsDB] = await Promise.all([
            riepilogoValutazioni(match),
            recensioniConCommento(match, parametri.limit, parametri.excludeIds, false)
        ]);
        const reviews = ratingsDB.map(r => ({
            id: String(r._id),
            anime_id: r.anime_id || r.anime_uid || r.anime_mal_id || null,
            rating: r.rating !== undefined && r.rating !== null ? r.rating : (r.score !== undefined ? r.score : null),
            reviewText: testoCommento(r)
        }));
        res.json({
            reviews: reviews,
            totalRatings: riepilogo.totalRatings,
            totalComments: riepilogo.totalComments,
            averageRating: riepilogo.averageRating
        });
    } catch (error) {
        console.error("Errore nel recupero delle recensioni utente:", error);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce i dati dinamici di un utente: preferiti suddivisi per
 * categoria, statistiche dalla collezione stats, prime recensioni con
 * commento e totali delle valutazioni dalla collezione ratings, con
 * il flag exists che dice se lo username
 * compare in almeno una sorgente dinamica. Il profilo statico sta in
 * PostgreSQL (Profiles.csv) e viene aggregato dal Main Server: un
 * utente presente solo in Ratings (nome cliccato da una recensione)
 * deve comunque aprire la scheda, quindi le recensioni contano come
 * esistenza al pari di preferiti e statistiche.
 * @param {import('express').Request} req - Richiesta con parametro username nel percorso.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getUserProfile = async (req, res) => {
    try {
        const username = req.params.username;
        const ratingQuery = filtroRecensioniUtente(username);
        // Prime 5 recensioni con commento per la scheda, piu' i totali:
        // quelle senza commento non si mostrano ma contano in totale
        // valutazioni, media ed esistenza dell'utente.
        const [favsData, statistics, ratingsData, riepilogo] = await Promise.all([
            Fav.find({ username: username }).limit(50).lean(),
            Stats.find({ username: username }).limit(50).lean(),
            recensioniConCommento(ratingQuery, 5, [], false),
            riepilogoValutazioni(ratingQuery)
        ]);
        const categorizedFavorites = { anime: [], characters: [], people: [], companies: [] };

        favsData.forEach(f => {
            if (f.fav_type === 'anime') categorizedFavorites.anime.push({ id: f.id });
            else if (f.fav_type === 'character') categorizedFavorites.characters.push({ id: f.id });
            else if (f.fav_type === 'people') categorizedFavorites.people.push({ id: f.id });
            else if (f.fav_type === 'company') categorizedFavorites.companies.push({ id: f.id });
        });

        const ratings = ratingsData.map(r => ({
            id: String(r._id),
            anime_id: r.anime_id || r.anime_uid || r.anime_mal_id || null,
            rating: r.rating !== undefined && r.rating !== null ? r.rating : (r.score !== undefined ? r.score : null),
            reviewText: testoCommento(r)
        }));

        res.json({
            username: username,
            exists: favsData.length > 0 || statistics.length > 0 || riepilogo.totalRatings > 0,
            favorites: categorizedFavorites,
            statistics: statistics,
            ratings: ratings,
            ratingsSummary: riepilogo
        });
    } catch (error) {
        console.error("Errore nel recupero dell'utente:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce le raccomandazioni, filtrate opzionalmente per utente
 * e/o anime. Parametri non validi danno 400; senza filtri restituisce
 * al massimo le prime 50 raccomandazioni.
 * @param {import('express').Request} req - Richiesta con query username, anime_id e limit opzionali.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getRecommendations = async (req, res) => {
    try {
        const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ error: "Parametro limit non valido: intero tra 1 e 100." });
        }

        const query = {};
        if (req.query.username !== undefined) {
            if (typeof req.query.username !== 'string' || req.query.username.trim() === '') {
                return res.status(400).json({ error: "Parametro username non valido: stringa non vuota." });
            }
            query.username = req.query.username.trim();
        }
        if (req.query.anime_id !== undefined) {
            const animeId = Number(req.query.anime_id);
            if (!Number.isInteger(animeId) || animeId < 1) {
                return res.status(400).json({ error: "Parametro anime_id non valido: intero positivo." });
            }
            query.$or = [
                { anime_id: animeId },
                { recommended_anime_id: animeId },
                { mal_id: animeId }
            ];
        }

        const recommendations = await Recommendation.find(query).limit(limit).lean();
        res.json(recommendations);
    } catch (error) {
        console.error("Errore nel recupero delle raccomandazioni:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce le statistiche di un utente dalla collezione stats.
 * Risponde 404 se non ci sono statistiche per quell'utente.
 * @param {import('express').Request} req - Richiesta con parametro username nel percorso.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getStatsByUsername = async (req, res) => {
    try {
        const username = req.params.username;
        const statistics = await Stats.find({ username: username }).limit(50).lean();
        if (statistics.length === 0) {
            return res.status(404).json({ error: "Statistiche non trovate per questo utente" });
        }
        res.json(statistics);
    } catch (error) {
        console.error("Errore nel recupero delle statistiche:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};
