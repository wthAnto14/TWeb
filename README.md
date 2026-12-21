# 🎬 Anime Hub Gateway — Progetto TWEB 2025/2026

Progetto per l'esame di Tecnologie Web (TWEB) presso UniTO: piattaforma web per esplorare un catalogo di anime, personaggi, doppiatori/staff, profili utente, preferiti, liste personali, statistiche aggregate e raccomandazioni anime-anime, con architettura a tre server e due database.

## 👥 Gruppo di lavoro

* **Antonio Bartolomeo** — Matricola: 1096222
* **Alessandro Mavar** — Matricola: 1111049

---

## 🏗️ Architettura e porte

| Componente | Cartella | Tecnologia | Porta | Database |
|---|---|---|---|---|
| Main Server (frontend + smistamento) | `solution/main-server` | Node.js / Express, Handlebars, Bootstrap 5, Axios | **3000** | nessuno (chiama i due server dati) |
| Server dati statici | `solution/backend-postgres` | Java / Spring Boot, JPA/Hibernate | **8080** | PostgreSQL, porta 5432, database `tweb_anime_DB` |
| Server dati dinamici | `solution/backend-mongodb` | Node.js / Express, Mongoose | **3001** | MongoDB, porta 27017, database `tweb_anime_db` |
| Script di popolamento | `solution/scripts` | Node.js | — | scrive in PostgreSQL e MongoDB (vedi sotto) |

Il browser parla solo con il Main Server (porta 3000); il Main Server interroga con Axios il server Spring Boot (8080) e il server MongoDB (3001) e aggrega le risposte JSON.

## 📁 Struttura del repository

```text
.
├── README.md                  <- questo file
├── report/                    <- report tecnico (PDF)
├── Self Assessment Form - TWEB.xlsx
└── solution/
    ├── main-server/           <- Main Server Express (porta 3000), avvio da bin/www
    ├── backend-postgres/      <- Spring Boot + PostgreSQL (porta 8080)
    │   └── db/
    │       ├── indexes.sql    <- indici PostgreSQL da eseguire una volta
    │       └── migrate-profiles-counts.sql
    │                          <- migrazione idempotente di una tabella profiles
    │                             creata con lo schema precedente (vedi sotto)
    ├── backend-mongodb/       <- Express + MongoDB (porta 3001), avvio da bin/www
    └── scripts/               <- popolamento dei database dai CSV locali
        ├── import-postgres.js
        └── import-mongodb.js
```

> **I file CSV non stanno nel repository** (sono alcuni GB): vanno tenuti in una cartella locale e passati agli script di popolamento, come spiegato sotto.

---

## ✅ Prerequisiti

* **Node.js 20 o superiore** (con `npm`) — per Main Server, server MongoDB e script di popolamento.
* **JDK 17 o superiore** — per Spring Boot; Gradle non va installato, si usa il wrapper (`gradlew`) incluso nel progetto.
* **PostgreSQL** avviato in locale sulla porta 5432, con il client `psql` disponibile.
* **MongoDB** avviato in locale sulla porta 27017.
* I **file CSV del dataset** in una cartella locale (nomi attesi nella tabella del popolamento).

Nessuna libreria globale da installare: le dipendenze sono gestite da `npm` (`package.json`) e da Gradle (`build.gradle`).

---

### Variabili d'ambiente facoltative

Senza impostare nulla, il sistema usa gli indirizzi locali predefiniti. Per porte o origini diverse si possono impostare, nella sessione da cui si avvia il Main Server: `POSTGRES_API_URL` (predefinito `http://127.0.0.1:8080`), `MONGO_API_URL` (predefinito `http://127.0.0.1:3001`) e `CORS_ORIGINS` (origini ammesse separate da virgole, predefinito `http://localhost:3000,http://127.0.0.1:3000`). La stessa `CORS_ORIGINS` va impostata anche per il server MongoDB se l'origine del Main Server cambia. L'unica variabile obbligatoria resta `POSTGRES_PASSWORD`, descritta sotto.

## 🗄️ Popolamento dei database dai CSV

