const express = require('express');
const router = express.Router();
const axios = require('axios');
const { POSTGRES_API_URL, MONGO_API_URL } = require('../config');

/**
 * Registra nei log un errore infrastrutturale di un server dati.
 * La pagina resta robusta con un fallback vuoto, ma l'errore non viene
 * nascosto: servizio, codice HTTP o messaggio restano visibili nei log,
 * distinguendo un backend irraggiungibile da un semplice dato assente.
 * @param {string} service - Nome del server dati che ha fallito.
 * @param {Error} error - Errore restituito da Axios.
 * @returns {void} Nessun valore: scrive solo nei log.
 */
function logBackendError(service, error) {
    const status = error && error.response ? error.response.status : 'nessuna risposta';
    const message = error && error.message ? error.message : String(error);
    console.error(`[Main Server] ${service} non disponibile (stato: ${status}): ${message}`);
}
const {
    formatNumberIt, formatDateIt, roleIt, languageIt, statusIt, typeIt,
    positionIt, ratingInfo, sendErrorPage
} = require('../utils/format-it');

// Schede per pagina uniformi in Anime, Personaggi e Persone (griglie a 3 e 4 colonne).
const PAGE_SIZE = 12;

/**
 * @swagger
 * components:
 *   schemas:
 *     Anime:
 *       type: object
 *       description: 'Scheda anime restituita dal server Spring Boot (AnimeDTO)'
 *       properties:
 *         malId: { type: integer, format: int64, example: 1 }
 *         title: { type: string, example: Cowboy Bebop }
 *         titleJapanese: { type: string, example: カウボーイビバップ }
 *         type: { type: string, example: TV }
 *         status: { type: string, example: Finished Airing }
 *         year: { type: string, example: '1998' }
 *         episodes: { type: string, example: '26' }
 *         synopsis: { type: string, example: Trama in inglese dal dataset }
 *         imageUrl: { type: string, example: https://cdn.myanimelist.net/images/anime/esempio.jpg }
 *         genres: { type: string, example: 'Action, Sci-Fi' }
 *         studios: { type: string, example: Sunrise }
 *         startDate: { type: string, example: '1998-04-03' }
 *         endDate: { type: string, example: '1999-04-24' }
 *         producers: { type: string, example: Bandai Visual }
 *         licensors: { type: string, example: Funimation }
 *         streaming: { type: string, example: Crunchyroll }
 *         rating: { type: string, example: R - 17+ (violence and profanity) }
 *         themes: { type: string, example: Space }
 *     PaginaAnime:
 *       type: object
 *       description: 'Pagina Spring Data di anime'
 *       properties:
 *         content:
 *           type: array
 *           items: { $ref: '#/components/schemas/Anime' }
 *         totalElements: { type: integer, format: int64, example: 12345 }
 *         totalPages: { type: integer, example: 618 }
 *         number: { type: integer, example: 0 }
 *         size: { type: integer, example: 20 }
 *         first: { type: boolean, example: true }
 *         last: { type: boolean, example: false }
 *     Personaggio:
 *       type: object
 *       description: 'Scheda personaggio per le liste (CharacterDTO del server Spring Boot)'
 *       properties:
 *         characterMalId: { type: integer, format: int64, example: 1 }
 *         url: { type: string, example: https://myanimelist.net/character/1 }
 *         name: { type: string, example: Spike Spiegel }
 *         nameKanji: { type: string, example: スパイク・スピーゲル }
 *         image: { type: string, example: https://cdn.myanimelist.net/images/characters/esempio.jpg }
 *         favorites: { type: integer, example: 50000 }
 *         about: { type: string, example: Biografia in inglese dal dataset }
 *         nicknames: { type: array, items: { type: string }, example: [Space Cowboy] }
 *         mainAnimeId: { type: integer, format: int64, nullable: true, example: 1 }
 *         mainAnimeTitle: { type: string, nullable: true, example: Cowboy Bebop }
 *         mainRoleLabel: { type: string, nullable: true, example: Protagonista }
 *     PaginaPersonaggi:
 *       type: object
 *       description: 'Pagina Spring Data di personaggi'
 *       properties:
 *         content:
 *           type: array
 *           items: { $ref: '#/components/schemas/Personaggio' }
 *         totalElements: { type: integer, format: int64, example: 54321 }
 *         totalPages: { type: integer, example: 2717 }
 *         number: { type: integer, example: 0 }
 *         size: { type: integer, example: 20 }
 *         first: { type: boolean, example: true }
 *         last: { type: boolean, example: false }
 *     Profilo:
 *       type: object
 *       description: 'Profilo utente statico servito da PostgreSQL via Spring Boot (entita JPA UserProfile, tabella profiles)'
 *       additionalProperties: true
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         joined: { type: string, nullable: true, example: '2020-01-15' }
 *         location: { type: string, nullable: true, example: Torino }
 *         gender: { type: string, nullable: true, example: Male }
 *         birthday: { type: string, nullable: true, example: '2000-05-20' }
 *         watching: { type: integer, nullable: true, example: 12 }
 *         completed: { type: integer, nullable: true, example: 120 }
 *         on_hold: { type: integer, nullable: true, example: 3 }
 *         dropped: { type: integer, nullable: true, example: 2 }
 *         plan_to_watch: { type: integer, nullable: true, example: 40 }
 *     Errore:
 *       type: object
 *       description: 'Corpo JSON di errore restituito dalle rotte API del Main Server'
 *       properties:
 *         error: { type: string, example: Errore di comunicazione }
 *       required: [error]
 */

