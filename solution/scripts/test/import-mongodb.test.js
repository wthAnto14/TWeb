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

test('append con chiave univoca e idempotente e conta nuovi/aggiornati/identici', async () => {
    const fs = require('node:fs');
    const os = require('node:os');
    const path = require('node:path');
    const { loadIntoCollection } = require('../import-mongodb');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tweb-import-'));
    const filePath = path.join(dir, 'Recommendations.csv');
    fs.writeFileSync(filePath, 'mal_id,recommendation_mal_id\n1,5\n1,6\n');
    const store = new Map();
    const collection = {
        async bulkWrite(operations) {
            let upsertedCount = 0;
            let modifiedCount = 0;
            let matchedCount = 0;
            for (const operation of operations) {
                const document = operation.updateOne.update.$set;
                const key = `${document.mal_id}:${document.recommendation_mal_id}`;
                if (!store.has(key)) {
                    store.set(key, { ...document });
                    upsertedCount += 1;
                } else {
                    matchedCount += 1;
                    if (JSON.stringify(store.get(key)) !== JSON.stringify(document)) {
                        store.set(key, { ...document });
                        modifiedCount += 1;
                    }
                }
            }
            return { upsertedCount, modifiedCount, matchedCount };
        }
    };
    const plan = { dataset: dataset('recommendations'), filePath };
    assert.deepEqual(await loadIntoCollection(plan, collection, true),
        { rowCount: 2, inserted: 2, updated: 0, unchanged: 0 });
    assert.deepEqual(await loadIntoCollection(plan, collection, true),
        { rowCount: 2, inserted: 0, updated: 0, unchanged: 2 });
    assert.equal(store.size, 2);
    fs.rmSync(dir, { recursive: true, force: true });
});

test('indici ratings supportano filtro, cursore e riepilogo', () => {
    assert.deepEqual(dataset('ratings').indexes, [
        { username: 1, _id: 1, score: 1, status: 1 },
        { anime_id: 1, _id: 1, score: 1, status: 1 }
    ]);
    assert.deepEqual(dataset('recommendations').uniqueKey, ['mal_id', 'recommendation_mal_id']);
    assert.deepEqual(dataset('stats').uniqueKey, ['mal_id']);
});