Il popolamento è riproducibile con due script in `solution/scripts`. Entrambi leggono i CSV in streaming da una cartella locale indicata come argomento (oppure con la variabile d'ambiente `TWEB_CSV_DIR`), si fermano con un errore chiaro **prima** di modificare il database se manca un file o una colonna obbligatoria.

> ⚠️ **Riesecuzione:** senza opzioni, ogni script **svuota e ricarica** le tabelle/collezioni elencate sotto: rieseguirlo con gli stessi CSV produce lo stesso contenuto (idempotente), ma cancella i dati già presenti in quelle tabelle/collezioni. Con `--append` invece aggiunge senza svuotare: cosa succede ai duplicati dipende dal dataset (per MongoDB vedi la sezione seguente; in PostgreSQL le tabelle con chiave primaria ignorano le chiavi già presenti, quelle senza chiave accumulano duplicati). Con `--dry-run` legge e valida i CSV senza scrivere nulla: consigliato come prima prova. Con `--only=nome1,nome2` importa solo alcuni dataset.

### Installazione già popolata dai CSV: nessuna operazione strutturale

Se PostgreSQL e MongoDB sono già stati popolati dai CSV con le strutture corrispondenti alle loro intestazioni — `Profiles.csv` con anagrafica e conteggi `watching`, `completed`, `on_hold`, `dropped`, `plan_to_watch`; `Ratings.csv`, `Recommendations.csv` e `Stats.csv` con i contratti descritti sotto — **non servono migrazioni, modifiche di colonne/campi/collection/indici né nuovi import per usare il progetto**. In particolare, il server MongoDB si connette con `autoIndex: false`: gli indici già presenti restano invariati, continuano a essere usati dalle query e le dichiarazioni di indice/unicità negli schemi Mongoose non vengono create automaticamente all'avvio. La procedura seguente riguarda soltanto uno scenario diverso: una vecchia tabella `profiles` priva dei cinque conteggi.

### Solo schema precedente diverso dai CSV: ordine da seguire

Se PostgreSQL contiene già una tabella `profiles` creata con lo schema precedente (colonne `days_watched`/`mean_score`, senza i conteggi `watching`, `completed`, `on_hold`, `dropped`, `plan_to_watch`), **non rieseguire gli import alla cieca**: `CREATE TABLE IF NOT EXISTS` non altera una tabella esistente, quindi l'import dei profili e l'entità JPA `UserProfile` fallirebbero sulle colonne mancanti. Seguire invece quest'ordine: **backup → migrazione → dry-run → verifica → import**.

1. **Backup.** Salvare una copia ripristinabile prima di toccare qualsiasi cosa, fuori dal repository, e annotare i conteggi attuali (servono al passo di verifica):

   ```bash
   pg_dump -U postgres -d tweb_anime_DB -t profiles -f profiles-backup.sql
   psql -U postgres -d tweb_anime_DB -c 'SELECT count(*) FROM profiles;'
   mongodump --db tweb_anime_db --out backup-mongo
   ```

2. **Migrazione.** Aggiungere le cinque colonne dei conteggi alla tabella esistente:

   ```bash
   psql -v ON_ERROR_STOP=1 -U postgres -d tweb_anime_DB -f solution/backend-postgres/db/migrate-profiles-counts.sql
   ```

   Lo script è **idempotente** (ogni colonna è aggiunta con `ADD COLUMN IF NOT EXISTS`, quindi rieseguirlo non dà errore e non cambia nulla) e **preserva i dati**: non cancella né modifica righe e **non elimina** `days_watched`/`mean_score`, che restano nella tabella ignorate da JPA e importer. Le nuove colonne nascono `NULL` e non vengono ricavate dalle vecchie (giorni visti e voto medio sono grandezze diverse dai conteggi per stato): le riempie solo l'import del passo 5. Su un database nuovo la migrazione non serve (l'importer crea già la tabella completa) e infatti si ferma con errore se `profiles` non esiste.

3. **Dry-run.** Validare i CSV senza scrivere nulla, prima di qualsiasi import vero:

   ```bash
   cd solution/scripts
   node import-postgres.js /percorso/cartella-csv --only=profiles --dry-run
   node import-mongodb.js /percorso/cartella-csv --dry-run
   ```

   Il dry-run controlla file, intestazioni e tipi, ma **non** controlla lo schema del database: per quello c'è il passo successivo.

