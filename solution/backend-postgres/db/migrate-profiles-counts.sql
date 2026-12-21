-- Migrazione della tabella profiles allo schema di Profiles.csv.
--
-- Quando serve:
--   solo in uno scenario diverso da un'installazione gia' popolata dai
--   CSV: se nel database esiste una tabella profiles creata con lo
--   schema precedente (con days_watched/mean_score e senza i conteggi
--   anime per stato). Se profiles corrisponde gia' a Profiles.csv, con
--   watching/completed/on_hold/dropped/plan_to_watch, non eseguire
--   questo script e non fare operazioni strutturali. Su un database
--   nuovo non serve: import-postgres.js crea la tabella completa.
--
-- Perche' serve:
--   l'importer usa CREATE TABLE IF NOT EXISTS, che non altera una tabella
--   esistente; senza queste colonne l'INSERT dei profili e l'entita' JPA
--   UserProfile (che le dichiara) fallirebbero sullo schema precedente.
--
-- Cosa fa:
--   aggiunge, se mancano, le cinque colonne INTEGER dei conteggi per
--   stato dichiarati in Profiles.csv: watching, completed, on_hold,
--   dropped, plan_to_watch.
--
-- Garanzie:
--   * idempotente: ogni colonna e' aggiunta con IF NOT EXISTS, quindi
--     rieseguire lo script non da' errore e non cambia nulla;
--   * preserva i dati: nessuna riga viene cancellata o modificata e le
--     colonne precedenti days_watched/mean_score NON vengono eliminate
--     (restano nella tabella, ignorate da JPA e dall'importer, finche'
--     non si decide consapevolmente di rimuoverle in un secondo momento);
--   * non inventa valori: le nuove colonne nascono NULL e vengono
--     riempite solo dal successivo import di Profiles.csv. In particolare
--     watching non viene ricavato da days_watched ne' alcun conteggio da
--     mean_score, perche' sono grandezze diverse.
--
-- Ordine consigliato (dettagli nel README, sezione sul popolamento):
--   1. backup del database/tabella; 2. questa migrazione;
--   3. --dry-run degli importer; 4. verifica di colonne e conteggi;
--   5. import vero (per profiles senza --append, vedi README).
--
-- Uso (dalla root del repository):
--   psql -v ON_ERROR_STOP=1 -U postgres -d tweb_anime_DB \
--       -f solution/backend-postgres/db/migrate-profiles-counts.sql
-- Se la tabella profiles non esiste, lo script si ferma con errore:
-- e' il segnale che si sta migrando il database sbagliato oppure che
-- la migrazione non serve (database nuovo, vedi sopra).

BEGIN;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS watching INTEGER;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS completed INTEGER;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS on_hold INTEGER;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS dropped INTEGER;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan_to_watch INTEGER;

COMMIT;

-- Verifica di sola lettura: elenca le colonne dei conteggi con il loro
-- tipo. Devono comparire tutte e cinque, di tipo integer. Eventuali
-- colonne precedenti (days_watched, mean_score) restano presenti e non
-- compaiono in questo elenco perche' non fanno parte del nuovo schema.
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND column_name IN ('watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch')
ORDER BY column_name;
