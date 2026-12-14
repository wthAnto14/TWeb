/**
 * Modello Mongoose del documento recensione, collezione ratings.
 * Lo schema non e rigido: i campi extra del dataset sono conservati.
 */
const mongoose = require('mongoose');
const ratingSchema = new mongoose.Schema({
    user_id: { type: Number, required: true },
    anime_id: { type: Number, required: true },
    rating: { type: Number, required: true },
    reviewText: { type: String }
}, { strict: false });
module.exports = mongoose.model('Rating', ratingSchema, 'ratings');