4. **Verifica.** Controllare che la migrazione abbia aggiunto le cinque colonne `integer` (l'elenco è stampato anche in fondo allo script di migrazione) e che il numero di righe sia rimasto quello annotato al passo 1:

   ```bash
   psql -U postgres -d tweb_anime_DB -c "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'profiles' AND column_name IN ('watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch') ORDER BY column_name;"
   psql -U postgres -d tweb_anime_DB -c 'SELECT count(*) FROM profiles;'
   ```

5. **Import.** Solo ora importare davvero. Per i profili usare l'import normale limitato a quel dataset, **senza** `--append`:

   ```bash
   node import-postgres.js /percorso/cartella-csv --only=profiles
   node import-mongodb.js /percorso/cartella-csv
   ```

   Senza `--append` la tabella `profiles` viene svuotata e ricaricata da `Profiles.csv` in transazione: è così che i conteggi finiscono anche sugli username già presenti. Attenzione però: le righe ricaricate non contengono `days_watched`/`mean_score`, quindi i loro vecchi valori diventano `NULL` (le colonne restano, i valori no: la copia è nel backup del passo 1). Con `--append`, invece, gli username già presenti vengono ignorati (`ON CONFLICT DO NOTHING`) e i loro conteggi resterebbero `NULL`: `--append` serve solo ad aggiungere profili nuovi, non a completare quelli esistenti. Per MongoDB l'import normale sostituisce ogni collezione tramite staging validato e rinomina atomica, quindi è la via sicura anche per ricaricare gli stessi CSV.

#### `--append` in MongoDB: recommendations/stats contro ratings/favs

Con `node import-mongodb.js ... --append` le righe vengono aggiunte alla collezione vera, e l'esito sui duplicati dipende dagli indici:

* **`recommendations` e `stats` (idempotenti rispetto ai duplicati):** hanno una chiave univoca dichiarata — `(mal_id, recommendation_mal_id)` per le raccomandazioni, `mal_id` per le statistiche — e in `--append` vengono caricati con **upsert** su quella chiave: le righe nuove vengono inserite, quelle già presenti vengono aggiornate con i valori del CSV, senza doppioni e senza errore. Rieseguire `--append` con lo stesso CSV è quindi idempotente. Resta un'aggiunta, non una sincronizzazione: le righe presenti in collezione ma assenti dal CSV non vengono cancellate (per quello serve l'import normale con staging).
* **`ratings` e `favs` (duplicati accumulati):** per liste personali e preferiti non è dichiarata una chiave univoca verificata nella sorgente, quindi `--append` inserisce e basta: con lo stesso CSV **duplica** le righe, falsando conteggi e voti medi in pagina. Per ricaricare gli stessi dati usare l'import normale con staging; `--append` ha senso solo per righe davvero nuove.

### Passo 1 — Preparare PostgreSQL

Creare il database (il nome è sensibile alle maiuscole, servono le virgolette):

```bash
psql -U postgres -c 'CREATE DATABASE "tweb_anime_DB";'
```

La password di PostgreSQL non è scritta nel codice: `application.properties` e lo script di import la leggono dalla variabile d'ambiente `POSTGRES_PASSWORD`. Impostarla nella stessa sessione di terminale da cui si importano i dati e si avvia Spring Boot:

```bash
# Linux / macOS
export POSTGRES_PASSWORD='la-propria-password'
```

```powershell
# Windows PowerShell
$env:POSTGRES_PASSWORD = 'la-propria-password'
```

Valori predefiniti (da `solution/backend-postgres/src/main/resources/application.properties`): host `localhost`, porta `5432`, database `tweb_anime_DB`, utente `postgres`. Lo script di import accetta anche le variabili standard `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` per valori diversi.

### Passo 2 — Installare le dipendenze degli script (una volta)

```bash
cd solution/scripts
npm install
```

### Passo 3 — Importare i dati statici in PostgreSQL

Dalla cartella `solution/scripts`, indicando la cartella locale che contiene i CSV:

```bash
node import-postgres.js /percorso/cartella-csv --dry-run   # prova senza scrivere
node import-postgres.js /percorso/cartella-csv             # import vero
```

Lo script crea le tabelle se non esistono (Hibernate è configurato con `ddl-auto=none`, quindi non le crea lui) con colonne derivate dalle entità JPA e dalle query dei repository, poi le popola. Le righe prive di chiave o di titolo (anime) vengono saltate e contate nel riepilogo finale; le chiavi duplicate nel CSV vengono ignorate.

### Passo 4 — Creare gli indici PostgreSQL (una volta)

Dopo l'import, eseguire una sola volta gli indici per i filtri anime (lo script è idempotente e non modifica i dati). Dalla root del repository:

```bash
psql -U postgres -d tweb_anime_DB -f solution/backend-postgres/db/indexes.sql
```

