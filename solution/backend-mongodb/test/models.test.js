/**
 * Test di validazione degli schemi Mongoose, senza connessione al database:
 * la validazione avviene in memoria sul documento. Si eseguono con
 * npm test nella cartella solution/backend-mongodb, dopo npm install.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Rating = require('../models/Rating');
const Stats = require('../models/Stats');
const Fav = require('../models/Fav');

test('un voto fuori intervallo viene rifiutato dal validatore', async () => {
    const rating = new Rating({ username: 'prova', anime_id: 1, rating: 11 });
    await assert.rejects(rating.validate(), /rating/);
});

test('un voto valido supera la validazione e i campi extra vengono scartati', async () => {
    const rating = new Rating({ username: 'prova', anime_id: 1, rating: 8, colonna_extra: 'x' });
    await rating.validate();
    assert.equal(rating.colonna_extra, undefined);
});

test('statistiche negative o medie fuori scala vengono rifiutate', async () => {
    await assert.rejects(new Stats({ username: 'prova', days_watched: -1 }).validate(), /days_watched/);
    await assert.rejects(new Stats({ username: 'prova', mean_score: 12 }).validate(), /mean_score/);
});

test('un preferito senza campi obbligatori viene rifiutato', async () => {
    await assert.rejects(new Fav({ username: 'prova' }).validate(), /fav_type|id/);
});