// ==========================================
// ROTTE PRINCIPALI FRONTEND E FILTRI
// ==========================================

/**
 * @swagger
 * /:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Home con catalogo anime'
 *     description: 'Renderizza la pagina Anime con generi e lingue dai backend. Se il backend Spring Boot non risponde renderizza comunque la pagina con filtri vuoti, quindi questa rotta risponde sempre 200 e non restituisce 400, 404 o 500.'
 *     responses:
 *       '200':
 *         description: 'Pagina HTML del catalogo anime'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/', async (req, res) => {
    try {
        const [rispostaGeneri, rispostaLingue] = await Promise.all([
            axios.get(`${POSTGRES_API_URL}/api/anime/genres`),
            axios.get(`${POSTGRES_API_URL}/api/people/languages`).catch((error) => { logBackendError('Server dati', error); return { data: [] }; })
        ]);
        res.render('anime', {
            title: 'Anime',
            allGenres: rispostaGeneri.data,
            // Il valore resta quello del dataset (serve al filtro), l'etichetta e' in italiano
            allLanguages: (rispostaLingue.data || []).map(lang => ({ value: lang, label: languageIt(lang) }))
        });
    } catch (error) {
        console.error("Errore filtri:", error.message);
        res.render('anime', { title: 'Anime', allGenres: [], allLanguages: [] });
    }
});

/**
 * @swagger
 * /anime/letter/{letter}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Pagina anime per iniziale'
 *     description: 'Renderizza la pagina Anime filtrata per iniziale tramite Spring Boot. Nessun 400 o 404: un errore del backend diventa una pagina di errore 500.'
 *     parameters:
 *       - in: path
 *         name: letter
 *         required: true
 *         description: 'Lettera iniziale; usare symbol oppure %23 per numeri e simboli'
 *         schema:
 *           type: string
 *         example: A
 *       - in: query
 *         name: adult
 *         required: false
 *         description: 'hide per escludere i contenuti per adulti (rating R, R+, Rx) in query sul backend: conteggio, paginazione e schede per pagina li escludono gia'
 *         schema:
 *           type: string
 *           default: ''
 *           enum: ['', hide]
 *         example: hide
 *     responses:
 *       '200':
 *         description: 'Pagina HTML con gli anime dell''iniziale richiesta'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore se il backend non risponde'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/anime/letter/:letter', async (req, res) => {
    let letter = req.params.letter;
    const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/anime/initial/${apiParam}`, { params: { adult: adultParam(req) } });
        res.render('anime', { title: `Anime con iniziale ${letter === 'symbol' ? '#' : letter}`, animeList: response.data, activeLetter: letter === 'symbol' ? '#' : letter, allGenres: [], allLanguages: [] });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile filtrare gli anime per iniziale.');
    }
});

/**
 * @swagger
 * /anime/{id}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda dettaglio anime'
 *     description: 'Aggrega scheda anime, personaggi, doppiatori, staff, lista personale, statistiche aggregate e raccomandazioni anime-anime. Un id inesistente non da 404: Spring Boot risponde 404, Axios solleva un errore e la rotta renderizza la pagina di errore 500.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID MyAnimeList dell''anime'
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       '200':
 *         description: 'Pagina HTML di dettaglio anime'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore, anche per id inesistente o backend irraggiungibile'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/anime/:id', async (req, res) => {
    const animeId = req.params.id;
    try {
        const [springBootResponse, charsResponse, peopleResponse, staffResponse, mongoDbResponse, statsResponse, recommendationsResponse] = await Promise.all([
            axios.get(`${POSTGRES_API_URL}/api/anime/${animeId}`),
            axios.get(`${POSTGRES_API_URL}/api/characters/anime/${animeId}`).catch((error) => { logBackendError('Server dati', error); return { data: [] }; }),
            axios.get(`${POSTGRES_API_URL}/api/people/anime/${animeId}`).catch((error) => { logBackendError('Server dati', error); return { data: [] }; }),
            axios.get(`${POSTGRES_API_URL}/api/people/staff/anime/${animeId}`).catch((error) => { logBackendError('Server dati', error); return { data: [] }; }),
            axios.get(`${MONGO_API_URL}/api/anime/${animeId}/list-entries`).catch((error) => { logBackendError('Server MongoDB', error); return { data: null }; }),
            axios.get(`${MONGO_API_URL}/api/anime/${animeId}/stats`).catch((error) => { logBackendError('Server MongoDB', error); return { data: null }; }),
            axios.get(`${MONGO_API_URL}/api/anime/${animeId}/recommendations`, { params: { limit: 12 } }).catch((error) => { logBackendError('Server MongoDB', error); return { data: null }; })
        ]);

        const animeData = springBootResponse.data;
        const charactersData = charsResponse.data;
        const voiceActorsData = peopleResponse.data;
        const staffData = staffResponse.data;
        const ratingsData = mongoDbResponse.data || {};
        // Le lingue possono arrivare aggregate ("English, Japanese"):
        // il filtro deve offrire le singole lingue.
        const lingueDisponibili = [...new Set(voiceActorsData.flatMap(actor =>
            String(actor.language || '').split(',').map(lingua => lingua.trim())
        ))].filter(Boolean).sort();

        // Ratings.csv e una lista personale senza recensioni testuali:
        // score 0 significa voto non assegnato e non entra nella media.
        const totalEntries = Number(ratingsData.totalEntries) || 0;
        const ratedEntries = Number(ratingsData.ratedEntries) || 0;
        let averageScoreLabel = "Nessuna valutazione";
        if (ratingsData.averageScore !== null && ratingsData.averageScore !== undefined) {
            averageScoreLabel = formatNumberIt(ratingsData.averageScore, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " / 10";
        }
        const statusLabels = {
            watching: 'In visione', completed: 'Completato', on_hold: 'In pausa',
            dropped: 'Abbandonato', plan_to_watch: 'Da vedere'
        };
        const listEntries = (Array.isArray(ratingsData.entries) ? ratingsData.entries : []).map(entry => ({
            ...entry,
            statusLabel: statusLabels[entry.status] || entry.status || 'Stato non indicato',
            scoreLabel: entry.score === null || entry.score === undefined
                ? 'Voto non assegnato'
                : `Voto ${formatNumberIt(entry.score, { maximumFractionDigits: 1 })}/10`,
            episodesLabel: formatNumberIt(entry.num_watched_episodes) || '0'
        }));
        // Statistiche aggregate per anime (non profili utente): conteggi
        // come card con quota sul totale e distribuzione voti 1-10 con
        // barra proporzionale alla percentuale, senza dipendenze nuove.
        const animeStats = statsResponse.data ? (() => {
            const stats = statsResponse.data;
            const total = Number(stats.total) || 0;
            const shareLabel = (value) => total > 0
                ? formatNumberIt((Number(value) || 0) / total * 100, { maximumFractionDigits: 1 }) + '% del totale'
                : null;
            const card = (label, value) => ({
                label,
                valueLabel: formatNumberIt(value) || '0',
                shareLabel: shareLabel(value)
            });
            const distributionByScore = new Map(
                (Array.isArray(stats.scoreDistribution) ? stats.scoreDistribution : [])
                    .map(row => [Number(row.score), row])
            );
            return {
                ...stats,
                cards: [
                    card('Utenti totali', stats.total),
                    card('In visione', stats.watching),
                    card('Completati', stats.completed),
                    card('In pausa', stats.on_hold),
                    card('Abbandonati', stats.dropped),
                    card('Da vedere', stats.plan_to_watch)
                ],
                scoreDistribution: Array.from({ length: 10 }, (_, index) => {
                    const row = distributionByScore.get(index + 1) || {};
                    const percentage = Number(row.percentage) || 0;
                    return {
                        score: index + 1,
                        votesLabel: formatNumberIt(row.votes) || '0',
                        percentageLabel: formatNumberIt(percentage, { maximumFractionDigits: 1 }) || '0',
                        barValue: Math.min(100, Math.max(0, percentage))
                    };
                })
            };
        })() : null;
        // Relazione anime-anime: deduplica gli id mantenendo l'ordine,
        // titolo e immagine arrivano da PostgreSQL qui sotto.
        const recommendationRows = [...new Map(
            (recommendationsResponse.data
                && Array.isArray(recommendationsResponse.data.recommendations)
                ? recommendationsResponse.data.recommendations : [])
                .map(row => [row.recommendation_mal_id, row])
        ).values()];
        const recommendations = await Promise.all(recommendationRows.map(async (row) => {
            const recommendedId = row.recommendation_mal_id;
            try {
                const response = await axios.get(`${POSTGRES_API_URL}/api/anime/${recommendedId}`);
                return {
                    id: recommendedId,
                    title: response.data.title || response.data.name || `Anime ${recommendedId}`,
                    image: response.data.image_url || response.data.imageUrl || null
                };
            } catch (error) {
                logBackendError('Server dati', error);
                return { id: recommendedId, title: `Anime ${recommendedId}`, image: null };
            }
        }));

        // Solo presentazione: etichette italiane, date e numeri formattati,
        // avviso contenuti per adulti dal campo rating del dataset.
        const rating = ratingInfo(animeData.rating);
        const anime = {
            ...animeData,
            image_url: animeData.image_url || animeData.imageUrl || null,
            start_date: animeData.start_date || animeData.startDate || null,
            end_date: animeData.end_date || animeData.endDate || null,
            typeLabel: typeIt(animeData.type),
            statusLabel: statusIt(animeData.status),
            startDateLabel: formatDateIt(animeData.start_date || animeData.startDate),
            endDateLabel: formatDateIt(animeData.end_date || animeData.endDate),
            episodesLabel: formatNumberIt(animeData.episodes) ?? animeData.episodes,
            ratingLabel: rating.labelIt,
            isAdult: rating.isAdult,
            adultBadge: rating.badgeLabel
        };
        const voiceActors = voiceActorsData.map(actor => ({
            ...actor, roleLabel: roleIt(actor.role), languageLabel: languageIt(actor.language)
        }));
        const staff = staffData.map(member => ({ ...member, positionLabel: positionIt(member.position) }));

        res.render('details', {
            title: animeData.title || animeData.name || 'Scheda anime',
            anime, characters: charactersData, voiceActors,
            availableLanguages: lingueDisponibili.map(lang => ({ value: lang, label: languageIt(lang) })),
            staff, listEntries, averageScoreLabel: averageScoreLabel,
            animeStats, recommendations,
            animeId: animeId,
            listTotalEntries: totalEntries,
            listRatedEntries: ratedEntries,
            listRatedEntriesLabel: formatNumberIt(ratedEntries) || '0',
            listTotalEntriesLabel: formatNumberIt(totalEntries) || '0',
            listShown: listEntries.length,
            hasMoreListEntries: ratingsData.hasMore === true,
            listNextCursor: ratingsData.nextCursor || ''
        });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare la scheda di questo anime.');
    }
});

// ==========================================
// PROXY API VERSO SPRING BOOT (FONDAMENTALI PER I DATI)
// ==========================================

// Timeout verso il backend Java: se non risponde, il client riceve subito
// un errore chiaro (504) invece di restare appeso in attesa.
const BACKEND_TIMEOUT_MS = 20000;

/**
 * Risponde a un errore di proxy verso Spring Boot: 504 se e scaduto il
 * timeout Axios, altrimenti 500 con il messaggio indicato dalla rotta.
 * @param {import('express').Response} res - Risposta Express.
 * @param {Error & {code?: string}} error - Errore sollevato da Axios.
 * @param {string} message - Messaggio di errore per il caso 500.
 * @returns {import('express').Response} La risposta JSON inviata.
 */
