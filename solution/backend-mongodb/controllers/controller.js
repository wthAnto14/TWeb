const mongoose = require('mongoose');
const Fav = require('../models/Fav');
const UserAnimeListEntry = require('../models/UserAnimeListEntry');
const AnimeRecommendation = require('../models/AnimeRecommendation');
const AnimeStats = require('../models/AnimeStats');

const FAVORITE_CATEGORIES = {
    anime: 'anime',
    character: 'characters',
    people: 'people',
    company: 'companies'
};
const FAVORITE_TYPES_BY_KEY = Object.fromEntries(
    Object.entries(FAVORITE_CATEGORIES).map(([type, key]) => [key, type])
);
const FAVORITE_PAGE_SIZE = 12;

/**
 * Valida limit e cursore afterId per le liste personali.
 * La paginazione a cursore (keyset) usa l'ultimo ObjectId restituito:
 * nessun accumulo di id esclusi e nessun limite artificiale sul totale.
 * @param {import('express').Request} req Richiesta Express.
 * @param {import('express').Response} res Risposta Express.
 * @returns {{limit:number, afterId:import('mongoose').Types.ObjectId|null}|null} Parametri validi o null dopo 400.
 */
function paginationParameters(req, res, defaultLimit = 5) {
    const limit = req.query.limit === undefined ? defaultLimit : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        res.status(400).json({ error: 'Parametro limit non valido: intero tra 1 e 20.' });
        return null;
    }
    if (req.query.exclude !== undefined) {
        res.status(400).json({ error: 'Parametro exclude non piu supportato: usare afterId con l ultimo id restituito.' });
        return null;
    }
    let afterId = null;
    if (req.query.afterId !== undefined && req.query.afterId !== '') {
        if (!/^[a-f\d]{24}$/i.test(String(req.query.afterId))) {
            res.status(400).json({ error: 'Parametro afterId non valido: ObjectId esadecimale di 24 caratteri.' });
            return null;
        }
        afterId = new mongoose.Types.ObjectId(String(req.query.afterId));
    }
    return { limit, afterId };
}

/**
 * Riepiloga voci di lista distinguendo voci totali e voti assegnati.
 * Score 0 significa voto non assegnato: non entra in totale voti o media.
 * @param {object} match Filtro MongoDB.
 * @returns {Promise<object>} Totali, media e conteggi per stato.
 */
async function listSummary(match) {
    const [summary, statuses] = await Promise.all([
        UserAnimeListEntry.aggregate([
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalEntries: { $sum: 1 },
                    ratedEntries: { $sum: { $cond: [{ $gt: ['$score', 0] }, 1, 0] } },
                    averageScore: {
                        $avg: { $cond: [{ $gt: ['$score', 0] }, '$score', null] }
                    }
                }
            }
        ]).then(rows => rows[0] || null),
        UserAnimeListEntry.aggregate([
            { $match: match },
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ])
    ]);
    const statusCounts = {};
    statuses.forEach(row => {
        if (row._id) statusCounts[row._id] = row.count;
    });
    return {
        totalEntries: summary ? summary.totalEntries : 0,
        ratedEntries: summary ? summary.ratedEntries : 0,
        averageScore: summary ? summary.averageScore : null,
        statusCounts
    };
}

/**
 * Converte un documento Ratings nella forma API, con score 0 come null.
 * @param {object} entry Documento della collezione ratings.
 * @returns {object} Voce di lista personale.
 */
function mapListEntry(entry) {
    return {
        id: String(entry._id),
        username: entry.username,
        anime_id: entry.anime_id,
        status: entry.status || null,
        score: entry.score > 0 ? entry.score : null,
        is_rewatching: entry.is_rewatching === true,
        num_watched_episodes: entry.num_watched_episodes || 0
    };
}

/**
 * Recupera una pagina di voci in ordine stabile per _id crescente.
 * Legge limit+1 documenti per dichiarare hasMore senza conteggi extra.
 * @param {object} match Filtro MongoDB.
 * @param {number} limit Numero massimo da restituire.
 * @param {import('mongoose').Types.ObjectId|null} afterId Cursore esclusivo.
 * @returns {Promise<{entries:object[], nextCursor:string|null, hasMore:boolean}>} Pagina e cursore.
 */
