const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const { engine } = require('express-handlebars');
const swaggerUi = require('swagger-ui-express');


const app = express();
const PORT = 3000;

// --- CONFIGURAZIONE MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- CONFIGURAZIONE HANDLEBARS ---
app.engine('handlebars', engine());
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Anime Database - Main API Gateway',
        version: '1.0.0',
        description: 'API Gateway centrale per il progetto TWEB. Inoltra le richieste ai server Spring Boot e MongoDB.'
    },
    servers: [
        { url: `http://localhost:${PORT}`, description: 'Main Node.js Express Server' }
    ],
    paths: {
        '/api/anime': {
            get: {
                summary: 'Recupera la lista degli anime',
                description: 'Inoltra la richiesta al server Spring Boot per ottenere gli anime paginati.',
                parameters: [
                    { in: 'query', name: 'page', schema: { type: 'integer' }, description: 'Numero della pagina (inizia da 0)' },
                    { in: 'query', name: 'size', schema: { type: 'integer' }, description: 'Numero di elementi per pagina' }
                ],
                responses: {
                    '200': { description: 'Lista di anime ottenuta con successo.' },
                    '500': { description: 'Errore di comunicazione con Spring Boot.' }
                }
            }
        },
        '/api/characters': {
            get: {
                summary: 'Recupera la lista dei personaggi',
                description: 'Inoltra la richiesta al server Spring Boot.',
                parameters: [
                    { in: 'query', name: 'page', schema: { type: 'integer' }, description: 'Numero della pagina (inizia da 0)' },
                    { in: 'query', name: 'size', schema: { type: 'integer' }, description: 'Numero di elementi per pagina' }
                ],
                responses: {
                    '200': { description: 'Lista di personaggi ottenuta con successo.' },
                    '500': { description: 'Errore di comunicazione con Spring Boot.' }
                }
            }
        },
        '/api/profiles': {
            get: {
                summary: 'Recupera i profili utente',
                description: 'Inoltra la richiesta al microservizio Express/MongoDB.',
                responses: {
                    '200': { description: 'Lista dei profili utente.' },
                    '500': { description: 'Errore di comunicazione con il server MongoDB.' }
                }
            }
        }
    }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- ROTTE DEL FRONTEND (HANDLEBARS) ---
app.get('/', async (req, res) => {
    try {
        // Interroghiamo Spring Boot per le liste uniche
        const requestGeneri = axios.get('http://127.0.0.1:8080/api/anime/genres');
        const requestLingue = axios.get('http://127.0.0.1:8080/api/people/languages');

        // Eseguiamo le chiamate in parallelo
        const [rispostaGeneri, rispostaLingue] = await Promise.all([requestGeneri, requestLingue]);

        res.render('anime', {
            title: 'Anime Database - TWEB Project',
            allGenres: rispostaGeneri.data,
            allLanguages: rispostaLingue.data
        });

    } catch (error) {
        console.error("Errore nel recupero dei filtri dinamici:", error.message);

        // Fallback: carica la home con liste vuote in caso di errore del backend
        res.render('anime', {
            title: 'Anime Database - TWEB Project',
            allGenres: [],
            allLanguages: []
        });
    }
});

/**
 * Rotta per filtrare gli anime in base all'iniziale (A-Z oppure #)
 */
app.get('/anime/letter/:letter', async (req, res) => {
    let letter = req.params.letter;
    
    // Gestiamo il cancelletto convertendolo nella parola 'symbol' per evitare problemi negli URL
    const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;

    try {
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/initial/${apiParam}`);
        
        res.render('anime', {
            title: `Anime con iniziale '${letter}'`,
            animeList: response.data,
            activeLetter: letter === 'symbol' ? '#' : letter
        });
    } catch (error) {
        console.error("Errore nel recupero anime per lettera:", error.message);
        res.status(500).send("<h1>Errore 500</h1><p>Impossibile filtrare gli anime per iniziale.</p>");
    }
});

// --- ROTTE API (PROXY VERSO I MICROSERVIZI) ---
app.get('/api/anime', async (req, res) => {
    try {
        const page = req.query.page || 0;
        const size = req.query.size || 20;
        const response = await axios.get(`http://127.0.0.1:8080/api/anime?page=${page}&size=${size}`);
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con Spring Boot (Anime):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend Java" });
    }
});

app.get('/api/characters', async (req, res) => {
    try {
        const page = req.query.page || 0;
        const size = req.query.size || 20;
        const response = await axios.get(`http://127.0.0.1:8080/api/characters?page=${page}&size=${size}`);
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con Spring Boot (Characters):", error.message);
        res.status(500).json({ error: "Errore nel recupero dei dati dei personaggi dal server Java" });
    }
});

