/**
 * Modello Mongoose del documento raccomandazione, collezione recommendations.
 * I campi noti del dataset sono dichiarati esplicitamente; lo schema resta
 * strict: false cosi' tutte le colonne del CSV sono conservate e restituite.
 */
const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema({
    username: { type: String, index: true },
    user_id: { type: Number, index: true },
    anime_id: { type: Number, index: true },
    recommended_anime_id: { type: Number, index: true },
    mal_id: { type: Number }
}, { strict: false });

module.exports = mongoose.model('Recommendation', recommendationSchema, 'recommendations');
