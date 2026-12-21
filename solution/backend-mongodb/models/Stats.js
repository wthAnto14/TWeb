/**
 * Modello Mongoose del documento statistica utente, collezione stats.
 * I campi noti del dataset sono dichiarati esplicitamente; lo schema resta
 * le colonne extra del CSV non dichiarate vengono scartate dallo schema strict predefinito.
 */
const mongoose = require('mongoose');

const statsSchema = new mongoose.Schema({
    username: { type: String, index: true },
    user_id: { type: Number, index: true },
    days_watched: { type: Number, min: 0 },
    watching: { type: Number, min: 0 },
    mean_score: { type: Number, min: 0, max: 10 },
    score: { type: Number, min: 0, max: 10 }
});

module.exports = mongoose.model('Stats', statsSchema, 'stats');
