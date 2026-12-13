const express = require('express');
const router = express.Router();
const axios = require('axios');

// ==========================================
// ROTTE PRINCIPALI FRONTEND E FILTRI
// ==========================================

router.get('/', async (req, res) => {
    try {
        const [rispostaGeneri, rispostaLingue] = await Promise.all([
            axios.get('http://127.0.0.1:8080/api/anime/genres'),
            axios.get('http://127.0.0.1:8080/api/people/languages').catch(() => ({ data: [] }))
        ]);
        res.render('anime', { title: 'Anime Database - TWEB Project', allGenres: rispostaGeneri.data, allLanguages: rispostaLingue.data });
    } catch (error) {
        console.error("Errore filtri:", error.message);
        res.render('anime', { title: 'Anime Database - TWEB Project', allGenres: [], allLanguages: [] });
    }
});

router.get('/anime/letter/:letter', async (req, res) => {
    let letter = req.params.letter;
    const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
    try {
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/initial/${apiParam}`);
        res.render('anime', { title: `Anime con iniziale '${letter}'`, animeList: response.data, activeLetter: letter === 'symbol' ? '#' : letter });
    } catch (error) {
        res.status(500).send("<h1>Errore 500</h1><p>Impossibile filtrare gli anime per iniziale.</p>");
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
        const lingueDisponibili = [...new Set(voiceActorsData.map(actor => actor.language))].filter(Boolean).sort();

        let averageRating = "Nessuna valutazione";
        if (ratingsData && ratingsData.length > 0) {
            const sum = ratingsData.reduce((acc, curr) => acc + (Number(curr.rating) || 0), 0);
            averageRating = (sum / ratingsData.length).toFixed(1) + " / 10";
        }
        const recensioniReali = ratingsData.filter(r => r.reviewText && r.reviewText !== "Nessun commento lasciato dall'utente.");

        res.render('details', {
            title: `Dettagli - ${animeData.title || animeData.name || 'Scheda'}`,
            anime: animeData, characters: charactersData, voiceActors: voiceActorsData,
            availableLanguages: lingueDisponibili, staff: staffData, ratings: recensioniReali, averageRating: averageRating
        });
    } catch (error) {
        res.status(500).send("<h1>Errore 500</h1><p>Impossibile aggregare i dati statici e dinamici per questo anime.</p>");
    }
});

// ==========================================
// PROXY API VERSO SPRING BOOT (FONDAMENTALI PER I DATI)
// ==========================================

router.get('/api/anime', async (req, res) => {
    try {
        const page = req.query.page || 0;
        const size = req.query.size || 20;
        const response = await axios.get(`http://127.0.0.1:8080/api/anime?page=${page}&size=${size}`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend Java" });
    }
});

router.get('/api/anime/search', async (req, res) => {
    try {
        const searchQuery = req.query.q;
        if (!searchQuery) return res.json([]);
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/search`, { params: { query: searchQuery } });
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
        const { page = 0, size = 20, genres = '', lang = '', letter = '', q = '' } = req.query;
        const response = await axios.get('http://127.0.0.1:8080/api/anime/filter', {
            params: { page, size, genres, lang, letter, q }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: "Errore durante il filtraggio nel backend Java" });
    }
});

// ==========================================
// ROTTE FRONTEND E PROXY PER CHARACTERS E PEOPLE
// ==========================================

router.get('/api/characters', async (req, res) => {
    try {
        const response = await axios.get(`http://127.0.0.1:8080/api/characters?page=${req.query.page || 0}&size=${req.query.size || 20}`);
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
        const response = await axios.get(`http://localhost:8080/api/characters?letter=${letter}&page=${page}`);
        const data = response.data;
        res.render('characters', { characters: data.content || data, currentLetter: letter, currentPage: (data.number || 0) + 1, prevPage: (data.number || 0) - 1, nextPage: (data.number || 0) + 1, isFirst: data.first, isLast: data.last });
    } catch (error) {
        res.status(500).send("Errore server Node");
    }
});

router.get('/characters/:id', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/characters/${req.params.id}/details`);
        res.render('character_detail', response.data);
    } catch (error) {
        res.status(error.response?.status === 404 ? 404 : 500).send("Personaggio non trovato");
    }
});

router.get('/people', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0;
        const search = req.query.q || '';
        let apiUrl = `http://localhost:8080/api/people?page=${page}`;
        if (search) apiUrl = `http://localhost:8080/api/people/search?q=${encodeURIComponent(search)}&page=${page}`;
        else if (letter && letter !== 'ALL') apiUrl = `http://localhost:8080/api/people?letter=${encodeURIComponent(letter)}&page=${page}`;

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
            params.set('page', targetPage);
            return `/people?${params}`;
        };
        res.render('people', {
            people: peopleList, currentLetter: letter, searchQuery: search,
            // Chip del criterio attivo e lettera da evidenziare ("Tutti" solo senza criteri)
            activeFilterLabel: search ? `Ricerca: "${search}"` : (letter && letter !== 'ALL' ? `Iniziale: ${letter}` : ''),
            activeLetterForUi: search ? '' : (letter || 'ALL'),
            totalElements, totalPages, resultsLabel: totalElements === 1 ? 'risultato' : 'risultati',
            currentPage: (data.number || 0) + 1,
            prevPageUrl: pageUrl((data.number || 0) - 1), nextPageUrl: pageUrl((data.number || 0) + 1),
            isFirst: data.first, isLast: data.last
        });
    } catch (error) {
        res.status(500).send("Errore server Node");
    }
});

router.get('/people/:id', async (req, res) => {
    try {
        const response = await axios.get(`http://localhost:8080/api/people/${req.params.id}/details`);
        const detailsData = response.data;
        if (detailsData.person && detailsData.person.birthday && String(detailsData.person.birthday).includes('-')) {
            const dataGrezza = String(detailsData.person.birthday).substring(0, 10);
            const [anno, mese, giorno] = dataGrezza.split('-');
            detailsData.person.birthday = `${giorno}/${mese}/${anno}`;
        }
        res.render('person_detail', detailsData);
    } catch (error) {
        res.status(error.response?.status === 404 ? 404 : 500).send("Persona non trovata");
    }
});

module.exports = router;