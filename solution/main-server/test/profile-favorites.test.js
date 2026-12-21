const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Handlebars = require('handlebars');

test('contatore e pulsante preferiti sono unici per categoria, anche senza immagini', () => {
    const template = Handlebars.compile(fs.readFileSync(path.join(__dirname, '..', 'views', 'profile.handlebars'), 'utf8'));
    const item = (id, image) => ({ id, title: `Titolo ${id}`, image });
    const categories = ['anime', 'characters', 'people', 'companies'];
    const favorites = Object.fromEntries(categories.map(category => [category, [item(1, '/img.jpg'), item(2, null)]]));
    const favoriteTotals = Object.fromEntries(categories.map(category => [category, 20]));
    const favoritePagination = Object.fromEntries(categories.map(category => [category, { shown: 2, hasMore: true, nextCursor: `cursor-${category}` }]));
    const html = template({
        username: 'prova', favorites, favoriteTotals, favoritePagination,
        profile: {}, counts: {}, listEntries: [], listTotalEntries: 0,
        listShown: 0, listNextCursor: '', listHasMore: false,
        ratedCount: 0, meanScoreLabel: 'Non disponibile', unknownFavoriteTypes: []
    });

    for (const category of categories) {
        assert.equal((html.match(new RegExp(`id="favoriteShown-${category}"`, 'g')) || []).length, 1, category);
        assert.equal((html.match(new RegExp(`class="[^"]*favorite-more-btn[^"]*" data-category="${category}"`, 'g')) || []).length, 1, category);
        assert.match(html, new RegExp(`id="favoriteShown-${category}">2</span> di 20`));
    }
    assert.doesNotMatch(html, /<a[^>]*>(?:(?!<\/a>)[\s\S])*favorite-more-btn/);
});
