'use strict';

/**
 * Test statico (nessun database) della migrazione profiles e della
 * coerenza tra le tre dichiarazioni dello schema:
 *   1. DDL CREATE TABLE profiles in import-postgres.js;
 *   2. elenco colonne dell'importer (nome e tipo) per lo stesso dataset;
 *   3. entita' JPA UserProfile (@Column e tipo Java).
 * In piu' verifica che la migrazione aggiunga le cinque colonne dei
 * conteggi in modo idempotente (IF NOT EXISTS) senza eliminare nulla:
 * in particolare senza DROP di days_watched/mean_score.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.join(__dirname, '..', '..', '..');
const COUNT_COLUMNS = ['watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch'];

function readRepoFile(relativePath) {
    return fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');
}

/** Rimuove i commenti SQL (-- ...) per controllare solo il codice eseguibile. */
function stripSqlComments(sql) {
    return sql.replace(/--[^\n]*/g, '');
}

const migrationSql = stripSqlComments(
    readRepoFile('solution/backend-postgres/db/migrate-profiles-counts.sql')
);
const importerSource = readRepoFile('solution/scripts/import-postgres.js');
const userProfileSource = readRepoFile(
    'solution/backend-postgres/src/main/java/com/example/demo/model/entity/UserProfile.java'
);

/** Colonne (nome -> tipo SQL) dalla DDL profiles dell'importer. */
function ddlProfilesColumns() {
    const match = importerSource.match(
        /CREATE TABLE IF NOT EXISTS profiles \(([^)]*)\)/
    );
    assert.ok(match, 'DDL CREATE TABLE profiles non trovata in import-postgres.js');
    const columns = new Map();
    for (const line of match[1].split(',')) {
        const column = line.trim().match(/^(\w+)\s+([A-Z ]+?)(?:\s+PRIMARY KEY)?$/);
        assert.ok(column, `riga DDL profiles non riconosciuta: ${line.trim()}`);
        columns.set(column[1], column[2].trim());
    }
    return columns;
}

/** Colonne (nome -> tipo importer) dall'elenco del dataset profiles. */
function importerProfilesColumns() {
    const start = importerSource.indexOf("key: 'profiles'");
    assert.notEqual(start, -1, "dataset profiles non trovato in import-postgres.js");
    const segment = importerSource.slice(start, importerSource.indexOf('\n];', start));
    const columns = new Map();
    for (const match of segment.matchAll(/\{ name: '(\w+)', type: '(\w+)'/g)) {
        columns.set(match[1], match[2]);
    }
    assert.ok(columns.size > 0, 'nessuna colonna profiles trovata nell\'importer');
    return columns;
}

/** Colonne (nome -> tipo Java) dagli @Column dell'entita' JPA UserProfile. */
function jpaProfilesColumns() {
    const columns = new Map();
    const pattern =
        /@Column\(name = "(\w+)"\)\s*(?:@Schema\([^\n]*\)\s*)?private (\w+) \w+;/g;
    for (const match of userProfileSource.matchAll(pattern)) {
        columns.set(match[1], match[2]);
    }
    assert.ok(columns.size > 0, 'nessun @Column trovato in UserProfile.java');
    return columns;
}

test('migrazione profiles: cinque conteggi INTEGER con IF NOT EXISTS', () => {
    for (const column of COUNT_COLUMNS) {
        assert.match(
            migrationSql,
            new RegExp(
                `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ${column} INTEGER;`
            ),
            `manca l'aggiunta idempotente della colonna ${column}`
        );
    }
    const additions = migrationSql.match(/ADD COLUMN/g) || [];
    assert.equal(
        additions.length, COUNT_COLUMNS.length,
        'la migrazione deve aggiungere esattamente le cinque colonne dei conteggi'
    );
});

test('migrazione profiles: preserva dati e colonne precedenti, nessun DROP', () => {
    for (const forbidden of ['DROP', 'TRUNCATE', 'DELETE', 'UPDATE']) {
        assert.doesNotMatch(
            migrationSql,
            new RegExp(`\\b${forbidden}\\b`, 'i'),
            `la migrazione non deve contenere ${forbidden}`
        );
    }
    // days_watched/mean_score non vanno nemmeno nominate nel codice
    // eseguibile: restano nella tabella, ignorate dal nuovo schema.
    for (const legacy of ['days_watched', 'mean_score']) {
        assert.equal(
            migrationSql.includes(legacy), false,
            `la migrazione non deve toccare la colonna precedente ${legacy}`
        );
    }
});

test('coerenza colonne profiles tra DDL, importer e JPA UserProfile', () => {
    const ddl = ddlProfilesColumns();
    const importer = importerProfilesColumns();
    const jpa = jpaProfilesColumns();

    // Stesse colonne, nello stesso ordine, in tutte e tre le dichiarazioni.
    assert.deepEqual([...importer.keys()], [...ddl.keys()]);
    assert.deepEqual([...jpa.keys()], [...ddl.keys()]);

    // Tipi corrispondenti: text/TEXT/String e integer/INTEGER/Integer.
    const expected = {
        text: { ddl: 'TEXT', java: 'String' },
        integer: { ddl: 'INTEGER', java: 'Integer' }
    };
    for (const [name, importerType] of importer) {
        assert.ok(expected[importerType], `tipo importer inatteso per ${name}`);
        assert.equal(ddl.get(name), expected[importerType].ddl, `tipo DDL di ${name}`);
        assert.equal(jpa.get(name), expected[importerType].java, `tipo JPA di ${name}`);
    }

    // I conteggi migrati sono INTEGER in DDL e JPA, e le colonne dello
    // schema precedente non fanno piu' parte di nessuna dichiarazione.
    for (const column of COUNT_COLUMNS) {
        assert.equal(ddl.get(column), 'INTEGER');
        assert.equal(jpa.get(column), 'Integer');
    }
    for (const legacy of ['days_watched', 'mean_score']) {
        assert.equal(ddl.has(legacy), false);
        assert.equal(importer.has(legacy), false);
        assert.equal(jpa.has(legacy), false);
    }
});

test('README documenta ordine backup, migrazione, dry-run, verifica, import', () => {
    const readme = readRepoFile('README.md');
    assert.match(readme, /Installazione già popolata dai CSV: nessuna operazione strutturale/);
    const sectionStart = readme.indexOf('Solo schema precedente diverso dai CSV');
    assert.notEqual(sectionStart, -1, 'sezione migrazione assente nel README');
    const section = readme.slice(sectionStart);
    const steps = [
        '**Backup.**',
        '**Migrazione.**',
        'migrate-profiles-counts.sql',
        '**Dry-run.**',
        '**Verifica.**',
        '**Import.**'
    ];
    let previousIndex = -1;
    for (const step of steps) {
        const index = section.indexOf(step);
        assert.ok(index > previousIndex, `passo README fuori ordine o assente: ${step}`);
        previousIndex = index;
    }
    // Comportamento --append MongoDB documentato per entrambe le coppie.
    assert.match(section, /`recommendations` e `stats` \(idempotenti rispetto ai duplicati\)/);
    assert.match(section, /`ratings` e `favs` \(duplicati accumulati\)/);
});
