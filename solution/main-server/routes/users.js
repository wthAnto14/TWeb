const express = require('express');
const router = express.Router();
const axios = require('axios');
const { POSTGRES_API_URL, MONGO_API_URL } = require('../config');
const { formatNumberIt, formatDateIt, genderIt, sendErrorPage } = require('../utils/format-it');

const FAVORITE_ENDPOINTS = {
    anime: ['anime'],
    characters: ['characters', 'character', 'personaggi'],
    people: ['people', 'person', 'persons', 'persone'],
    companies: ['companies', 'company']
};

const STATUS_LABELS = {
    watching: 'In visione',
    completed: 'Completato',
    on_hold: 'In pausa',
    dropped: 'Abbandonato',
    plan_to_watch: 'Da vedere'
};

/**
 * Arricchisce voci di lista personale con titolo e immagine anime.
 * @param {object[]} entries Voci da MongoDB.
 * @returns {Promise<object[]>} Voci pronte per la vista.
 */
async function enrichListEntries(entries) {
    return Promise.all((entries || []).map(async (entry) => {
        let title = null;
        let image = null;
        if (entry.anime_id) {
            try {
                const response = await axios.get(`${POSTGRES_API_URL}/api/anime/${entry.anime_id}`);
                title = response.data.title || response.data.name || null;
                image = response.data.image_url || response.data.imageUrl || null;
            } catch (error) {}
        }
        return {
            entryId: entry.id || null,
            id: entry.anime_id || null,
            title: title || 'Anime senza titolo',
            image,
            statusLabel: STATUS_LABELS[entry.status] || entry.status || 'Stato non indicato',
            scoreLabel: entry.score === null || entry.score === undefined
                ? 'Voto non assegnato'
                : `Voto ${formatNumberIt(entry.score, { maximumFractionDigits: 1 })}/10`,
            episodesLabel: formatNumberIt(entry.num_watched_episodes) || '0',
            isRewatching: entry.is_rewatching === true
        };
    }));
}

/**
 * Arricchisce preferiti con titolo e immagine.
 * @param {Array<{entryId:string,id:number}>} list Preferiti da MongoDB.
 * @param {string[]} endpoints Endpoint da provare.
 * @returns {Promise<object[]>} Preferiti pronti per la vista.
 */
async function enrichFavorites(list, endpoints) {
    return Promise.all((list || []).map(async (item) => {
        for (const endpoint of endpoints) {
            try {
                const response = await axios.get(`${POSTGRES_API_URL}/api/${endpoint}/${item.id}`);
                const data = response.data;
                const name = data.name || data.characterName || data.personName || data.full_name || data.title || data.mainTitle;
                const image = data.imageUrl || data.image || data.image_url || null;
                if (name) return { entryId: item.entryId || null, id: item.id, title: name, image };
            } catch (error) {}
        }
        return { entryId: item.entryId || null, id: item.id, title: `Dato Mancante (ID: ${item.id})`, image: null };
    }));
}

/**
 * @swagger
 * /api/profiles:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Lista dei profili utente'
 *     description: 'Proxy verso Spring Boot GET /api/profiles, con anagrafica e conteggi anime per stato.'
 *     responses:
 *       '200':
 *         description: 'Lista di profili'
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/Profilo' } }
 *             example: [{ username: utente_esempio, watching: 12, completed: 120, on_hold: 3, dropped: 2, plan_to_watch: 40 }]
 *       '500':
 *         description: 'Backend Spring Boot irraggiungibile o in errore'
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } }
 */
