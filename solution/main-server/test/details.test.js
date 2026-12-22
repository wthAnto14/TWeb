const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Handlebars = require('handlebars');

const template = Handlebars.compile(
    fs.readFileSync(path.join(__dirname, '..', 'views', 'details.handlebars'), 'utf8')
);

function render(overrides = {}) {
    return template({
        anime: { title: 'Prova', image_url: null },
        averageScoreLabel: '8,2 / 10',
        characters: [], voiceActors: [], staff: [], availableLanguages: [],
        listEntries: [], listTotalEntries: 0, listRatedEntries: 0,
        listTotalEntriesLabel: '0', listRatedEntriesLabel: '0',
        listShown: 0, hasMoreListEntries: false, listNextCursor: '',
        animeId: 1, animeStats: null, recommendations: [],
        ...overrides
    });
}

test('statistiche aggregate: card conteggi e barre distribuzione senza testi dataset', () => {
    const cards = ['Utenti totali', 'In visione', 'Completati', 'In pausa', 'Abbandonati', 'Da vedere']
        .map(label => ({ label, valueLabel: '1.000', shareLabel: '10% del totale' }));
    const scoreDistribution = Array.from({ length: 10 }, (_, i) => ({
        score: i + 1, votesLabel: '100', percentageLabel: '10', barValue: 10
    }));
    const html = render({
        animeStats: { cards, scoreDistribution },
        recommendations: [{ id: 5, title: 'Consigliato', image: null }],
        listTotalEntries: 120, listRatedEntries: 90,
        listTotalEntriesLabel: '120', listRatedEntriesLabel: '90', listShown: 5,
        hasMoreListEntries: true, listNextCursor: 'cursor'
    });

    for (const label of ['Utenti totali', 'In visione', 'Completati', 'In pausa', 'Abbandonati', 'Da vedere']) {
        assert.match(html, new RegExp(label));
    }
    assert.equal((html.match(/class="barra-voti/g) || []).length, 10);
    assert.match(html, /90 voti assegnati su 120 voci in lista/);
    assert.match(html, /su 90 voti assegnati/);
    assert.match(html, /id="moreListEntriesBtn"/);
    assert.doesNotMatch(html, /\.csv|Nel dataset|relazione anime-anime/i);
});

test('statistiche assenti e nessuna raccomandazione: messaggi naturali', () => {
    const html = render();
    assert.match(html, /Statistiche non disponibili per questo anime/);
    assert.match(html, /Nessun anime raccomandato/);
    assert.match(html, /Nessuna voce di lista personale/);
    assert.doesNotMatch(html, /\.csv|Nel dataset|relazione anime-anime/i);
});
