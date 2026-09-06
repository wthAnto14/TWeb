const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express'); // AGGIUNGI QUESTO

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'MongoDB Microservice API',
        version: '1.0.0',
        description: 'Microservizio per la gestione dei dati dinamici: Profili, Preferiti e Recensioni (Ratings).'
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    paths: {
        '/api/profiles': {
            get: {
                summary: 'Ottiene i primi 100 profili',
                responses: { '200': { description: 'Lista profili' } }
            }
        },
        '/api/ratings/anime/{id}': {
            get: {
                summary: 'Ottiene le recensioni di un anime',
                parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
                responses: { '200': { description: 'Lista recensioni formattate per Handlebars' } }
            }
        },
        '/api/users/{username}': {
            get: {
                summary: 'Ottiene profilo e preferiti di un utente',
                parameters: [{ in: 'path', name: 'username', required: true, schema: { type: 'string' } }],
                responses: { '200': { description: 'Dati utente completi' } }
            }
        }
    }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Connessione al database NoSQL
mongoose.connect('mongodb://127.0.0.1:27017/tweb_anime_db')
    .then(() => console.log('Connesso con successo a MongoDB!'))
    .catch(err => console.error('Errore di connessione a MongoDB:', err));

// --- SCHEMI E MODELLI PROFILI E PREFERITI ---
// { strict: false } permette a Mongoose di leggere tutti i campi presenti su MongoDB senza filtrarli
const profileSchema = new mongoose.Schema({}, { strict: false });
const Profile = mongoose.model('Profile', profileSchema, 'profiles');

const favSchema = new mongoose.Schema({}, { strict: false });
const Fav = mongoose.model('Fav', favSchema, 'favs');

// Rotta per leggere i primi 100 profili
app.get('/api/profiles', async (req, res) => {
    try {
        const profiles = await Profile.find().limit(100);
        res.json(profiles);
    } catch (error) {
        console.error("Errore nel recupero dei profili:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
});

// --- MODELLO RATINGS (RECENSIONI) ---
const ratingSchema = new mongoose.Schema({
    user_id: { type: Number, required: true },
    anime_id: { type: Number, required: true }, 
    rating: { type: Number, required: true },
    reviewText: { type: String }
}, { strict: false });
const Rating = mongoose.model('rating', ratingSchema, 'ratings');

// --- ROTTA PER RECUPERARE LE RECENSIONI DI UN ANIME ---
app.get('/api/ratings/anime/:id', async (req, res) => {
    try {
        const idDaCercare = Number(req.params.id);
        
        // 1. Cerchiamo usando più nomi colonna possibili (per coprire le varianti dei CSV)
        // 2. Usiamo .limit(5) per mostrare solo le prime 5 recensioni
        const ratingsDB = await Rating.find({
            $or: [
                { anime_id: idDaCercare },
                { anime_uid: idDaCercare },
                { anime_mal_id: idDaCercare }
            ]
        }).limit(5);
        
        // 3. Mappiamo i dati usando ESATTAMENTE i nomi che Handlebars si aspetta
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
});

// --- ROTTA UTENTE COMPLETA (PROFILO + PREFERITI ANIME) ---
app.get('/api/users/:username', async (req, res) => {
    try {
        const username = req.params.username;

        const profileData = await Profile.findOne({ username: username }).lean();
        if (!profileData) {
            return res.status(404).json({ error: "Utente non trovato" });
        }

        // Rimuoviamo il filtro fav_type per prenderli TUTTI (limite a 50 per evitare lag)
        const favsData = await Fav.find({ username: username }).limit(50).lean();

        // Raggruppiamo i preferiti nelle 4 categorie del DB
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
});

app.listen(PORT, () => {
    console.log(`Server MongoDB in ascolto sulla porta ${PORT}`);
});