const express = require('express');
const router = express.Router();
const axios = require('axios');
const { POSTGRES_API_URL, MONGO_API_URL } = require('../config');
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
        const response = await axios.get(`${POSTGRES_API_URL}/api/profiles`);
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
        const response = await axios.get(`${MONGO_API_URL}/api/recommendations`, { params: req.query });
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
        const response = await axios.get(`${MONGO_API_URL}/api/stats/${encodeURIComponent(req.params.username)}`);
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
 * /api/profile/{username}/reviews:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Altre recensioni con commento di un utente (Mostra altri)'
 *     description: 'Proxy verso MongoDB GET /api/users/{username}/ratings: recensioni con commento in ordine stabile, totali e media su tutte le valutazioni (solo voto incluso in totale e media, escluso dall''elenco), con titolo e immagine dell''anime arricchiti da Spring Boot. Inoltra limit ed exclude; un 400 del backend MongoDB viene restituito cosi com''e, gli altri errori diventano 500.'
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: 'Nome utente'
 *         schema: { type: string }
 *         example: utente_esempio
 *       - in: query
 *         name: limit
 *         required: false
 *         description: 'Numero di recensioni con commento, da 1 a 20'
 *         schema: { type: integer, minimum: 1, maximum: 20, default: 5 }
 *         example: 5
 *       - in: query
 *         name: exclude
 *         required: false
 *         description: 'Id delle recensioni gia mostrate, separati da virgola'
 *         schema: { type: string }
 *         example: 507f1f77bcf86cd799439011
 *     responses:
 *       '200':
 *         description: 'Recensioni con commento arricchite, totali e media'
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 reviews: { type: array, items: { type: object, additionalProperties: true } }
 *                 totalRatings: { type: integer, example: 120 }
 *                 totalComments: { type: integer, example: 35 }
 *                 averageRating: { type: number, nullable: true, example: 8.4 }
 *       '400':
 *         description: 'Parametro limit o exclude non valido'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: 'Parametro limit non valido: intero tra 1 e 20.'
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/profile/:username/reviews', async (req, res) => {
    try {
        const response = await axios.get(
            `${MONGO_API_URL}/api/users/${encodeURIComponent(req.params.username)}/ratings`,
            { params: req.query }
        );
        const data = response.data || {};
        const reviews = await Promise.all((Array.isArray(data.reviews) ? data.reviews : []).map(async (item) => {
            let title = null;
            let image = null;
            if (item.anime_id) {
                try {
                    const animeResponse = await axios.get(`${POSTGRES_API_URL}/api/anime/${item.anime_id}`);
                    title = animeResponse.data.title || animeResponse.data.name || null;
                    image = animeResponse.data.image_url || animeResponse.data.imageUrl || null;
                } catch (err) {}
            }
            return {
                reviewId: item.id || null,
                id: item.anime_id || null,
                title: title || 'Anime senza titolo',
                image: image,
                votoLabel: formatNumberIt(item.rating, { maximumFractionDigits: 1 }),
                testo: item.reviewText || null
            };
        }));
        res.json({
            reviews: reviews,
            totalRatings: Number(data.totalRatings) || 0,
            totalComments: Number(data.totalComments) || 0,
            averageRating: data.averageRating !== undefined ? data.averageRating : null
        });
    } catch (error) {
        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }
        console.error("Errore di comunicazione con il server MongoDB (Recensioni profilo):", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
});