// 1. Inoltro per la ricerca per LETTERA
app.get('/api/characters/letter/:letter', async (req, res) => {
    try {
        const { letter } = req.params;
        // Passo anche req.query per mantenere attivi page e size
        const response = await axios.get(`http://localhost:8080/api/characters/letter/${encodeURIComponent(letter)}`, {
            params: req.query
        });
        res.json(response.data);
    } catch (error) {
        console.error("Errore Gateway su filtro lettera personaggi:", error.message);
        res.status(500).json({ error: "Errore di comunicazione col backend Java" });
    }
});

// 2. Inoltro per la RICERCA testuale
app.get('/api/characters/search', async (req, res) => {
    try {
        // req.query conterrà 'q', 'page' e 'size'
        const response = await axios.get(`http://localhost:8080/api/characters/search`, {
            params: req.query
        });
        res.json(response.data);
    } catch (error) {
        console.error("Errore Gateway su ricerca personaggi:", error.message);
        res.status(500).json({ error: "Errore di comunicazione col backend Java" });
    }
});

app.get('/api/profiles', async (req, res) => {
    try {
        const response = await axios.get('http://127.0.0.1:3001/api/profiles');
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione con il server MongoDB (Profiles):", error.message);
        res.status(500).json({ error: "Impossibile recuperare i dati dal backend MongoDB" });
    }
});

// NUOVA ROTTA API: Ricerca anime per titolo
app.get('/api/anime/search', async (req, res) => {
    try {
        const searchQuery = req.query.q;
        if (!searchQuery) {
            return res.json([]); // Se la ricerca è vuota, restituisci array vuoto
        }
        
        // Passiamo la query al server Java
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/search`, {
            params: { query: searchQuery }
        });
        res.json(response.data);
    } catch (error) {
        console.error("Errore di comunicazione per la ricerca:", error.message);
        res.status(500).json({ error: "Errore durante la ricerca nel backend Java" });
    }
});

// ROTTA API: Recupera gli anime per lettera iniziale (proxy verso Spring Boot)
app.get('/api/anime/letter/:letter', async (req, res) => {
    try {
        let letter = req.params.letter;
        const apiParam = (letter === '#' || letter === '%23') ? 'symbol' : letter;
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/initial/${apiParam}`);
        res.json(response.data);
    } catch (error) {
        console.error("Errore nel recupero anime per lettera:", error.message);
        res.status(500).json({ error: "Impossibile filtrare gli anime per iniziale." });
    }
});

// Rotta Frontend: Scheda Profilo Utente
app.get('/profile/:username', async (req, res) => {
    try {
        const username = req.params.username;
        const response = await axios.get(`http://127.0.0.1:3001/api/users/${username}`);
        const userData = response.data;

        // Funzione potenziata per recuperare i dettagli da Spring Boot
        const enrichFavorites = async (list, endpoints) => {
            return await Promise.all((list || []).map(async (item) => {
                // Prova prima l'endpoint principale (es. characters), se fallisce prova l'alternativa (es. character)
                for (const endpoint of endpoints) {
                    try {
                        const res = await axios.get(`http://127.0.0.1:8080/api/${endpoint}/${item.id}`);
                        const data = res.data;
                        
                        // Cerca il nome provando tutte le proprietà tipiche usate in Spring Boot
                        const name = data.name || data.characterName || data.personName || data.full_name || data.title || data.mainTitle;
                        const image = data.imageUrl || data.image || data.image_url || null;
                        const nicknames = data.nicknames || [];

                        if (name) {
                            return { id: item.id, title: name, image: image };
                        }
                    } catch (err) {
                        // Se l'endpoint fallisce, il ciclo prosegue con l'alternativa
                    }
                }
                
                // Se tutti gli endpoint falliscono
                console.error(`Impossibile recuperare i dati per ID ${item.id} da Spring Boot`);
                return { id: item.id, title: `Dato Mancante (ID: ${item.id})`, image: null };
            }));
        };

        // Arricchimento in parallelo coprendo sia plurali che singolari
        const enrichedAnime = await enrichFavorites(userData.favorites.anime, ['anime']);
        const enrichedCharacters = await enrichFavorites(userData.favorites.characters, ['characters', 'character', 'personaggi']);
        const enrichedPeople = await enrichFavorites(userData.favorites.people, ['people', 'person', 'persons', 'persone']);
        
        const enrichedCompanies = await enrichFavorites(userData.favorites.companies, ['companies', 'company']);

        res.render('profile', {
            title: `Profilo Utente - ${username}`,
            profile: userData.profile,
            favorites: {
                anime: enrichedAnime,
                characters: enrichedCharacters,
                people: enrichedPeople,
                companies: enrichedCompanies
            }
        });
    } catch (error) {
        console.error("Errore nel caricamento del profilo:", error.message);
        res.status(404).send("<h1>Utente non trovato</h1>");
    }
});

