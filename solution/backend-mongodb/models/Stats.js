/**
 * Modello Mongoose del documento statistica utente, collezione stats.
 * I campi noti del dataset sono dichiarati esplicitamente; lo schema resta
 * strict: false cosi' tutte le colonne del CSV sono conservate e restituite.
 */
const mongoose = require('mongoose');

const statsSchema = new mongoose.Schema({
    username: { type: String, index: true },
    user_id: { type: Number, index: true },
    days_watched: { type: Number },
    watching: { type: Number },
    mean_score: { type: Number },
    score: { type: Number }
}, { strict: false });

module.exports = mongoose.model('Stats', statsSchema, 'stats');
