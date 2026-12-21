/**
 * Modello Mongoose del documento preferito, collezione favs.
 * I campi usati dai controller sono dichiarati esplicitamente; lo schema
 * le colonne extra del CSV non dichiarate vengono scartate dallo schema strict predefinito.
 */
const mongoose = require('mongoose');

const favSchema = new mongoose.Schema({
    username: { type: String, required: true, trim: true, index: true },
    fav_type: { type: String, required: true, trim: true },
    id: { type: Number, required: true }
});

favSchema.index({ username: 1, fav_type: 1 });

module.exports = mongoose.model('Fav', favSchema, 'favs');
