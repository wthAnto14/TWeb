/**
 * Modello Mongoose del documento recensione, collezione ratings.
 * I campi usati dai controller sono dichiarati esplicitamente; lo schema
 * resta strict: false cosi' eventuali colonne extra del CSV sono conservate.
 */
const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
    user_id: { type: Number },
    username: { type: String },
    profile: { type: String },
    anime_id: { type: Number, index: true },
    anime_uid: { type: Number, index: true },
    anime_mal_id: { type: Number, index: true },
    rating: { type: Number },
    score: { type: Number },
    reviewText: { type: String },
    text: { type: String },
    comment: { type: String }
}, { strict: false });

module.exports = mongoose.model('Rating', ratingSchema, 'ratings');