function proxyError(res, error, message) {
    if (error.code === 'ECONNABORTED') {
        return res.status(504).json({ error: "Il backend sta impiegando troppo tempo a rispondere." });
    }
    return res.status(500).json({ error: message });
}

// Filtro contenuti per adulti: solo il valore esplicito adult=hide attiva
// l'esclusione lato backend (Spring la applica in query sul campo rating,
// classificazione per eta': R, R+, Rx), cosi' conteggio totale, numero di
// pagine e schede per pagina restano coerenti. Qualsiasi altro valore
// viene normalizzato a stringa vuota: mostra tutto, come prima.
/**
 * Normalizza il parametro adult della richiesta: solo 'hide' attiva l'esclusione dei contenuti per adulti.
 * @param {import('express').Request} req - Richiesta Express.
 * @returns {string} 'hide' oppure stringa vuota.
 */
function adultParam(req) {
    return req.query.adult === 'hide' ? 'hide' : '';
}

/**
 * @swagger
 * /api/anime/{id}/list-entries:
 *   get:
 *     tags: [API Anime]
 *     summary: 'Altre voci di lista personale di un anime (Mostra altri)'
 *     description: 'Proxy paginazione a cursore afterId/nextCursor con hasMore verso MongoDB: utenti con stato e voto eventuale, totali e media solo sui voti assegnati. Ratings.csv non contiene recensioni testuali e score 0 significa voto non assegnato.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID MyAnimeList dell''anime'
 *         schema: { type: integer, minimum: 1 }
 *         example: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: 'Numero di voci di lista, da 1 a 20'
 *         schema: { type: integer, minimum: 1, maximum: 20, default: 5 }
 *         example: 5
 *       - in: query
 *         name: afterId
 *         required: false
 *         description: 'Cursore: ultimo id restituito (nextCursor)'
 *         schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }
 *         example: 507f1f77bcf86cd799439011
 *     responses:
 *       '200':
 *         description: 'Voci di lista, totali e media sui voti assegnati'
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 entries: { type: array, items: { type: object, additionalProperties: true } }
 *                 totalEntries: { type: integer, example: 120 }
 *                 ratedEntries: { type: integer, example: 90 }
 *                 averageScore: { type: number, nullable: true, example: 8.4 }
 *                 nextCursor: { type: string, nullable: true }
 *                 hasMore: { type: boolean }
 *       '400':
 *         description: 'Parametro id, limit o afterId non valido'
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
router.get('/api/anime/:id/list-entries', async (req, res) => {
    try {
        const response = await axios.get(`${MONGO_API_URL}/api/anime/${encodeURIComponent(req.params.id)}/list-entries`, { params: req.query });
        res.json(response.data);
    } catch (error) {
        if (error.response && error.response.status === 400) {
            return res.status(400).json(error.response.data);
        }
        console.error("Errore di comunicazione con il server MongoDB (Lista anime):", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
});

/**
 * @swagger
 * /api/anime:
 *   get:
 *     tags: [API Anime]
 *     summary: 'Lista paginata degli anime'
 *     description: 'Proxy verso Spring Boot GET /api/anime. Nessun 400 o 404: i parametri sono inoltrati cosi come arrivano e gli errori del backend diventano 500, o 504 se scade il timeout di 20 secondi.'
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: size
 *         required: false
 *         description: 'Numero di elementi per pagina'
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato'
 *         schema:
 *           type: string
 *           default: title-asc
 *           enum: [title-asc, title-desc, year-desc, year-asc]
 *         example: title-asc
 *       - in: query
 *         name: adult
 *         required: false
 *         description: 'hide per escludere i contenuti per adulti (rating R, R+, Rx) in query sul backend: conteggio, paginazione e schede per pagina li escludono gia'
 *         schema:
 *           type: string
 *           default: ''
 *           enum: ['', hide]
 *         example: hide
 *     responses:
 *       '200':
 *         description: 'Pagina di anime'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginaAnime'
 *             example:
 *               totalElements: 12345
 *               totalPages: 618
 *               number: 0
 *               size: 20
 *       '500':
 *         description: 'Backend Java irraggiungibile o in errore'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile recuperare i dati dal backend Java
 *       '504':
 *         description: 'Timeout verso il backend Java'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Il backend sta impiegando troppo tempo a rispondere.
 */