/**
 * @swagger
 * /profile/{username}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda profilo utente'
 *     description: 'Aggrega il profilo statico da PostgreSQL via Spring Boot con preferiti, statistiche e raccomandazioni da MongoDB, arricchendo preferiti e raccomandazioni dai dati Spring Boot. Se il profilo statico manca in PostgreSQL ma MongoDB ha preferiti, statistiche, raccomandazioni o recensioni (Ratings) per lo username, la scheda si apre in modalita ridotta con avviso (dati statici da importare dal CSV Profiles) e sezioni vuote dichiarate. Profilo assente da ogni sorgente: pagina 404 con layout e menu. Backend Spring Boot irraggiungibile o in errore: pagina 500 con layout e menu, distinta dal non trovato. Se manca solo MongoDB la scheda si renderizza senza preferiti, statistiche e raccomandazioni, con avviso.'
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
 *         description: 'Pagina HTML del profilo, anche in modalita ridotta se manca un backend secondario o il solo profilo statico'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '404':
 *         description: 'Pagina HTML profilo non trovato, con layout e menu'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore del backend, con layout e menu'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/profile/:username', async (req, res) => {
    const username = req.params.username;
    const encodedUsername = encodeURIComponent(username);
    const favoritesVuoti = { anime: [], characters: [], people: [], companies: [] };
    const avvisi = [];

    // Dati dinamici MongoDB: preferiti/statistiche, statistiche dedicate e
    // raccomandazioni sono sezioni in sola lettura della scheda. Un loro
    // 404 significa "nessun dato per questo utente" (sezione vuota), un
    // altro errore degrada la sezione con avviso: nessuno dei due deve
    // trasformare un profilo esistente in un "Profilo non trovato".
    const [userData, statisticheMongo, raccomandazioniGrezze] = await Promise.all([
        axios.get(`${MONGO_API_URL}/api/users/${encodedUsername}`)
            .then(response => response.data || {})
            .catch(error => {
                if (!error.response || error.response.status !== 404) {
                    console.error("Errore MongoDB (preferiti profilo):", error.message);
                    avvisi.push('Preferiti temporaneamente non disponibili: il server dei dati dinamici non ha risposto.');
                }
                return {};
            }),
        axios.get(`${MONGO_API_URL}/api/stats/${encodedUsername}`)
            .then(response => response.data)
            .catch(error => {
                if (!error.response || error.response.status !== 404) {
                    console.error("Errore MongoDB (statistiche profilo):", error.message);
                }
                return null;
            }),
        axios.get(`${MONGO_API_URL}/api/recommendations`, { params: { username: username, limit: 12 } })
            .then(response => Array.isArray(response.data) ? response.data : [])
            .catch(error => {
                if (!error.response || error.response.status !== 404) {
                    console.error("Errore MongoDB (raccomandazioni profilo):", error.message);
                    avvisi.push('Raccomandazioni temporaneamente non disponibili: il server dei dati dinamici non ha risposto.');
                }
                return [];
            })
    ]);

    const favorites = userData.favorites || favoritesVuoti;
    const statisticheGrezze = statisticheMongo || userData.statistics || [];
    const recensioniGrezze = Array.isArray(userData.ratings) ? userData.ratings : [];
    const riepilogoRecensioni = userData.ratingsSummary || {};
    const recensioniTotaliValutazioni = Number(riepilogoRecensioni.totalRatings) || 0;
    const recensioniTotaliCommenti = Number(riepilogoRecensioni.totalComments) || 0;
    // Esistenza in qualsiasi sorgente dinamica: anche un utente presente
    // solo in Ratings (nome cliccato da una recensione, senza preferiti,
    // statistiche o raccomandazioni) deve aprire la scheda.
    const haDatiDinamici = userData.exists === true
        || ['anime', 'characters', 'people', 'companies']
            .some(categoria => Array.isArray(favorites[categoria]) && favorites[categoria].length > 0)
        || (Array.isArray(statisticheGrezze) ? statisticheGrezze.length > 0 : Boolean(statisticheGrezze))
        || raccomandazioniGrezze.length > 0
        || recensioniTotaliValutazioni > 0;

    // Profilo statico PostgreSQL via Spring Boot: e' lui a decidere
    // l'esistenza della scheda, ma solo un suo 404 e' un "non trovato".
    // Backend irraggiungibile o 5xx e' un errore del server (500), non
    // un profilo inesistente.
    let profile = null;
    try {
        const profileResponse = await axios.get(`${POSTGRES_API_URL}/api/profiles/${encodedUsername}`);
        profile = profileResponse.data || {};
    } catch (error) {
        if (error.response && error.response.status === 404) {
            if (!haDatiDinamici) {
                return sendErrorPage(res, 404, 'Profilo non trovato',
                    'Il profilo richiesto non esiste nel dataset. Controlla il nome utente oppure torna al catalogo.');
            }
            // Lo username esiste nei dati dinamici (recensioni, preferiti,
            // statistiche o raccomandazioni) ma il profilo statico non e'
            // in PostgreSQL: tipicamente Profiles.csv non ancora importato
            // dopo lo spostamento dei profili da MongoDB a PostgreSQL.
            // La scheda si apre in sola lettura con i dati disponibili.
            console.error(`Profilo statico assente in PostgreSQL per "${username}": scheda ridotta dai dati MongoDB. Verificare l'import di Profiles.csv.`);
            avvisi.push('Dati statici del profilo non ancora disponibili nel database: sono mostrati preferiti, statistiche, raccomandazioni e recensioni presenti nel dataset.');
            profile = { username: username };
        } else {
            console.error("Errore nel caricamento del profilo statico:", error.message);
            return sendErrorPage(res, 500, 'Errore del server',
                'Impossibile caricare questo profilo in questo momento: il server dei dati statici non ha risposto. Riprova tra poco.');
        }
    }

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
                    const res = await axios.get(`${POSTGRES_API_URL}/api/${endpoint}/${item.id}`);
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

    // Raccomandazioni in sola lettura: titolo e immagine dell'anime
    // raccomandato da Spring Boot, come per i preferiti. I nomi dei
    // campi grezzi del CSV possono variare: si accettano le varianti
    // note senza correggere i dati.
    const raccomandazioni = await Promise.all(raccomandazioniGrezze.map(async (item) => {
        const animeId = item.recommended_anime_id || item.recommended_id || item.anime_id || item.id || null;
        const titoloGrezzo = item.recommended_title || item.title || item.name || null;
        if (animeId && !titoloGrezzo) {
            const arricchita = await enrichFavorites([{ id: animeId }], ['anime']);
            return { id: animeId, title: arricchita[0].title, image: arricchita[0].image };
        }
        return { id: animeId, title: titoloGrezzo || 'Raccomandazione senza titolo', image: item.imageUrl || item.image || item.image_url || null };
    }));

    // Recensioni in sola lettura dalla collezione ratings: titolo
    // dell'anime arricchito da Spring Boot come per i preferiti.
    const recensioni = await Promise.all(recensioniGrezze.map(async (item) => {
        const animeId = item.anime_id || item.anime_uid || item.anime_mal_id || null;
        let titolo = item.title || item.name || null;
        let immagine = item.imageUrl || item.image || item.image_url || null;
        if (animeId && !titolo) {
            const arricchita = await enrichFavorites([{ id: animeId }], ['anime']);
            titolo = arricchita[0].title;
            immagine = arricchita[0].image;
        }
        const voto = item.rating !== undefined && item.rating !== null ? item.rating : item.score;
        return {
            reviewId: item.id || null,
            id: animeId,
            title: titolo || 'Anime senza titolo',
            image: immagine,
            votoLabel: formatNumberIt(voto, { maximumFractionDigits: 1 }),
            testo: item.reviewText || item.text || item.comment || null
        };
    }));

    // Statistiche in sola lettura: coppie etichetta/valore formattate in
    // italiano, escludendo chiavi tecniche. Nessuna correzione dei dati.
    const primoRecordStatistiche = Array.isArray(statisticheGrezze) ? (statisticheGrezze[0] || {}) : statisticheGrezze;
    const etichetteStatistiche = {
        days_watched: 'Giorni visti',
        mean_score: 'Voto medio',
        watching: 'In visione',
        completed: 'Completati',
        on_hold: 'In pausa',
        dropped: 'Abbandonati',
        plan_to_watch: 'Da vedere',
        total_entries: 'Voci totali',
        episodes_watched: 'Episodi visti',
        rewatched: 'Rivisti'
    };
    const statistiche = Object.entries(primoRecordStatistiche || {})
        .filter(([chiave, valore]) => !['_id', '__v', 'username'].includes(chiave) && valore !== null && valore !== undefined && valore !== '')
        .map(([chiave, valore]) => ({
            etichetta: etichetteStatistiche[chiave] || chiave.replace(/_/g, ' ').replace(/^./, lettera => lettera.toUpperCase()),
            valore: typeof valore === 'number' ? formatNumberIt(valore, { maximumFractionDigits: 2 }) : String(valore)
        }));

    // Nomi campo del profilo statico: si accettano snake_case (CSV) e
    // camelCase (entita JPA serializzata) senza correggere i dati.
    const joined = profile.joined || profile.joinDate || profile.joinedDate || null;
    const birthday = profile.birthday || profile.birthDate || null;
    const daysWatched = profile.days_watched !== undefined ? profile.days_watched : profile.daysWatched;
    const meanScore = profile.mean_score !== undefined ? profile.mean_score : profile.meanScore;

    res.render('profile', {
        title: `Profilo di ${profile.username || username}`,
        profile: {
            ...profile,
            username: profile.username || username,
            joined: joined,
            location: profile.location || null,
            gender: profile.gender || null,
            birthday: birthday,
            joinedLabel: formatDateIt(joined),
            birthdayLabel: formatDateIt(birthday),
            genderLabel: genderIt(profile.gender),
            daysWatchedLabel: formatNumberIt(daysWatched, { maximumFractionDigits: 1 }),
            meanScoreLabel: formatNumberIt(meanScore, { minimumFractionDigits: 1, maximumFractionDigits: 2 })
        },
        favorites: { anime: enrichedAnime, characters: enrichedCharacters, people: enrichedPeople, companies: enrichedCompanies },
        statistiche: statistiche,
        raccomandazioni: raccomandazioni,
        recensioni: recensioni,
        recensioniTotaliValutazioni: recensioniTotaliValutazioni,
        recensioniTotaliCommenti: recensioniTotaliCommenti,
        recensioniMostrate: recensioni.length,
        haAltreRecensioni: recensioni.length < recensioniTotaliCommenti,
        username: username,
        avvisi: avvisi
    });
});

module.exports = router;