/**
 * Rotta per la pagina di dettaglio di un singolo anime.
 * Aggrega i dati statici dell'anime, i personaggi (Spring Boot) e le recensioni (MongoDB).
 */
app.get('/anime/:id', async (req, res) => {
    const animeId = req.params.id;

    try {
        // 1. Richiesta dati generali dell'anime da Spring Boot (PostgreSQL)
        const springBootRequest = axios.get(`http://127.0.0.1:8080/api/anime/${animeId}`);
        
        // 2. NUOVA: Richiesta dei personaggi associati all'anime da Spring Boot (PostgreSQL)
        const springBootCharsRequest = axios.get(`http://127.0.0.1:8080/api/characters/anime/${animeId}`).catch(() => ({ data: [] }));

        // 3. chiamata per i doppiatori
        const springBootPeopleRequest = axios.get(`http://127.0.0.1:8080/api/people/anime/${animeId}`).catch(() => ({ data: [] }));
        
        // 4. richiesta per lo staff di produzione
        const springBootStaffRequest = axios.get(`http://127.0.0.1:8080/api/people/staff/anime/${animeId}`).catch(() => ({ data: [] }));

        // 5. Richiesta delle recensioni dal server MongoDB
        const mongoDbRequest = axios.get(`http://127.0.0.1:3001/api/ratings/anime/${animeId}`).catch(() => ({ data: [] }));

        // Eseguiamo tutte e tre le chiamate in parallelo per la massima efficienza
        const [springBootResponse, charsResponse, peopleResponse, staffResponse, mongoDbResponse] = await Promise.all([
            springBootRequest,
            springBootCharsRequest,
            springBootPeopleRequest,
            springBootStaffRequest,
            mongoDbRequest
        ]);

        const animeData = springBootResponse.data;
        const charactersData = charsResponse.data; // I dati dei personaggi ricevuti da Java
        const voiceActorsData = peopleResponse.data;
        const staffData = staffResponse.data;
        const ratingsData = mongoDbResponse.data;
        const lingueDisponibili = [...new Set(voiceActorsData.map(actor => actor.language))].filter(Boolean).sort();

        // Calcoliamo la media dei voti ricevuti da MongoDB
        let averageRating = "Nessuna valutazione";
        if (ratingsData && ratingsData.length > 0) {
            const sum = ratingsData.reduce((acc, curr) => acc + (Number(curr.rating) || 0), 0);
            averageRating = (sum / ratingsData.length).toFixed(1) + " / 10";
        }

        // Escludiamo le card con i commenti vuoti per pulire l'interfaccia
        const recensioniReali = ratingsData.filter(r => 
            r.reviewText && r.reviewText !== "Nessun commento lasciato dall'utente."
        );

        // Renderizziamo la pagina passando tutti i dati aggregati alla vista Handlebars
        res.render('details', {
            title: `Dettagli - ${animeData.title || animeData.name || 'Scheda'}`,
            anime: animeData,
            characters: charactersData,
            voiceActors: voiceActorsData, 
            availableLanguages: lingueDisponibili,
            staff: staffData, 
            ratings: recensioniReali,
            averageRating: averageRating
        });

    } catch (error) {
        console.error("Errore nel recupero dei dettagli aggregati:", error.message);
        res.status(500).send("<h1>Errore 500</h1><p>Impossibile aggregare i dati statici e dinamici per questo anime.</p>");
    }
});

// ROTTA API: Filtro per generi e lingue (senza più la lettera)
app.get('/api/anime/filter', async (req, res) => {
    try {
        const { page = 0, size = 20, genres = '', lang = '' } = req.query;

        // Chiamata a Spring Boot solo con generi e lingua
        const response = await axios.get(`http://127.0.0.1:8080/api/anime/filter?page=${page}&size=${size}&genres=${encodeURIComponent(genres)}&lang=${encodeURIComponent(lang)}`);
        res.json(response.data);
    } catch (error) {
        console.error("Errore filtro:", error.message);
        res.status(500).json({ error: "Errore durante il filtraggio nel backend Java" });
    }
});

// ==========================================
// ROTTE PER I PERSONAGGI (Node chiama Java)
// ==========================================

