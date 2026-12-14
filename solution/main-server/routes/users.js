const express = require('express');
const router = express.Router();
const axios = require('axios');
const { formatNumberIt, formatDateIt, genderIt, sendErrorPage } = require('../utils/format-it');

/**
 * @swagger
 * /api/profiles:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Lista dei profili utente'
 *     description: 'Proxy verso il server MongoDB GET /api/profiles, che restituisce al massimo 100 profili. Nessun parametro, nessun 400 o 404: gli errori del backend MongoDB diventano 500.'
 *     responses:
 *       '200':
 *         description: 'Lista di profili'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Profilo'
 *             example:
 *               - username: utente_esempio
 *                 mean_score: 7.85
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile recuperare i dati dal backend MongoDB
 */
router.get('/api/profiles', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:3001/api/profiles');
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con il server MongoDB (Profiles):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend MongoDB" });
    }
});

/**
 * @swagger
 * /profile/{username}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda profilo utente'
 *     description: 'Renderizza il profilo con i preferiti arricchiti dai dati Spring Boot. Qualsiasi errore, profilo inesistente o backend irraggiungibile, diventa la stessa pagina 404: questa rotta non restituisce mai 400 o 500.'
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: 'Nome utente del profilo'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *     responses:
 *       '200':
 *         description: 'Pagina HTML del profilo'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '404':
 *         description: 'Pagina HTML profilo non trovato, per qualsiasi errore'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/profile/:username', async (req, res) => {
    try {
        const username = req.params.username;
        const response = await axios.get(`http://127.0.0.1:3001/api/users/${username}`);
        const userData = response.data;

        /**
         * Arricchisce una lista di preferiti con titolo e immagine,
         * provando in ordine gli endpoint Spring Boot indicati.
         * @param {Array<{id: number}>} list - Preferiti con solo id.
         * @param {string[]} endpoints - Segmenti API da provare, in ordine.
         * @returns {Promise<Array<{id: number, title: string, image: string|null}>>} Preferiti arricchiti; titolo segnaposto se nessun endpoint risponde.
         */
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