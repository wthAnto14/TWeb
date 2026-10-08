const mongoose = require('mongoose');
const favSchema = new mongoose.Schema({}, { strict: false });
module.exports = mongoose.model('Fav', favSchema, 'favs');