async function listEntries(match, limit, afterId) {
    const filter = { ...match };
    if (afterId) filter._id = { $gt: afterId };
    const rows = await UserAnimeListEntry.find(filter).sort({ _id: 1 }).limit(limit + 1).lean();
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    return {
        entries: page.map(mapListEntry),
        nextCursor: page.length > 0 ? String(page[page.length - 1]._id) : null,
        hasMore
    };
}

/**
 * Restituisce utenti che hanno un anime in lista, in ordine stabile, e il
 * riepilogo dei voti assegnati. Nessuna recensione testuale è presente
 * in Ratings.csv.
 * @param {import('express').Request} req Richiesta con id anime.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getAnimeListEntries = async (req, res) => {
    try {
        const animeId = Number(req.params.id);
        if (!Number.isInteger(animeId) || animeId < 1) {
            return res.status(400).json({ error: 'Parametro id non valido: intero positivo.' });
        }
        const parameters = paginationParameters(req, res);
        if (!parameters) return;
        const match = { anime_id: animeId };
        const [summary, page] = await Promise.all([
            listSummary(match),
            listEntries(match, parameters.limit, parameters.afterId)
        ]);
        res.json({ ...page, ...summary });
    } catch (error) {
        console.error('Errore nel recupero della lista anime:', error);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

/**
 * Restituisce la lista personale di un utente in ordine stabile e il
 * riepilogo dei voti assegnati.
 * @param {import('express').Request} req Richiesta con username.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getUserListEntries = async (req, res) => {
    try {
        const parameters = paginationParameters(req, res);
        if (!parameters) return;
        const match = { username: req.params.username };
        const [summary, page] = await Promise.all([
            listSummary(match),
            listEntries(match, parameters.limit, parameters.afterId)
        ]);
        res.json({ ...page, ...summary });
    } catch (error) {
        console.error('Errore nel recupero della lista utente:', error);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

/**
 * Recupera una pagina di preferiti in ordine stabile per _id crescente.
 * La paginazione a cursore consente di raggiungere tutti gli elementi
 * senza duplicati e senza un limite complessivo per categoria.
 * @param {string} username Nome utente.
 * @param {string} type Tipo preferito memorizzato.
 * @param {number} limit Numero massimo da restituire.
 * @param {import('mongoose').Types.ObjectId|null} afterId Cursore esclusivo.
 * @returns {Promise<object>} Elementi, cursore e presenza di altre pagine.
 */
async function favoritePage(username, type, limit, afterId) {
    const filter = { username, fav_type: type };
    if (afterId) filter._id = { $gt: afterId };
    const rows = await Fav.find(filter).sort({ _id: 1 }).limit(limit + 1).lean();
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    return {
        items: page.map(item => ({ entryId: String(item._id), id: item.id })),
        nextCursor: page.length > 0 ? String(page[page.length - 1]._id) : null,
        hasMore
    };
}

