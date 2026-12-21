/**
 * Modello Mongoose di una raccomandazione anime-anime, collezione
 * recommendations. Recommendations.csv contiene solo la coppia
 * mal_id -> recommendation_mal_id: non e una raccomandazione personale.
 */
const mongoose = require('mongoose');

const animeRecommendationSchema = new mongoose.Schema({
    mal_id: { type: Number, required: true, index: true },
    recommendation_mal_id: { type: Number, required: true, index: true }
});

animeRecommendationSchema.index(
    { mal_id: 1, recommendation_mal_id: 1 },
    { unique: true }
);

module.exports = mongoose.model('AnimeRecommendation', animeRecommendationSchema, 'recommendations');