router.get('/api/anime', async (req, res) => {
    try {
        const page = req.query.page || 0;
        const size = req.query.size || 20;
        const sort = req.query.sort || 'title-asc';
        const response = await axios.get(`${POSTGRES_API_URL}/api/anime`, { params: { page, size, sort, adult: adultParam(req) }, timeout: BACKEND_TIMEOUT_MS });
        res.json(response.data);
    } catch (error) {
        proxyError(res, error, "Impossibile recuperare i dati dal backend Java");
    }
});

/**
 * @swagger
 * /api/anime/search:
 *   get:
 *     tags: [API Anime]
 *     summary: 'Ricerca anime per titolo'
 *     description: 'Proxy verso Spring Boot GET /api/anime/search. Senza parametro q la rotta non chiama il backend e restituisce subito un array vuoto con 200, quindi nessun 400. Nessun 404.'
 *     parameters:
 *       - in: query
 *         name: q
 *         required: false
 *         description: 'Testo da cercare nel titolo; se assente la risposta e un array vuoto'
 *         schema:
 *           type: string
 *         example: bebop
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato'
 *         schema:
 *           type: string
 *           default: relevance
 *           enum: [relevance, title-asc, title-desc, year-desc, year-asc]
 *         example: relevance
 *       - in: query
 *         name: adult
 *         required: false
 *         description: 'hide per escludere i contenuti per adulti (rating R, R+, Rx) in query sul backend: conteggio, paginazione e schede per pagina li escludono gia'
 *         schema:
 *           type: string
 *           default: ''
 *           enum: ['', hide]
 *         example: hide
 *     responses:
 *       '200':
 *         description: 'Lista di anime corrispondenti, vuota se q manca o non ci sono risultati'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Anime'
 *             example:
 *               - malId: 1
 *                 title: Cowboy Bebop
 *       '500':
 *         description: 'Errore durante la ricerca nel backend Java'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore durante la ricerca nel backend Java
 */
