/**
 * Test delle utility di formattazione e della configurazione.
 * Si eseguono con il test runner integrato di Node, senza database:
 * npm test nella cartella solution/main-server.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { formatNumberIt, formatDateIt, ratingInfo, languageIt } = require('../utils/format-it');
const { POSTGRES_API_URL, MONGO_API_URL, CORS_ORIGINS } = require('../config');

test('formatNumberIt usa i separatori italiani e scarta i non numerici', () => {
    assert.equal(formatNumberIt(12345.6), '12.345,6');
    assert.equal(formatNumberIt('non numerico'), null);
    assert.equal(formatNumberIt(null), null);
});

test('formatDateIt formatta le date note e lascia intatte le altre', () => {
    assert.equal(formatDateIt('2020-01-12'), '12 gennaio 2020');
    assert.equal(formatDateIt('data ignota'), 'data ignota');
    assert.equal(formatDateIt('N/A'), null);
});

test('ratingInfo riconosce i contenuti per adulti senza inventare classificazioni', () => {
    assert.equal(ratingInfo('Rx - Hentai').isAdult, true);
    assert.equal(ratingInfo('PG-13 - Teens 13 or older').isAdult, false);
    assert.equal(ratingInfo(null).badgeLabel, null);
});

test('languageIt traduce le lingue note e conserva le altre', () => {
    assert.equal(languageIt('Japanese'), 'Giapponese');
    assert.equal(languageIt('Klingon'), 'Klingon');
});

test('la configurazione predefinita punta ai backend locali documentati', () => {
    assert.match(POSTGRES_API_URL, /^https?:\/\//);
    assert.match(MONGO_API_URL, /^https?:\/\//);
    assert.ok(CORS_ORIGINS.length > 0);
    assert.ok(CORS_ORIGINS.every((origin) => origin.startsWith('http')));
});
