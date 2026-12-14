const express = require('express');
const router = express.Router();
const axios = require('axios');
const { formatNumberIt, formatDateIt, genderIt, sendErrorPage } = require('../utils/format-it');

// Rotta API: Recupera i profili
router.get('/api/profiles', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:3001/api/profiles');
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con il server MongoDB (Profiles):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend MongoDB" });
    }
});

// Rotta Frontend: Scheda Profilo Utente
router.get('/profile/:username', async (req, res) => {
    try {
        const username = req.params.username;
        const response = await axios.get(`http://127.0.0.1:3001/api/users/${username}`);
        const userData = response.data;

        const enrichFavorites = async (list, endpoints) => {
            return await Promise.all((list || []).map(async (item) => {
                for (const endpoint of endpoints) {
                    try {
                        const res = await axios.get(`http://127.0.0.1:8080/api/${endpoint}/${item.id}`);
                        const data = res.data;
                        const name = data.name || data.characterName || data.personName || data.full_name || data.title || data.mainTitle;
                        const image = data.imageUrl || data.image || data.image_url || null;

                        if (name) {
                            return { id: item.id, title: name, image: image };
                        }
                    } catch (err) {}
                }
                return { id: item.id, title: `Dato Mancante (ID: ${item.id})`, image: null };
            }));
        };

        const enrichedAnime = await enrichFavorites(userData.favorites.anime, ['anime']);
        const enrichedCharacters = await enrichFavorites(userData.favorites.characters, ['characters', 'character', 'personaggi']);
        const enrichedPeople = await enrichFavorites(userData.favorites.people, ['people', 'person', 'persons', 'persone']);
        const enrichedCompanies = await enrichFavorites(userData.favorites.companies, ['companies', 'company']);

        const profile = userData.profile || {};
        res.render('profile', {
            title: `Profilo di ${username}`,
            profile: {
                ...profile,
                joinedLabel: formatDateIt(profile.joined),
                birthdayLabel: formatDateIt(profile.birthday),
                genderLabel: genderIt(profile.gender),
                daysWatchedLabel: formatNumberIt(profile.days_watched, { maximumFractionDigits: 1 }),
                meanScoreLabel: formatNumberIt(profile.mean_score, { minimumFractionDigits: 1, maximumFractionDigits: 2 })
            },
            favorites: { anime: enrichedAnime, characters: enrichedCharacters, people: enrichedPeople, companies: enrichedCompanies }
        });
    } catch (error) {
        console.error("Errore nel caricamento del profilo:", error.message);
        sendErrorPage(res, 404, 'Profilo non trovato', 'Il profilo richiesto non esiste nel dataset.');
    }
});

module.exports = router;