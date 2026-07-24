const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = 3001; 

app.use(cors());
app.use(express.json());

// Connessione al database NoSQL
mongoose.connect('mongodb://127.0.0.1:27017/tweb_anime_db')
    .then(() => console.log('Connesso con successo a MongoDB!'))
    .catch(err => console.error('Errore di connessione a MongoDB:', err));

// Definiamo lo Schema per poter interrogare la collezione dei profili
const profileSchema = new mongoose.Schema({
    username: String,
    gender: String,
    birthday: String,
    location: String,
    joined: String,
    watching: Number,
    completed: Number,
    on_hold: Number,
    dropped: Number,
    plan_to_watch: Number
});

const Profile = mongoose.model('Profile', profileSchema);

// Nuova rotta per leggere i profili
app.get('/api/profiles', async (req, res) => {
    try {
        // Limitiamo a 100 risultati per evitare di appesantire il browser durante i test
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
}, { strict: false }); // <-- Questo comando disattiva il blocco delle colonne non dichiarate
// Forza la lettura sulla collezione "Ratings"
const Rating = mongoose.model('rating', ratingSchema, 'ratings');

// --- ROTTA PER RECUPERARE LE RECENSIONI DI UN ANIME ---
app.get('/api/ratings/anime/:id', async (req, res) => {
    try {
        const idDaCercare = Number(req.params.id);
        
        // 1. Cerchiamo usando più nomi colonna possibili (per coprire le varianti dei CSV)
        // 2. Usiamo .limit(30) per mostrare solo le prime 30 ed evitare che il browser esploda
        const ratingsDB = await Rating.find({
            $or: [
                { anime_id: idDaCercare },
                { anime_uid: idDaCercare },
                { anime_mal_id: idDaCercare }
            ]
        }).limit(5);
        
        // 3. Mappiamo i dati usando ESATTAMENTE i nomi che Handlebars si aspetta
        const ratingsFormattati = ratingsDB.map(r => ({
            // Se non hai la colonna username nel CSV ratings, usiamo direttamente il user_id
            username: r.username || r.profile || r.user_id || 'Utente_Sconosciuto',
            // Prende il voto a prescindere da come si chiama la colonna
            rating: r.rating || r.score || 0, 
            // Prende il testo della recensione
            reviewText: r.reviewText || r.text || r.comment || "Recensione rilasciata senza un commento testuale."
        }));

        res.json(ratingsFormattati);
    } catch (error) {
        console.error("Errore nel recupero delle recensioni:", error);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
});

// --- ROTTA PER LEGGERE IL PROFILO DEL SINGOLO UTENTE ---
app.get('/api/users/:username', async (req, res) => {
    try {
        const userParam = req.params.username;
        
        // Cerchiamo l'utente sia per username testuale che per ID numerico
        const profileData = await Profile.findOne({ 
            $or: [ 
                { username: userParam }, 
                { user_id: Number(userParam) || -1 } 
            ]
        });

        if (!profileData) {
            return res.status(404).json({ error: "Utente non trovato" });
        }

        res.json({
            profile: profileData,
            favorites: [], // Predisposti per i prossimi CSV
            statistics: [] // Predisposti per i prossimi CSV
        });
    } catch (error) {
        console.error("Errore nel recupero dell'utente:", error.message);
        res.status(500).json({ error: "Errore interno del server MongoDB" });
    }
});

app.listen(PORT, () => {
    console.log(`Server MongoDB in ascolto sulla porta ${PORT}`);
});