router.get('/api/anime/search', async (req, res) => {
    try {
        const searchQuery = req.query.q;
        if (!searchQuery) return res.json([]);
        const response = await axios.get(`${POSTGRES_API_URL}/api/anime/search`, { params: { query: searchQuery, sort: req.query.sort || 'relevance', adult: adultParam(req) } });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore durante la ricerca nel backend Java" });
    }
});

/**
 * @swagger
 * /api/anime/letter/{letter}:
 *   get:
 *     tags: [API Anime]
 *     summary: 'Anime per lettera iniziale'
 *     description: 'Proxy verso Spring Boot GET /api/anime/initial/{letter}. Una lettera senza risultati da 200 con lista vuota; nessun 400 o 404.'
 *     parameters:
 *       - in: path
 *         name: letter
 *         required: true
 *         description: 'Lettera iniziale; usare symbol oppure %23 per numeri e simboli'
 *         schema:
 *           type: string
 *         example: A
 *       - in: query
 *         name: adult
 *         required: false
 *         description: 'hide per escludere i contenuti per adulti (rating R, R+, Rx) in query sul backend: conteggio, paginazione e schede per pagina li escludono gia'
 *         schema:
 *           type: string
 *           default: ''
 *           enum: ['', hide]
 *         example: hide
 *     responses:
 *       '200':
 *         description: 'Lista di anime con l''iniziale richiesta'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Anime'
 *             example:
 *               - malId: 1
 *                 title: Cowboy Bebop
 *       '500':
 *         description: 'Impossibile filtrare gli anime per iniziale'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Impossibile filtrare gli anime per iniziale.
 */
router.get('/api/anime/letter/:letter', async (req, res) => {
    try {
        let letter = req.params.letter;
        const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
        const response = await axios.get(`${POSTGRES_API_URL}/api/anime/initial/${apiParam}`, { params: { adult: adultParam(req) } });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Impossibile filtrare gli anime per iniziale." });
    }
});

/**
 * @swagger
 * /api/anime/filter:
 *   get:
 *     tags: [API Anime]
 *     summary: 'Filtro avanzato anime'
 *     description: 'Proxy verso Spring Boot GET /api/anime/filter: generi, lingua, iniziale, testo e adult=hide (esclusione contenuti per adulti in query, anche nel conteggio) si sommano e sono tutti opzionali. Nessun 400 o 404; timeout del backend uguale 504.'
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: size
 *         required: false
 *         description: 'Numero di elementi per pagina'
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *       - in: query
 *         name: genres
 *         required: false
 *         description: 'Generi separati da virgola'
 *         schema:
 *           type: string
 *           default: ''
 *         example: Action,Sci-Fi
 *       - in: query
 *         name: lang
 *         required: false
 *         description: 'Lingue di doppiaggio separate da virgola'
 *         schema:
 *           type: string
 *           default: ''
 *         example: Italian
 *       - in: query
 *         name: letter
 *         required: false
 *         description: 'Lettera iniziale del titolo'
 *         schema:
 *           type: string
 *           default: ''
 *         example: C
 *       - in: query
 *         name: q
 *         required: false
 *         description: 'Testo contenuto nel titolo'
 *         schema:
 *           type: string
 *           default: ''
 *         example: bebop
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato; se assente decide il backend'
 *         schema:
 *           type: string
 *           enum: [relevance, title-asc, title-desc, year-desc, year-asc]
 *         example: title-asc
 *       - in: query
 *         name: adult
 *         required: false
 *         description: 'hide per escludere i contenuti per adulti (rating R, R+, Rx) in query sul backend: conteggio, paginazione e schede per pagina li escludono gia'
 *         schema:
 *           type: string
 *           default: ''
 *           enum: ['', hide]
 *         example: hide
 *     responses:
 *       '200':
 *         description: 'Pagina di anime filtrati'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginaAnime'
 *             example:
 *               totalElements: 42
 *               totalPages: 3
 *               number: 0
 *               size: 20
 *       '500':
 *         description: 'Errore durante il filtraggio nel backend Java'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore durante il filtraggio nel backend Java
 *       '504':
 *         description: 'Timeout verso il backend Java'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Il backend sta impiegando troppo tempo a rispondere.
 */
