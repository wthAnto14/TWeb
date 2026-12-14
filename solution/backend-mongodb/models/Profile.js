/**
 * Modello Mongoose del documento profilo, collezione profiles.
 * Lo schema non e rigido: i campi extra del dataset sono conservati.
 */
const mongoose = require('mongoose');
const profileSchema = new mongoose.Schema({}, { strict: false });
module.exports = mongoose.model('Profile', profileSchema, 'profiles');