(se `psql` chiede la password, è quella dell'utente `postgres`).

### Passo 5 — Importare i dati dinamici in MongoDB

Con MongoDB avviato, dalla cartella `solution/scripts`:

```bash
node import-mongodb.js /percorso/cartella-csv --dry-run    # prova senza scrivere
node import-mongodb.js /percorso/cartella-csv              # import vero
```

Connessione predefinita `mongodb://127.0.0.1:27017/tweb_anime_db` (la stessa di `solution/backend-mongodb/databases/database.js`); per un indirizzo diverso impostare `MONGODB_URI`. Il database e le collezioni vengono creati automaticamente al primo inserimento.

### Quale CSV va dove

I nomi dei file sono cercati senza distinguere maiuscole/minuscole (es. `Details.csv` o `details.csv`).

**PostgreSQL** (`import-postgres.js`):

| File CSV | Tabella | Note |
|---|---|---|
| `Details.csv` | `anime_details` | chiave `mal_id`, `title` obbligatorio |
| `Characters.csv` | `characters` | chiave `character_mal_id` |
| `Character_anime_works.csv` | `character_anime_works` | colonne `character_id`, `anime_id`, `role` |
| `Character_nicknames.csv` | `character_nicknames` | colonne `character_mal_id`, `nickname` |
| `Person_details.csv` | `person_details` | chiave `person_mal_id` |
| `Person_anime_works.csv` | `person_anime_works` e/o `person_voice_works` | vedi assunzioni sotto |
| `Person_alternate_names.csv` | `person_alternate_names` | colonne `person_mal_id`, `alt_name` |
| `Profiles.csv` | `profiles` | chiave `username`, entità JPA `UserProfile`; vedi assunzioni sotto |

**MongoDB** (`import-mongodb.js`): ogni CSV ha un contratto esplicito di intestazioni e tipi. Colonne mancanti, sconosciute o duplicate bloccano import e `--dry-run`; non vengono creati alias per campi assenti. `Ratings.csv` è una lista personale (`username, anime_id, status, score, is_rewatching, num_watched_episodes`) senza recensioni testuali e con `score=0` come voto non assegnato. `Recommendations.csv` è solo `mal_id,recommendation_mal_id`. `Stats.csv` contiene aggregati per anime e distribuzione voti 1-10. Senza `--append` ogni collezione viene caricata in una collezione temporanea di staging (`<collezione>__staging_import`), validata nel conteggio e sostituita a quella vera con rinomina atomica: se l'import fallisce a metà, la collezione precedente resta intatta.

| File CSV | Collezione | Note |
|---|---|---|
| `Ratings.csv` | `ratings` | modello `UserAnimeListEntry`, lista personale e voti |
| `Favs.csv` | `favs` | modello `models/Fav.js` |
| `Recommendations.csv` | `recommendations` | modello `AnimeRecommendation`, route `GET /api/anime/{malId}/recommendations` |
| `Stats.csv` | `stats` | modello `AnimeStats`, route `GET /api/anime/{malId}/stats` |

### Assunzioni su nomi e intestazioni dei CSV

Gli schemi non sono inventati: tabelle e colonne PostgreSQL derivano dalle entità JPA (`AnimeDetails`, `AnimeCharacter`, `Person`, `UserProfile`) e dalle query native dei repository; le collezioni MongoDB dai modelli Mongoose (`Fav`, `UserAnimeListEntry`, `AnimeRecommendation`, `AnimeStats`). Restano queste assunzioni sui file, gestite dagli script in modo tollerante:

* **Intestazioni:** confronto senza maiuscole/minuscole e spazi. Per le chiavi sono accettati alias comuni: `mal_id` / `anime_mal_id` / `anime_id` per gli anime, `character_mal_id` / `character_id` per i personaggi, `person_mal_id` / `person_id` per le persone; `image` in alternativa a `image_url` e viceversa dove il codice usa l'altro nome. In MongoDB intestazioni fuori contratto bloccano l'import; in PostgreSQL le colonne non usate vengono ignorate e quelle opzionali mancanti diventano `NULL`. Valori vuoti e segnaposto `null`/`nan` diventano `NULL`/`null`.
* **`Person_anime_works.csv`:** le regole elencano un solo CSV, ma il codice usa due tabelle: `person_anime_works` (staff, colonna `position`) e `person_voice_works` (doppiaggio: `character_mal_id`, `role`, `language`). Lo script popola ciascuna tabella solo se il CSV contiene le colonne corrispondenti e avvisa se una delle due resta vuota; se mancano entrambe, si ferma con errore.
* **`Profiles.csv`:** dataset statico in PostgreSQL (tabella `profiles`, entità JPA `UserProfile`, chiave `username`) con anagrafica e conteggi `watching`, `completed`, `on_hold`, `dropped`, `plan_to_watch`. Non contiene giorni visti né voto medio: il voto medio in pagina è calcolato dai voti assegnati (`score>0`) nella lista personale MongoDB e dichiarato come tale. Un utente presente solo in `Ratings.csv` o `Favs.csv` apre comunque la scheda ridotta.
* **`Recommendations.csv` e `Stats.csv`:** dataset MongoDB con semantica per anime, modelli `AnimeRecommendation` e `AnimeStats`, mostrati nella scheda anime e non nel profilo.
* **Tipi:** in PostgreSQL le chiavi numeriche sono `BIGINT`, conteggi e `favorites` sono `INTEGER`, il resto `TEXT`; nessuna chiave esterna, perché il dataset contiene riferimenti non risolti e le query sono scritte per tollerarli (`LEFT JOIN`).
* **Solo database con schema precedente diverso dai CSV:** seguire l'ordine backup → migrazione → dry-run → verifica → import descritto sopra in «Solo schema precedente diverso dai CSV»; per un'installazione già popolata dai CSV non è richiesta alcuna operazione strutturale: la migrazione idempotente `solution/backend-postgres/db/migrate-profiles-counts.sql` aggiunge i conteggi a una `profiles` esistente senza cancellare righe né le colonne `days_watched`/`mean_score`. Per MongoDB l'import normale usa staging e sostituzione atomica (la creazione di nuovi indici su `ratings` può essere lunga) e `--append` si comporta diversamente per `recommendations`/`stats` e per `ratings`/`favs`, come spiegato nella stessa sezione.

### Verifica rapida del popolamento

```bash
psql -U postgres -d tweb_anime_DB -c 'SELECT count(*) FROM anime_details;'
psql -U postgres -d tweb_anime_DB -c 'SELECT count(*) FROM characters;'
psql -U postgres -d tweb_anime_DB -c 'SELECT count(*) FROM profiles;'
mongosh tweb_anime_db --eval 'db.favs.countDocuments(); db.ratings.countDocuments(); db.recommendations.countDocuments(); db.stats.countDocuments();'
```

---

## 🚀 Avvio dei tre server

Avviare prima i due database (PostgreSQL e MongoDB) e popolare i dati come sopra, poi i tre server, ciascuno nel proprio terminale. L'ordine tra i server non è vincolante, ma il Main Server risponde correttamente solo quando entrambi i server dati sono attivi.

> Nota: non esiste nessun `server.js`. I server Node si avviano da `bin/www`, e `npm start` è già configurato per farlo.

### 1. Server dati statici — Spring Boot (porta 8080)

```bash
cd solution/backend-postgres
./gradlew bootRun        # Windows: gradlew.bat bootRun
```

Ricordarsi di avere `POSTGRES_PASSWORD` impostata in questo terminale (Passo 1 del popolamento).

* API: http://localhost:8080
* Documentazione Swagger: http://localhost:8080/swagger-ui.html

### 2. Server dati dinamici — Express + MongoDB (porta 3001)

```bash
cd solution/backend-mongodb
npm install              # solo la prima volta
npm start                # equivale a: node ./bin/www
```

* API: http://localhost:3001
* Documentazione Swagger: http://localhost:3001/api-docs

### 3. Main Server — Express + Handlebars (porta 3000)

```bash
cd solution/main-server
npm install              # solo la prima volta
npm start                # equivale a: node ./bin/www
```

* Applicazione web: **http://localhost:3000**
* Documentazione Swagger: http://localhost:3000/api-docs

---

## 🛠️ Problemi frequenti

* **`npm start` dice che manca `server.js`** — versione vecchia del progetto: i server Node si avviano da `bin/www` con `npm start` (vedi sopra).
* **Spring Boot non si connette a PostgreSQL** — controllare che PostgreSQL sia avviato, che il database `tweb_anime_DB` esista (virgolette nel `CREATE DATABASE`) e che `POSTGRES_PASSWORD` sia impostata nello stesso terminale.
* **Le pagine sono vuote ma i server rispondono** — i database non sono popolati: eseguire il popolamento dai CSV e la verifica rapida dei conteggi.
* **Lo script di import segnala un file o una colonna mancante** — controllare nome del file e intestazioni rispetto alla tabella "Quale CSV va dove" e alle assunzioni; `--dry-run` permette di provare senza scrivere, `--only` di importare un sottoinsieme.
* **Filtri anime lenti** — eseguire una volta `solution/backend-postgres/db/indexes.sql` (Passo 4 del popolamento).
