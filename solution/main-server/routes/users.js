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
 *     description: 'Proxy verso il server Spring Boot GET /api/profiles: Profiles.csv e un dataset statico e sta in PostgreSQL. Restituisce al massimo 100 profili. Nessun parametro, nessun 400 o 404: gli errori del backend diventano 500.'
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
 *         description: 'Backend Spring Boot irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile recuperare i dati dal backend Spring Boot
 */
router.get('/api/profiles', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:8080/api/profiles');
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con il server Spring Boot (Profiles):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend Spring Boot" });
    }
});

/**
 * @swagger
 * /api/recommendations:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Raccomandazioni, filtrate per utente e/o anime'
 *     description: 'Proxy verso il server MongoDB GET /api/recommendations, inoltrando username, anime_id e limit. Un 400 del backend MongoDB per parametri non validi viene restituito cosi com''e; gli altri errori diventano 500.'
 *     parameters:
 *       - in: query
 *         name: username
 *         required: false
 *         description: 'Nome utente a cui appartengono le raccomandazioni'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *       - in: query
 *         name: anime_id
 *         required: false
 *         description: 'ID anime a cui si riferiscono le raccomandazioni'
 *         schema:
 *           type: integer
 *           minimum: 1
 *         example: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: 'Numero massimo di raccomandazioni, da 1 a 100'
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         example: 50
 *     responses:
 *       '200':
 *         description: 'Lista di raccomandazioni, vuota se non ce ne sono'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 additionalProperties: true
 *             example:
 *               - username: utente_esempio
 *                 anime_id: 1
 *                 recommended_anime_id: 5
 *       '400':
 *         description: 'Parametro username, anime_id o limit non valido'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: 'Parametro limit non valido: intero tra 1 e 100.'
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile recuperare i dati dal backend MongoDB
 */
router.get('/api/recommendations', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:3001/api/recommendations', { params: req.query });
        res.json(response.data);
    } catch (error) {
        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }
        console.error("Errore di comunicazione con il server MongoDB (Recommendations):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend MongoDB" });
    }
});

/**
 * @swagger
 * /api/stats/{username}:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Statistiche di un utente'
 *     description: 'Proxy verso il server MongoDB GET /api/stats/{username}. Un 404 del backend MongoDB per utente senza statistiche viene restituito cosi com''e; gli altri errori diventano 500.'
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: 'Nome utente'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *     responses:
 *       '200':
 *         description: 'Statistiche dell''utente'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 additionalProperties: true
 *             example:
 *               - username: utente_esempio
 *                 days_watched: 120.5
 *                 mean_score: 7.85
 *       '404':
 *         description: 'Nessuna statistica per questo utente'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Statistiche non trovate per questo utente
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile recuperare i dati dal backend MongoDB
 */
router.get('/api/stats/:username', async (req, res) => {
    try {
        const response = await axios.get(`http://127.0.0.1:3001/api/stats/${encodeURIComponent(req.params.username)}`);
        res.json(response.data);
    } catch (error) {
        if (error.response && error.response.status === 404) {
            return res.status(404).json(error.response.data);
        }
        console.error("Errore di comunicazione con il server MongoDB (Stats):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend MongoDB" });
    }
});

/**
 * @swagger
 * /profile/{username}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda profilo utente'
 *     description: 'Aggrega il profilo statico da PostgreSQL via Spring Boot con preferiti e statistiche da MongoDB, arricchendo i preferiti dai dati Spring Boot. Profilo inesistente o backend Spring Boot irraggiungibile danno la stessa pagina 404; se manca solo MongoDB la scheda si renderizza senza preferiti e statistiche. Questa rotta non restituisce mai 400 o 500.'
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
 *         description: 'Pagina HTML profilo non trovato'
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
        const encodedUsername = encodeURIComponent(username);
        const [profileResponse, userData] = await Promise.all([
            axios.get(`http://127.0.0.1:8080/api/profiles/${encodedUsername}`),
            axios.get(`http://127.0.0.1:3001/api/users/${encodedUsername}`)
                .then(response => response.data)
                .catch(() => ({ favorites: { anime: [], characters: [], people: [], companies: [] }, statistics: [] }))
        ]);
        const profile = profileResponse.data || {};
        const favorites = userData.favorites || { anime: [], characters: [], people: [], companies: [] };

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

        const enrichedAnime = await enrichFavorites(favorites.anime, ['anime']);
        const enrichedCharacters = await enrichFavorites(favorites.characters, ['characters', 'character', 'personaggi']);
        const enrichedPeople = await enrichFavorites(favorites.people, ['people', 'person', 'persons', 'persone']);
        const enrichedCompanies = await enrichFavorites(favorites.companies, ['companies', 'company']);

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
            favorites: { anime: enrichedAnime, characters: enrichedCharacters, people: enrichedPeople, companies: enrichedCompanies },
            statistics: userData.statistics || []
        });
    } catch (error) {
        console.error("Errore nel caricamento del profilo:", error.message);
        sendErrorPage(res, 404, 'Profilo non trovato', 'Il profilo richiesto non esiste nel dataset.');
    }
});

module.exports = router;