/**
 * Restituisce una pagina di preferiti di una categoria.
 * @param {import('express').Request} req Richiesta con username e categoria.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getUserFavorites = async (req, res) => {
    try {
        const category = String(req.query.category || '');
        const type = FAVORITE_TYPES_BY_KEY[category];
        if (!type) {
            return res.status(400).json({
                error: 'Parametro category non valido: anime, characters, people o companies.'
            });
        }
        const parameters = paginationParameters(req, res, FAVORITE_PAGE_SIZE);
        if (!parameters) return;
        const page = await favoritePage(
            req.params.username, type, parameters.limit, parameters.afterId
        );
        res.json({ category, ...page });
    } catch (error) {
        console.error('Errore nel recupero dei preferiti:', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

/**
 * Restituisce preferiti con totali per categoria e riepilogo lista.
 * Ogni categoria contiene la prima pagina e il cursore per continuare;
 * categorie sconosciute non vengono scartate in silenzio.
 * @param {import('express').Request} req Richiesta con username.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getUserProfile = async (req, res) => {
    try {
        const username = req.params.username;
        const categoryQueries = Object.entries(FAVORITE_CATEGORIES).map(async ([type, key]) => {
            const [page, total] = await Promise.all([
                favoritePage(username, type, FAVORITE_PAGE_SIZE, null),
                Fav.countDocuments({ username, fav_type: type })
            ]);
            return [key, { ...page, total }];
        });
        const [categoryResults, unknownTypes, hasFavorite, summary, page] = await Promise.all([
            Promise.all(categoryQueries),
            Fav.distinct('fav_type', { username }),
            Fav.exists({ username }),
            listSummary({ username }),
            listEntries({ username }, 5, null)
        ]);
        const favorites = {};
        const favoriteTotals = {};
        const favoritePagination = {};
        categoryResults.forEach(([key, value]) => {
            favorites[key] = value.items;
            favoriteTotals[key] = value.total;
            favoritePagination[key] = {
                nextCursor: value.nextCursor,
                hasMore: value.hasMore,
                shown: value.items.length
            };
        });
        const unknownFavoriteTypes = unknownTypes.filter(type => !FAVORITE_CATEGORIES[type]);
        res.json({
            username,
            // Qualsiasi preferito, anche di categoria sconosciuta, prova l'esistenza.
            exists: Boolean(hasFavorite) || summary.totalEntries > 0,
            favorites,
            favoriteTotals,
            favoritePagination,
            unknownFavoriteTypes,
            listEntries: page.entries,
            listNextCursor: page.nextCursor,
            listHasMore: page.hasMore,
            listSummary: summary
        });
    } catch (error) {
        console.error('Errore nel recupero dell\'utente:', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

/**
 * Restituisce gli anime raccomandati a partire da un anime.
 * @param {import('express').Request} req Richiesta con malId e limit.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getAnimeRecommendations = async (req, res) => {
    try {
        const malId = Number(req.params.malId);
        const limit = req.query.limit === undefined ? 12 : Number(req.query.limit);
        if (!Number.isInteger(malId) || malId < 1) {
            return res.status(400).json({ error: 'Parametro malId non valido: intero positivo.' });
        }
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
            return res.status(400).json({ error: 'Parametro limit non valido: intero tra 1 e 100.' });
        }
        const rows = await AnimeRecommendation.find({ mal_id: malId })
            .sort({ recommendation_mal_id: 1 })
            .limit(limit)
            .lean();
        res.json({
            mal_id: malId,
            recommendations: rows.map(row => ({
                mal_id: row.mal_id,
                recommendation_mal_id: row.recommendation_mal_id
            }))
        });
    } catch (error) {
        console.error('Errore nel recupero delle raccomandazioni:', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

/**
 * Restituisce le statistiche aggregate di un anime.
 * @param {import('express').Request} req Richiesta con malId.
 * @param {import('express').Response} res Risposta Express.
 * @returns {Promise<void>} Scrive la risposta.
 */
exports.getAnimeStats = async (req, res) => {
    try {
        const malId = Number(req.params.malId);
        if (!Number.isInteger(malId) || malId < 1) {
            return res.status(400).json({ error: 'Parametro malId non valido: intero positivo.' });
        }
        const stats = await AnimeStats.findOne({ mal_id: malId }).lean();
        if (!stats) {
            return res.status(404).json({ error: 'Statistiche aggregate non trovate per questo anime' });
        }
        const scoreDistribution = [];
        for (let score = 1; score <= 10; score += 1) {
            scoreDistribution.push({
                score,
                votes: stats[`score_${score}_votes`] || 0,
                percentage: stats[`score_${score}_percentage`] || 0
            });
        }
        res.json({
            mal_id: stats.mal_id,
            watching: stats.watching || 0,
            completed: stats.completed || 0,
            on_hold: stats.on_hold || 0,
            dropped: stats.dropped || 0,
            plan_to_watch: stats.plan_to_watch || 0,
            total: stats.total || 0,
            scoreDistribution
        });
    } catch (error) {
        console.error('Errore nel recupero delle statistiche aggregate:', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
};

module.exports._test = { paginationParameters, listEntries, favoritePage };
