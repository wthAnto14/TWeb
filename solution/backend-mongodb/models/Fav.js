/**
 * Modello Mongoose del documento preferito, collezione favs.
 * Lo schema non e rigido: i campi extra del dataset sono conservati.
 */
const mongoose = require('mongoose');
const favSchema = new mongoose.Schema({}, { strict: false });
module.exports = mongoose.model('Fav', favSchema, 'favs');