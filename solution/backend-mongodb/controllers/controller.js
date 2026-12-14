const Profile = require('../models/Profile');
const Fav = require('../models/Fav');
const Rating = require('../models/Rating');

/**
 * Restituisce al massimo i primi 100 profili.
 * Risponde 200 con la lista oppure 500 in caso di errore del database.
 * @param {import('express').Request} req - Richiesta Express, senza parametri.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getProfiles = async (req, res) => {
    try {
        const profiles = await Profile.find().limit(100);
        res.json(profiles);
    } catch (error) {
        console.error("Errore nel recupero dei profili:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};

/**
 * Restituisce al massimo 5 recensioni formattate per un anime.
 * Un id non numerico o senza recensioni da 200 con lista vuota.
 * @param {import('express').Request} req - Richiesta con parametro id nel percorso.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getRatingsByAnimeId = async (req, res) => {
    try {
        const idDaCercare = Number(req.params.id);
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
 * Restituisce profilo e preferiti suddivisi per categoria di un utente.
 * Risponde 404 se l'utente non esiste, 500 in caso di errore del database.
 * @param {import('express').Request} req - Richiesta con parametro username nel percorso.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {Promise<void>} Nessun valore: scrive la risposta.
 */
exports.getUserProfile = async (req, res) => {
    try {
        const username = req.params.username;
        const profileData = await Profile.findOne({ username: username }).lean();

        if (!profileData) return res.status(404).json({ error: "Utente non trovato" });

        const favsData = await Fav.find({ username: username }).limit(50).lean();
        const categorizedFavorites = { anime: [], characters: [], people: [], companies: [] };

        favsData.forEach(f => {
            if (f.fav_type === 'anime') categorizedFavorites.anime.push({ id: f.id });
            else if (f.fav_type === 'character') categorizedFavorites.characters.push({ id: f.id });
            else if (f.fav_type === 'people') categorizedFavorites.people.push({ id: f.id });
            else if (f.fav_type === 'company') categorizedFavorites.companies.push({ id: f.id });
        });

        res.json({
            profile: {
                username: profileData.username,
                joined: profileData.joined || null,
                location: profileData.location || null,
                gender: profileData.gender || null,
                birthday: profileData.birthday || null,
                days_watched: profileData.days_watched || profileData.watching || 0,
                mean_score: profileData.mean_score || profileData.score || 0
            },
            favorites: categorizedFavorites,
            statistics: []
        });
    } catch (error) {
        console.error("Errore nel recupero dell'utente:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
};