router.get('/api/anime/filter', async (req, res) => {
    try {
        const { page = 0, size = 20, genres = '', lang = '', letter = '', q = '', sort = '' } = req.query;
        const response = await axios.get(`${POSTGRES_API_URL}/api/anime/filter`, {
            params: { page, size, genres, lang, letter, q, sort, adult: adultParam(req) },
            timeout: BACKEND_TIMEOUT_MS
        });
        res.json(response.data);
    } catch (error) {
        proxyError(res, error, "Errore durante il filtraggio nel backend Java");
    }
});

// ==========================================
// ROTTE FRONTEND E PROXY PER CHARACTERS E PEOPLE
// ==========================================

/**
 * @swagger
 * /api/characters:
 *   get:
 *     tags: [API Personaggi]
 *     summary: 'Lista paginata dei personaggi'
 *     description: 'Proxy verso Spring Boot GET /api/characters. Il backend non accetta un parametro letter su questa rotta: un eventuale letter in query viene ignorato dal Main Server, che inoltra solo page, size e sort. Per l''iniziale usare /api/characters/letter/{letter}. Nessun 400 o 404.'
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: size
 *         required: false
 *         description: 'Numero di elementi per pagina'
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato'
 *         schema:
 *           type: string
 *           default: name-asc
 *           enum: [name-asc, name-desc, favorites-desc]
 *         example: name-asc
 *     responses:
 *       '200':
 *         description: 'Pagina di personaggi'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginaPersonaggi'
 *             example:
 *               totalElements: 54321
 *               totalPages: 2717
 *               number: 0
 *               size: 20
 *       '500':
 *         description: 'Errore nel recupero dati Java'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore nel recupero dati Java
 */
router.get('/api/characters', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/characters`, {
            params: { page: req.query.page || 0, size: req.query.size || 20, sort: req.query.sort || 'name-asc' }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore nel recupero dati Java" });
    }
});

/**
 * @swagger
 * /api/characters/letter/{letter}:
 *   get:
 *     tags: [API Personaggi]
 *     summary: 'Personaggi per lettera iniziale'
 *     description: 'Proxy verso Spring Boot GET /api/characters/letter/{letter}: inoltra la lettera nel percorso e page, size e sort in query cosi come arrivano. BUG NOTO sul main attuale: la rotta risponde 500 Errore di comunicazione per ogni lettera, perche nel backend CharacterService.pageableFor ordina per la proprieta characterMalId su una query nativa senza ORDER BY e Spring Data la appende come colonna characterMalId, che non esiste (la colonna reale e character_mal_id). Inoltre la lettera # cerca nomi che iniziano con # e non i simboli. Nessun 400 o 404: ogni errore del backend diventa 500.'
 *     parameters:
 *       - in: path
 *         name: letter
 *         required: true
 *         description: 'Lettera iniziale; usare symbol oppure %23 per numeri e simboli'
 *         schema:
 *           type: string
 *         example: A
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: size
 *         required: false
 *         description: 'Numero di elementi per pagina'
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato, inoltrato al backend'
 *         schema:
 *           type: string
 *           default: name-asc
 *           enum: [name-asc, name-desc, favorites-desc]
 *         example: name-asc
 *     responses:
 *       '200':
 *         description: 'Pagina di personaggi con l''iniziale richiesta; sul main attuale non raggiungibile per il bug noto descritto sopra'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginaPersonaggi'
 *             example:
 *               totalElements: 100
 *               totalPages: 5
 *               number: 0
 *               size: 20
 *       '500':
 *         description: 'Errore di comunicazione con il backend; e la risposta attuale per ogni lettera, vedi descrizione'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore di comunicazione
 */
router.get('/api/characters/letter/:letter', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/characters/letter/${encodeURIComponent(req.params.letter)}`, { params: req.query });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore di comunicazione" });
    }
});

/**
 * @swagger
 * /api/characters/search:
 *   get:
 *     tags: [API Personaggi]
 *     summary: 'Ricerca personaggi per nome'
 *     description: 'Proxy verso Spring Boot GET /api/characters/search, inoltrando tutta la query. Il parametro q e obbligatorio per il backend: se manca, Spring Boot risponde 400 ma il Main Server lo maschera in 500 Errore di comunicazione, quindi qui non si osserva mai un 400. Nessun 404.'
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         description: 'Testo da cercare nel nome; obbligatorio per il backend'
 *         schema:
 *           type: string
 *         example: spike
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: size
 *         required: false
 *         description: 'Numero di elementi per pagina'
 *         schema:
 *           type: integer
 *           default: 20
 *         example: 20
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato'
 *         schema:
 *           type: string
 *           default: relevance
 *           enum: [relevance, name-asc, name-desc, favorites-desc]
 *         example: relevance
 *     responses:
 *       '200':
 *         description: 'Pagina di personaggi corrispondenti'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginaPersonaggi'
 *             example:
 *               totalElements: 3
 *               totalPages: 1
 *               number: 0
 *               size: 20
 *       '500':
 *         description: 'Errore di comunicazione, anche se manca q'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore di comunicazione
 */