// 1. Pagina Generale (Lista)
app.get('/characters', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0; // Prende la pagina dall'URL, default 0

        const response = await axios.get(`http://localhost:8080/api/characters?letter=${letter}&page=${page}`);
        const data = response.data; // CORRETTO: con Axios si usa .data e non .json()

        res.render('characters', {
            characters: data.content || data,
            currentLetter: letter,
            // Variabili per gestire la barra della paginazione
            currentPage: (data.number || 0) + 1, // Spring Boot usa base 0, noi mostriamo 1, 2, 3...
            prevPage: (data.number || 0) - 1,
            nextPage: (data.number || 0) + 1,
            isFirst: data.first,
            isLast: data.last
        });
    } catch (error) {
        console.error("Errore Node nel recupero personaggi:", error.message);
        res.status(500).send("Errore server Node");
    }
});

// 2. Dettaglio Personaggio
app.get('/characters/:id', async (req, res) => {
    try {
        const charId = req.params.id;
        const response = await axios.get(`http://localhost:8080/api/characters/${charId}/details`);

        // Prende il pacchetto JSON preparato da Spring Boot
        const detailsData = response.data; // CORRETTO: con Axios si usa .data

        res.render('character_detail', detailsData);
    } catch (error) {
        // Se Spring Boot risponde con 404, Axios cattura l'errore qui
        if (error.response && error.response.status === 404) {
            return res.status(404).send("Personaggio non trovato nel database");
        }
        console.error("Errore Node nel recupero dettagli:", error.message);
        res.status(500).send("Errore server Node");
    }
});

// ==========================================
// ROTTE PER LE PERSONE (Node chiama Java)
// ==========================================

// 1. Pagina Generale (Lista)
app.get('/people', async (req, res) => {
    try {
        const letter = req.query.letter || '';
        const page = req.query.page || 0;
        const search = req.query.q || ''; // Aggiunto per la ricerca testuale

        // Costruisci l'URL dinamicamente (se c'è una ricerca testuale o una lettera)
        let apiUrl = `http://localhost:8080/api/people?page=${page}`;
        if (search) {
            apiUrl = `http://localhost:8080/api/people/search?q=${encodeURIComponent(search)}&page=${page}`;
        } else if (letter && letter !== 'ALL') {
            apiUrl = `http://localhost:8080/api/people?letter=${encodeURIComponent(letter)}&page=${page}`;
        }

        const response = await axios.get(apiUrl);
        const data = response.data;

        res.render('people', {
            people: data.content || data, // L'array da iterare con {{#each people}}
            currentLetter: letter,
            searchQuery: search,
            currentPage: (data.number || 0) + 1,
            prevPage: (data.number || 0) - 1,
            nextPage: (data.number || 0) + 1,
            isFirst: data.first,
            isLast: data.last
        });
    } catch (error) {
        console.error("Errore Node nel recupero persone:", error.message);
        res.status(500).send("Errore server Node");
    }
});

// 2. Dettaglio Persona
app.get('/people/:id', async (req, res) => {
    try {
        const personId = req.params.id;
        const response = await axios.get(`http://localhost:8080/api/people/${personId}/details`);

        const detailsData = response.data;

        // Formattazione data di nascita
        if (detailsData.person && detailsData.person.birthday) {
            // 1. Stampiamo nel terminale di Node il valore esatto ricevuto
            console.log("Data grezza ricevuta da Java:", detailsData.person.birthday);

            // 2. Convertiamo forzatamente in stringa e prendiamo SOLO i primi 10 caratteri (YYYY-MM-DD)
            const dataGrezza = String(detailsData.person.birthday).substring(0, 10);

            // 3. Se contiene i trattini, riformattiamo la data
            if (dataGrezza.includes('-')) {
                const [anno, mese, giorno] = dataGrezza.split('-');

                // 4. Sovrascrive il dato originale con il formato italiano
                detailsData.person.birthday = `${giorno}/${mese}/${anno}`;
            }
        }

        // Il render ora usa detailsData con la data "pulita"
        res.render('person_detail', detailsData);
    } catch (error) {
        if (error.response && error.response.status === 404) {
            return res.status(404).send("Persona non trovata nel database");
        }
        console.error("Errore Node nel recupero dettagli persona:", error.message);
        res.status(500).send("Errore server Node");
    }
});

// --- AVVIO DEL SERVER ---
app.listen(PORT, () => {
    console.log(`Main Server Express in ascolto sulla porta ${PORT}`);
    console.log(`- Pagina Web disponibile su: http://localhost:${PORT}`);
    console.log(`- Documentazione API Swagger su: http://localhost:${PORT}/api-docs`);
});