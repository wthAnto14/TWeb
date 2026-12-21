/**
 * Test controller senza database: modelli sostituiti con stub in memoria.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Fav = require('../models/Fav');
const UserAnimeListEntry = require('../models/UserAnimeListEntry');
const controller = require('../controllers/controller');

function fakeResponse() {
    return {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; }
    };
}

test('cursore afterId validato rigorosamente', () => {
    const { paginationParameters } = controller._test;
    let res = fakeResponse();
    assert.equal(paginationParameters({ query: { afterId: 'non-valido' } }, res), null);
    assert.equal(res.statusCode, 400);

    res = fakeResponse();
    assert.equal(paginationParameters({ query: { exclude: '507f1f77bcf86cd799439011' } }, res), null);
    assert.equal(res.statusCode, 400);

    const valid = paginationParameters(
        { query: { limit: '5', afterId: '507f1f77bcf86cd799439011' } },
        fakeResponse()
    );
    assert.equal(String(valid.afterId), '507f1f77bcf86cd799439011');
});

test('paginazione a cursore oltre 1000 voci senza duplicati o salti', async () => {
    const originalFind = UserAnimeListEntry.find;
    const docs = Array.from({ length: 1005 }, (_, index) => ({
        _id: new mongoose.Types.ObjectId(String(index + 1).padStart(24, '0')),
        username: 'prova',
        anime_id: index + 1,
        status: 'completed',
        score: 8,
        is_rewatching: false,
        num_watched_episodes: 1
    }));
    UserAnimeListEntry.find = (filter) => {
        let rows = docs.filter(doc => !filter._id || doc._id > filter._id.$gt);
        return {
            sort() { return this; },
            limit(limit) { rows = rows.slice(0, limit); return this; },
            lean: async () => rows
        };
    };
    try {
        const seen = [];
        let afterId = null;
        let hasMore = true;
        while (hasMore) {
            const page = await controller._test.listEntries({ username: 'prova' }, 20, afterId);
            seen.push(...page.entries.map(entry => entry.id));
            hasMore = page.hasMore;
            afterId = page.nextCursor ? new mongoose.Types.ObjectId(page.nextCursor) : null;
            if (!hasMore) assert.equal(page.entries.length, 5);
        }
        assert.equal(seen.length, 1005);
        assert.equal(new Set(seen).size, 1005);
        assert.deepEqual(seen, docs.map(doc => String(doc._id)));
    } finally {
        UserAnimeListEntry.find = originalFind;
    }
});

async function profileWith({ hasFavorite, unknownTypes, totalEntries }) {
    const originals = {
        favFind: Fav.find,
        favCount: Fav.countDocuments,
        favDistinct: Fav.distinct,
        favExists: Fav.exists,
        aggregate: UserAnimeListEntry.aggregate,
        find: UserAnimeListEntry.find
    };
    Fav.find = () => ({ sort() { return this; }, limit() { return this; }, lean: async () => [] });
    Fav.countDocuments = async () => 0;
    Fav.distinct = async () => unknownTypes;
    Fav.exists = async () => (hasFavorite ? { _id: new mongoose.Types.ObjectId() } : null);
    UserAnimeListEntry.aggregate = async (pipeline) => {
        const group = pipeline[1].$group;
        return group._id === null
            ? [{ totalEntries, ratedEntries: totalEntries, averageScore: totalEntries ? 8 : null }]
            : [];
    };
    UserAnimeListEntry.find = () => ({
        sort() { return this; },
        limit() { return this; },
        lean: async () => []
    });
    try {
        const res = fakeResponse();
        await controller.getUserProfile({ params: { username: 'prova' } }, res);
        assert.equal(res.statusCode, 200);
        return res.body;
    } finally {
        Fav.find = originals.favFind;
        Fav.countDocuments = originals.favCount;
        Fav.distinct = originals.favDistinct;
        Fav.exists = originals.favExists;
        UserAnimeListEntry.aggregate = originals.aggregate;
        UserAnimeListEntry.find = originals.find;
    }
}

test('esistenza profilo: categoria sconosciuta, solo lista, assente', async () => {
    const unknownOnly = await profileWith({
        hasFavorite: true, unknownTypes: ['categoria-nuova'], totalEntries: 0
    });
    assert.equal(unknownOnly.exists, true);
    assert.deepEqual(unknownOnly.unknownFavoriteTypes, ['categoria-nuova']);

    const listOnly = await profileWith({
        hasFavorite: false, unknownTypes: [], totalEntries: 1
    });
    assert.equal(listOnly.exists, true);

    const absent = await profileWith({
        hasFavorite: false, unknownTypes: [], totalEntries: 0
    });
    assert.equal(absent.exists, false);
});

test('preferiti paginati a cursore oltre 50 senza duplicati o salti in tutte le categorie', async () => {
    const originalFind = Fav.find;
    const types = ['anime', 'character', 'people', 'company'];
    const docs = types.flatMap((type, typeIndex) => Array.from({ length: 65 }, (_, index) => ({
        _id: new mongoose.Types.ObjectId(String(typeIndex * 1000 + index + 1).padStart(24, '0')),
        username: 'prova',
        fav_type: type,
        id: index + 1
    })));
    Fav.find = (filter) => {
        let rows = docs.filter(doc =>
            doc.username === filter.username
            && doc.fav_type === filter.fav_type
            && (!filter._id || doc._id > filter._id.$gt));
        return {
            sort() { return this; },
            limit(limit) { rows = rows.slice(0, limit); return this; },
            lean: async () => rows
        };
    };
    try {
        for (const type of types) {
            const expected = docs.filter(doc => doc.fav_type === type);
            const seen = [];
            let afterId = null;
            let hasMore = true;
            while (hasMore) {
                const page = await controller._test.favoritePage('prova', type, 12, afterId);
                seen.push(...page.items.map(item => item.entryId));
                hasMore = page.hasMore;
                afterId = page.nextCursor ? new mongoose.Types.ObjectId(page.nextCursor) : null;
            }
            assert.equal(seen.length, 65, type);
            assert.equal(new Set(seen).size, 65, type);
            assert.deepEqual(seen, expected.map(doc => String(doc._id)), type);
        }

        const invalid = fakeResponse();
        await controller.getUserFavorites(
            { params: { username: 'prova' }, query: { category: 'sconosciuta' } }, invalid
        );
        assert.equal(invalid.statusCode, 400);
    } finally {
        Fav.find = originalFind;
    }
});