router.get('/api/profiles', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/profiles`);
        res.json(response.data);
    } catch (error) {
        console.error('Errore di comunicazione con il server Spring Boot (Profiles):', error.message);
        res.status(500).json({ error: 'Impossibile recuperare i dati dal backend Spring Boot' });
    }
});

/**
 * @swagger
 * /api/profile/{username}/list-entries:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Altre voci della lista personale di un utente'
 *     description: 'Proxy paginazione a cursore afterId/nextCursor con hasMore verso MongoDB, titolo e immagine arricchiti da Spring Boot.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 20, default: 5 }, example: 5 }
 *       - { in: query, name: afterId, required: false, schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }, description: 'Cursore: ultimo id restituito (nextCursor)' }
 *     responses:
 *       '200':
 *         description: 'Voci di lista arricchite, totali e media sui voti assegnati'
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 entries: { type: array, items: { type: object, additionalProperties: true } }
 *                 totalEntries: { type: integer, example: 120 }
 *                 ratedEntries: { type: integer, example: 90 }
 *                 averageScore: { type: number, nullable: true, example: 8.4 }
 *                 statusCounts: { type: object, additionalProperties: { type: integer } }
 *                 nextCursor: { type: string, nullable: true }
 *                 hasMore: { type: boolean }
 *       '400':
 *         description: 'Parametro limit o afterId non valido'
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } }
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } }
 */
router.get('/api/profile/:username/list-entries', async (req, res) => {
    try {
        const response = await axios.get(
            `${MONGO_API_URL}/api/users/${encodeURIComponent(req.params.username)}/list-entries`,
            { params: req.query }
        );
        const data = response.data || {};
        res.json({
            entries: await enrichListEntries(data.entries),
            totalEntries: Number(data.totalEntries) || 0,
            ratedEntries: Number(data.ratedEntries) || 0,
            averageScore: data.averageScore !== undefined ? data.averageScore : null,
            statusCounts: data.statusCounts || {},
            nextCursor: data.nextCursor || null,
            hasMore: data.hasMore === true
        });
    } catch (error) {
        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }
        console.error('Errore di comunicazione con il server MongoDB (Lista profilo):', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
});

/**
 * @swagger
 * /api/profile/{username}/favorites:
 *   get:
 *     tags: [API Profili]
 *     summary: 'Altri preferiti di una categoria'
 *     description: 'Proxy paginazione a cursore afterId/nextCursor con hasMore verso MongoDB, titolo e immagine arricchiti da Spring Boot. Nessun limite complessivo per categoria.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *       - { in: query, name: category, required: true, schema: { type: string, enum: [anime, characters, people, companies] }, example: anime }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 20, default: 12 }, example: 12 }
 *       - { in: query, name: afterId, required: false, schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }, description: 'Cursore: ultimo id restituito (nextCursor)' }
 *     responses:
 *       '200':
 *         description: 'Preferiti arricchiti e cursore per la pagina successiva'
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 category: { type: string, example: anime }
 *                 items: { type: array, items: { type: object, additionalProperties: true } }
 *                 nextCursor: { type: string, nullable: true }
 *                 hasMore: { type: boolean }
 *       '400':
 *         description: 'Parametro category, limit o afterId non valido'
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } }
 *       '500':
 *         description: 'Backend MongoDB irraggiungibile o in errore'
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } }
 */
router.get('/api/profile/:username/favorites', async (req, res) => {
    const category = String(req.query.category || '');
    if (!FAVORITE_ENDPOINTS[category]) {
        return res.status(400).json({
            error: 'Parametro category non valido: anime, characters, people o companies.'
        });
    }
    try {
        const response = await axios.get(
            `${MONGO_API_URL}/api/users/${encodeURIComponent(req.params.username)}/favorites`,
            { params: req.query }
        );
        const data = response.data || {};
        res.json({
            category,
            items: await enrichFavorites(data.items, FAVORITE_ENDPOINTS[category]),
            nextCursor: data.nextCursor || null,
            hasMore: data.hasMore === true
        });
    } catch (error) {
        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }
        console.error('Errore di comunicazione con il server MongoDB (Preferiti profilo):', error.message);
        res.status(500).json({ error: 'Errore interno del server MongoDB' });
    }
});

/**
 * @swagger
 * /profile/{username}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda profilo utente'
 *     description: 'Aggrega profilo statico PostgreSQL con preferiti e lista personale MongoDB. Se manca il profilo statico ma esistono dati dinamici, apre una scheda ridotta. Assente ovunque: 404. Spring irraggiungibile: 500.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *     responses:
 *       '200': { description: 'Pagina HTML del profilo', content: { text/html: { schema: { type: string } } } }
 *       '404': { description: 'Profilo non trovato', content: { text/html: { schema: { type: string } } } }
 *       '500': { description: 'Errore backend statico', content: { text/html: { schema: { type: string } } } }
 */
router.get('/profile/:username', async (req, res) => {
    const username = req.params.username;
    const encodedUsername = encodeURIComponent(username);
    const favoritesVuoti = { anime: [], characters: [], people: [], companies: [] };
    const avvisi = [];

    const userData = await axios.get(`${MONGO_API_URL}/api/users/${encodedUsername}`)
        .then(response => response.data || {})
        .catch(error => {
            if (!error.response || error.response.status !== 404) {
                console.error('Errore MongoDB (dati dinamici profilo):', error.message);
                avvisi.push('Preferiti e lista personale temporaneamente non disponibili: il server dei dati dinamici non ha risposto.');
            }
            return {};
        });

    const favorites = userData.favorites || favoritesVuoti;
    const favoriteTotals = userData.favoriteTotals || {};
    const listSummary = userData.listSummary || {};
    const totalEntries = Number(listSummary.totalEntries) || 0;
    const ratedEntries = Number(listSummary.ratedEntries) || 0;
    const haDatiDinamici = userData.exists === true
        || Object.values(favoriteTotals).some(total => Number(total) > 0)
        || totalEntries > 0;

    let profile = null;
    try {
        const profileResponse = await axios.get(`${POSTGRES_API_URL}/api/profiles/${encodedUsername}`);
        profile = profileResponse.data || {};
    } catch (error) {
        if (error.response && error.response.status === 404) {
            if (!haDatiDinamici) {
                return sendErrorPage(res, 404, 'Profilo non trovato',
                    'Il profilo richiesto non esiste. Controlla il nome utente oppure torna al catalogo.');
            }
            console.error(`Profilo statico assente in PostgreSQL per "${username}": scheda ridotta dai dati MongoDB.`);
            avvisi.push('Alcune informazioni di questo profilo non sono disponibili in questo momento.');
            profile = { username };
        } else {
            console.error('Errore nel caricamento del profilo statico:', error.message);
            return sendErrorPage(res, 500, 'Errore del server',
                'Impossibile caricare questo profilo in questo momento: il server dei dati statici non ha risposto. Riprova tra poco.');
        }
    }

    const [enrichedAnime, enrichedCharacters, enrichedPeople, enrichedCompanies, listEntries] = await Promise.all([
        enrichFavorites(favorites.anime, FAVORITE_ENDPOINTS.anime),
        enrichFavorites(favorites.characters, FAVORITE_ENDPOINTS.characters),
        enrichFavorites(favorites.people, FAVORITE_ENDPOINTS.people),
        enrichFavorites(favorites.companies, FAVORITE_ENDPOINTS.companies),
        enrichListEntries(userData.listEntries)
    ]);

    const joined = profile.joined || null;
    const birthday = profile.birthday || null;
    const profileCounts = [
        ['In visione', profile.watching],
        ['Completati', profile.completed],
        ['In pausa', profile.on_hold],
        ['Abbandonati', profile.dropped],
        ['Da vedere', profile.plan_to_watch]
    ].map(([etichetta, valore]) => ({
        etichetta,
        valore: valore === null || valore === undefined ? 'Non disponibile' : formatNumberIt(valore)
    }));
    const averageScoreLabel = listSummary.averageScore === null || listSummary.averageScore === undefined
        ? 'Non disponibile'
        : formatNumberIt(listSummary.averageScore, { minimumFractionDigits: 1, maximumFractionDigits: 2 });

    res.render('profile', {
        title: `Profilo di ${profile.username || username}`,
        profile: {
            ...profile,
            username: profile.username || username,
            joined,
            location: profile.location || null,
            gender: profile.gender || null,
            birthday,
            joinedLabel: formatDateIt(joined),
            birthdayLabel: formatDateIt(birthday),
            genderLabel: genderIt(profile.gender),
            averageScoreLabel
        },
        profileCounts,
        favorites: {
            anime: enrichedAnime,
            characters: enrichedCharacters,
            people: enrichedPeople,
            companies: enrichedCompanies
        },
        favoriteTotals: {
            anime: Number(favoriteTotals.anime) || enrichedAnime.length,
            characters: Number(favoriteTotals.characters) || enrichedCharacters.length,
            people: Number(favoriteTotals.people) || enrichedPeople.length,
            companies: Number(favoriteTotals.companies) || enrichedCompanies.length
        },
        favoritePagination: userData.favoritePagination || {
            anime: { nextCursor: '', hasMore: false, shown: enrichedAnime.length },
            characters: { nextCursor: '', hasMore: false, shown: enrichedCharacters.length },
            people: { nextCursor: '', hasMore: false, shown: enrichedPeople.length },
            companies: { nextCursor: '', hasMore: false, shown: enrichedCompanies.length }
        },
        listEntries,
        listTotalEntries: totalEntries,
        listRatedEntries: ratedEntries,
        listShown: listEntries.length,
        hasMoreListEntries: userData.listHasMore === true,
        listNextCursor: userData.listNextCursor || '',
        username,
        avvisi
    });
});

module.exports = router;
