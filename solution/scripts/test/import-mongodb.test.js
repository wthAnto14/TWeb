const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DATASETS, rowToDocument } = require('../import-mongodb');

function dataset(key) {
    return DATASETS.find(item => item.key === key);
}

test('Ratings converte tipi reali e rifiuta stato sconosciuto', () => {
    const doc = rowToDocument(dataset('ratings'), {
        username: 'prova', anime_id: '1', status: 'completed', score: '0',
        is_rewatching: 'false', num_watched_episodes: '12'
    });
    assert.deepEqual(doc, {
        username: 'prova', anime_id: 1, status: 'completed', score: 0,
        is_rewatching: false, num_watched_episodes: 12
    });
    assert.throws(() => rowToDocument(dataset('ratings'), {
        username: 'prova', anime_id: '1', status: 'inventato', score: '8',
        is_rewatching: 'false', num_watched_episodes: '1'
    }), /valore non ammesso/);
});

test('Recommendations e Stats convertono tutti i campi numerici', () => {
    assert.deepEqual(rowToDocument(dataset('recommendations'), {
        mal_id: '1', recommendation_mal_id: '5'
    }), { mal_id: 1, recommendation_mal_id: 5 });

    const row = {
        mal_id: '1', watching: '2', completed: '8', on_hold: '1',
        dropped: '0', plan_to_watch: '3', total: '14'
    };
    for (let score = 1; score <= 10; score += 1) {
        row[`score_${score}_votes`] = String(score);
        row[`score_${score}_percentage`] = '10.5';
    }
    const doc = rowToDocument(dataset('stats'), row);
    assert.equal(doc.mal_id, 1);
    assert.equal(doc.score_10_votes, 10);
    assert.equal(doc.score_10_percentage, 10.5);
});

test('contratti CSV non dichiarano campi obsoleti', () => {
    const headers = DATASETS.flatMap(item => item.requiredHeaders);
    for (const obsolete of ['reviewText', 'recommended_anime_id', 'days_watched', 'mean_score']) {
        assert.equal(headers.includes(obsolete), false);
    }
});
