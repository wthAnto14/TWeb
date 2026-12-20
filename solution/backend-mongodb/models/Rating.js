/**
 * Modello Mongoose del documento recensione, collezione ratings.
 * I campi usati dai controller sono dichiarati esplicitamente; lo schema
 * le colonne extra del CSV non dichiarate vengono scartate dallo schema strict predefinito.
 */
const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
    user_id: { type: Number },
    username: { type: String },
    profile: { type: String },
    anime_id: { type: Number, index: true },
    anime_uid: { type: Number, index: true },
    anime_mal_id: { type: Number, index: true },
    rating: { type: Number, min: 0, max: 10 },
    score: { type: Number, min: 0, max: 10 },
    reviewText: { type: String },
    text: { type: String },
    comment: { type: String }
});

module.exports = mongoose.model('Rating', ratingSchema, 'ratings');
