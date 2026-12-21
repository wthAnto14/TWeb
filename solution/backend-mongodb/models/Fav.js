/**
 * Modello Mongoose di un preferito, collezione favs.
 * Favs.csv contiene username, categoria e identificativo dell'elemento.
 */
const mongoose = require('mongoose');

const favSchema = new mongoose.Schema({
    username: { type: String, required: true, trim: true, index: true },
    fav_type: { type: String, required: true, trim: true },
    id: { type: Number, required: true }
});

favSchema.index({ username: 1, fav_type: 1, id: 1 });

module.exports = mongoose.model('Fav', favSchema, 'favs');