router.get('/api/characters/search', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/characters/search`, { params: req.query });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore di comunicazione" });
    }
});

/**
 * @swagger
 * /characters:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Pagina elenco personaggi'
 *     description: 'Renderizza la pagina Personaggi. Il parametro letter viene inoltrato a Spring Boot GET /api/characters, che non lo dichiara e lo ignora: la prima renderizzazione e quindi sempre la lista completa, poi il client applica lettera, ricerca e ordinamento chiamando le rotte /api/characters. Nessun 400 o 404.'
 *     parameters:
 *       - in: query
 *         name: letter
 *         required: false
 *         description: 'Iniziale richiesta nella URL; ignorata dal backend in questa rotta'
 *         schema:
 *           type: string
 *         example: L
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *     responses:
 *       '200':
 *         description: 'Pagina HTML elenco personaggi'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore se il backend non risponde'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/characters', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0;
        const response = await axios.get(`${POSTGRES_API_URL}/api/characters?letter=${encodeURIComponent(letter)}&page=${page}&size=${PAGE_SIZE}`);
        const data = response.data;
        res.render('characters', { title: 'Personaggi', characters: data.content || data, currentLetter: letter, currentPage: (data.number || 0) + 1, prevPage: (data.number || 0) - 1, nextPage: (data.number || 0) + 1, isFirst: data.first, isLast: data.last });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare l\'elenco dei personaggi.');
    }
});

/**
 * @swagger
 * /characters/{id}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda dettaglio personaggio'
 *     description: 'Renderizza la scheda personaggio dai dettagli Spring Boot. E una delle poche rotte che distingue il 404 del backend dagli altri errori.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID MyAnimeList del personaggio'
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       '200':
 *         description: 'Pagina HTML di dettaglio personaggio'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '404':
 *         description: 'Pagina HTML personaggio non trovato'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore per gli altri errori del backend'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/characters/:id', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/characters/${req.params.id}/details`);
        const detailsData = response.data || {};
        const character = detailsData.character || {};
        res.render('character_detail', {
            ...detailsData,
            title: character.name || 'Scheda personaggio',
            character: { ...character, favoritesLabel: formatNumberIt(character.favorites) ?? character.favorites },
            appearances: (detailsData.appearances || []).map(a => ({ ...a, roleLabel: roleIt(a.role) })),
            voiceActors: (detailsData.voiceActors || []).map(a => ({ ...a, languageLabel: languageIt(a.language) }))
        });
    } catch (error) {
        if (error.response?.status === 404) {
            sendErrorPage(res, 404, 'Personaggio non trovato', 'Il personaggio richiesto non esiste nel catalogo.');
        } else {
            sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare la scheda di questo personaggio.');
        }
    }
});

/**
 * @swagger
 * /api/people:
 *   get:
 *     summary: Elenco paginato delle persone (doppiatori e staff)
 *     description: >
 *       Smistamento puro del Main Server: chiama con Axios il backend
 *       Spring Boot (/api/people oppure /api/people/search) e restituisce
 *       la pagina JSON così com'è. Ricerca e lettera sono alternative.
 *     tags: [Persone]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Ricerca testuale sul nome (alternativa a letter)
 *       - in: query
 *         name: letter
 *         schema: { type: string, pattern: '^([A-Z]|#|ALL)$' }
 *         description: Iniziale del nome, # per simboli/numeri, ALL per tutte
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 0, default: 0 }
 *         description: Pagina richiesta (da 0)
 *       - in: query
 *         name: size
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 12 }
 *         description: Schede per pagina
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [relevance, name-asc, name-desc, favorites-desc] }
 *         description: Ordinamento (relevance solo con q; predefinito relevance con q, name-asc senza)
 *     responses:
 *       200:
 *         description: Pagina di persone (content, totalElements, totalPages, number, first, last)
 *       400:
 *         description: Parametri non validi (pagina, dimensione, ordinamento, lettera, q con letter)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: 'Parametro page non valido: intero maggiore o uguale a 0.'
 *       404:
 *         description: Risorsa non trovata nel backend
 *       500:
 *         description: Errore di comunicazione con il backend
 *       504:
 *         description: Il backend non ha risposto entro il timeout
 */
