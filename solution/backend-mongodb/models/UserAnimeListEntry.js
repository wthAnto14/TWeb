/**
 * Modello Mongoose di una voce della lista personale, collezione ratings.
 * Ratings.csv contiene username, anime, stato, voto eventuale, rewatching
 * ed episodi visti; non contiene recensioni testuali. Nel dataset uno
 * score pari a 0 indica voto non assegnato e viene esposto come null.
 */
const mongoose = require('mongoose');

const userAnimeListEntrySchema = new mongoose.Schema({
    username: { type: String, required: true, trim: true, index: true },
    anime_id: { type: Number, required: true, index: true },
    status: {
        type: String,
        trim: true,
        enum: ['watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch']
    },
    score: { type: Number, min: 0, max: 10, default: 0 },
    is_rewatching: { type: Boolean, default: false },
    num_watched_episodes: { type: Number, min: 0, default: 0 }
});

userAnimeListEntrySchema.index({ anime_id: 1, score: -1 });
userAnimeListEntrySchema.index({ username: 1, status: 1 });

module.exports = mongoose.model('UserAnimeListEntry', userAnimeListEntrySchema, 'ratings');
