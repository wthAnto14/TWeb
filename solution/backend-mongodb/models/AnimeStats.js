/**
 * Modello Mongoose delle statistiche aggregate di un anime, collezione
 * stats. Stats.csv contiene una riga per mal_id con conteggi per stato
 * e distribuzione dei voti da 1 a 10; non contiene statistiche utente.
 */
const mongoose = require('mongoose');

const count = { type: Number, min: 0, default: 0 };
const percentage = { type: Number, min: 0, max: 100, default: 0 };
const fields = {
    mal_id: { type: Number, required: true, unique: true, index: true },
    watching: count,
    completed: count,
    on_hold: count,
    dropped: count,
    plan_to_watch: count,
    total: count
};

for (let score = 1; score <= 10; score += 1) {
    fields[`score_${score}_votes`] = count;
    fields[`score_${score}_percentage`] = percentage;
}

const animeStatsSchema = new mongoose.Schema(fields);

module.exports = mongoose.model('AnimeStats', animeStatsSchema, 'stats');
