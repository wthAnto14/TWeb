const express = require('express');
const router = express.Router();
const axios = require('axios');
const {
    formatNumberIt, formatDateIt, roleIt, languageIt, statusIt, typeIt,
    positionIt, ratingInfo, sendErrorPage
} = require('../utils/format-it');

// Schede per pagina uniformi in Anime, Personaggi e Persone (griglie a 3 e 4 colonne).
const PAGE_SIZE = 12;

// ==========================================
// ROTTE PRINCIPALI FRONTEND E FILTRI
// ==========================================

router.get('/', async (req, res) => {
    try {
        const [rispostaGeneri, rispostaLingue] = await Promise.all([
            axios.get('http://127.0.0.1:8080/api/anime/genres'),
            axios.get('http://127.0.0.1:8080/api/people/languages').catch(() => ({ data: [] }))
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

router.get('/anime/letter/:letter', async (req, res) => {
    let letter = req.params.letter;
    const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
    try {
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/initial/${apiParam}`);
        res.render('anime', { title: `Anime con iniziale ${letter === 'symbol' ? '#' : letter}`, animeList: response.data, activeLetter: letter === 'symbol' ? '#' : letter, allGenres: [], allLanguages: [] });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile filtrare gli anime per iniziale.');
    }
});

router.get('/anime/:id', async (req, res) => {
    const animeId = req.params.id;
    try {
        const [springBootResponse, charsResponse, peopleResponse, staffResponse, mongoDbResponse] = await Promise.all([
            axios.get(`http://127.0.0.1:8080/api/anime/${animeId}`),
            axios.get(`http://127.0.0.1:8080/api/characters/anime/${animeId}`).catch(() => ({ data: [] })),
            axios.get(`http://127.0.0.1:8080/api/people/anime/${animeId}`).catch(() => ({ data: [] })),
            axios.get(`http://127.0.0.1:8080/api/people/staff/anime/${animeId}`).catch(() => ({ data: [] })),
            axios.get(`http://127.0.0.1:3001/api/ratings/anime/${animeId}`).catch(() => ({ data: [] }))
        ]);

        const animeData = springBootResponse.data;
        const charactersData = charsResponse.data;
        const voiceActorsData = peopleResponse.data;
        const staffData = staffResponse.data;
        const ratingsData = mongoDbResponse.data;
        // Le lingue possono arrivare aggregate ("English, Japanese"):
        // il filtro deve offrire le singole lingue.
        const lingueDisponibili = [...new Set(voiceActorsData.flatMap(actor =>
            String(actor.language || '').split(',').map(lingua => lingua.trim())
        ))].filter(Boolean).sort();

        let averageRating = "Nessuna valutazione";
        if (ratingsData && ratingsData.length > 0) {
            const sum = ratingsData.reduce((acc, curr) => acc + (Number(curr.rating) || 0), 0);
            averageRating = formatNumberIt(sum / ratingsData.length, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " / 10";
        }
        const recensioniReali = ratingsData
            .filter(r => r.reviewText && r.reviewText !== "Nessun commento lasciato dall'utente.")
            .map(r => ({ ...r, ratingLabel: formatNumberIt(r.rating, { maximumFractionDigits: 1 }) ?? r.rating }));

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
            staff, ratings: recensioniReali, averageRating: averageRating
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

function proxyError(res, error, message) {
    if (error.code === 'ECONNABORTED') {
        return res.status(504).json({ error: "Il backend sta impiegando troppo tempo a rispondere." });
    }
    return res.status(500).json({ error: message });
}

router.get('/api/anime', async (req, res) => {
    try {
        const page = req.query.page || 0;
        const size = req.query.size || 20;
        const sort = req.query.sort || 'title-asc';
        const response = await axios.get('http://127.0.0.1:8080/api/anime', { params: { page, size, sort }, timeout: BACKEND_TIMEOUT_MS });
        res.json(response.data);
    } catch (error) {
        proxyError(res, error, "Impossibile recuperare i dati dal backend Java");
    }
});

router.get('/api/anime/search', async (req, res) => {
    try {
        const searchQuery = req.query.q;
        if (!searchQuery) return res.json([]);
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/search`, { params: { query: searchQuery, sort: req.query.sort || 'relevance' } });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore durante la ricerca nel backend Java" });
    }
});

router.get('/api/anime/letter/:letter', async (req, res) => {
    try {
        let letter = req.params.letter;
        const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/initial/${apiParam}`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Impossibile filtrare gli anime per iniziale." });
    }
});

router.get('/api/anime/filter', async (req, res) => {
    try {
        const { page = 0, size = 20, genres = '', lang = '', letter = '', q = '', sort = '' } = req.query;
        const response = await axios.get('http://127.0.0.1:8080/api/anime/filter', {
            params: { page, size, genres, lang, letter, q, sort },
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

router.get('/api/characters', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:8080/api/characters', {
            params: { page: req.query.page || 0, size: req.query.size || 20, sort: req.query.sort || 'name-asc' }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore nel recupero dati Java" });
    }
});

router.get('/api/characters/letter/:letter', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/characters/letter/${encodeURIComponent(req.params.letter)}`, { params: req.query });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore di comunicazione" });
    }
});

router.get('/api/characters/search', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/characters/search`, { params: req.query });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore di comunicazione" });
    }
});

router.get('/characters', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0;
        const response = await axios.get(`http://localhost:8080/api/characters?letter=${encodeURIComponent(letter)}&page=${page}&size=${PAGE_SIZE}`);
        const data = response.data;
        res.render('characters', { title: 'Personaggi', characters: data.content || data, currentLetter: letter, currentPage: (data.number || 0) + 1, prevPage: (data.number || 0) - 1, nextPage: (data.number || 0) + 1, isFirst: data.first, isLast: data.last });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare l\'elenco dei personaggi.');
    }
});

router.get('/characters/:id', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/characters/${req.params.id}/details`);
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

router.get('/people', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0;
        const search = req.query.q || '';
        // Ordinamento dichiarato: con ricerca il predefinito e' la rilevanza, altrimenti nome A-Z.
        // La rilevanza senza ricerca non ha senso: si torna al nome A-Z, come nelle altre liste.
        const allowedSorts = ['relevance', 'name-asc', 'name-desc', 'favorites-desc'];
        let sort = allowedSorts.includes(req.query.sort) ? req.query.sort : (search ? 'relevance' : 'name-asc');
        if (sort === 'relevance' && !search) sort = 'name-asc';
        let apiUrl = `http://localhost:8080/api/people?page=${page}&size=${PAGE_SIZE}&sort=${encodeURIComponent(sort)}`;
        if (search) apiUrl = `http://localhost:8080/api/people/search?q=${encodeURIComponent(search)}&page=${page}&size=${PAGE_SIZE}&sort=${encodeURIComponent(sort)}`;
        else if (letter && letter !== 'ALL') apiUrl = `http://localhost:8080/api/people?letter=${encodeURIComponent(letter)}&page=${page}&size=${PAGE_SIZE}&sort=${encodeURIComponent(sort)}`;

        const response = await axios.get(apiUrl);
        const data = response.data;
        const peopleList = data.content || data;
        const totalElements = data.totalElements ?? peopleList.length;
        const totalPages = Math.max(data.totalPages ?? 1, 1);
        // La paginazione conserva il criterio attivo (ricerca oppure lettera)
        const pageUrl = (targetPage) => {
            const params = new URLSearchParams();
            if (search) params.set('q', search);
            else if (letter && letter !== 'ALL') params.set('letter', letter);
            if (sort) params.set('sort', sort);
            if (targetPage > 0) params.set('page', targetPage);
            return `/people?${params}`;
        };
        res.render('people', {
            title: search ? `Persone · ricerca "${search}"` : 'Persone',
            people: peopleList, currentLetter: letter, searchQuery: search, currentSort: sort, currentSortForLetter: sort === 'relevance' ? 'name-asc' : sort,
            // Chip del criterio attivo e lettera da evidenziare ("Tutti" solo senza criteri)
            activeFilterLabel: search ? `Ricerca: "${search}"` : (letter && letter !== 'ALL' ? `Iniziale: ${letter}` : ''),
            activeLetterForUi: search ? '' : (letter || 'ALL'),
            totalElements, totalPages, resultsLabel: totalElements === 1 ? 'risultato' : 'risultati',
            currentPage: (data.number || 0) + 1,
            prevPageUrl: pageUrl((data.number || 0) - 1), nextPageUrl: pageUrl((data.number || 0) + 1),
            isFirst: data.first, isLast: data.last
        });
    } catch (error) {
        sendErrorPage(res, 500, 'Errore del server', 'Impossibile caricare l\'elenco delle persone.');
    }
});

router.get('/people/:id', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/people/${req.params.id}/details`);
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

router.get('/caseproduttrici', (req, res) => {
    res.render('caseproduttrici', { title: 'Case Produttrici - Anime Hub Gateway' });
});

module.exports = router;
