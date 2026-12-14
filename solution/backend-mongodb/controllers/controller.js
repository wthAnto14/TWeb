const Fav = require('../models/Fav');
const Rating = require('../models/Rating');
const Recommendation = require('../models/Recommendation');
const Stats = require('../models/Stats');

/**
 * Restituisce al massimo 5 recensioni formattate per un anime.
 * Un id non numerico o non positivo da 400; un id senza recensioni
 * da 200 con lista vuota.
 * @param {import('express').Request} req - Richiesta con parametro id nel percorso.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getRatingsByAnimeId = async (req, res) => {
    try {
        const idDaCercare = Number(req.params.id);
        if (!Number.isInteger(idDaCercare) || idDaCercare < 1) {
            return res.status(400).json({ error: "Parametro id non valido: intero positivo." });
        }
        const ratingsDB = await Rating.find({
            $or: [
                { anime_id: idDaCercare },
                { anime_uid: idDaCercare },
                { anime_mal_id: idDaCercare }
            ]
        }).limit(5);

        const ratingsFormattati = ratingsDB.map(r => ({
            username: r.username || r.profile || r.user_id || 'Utente_Sconosciuto',
            rating: r.rating || r.score || 0,
            reviewText: r.reviewText || r.text || r.comment || "Recensione rilasciata senza un commento testuale."
        }));

        res.json(ratingsFormattati);
    } catch (error) {
        console.error("Errore nel recupero delle recensioni:", error);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce i dati dinamici di un utente: preferiti suddivisi per
 * categoria, statistiche dalla collezione stats e recensioni dalla
 * collezione ratings, con il flag exists che dice se lo username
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
        // Nelle recensioni lo username puo' stare in username o in
        // profile (grafie del dataset); se il nome cliccato e' numerico
        // puo' essere lo user_id mostrato al posto del nome.
        const ratingQuery = { $or: [{ username: username }, { profile: username }] };
        if (/^\d+$/.test(username)) {
            ratingQuery.$or.push({ user_id: Number(username) });
        }
        const [favsData, statistics, ratingsData] = await Promise.all([
            Fav.find({ username: username }).limit(50).lean(),
            Stats.find({ username: username }).limit(50).lean(),
            Rating.find(ratingQuery).limit(12).lean()
        ]);
        const categorizedFavorites = { anime: [], characters: [], people: [], companies: [] };

        favsData.forEach(f => {
            if (f.fav_type === 'anime') categorizedFavorites.anime.push({ id: f.id });
            else if (f.fav_type === 'character') categorizedFavorites.characters.push({ id: f.id });
            else if (f.fav_type === 'people') categorizedFavorites.people.push({ id: f.id });
            else if (f.fav_type === 'company') categorizedFavorites.companies.push({ id: f.id });
        });

        const ratings = ratingsData.map(r => ({
            anime_id: r.anime_id || r.anime_uid || r.anime_mal_id || null,
            rating: r.rating !== undefined && r.rating !== null ? r.rating : (r.score !== undefined ? r.score : null),
            reviewText: r.reviewText || r.text || r.comment || null
        }));

        res.json({
            username: username,
            exists: favsData.length > 0 || statistics.length > 0 || ratings.length > 0,
            favorites: categorizedFavorites,
            statistics: statistics,
            ratings: ratings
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
