-- Indici per rendere veloci i filtri Anime (genere, lingua di doppiaggio,
-- lettera iniziale, ricerca nel titolo) e le ricerche testuali per token
-- di Persone e Personaggi (prima condizione ILIKE sul primo token).
--
-- Come usarlo (una sola volta, sul database tweb_anime_DB):
--   psql -U postgres -d tweb_anime_DB -f indexes.sql
-- Lo script è idempotente: si può rieseguire senza errori e non modifica
-- i dati, crea solo indici. La creazione può richiedere qualche secondo
-- sulle tabelle grandi; in alternativa aggiungere CONCURRENTLY a ogni
-- CREATE INDEX per non bloccare le scritture (in quel caso eseguire le
-- istruzioni una alla volta, fuori da una transazione).

-- Filtro per lingua di doppiaggio: la sottoquery
--   SELECT anime_mal_id FROM person_voice_works WHERE language = ANY(...)
-- diventa una scansione del solo indice. Serve anche all'elenco delle
-- lingue disponibili (SELECT DISTINCT language ...).
CREATE INDEX IF NOT EXISTS idx_person_voice_works_language_anime
    ON person_voice_works (language, anime_mal_id);

-- Schede di dettaglio (doppiatori/staff di un anime, ruoli di una persona):
-- ricerche per anime.
CREATE INDEX IF NOT EXISTS idx_person_voice_works_anime_language
    ON person_voice_works (anime_mal_id, language);

-- Ordinamento alfabetico e paginazione stabile della lista anime.
CREATE INDEX IF NOT EXISTS idx_anime_details_title
    ON anime_details (title, mal_id);

-- Ricerche per sottostringa (titolo contiene..., genere contiene...):
-- indici trigramma per ILIKE '%...%'. Richiedono l'estensione pg_trgm:
-- se l'utente del database non ha i permessi per crearla, eseguire la
-- prima riga come superuser oppure saltare questa sezione (i filtri
-- funzionano comunque, solo un po' più lenti sulle ricerche testuali).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_anime_details_title_trgm
    ON anime_details USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_anime_details_genres_trgm
    ON anime_details USING gin (genres gin_trgm_ops);

-- Ricerche per token sul nome (Persone e Personaggi): la condizione
-- ILIKE '%primo-token%' puo' restringere i candidati con l'indice
-- trigramma; gli altri token vengono verificati sulle righe candidate.
-- Senza questi indici le ricerche funzionano uguale, con scansione
-- completa della tabella.
CREATE INDEX IF NOT EXISTS idx_person_details_name_trgm
    ON person_details USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_characters_name_trgm
    ON characters USING gin (name gin_trgm_ops);

-- Aggiorna le statistiche così il pianificatore usa subito i nuovi indici.
ANALYZE anime_details;
ANALYZE person_voice_works;
ANALYZE person_details;
ANALYZE characters;