router.get('/api/people', async (req, res) => {
    try {
        const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const letter = typeof req.query.letter === 'string' ? req.query.letter.toUpperCase() : '';
        const page = req.query.page === undefined ? 0 : Number(req.query.page);
        const size = req.query.size === undefined ? PAGE_SIZE : Number(req.query.size);
        const allowedSorts = ['relevance', 'name-asc', 'name-desc', 'favorites-desc'];
        const sort = req.query.sort || (search ? 'relevance' : 'name-asc');

        // Validazione parametri: errori del client, non del server (400)
        if (!Number.isInteger(page) || page < 0) {
            return res.status(400).json({ error: 'Parametro page non valido: intero maggiore o uguale a 0.' });
        }
        if (!Number.isInteger(size) || size < 1 || size > 100) {
            return res.status(400).json({ error: 'Parametro size non valido: intero tra 1 e 100.' });
        }
        if (!allowedSorts.includes(sort)) {
            return res.status(400).json({ error: `Parametro sort non valido: usare uno tra ${allowedSorts.join(', ')}.` });
        }
        if (sort === 'relevance' && !search) {
            return res.status(400).json({ error: 'Ordinamento relevance disponibile solo con una ricerca (q).' });
        }
        if (letter && letter !== 'ALL' && !/^([A-Z]|#)$/.test(letter)) {
            return res.status(400).json({ error: 'Parametro letter non valido: una lettera A-Z, # oppure ALL.' });
        }
        if (search && letter && letter !== 'ALL') {
            return res.status(400).json({ error: 'Ricerca (q) e lettera (letter) sono alternative: indicarne una sola.' });
        }

        // Smistamento puro: nessun accesso diretto ai database, solo Axios
        // verso il backend Spring Boot con gli stessi parametri che espone.
        const backendParams = { page, size, sort };
        let backendUrl = `${POSTGRES_API_URL}/api/people`;
        if (search) {
            backendUrl = `${POSTGRES_API_URL}/api/people/search`;
            backendParams.q = search;
        } else if (letter && letter !== 'ALL') {
            backendParams.letter = letter;
        }
        const response = await axios.get(backendUrl, { params: backendParams, timeout: BACKEND_TIMEOUT_MS });
        res.status(200).json(response.data);
    } catch (error) {
        // Status del backend inoltrati se sono errori del client (400/404);
        // timeout distinto (504, come nelle altre route proxy); resto 500.
        const backendStatus = error.response?.status;
        if (backendStatus === 400 || backendStatus === 404) {
            return res.status(backendStatus).json({ error: backendStatus === 404 ? 'Risorsa non trovata.' : 'Richiesta non valida.' });
        }
        proxyError(res, error, "Impossibile recuperare l'elenco delle persone dal backend Java");
    }
});

/**
 * @swagger
 * /people:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Pagina elenco persone (scheletro dinamico)'
 *     description: 'Renderizza lo scheletro Handlebars della sezione Persone; la lista arriva in JSON da /api/people via Axios dal browser, senza ricarica della pagina. Lo stato (ricerca, lettera, ordinamento, pagina) sta nella query string e nella cronologia del browser.'
 *     parameters:
 *       - in: query
 *         name: q
 *         required: false
 *         description: 'Testo da cercare nel nome; alternativa alla lettera'
 *         schema:
 *           type: string
 *         example: yuki
 *       - in: query
 *         name: letter
 *         required: false
 *         description: 'Iniziale del nome, # per simboli/numeri, ALL per tutte'
 *         schema:
 *           type: string
 *         example: A
 *       - in: query
 *         name: page
 *         required: false
 *         description: 'Numero della pagina, a partire da 0'
 *         schema:
 *           type: integer
 *           default: 0
 *         example: 0
 *       - in: query
 *         name: sort
 *         required: false
 *         description: 'Ordinamento dichiarato; predefinito relevance con ricerca, name-asc senza'
 *         schema:
 *           type: string
 *           enum: [relevance, name-asc, name-desc, favorites-desc]
 *         example: name-asc
 *     responses:
 *       '200':
 *         description: 'Pagina HTML elenco persone (scheletro)'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
// Scheletro Handlebars della sezione Persone: nessun dato dal backend in
// questa route, la lista arriva in JSON da /api/people via Axios dal
// browser (come Anime e Personaggi), senza ricarica della pagina.
router.get('/people', (req, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    res.render('people', { title: search ? `Persone · ricerca "${search}"` : 'Persone' });
});

/**
 * @swagger
 * /people/{id}:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Scheda dettaglio persona'
 *     description: 'Renderizza la scheda persona con ruoli di doppiaggio e staff. Distingue il 404 del backend dagli altri errori.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID MyAnimeList della persona'
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       '200':
 *         description: 'Pagina HTML di dettaglio persona'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '404':
 *         description: 'Pagina HTML persona non trovata'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 *       '500':
 *         description: 'Pagina HTML di errore per gli altri errori del backend'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/people/:id', async (req, res) => {
    try {
        const response = await axios.get(`${POSTGRES_API_URL}/api/people/${req.params.id}/details`);
        const detailsData = response.data || {};
        const person = detailsData.person || {};
        res.render('person_detail', {
            ...detailsData,
            title: person.name || 'Scheda persona',
            person: {
                ...person,
                birthday: formatDateIt(person.birthday) ?? person.birthday,
                favoritesLabel: formatNumberIt(person.favorites) ?? person.favorites
            },
            voiceRoles: (detailsData.voiceRoles || []).map(r => ({
                ...r, roleLabel: roleIt(r.role), languageLabel: languageIt(r.language)
            })),
            staffRoles: (detailsData.staffRoles || []).map(r => ({ ...r, positionLabel: positionIt(r.position) }))
        });
    } catch (error) {
        if (error.response?.status === 404) {
            sendErrorPage(res, 404, 'Persona non trovata', 'La persona richiesta non esiste nel catalogo.');
        } else {
            sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare la scheda di questa persona.');
        }
    }
});

// ==========================================
// CASE PRODUTTRICI (sezione in preparazione)
// ==========================================

/**
 * @swagger
 * /caseproduttrici:
 *   get:
 *     tags: [Pagine]
 *     summary: 'Pagina case produttrici'
 *     description: 'Sezione in preparazione: renderizza una pagina statica senza chiamare i backend, quindi risponde sempre 200 e non restituisce 400, 404 o 500.'
 *     responses:
 *       '200':
 *         description: 'Pagina HTML case produttrici'
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *             example:
 *               '<!DOCTYPE html><html lang="it">...</html>'
 */
router.get('/caseproduttrici', (req, res) => {
    res.render('caseproduttrici', { title: 'Case Produttrici' });
});

module.exports = router;
