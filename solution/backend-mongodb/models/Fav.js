/**
 * Modello Mongoose del documento preferito, collezione favs.
 * I campi usati dai controller sono dichiarati esplicitamente; lo schema
 * resta strict: false cosi' eventuali colonne extra del CSV sono conservate.
 */
const mongoose = require('mongoose');

const favSchema = new mongoose.Schema({
    username: { type: String, required: true, index: true },
    fav_type: { type: String, required: true },
    id: { type: Number, required: true }
}, { strict: false });

favSchema.index({ username: 1, fav_type: 1 });

module.exports = mongoose.model('Fav', favSchema, 'favs');
