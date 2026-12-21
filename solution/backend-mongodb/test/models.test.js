/**
 * Test di validazione degli schemi Mongoose, senza connessione al database.
 * Esecuzione: npm test in solution/backend-mongodb, dopo npm install.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const UserAnimeListEntry = require('../models/UserAnimeListEntry');
const AnimeRecommendation = require('../models/AnimeRecommendation');
const AnimeStats = require('../models/AnimeStats');
const Fav = require('../models/Fav');

test('voce lista valida e campi recensione obsoleti scartati', async () => {
    const entry = new UserAnimeListEntry({
        username: 'prova', anime_id: 1, status: 'completed', score: 8,
        is_rewatching: false, num_watched_episodes: 12, reviewText: 'inventata'
    });
    await entry.validate();
    assert.equal(entry.reviewText, undefined);
});

test('score fuori intervallo e stato sconosciuto vengono rifiutati', async () => {
    await assert.rejects(
        new UserAnimeListEntry({ username: 'prova', anime_id: 1, score: 11 }).validate(),
        /score/
    );
    await assert.rejects(
        new UserAnimeListEntry({ username: 'prova', anime_id: 1, status: 'inventato' }).validate(),
        /status/
    );
});

test('raccomandazione richiede entrambi gli id anime', async () => {
    await new AnimeRecommendation({ mal_id: 1, recommendation_mal_id: 5 }).validate();
    await assert.rejects(
        new AnimeRecommendation({ mal_id: 1, username: 'prova' }).validate(),
        /recommendation_mal_id/
    );
});

test('statistiche aggregate per anime con distribuzione voti', async () => {
    const stats = new AnimeStats({
        mal_id: 1, watching: 2, completed: 8, total: 10,
        score_9_votes: 4, score_9_percentage: 50, username: 'prova'
    });
    await stats.validate();
    assert.equal(stats.username, undefined);
    await assert.rejects(new AnimeStats({ mal_id: 1, completed: -1 }).validate(), /completed/);
    await assert.rejects(new AnimeStats({ mal_id: 1, score_9_percentage: 101 }).validate(), /score_9_percentage/);
});

test('un preferito senza campi obbligatori viene rifiutato', async () => {
    await assert.rejects(new Fav({ username: 'prova' }).validate(), /fav_type|id/);
});

test('connessione Mongoose senza creazione automatica degli indici', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'databases', 'database.js'), 'utf8');
    assert.match(source, /mongoose\.connect\([^)]*\{ autoIndex: false \}\)/);
});
