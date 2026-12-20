# 🎬 Anime Hub Gateway — Progetto TWEB 2025/2026

Progetto per l'esame di Tecnologie Web (TWEB) presso UniTO: piattaforma web per esplorare un catalogo di anime, personaggi, doppiatori/staff, profili utente, preferiti e recensioni, con architettura a tre server e due database.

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
    │   └── db/indexes.sql     <- indici PostgreSQL da eseguire una volta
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

Il popolamento è riproducibile con due script in `solution/scripts`. Entrambi leggono i CSV in streaming da una cartella locale indicata come argomento (oppure con la variabile d'ambiente `TWEB_CSV_DIR`), ignorano le colonne CSV in più rispetto a quelle usate dall'applicazione e si fermano con un errore chiaro **prima** di modificare il database se manca un file o una colonna obbligatoria.

> ⚠️ **Riesecuzione:** senza opzioni, ogni script **svuota e ricarica** le tabelle/collezioni elencate sotto: rieseguirlo con gli stessi CSV produce lo stesso contenuto (idempotente), ma cancella i dati già presenti in quelle tabelle/collezioni. Con `--append` invece aggiunge senza svuotare (i duplicati si accumulano). Con `--dry-run` legge e valida i CSV senza scrivere nulla: consigliato come prima prova. Con `--only=nome1,nome2` importa solo alcuni dataset.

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

**MongoDB** (`import-mongodb.js`): i nomi campo vengono normalizzati con una mappa esplicita (es. `USERNAME` → `username`, `Anime_ID` → `anime_id`, `ReviewText` resta `reviewText`), così le query dei controller trovano i campi anche con intestazioni in maiuscolo o con spazi/trattini diversi; le colonne non note vengono conservate con nome normalizzato e segnalate con un avviso. Solo i campi numerici letti dai controller (es. `anime_id`, `rating`, `recommended_anime_id`) vengono convertiti in numeri. Senza `--append` ogni collezione viene caricata in una collezione temporanea di staging (`<collezione>__staging_import`), validata nel conteggio e sostituita a quella vera con rinomina atomica: se l'import fallisce a metà, la collezione precedente resta intatta.

| File CSV | Collezione | Note |
|---|---|---|
| `Ratings.csv` | `ratings` | modello `models/Rating.js` |
| `Favs.csv` | `favs` | modello `models/Fav.js` |
| `Recommendations.csv` | `recommendations` | modello `Recommendation`, route `GET /api/recommendations` sul server MongoDB (proxy anche sul Main Server) |
| `Stats.csv` | `stats` | modello `Stats`, route `GET /api/stats/{username}` sul server MongoDB (proxy anche sul Main Server); incluse anche in `GET /api/users/{username}` |

### Assunzioni su nomi e intestazioni dei CSV

Gli schemi non sono inventati: tabelle e colonne PostgreSQL derivano dalle entità JPA (`AnimeDetails`, `AnimeCharacter`, `Person`, `UserProfile`) e dalle query native dei repository; le collezioni MongoDB dai modelli Mongoose esistenti (`Fav`, `Rating`, `Recommendation`, `Stats`). Restano queste assunzioni sui file, gestite dagli script in modo tollerante:

* **Intestazioni:** confronto senza maiuscole/minuscole e spazi. Per le chiavi sono accettati alias comuni: `mal_id` / `anime_mal_id` / `anime_id` per gli anime, `character_mal_id` / `character_id` per i personaggi, `person_mal_id` / `person_id` per le persone; `image` in alternativa a `image_url` e viceversa dove il codice usa l'altro nome. Le colonne CSV non usate dall'applicazione vengono ignorate in PostgreSQL e conservate con nome normalizzato (con avviso) in MongoDB; quelle mancanti non obbligatorie diventano `NULL` (PostgreSQL) o restano assenti (MongoDB). Valori vuoti e segnaposto `null`/`nan` diventano `NULL`/`null`.
* **`Person_anime_works.csv`:** le regole elencano un solo CSV, ma il codice usa due tabelle: `person_anime_works` (staff, colonna `position`) e `person_voice_works` (doppiaggio: `character_mal_id`, `role`, `language`). Lo script popola ciascuna tabella solo se il CSV contiene le colonne corrispondenti e avvisa se una delle due resta vuota; se mancano entrambe, si ferma con errore.
* **`Profiles.csv`:** dataset statico, quindi sta in PostgreSQL (tabella `profiles`, entità JPA `UserProfile`, chiave primaria `username`, `days_watched` e `mean_score` come `DOUBLE PRECISION`). Il Main Server aggrega il profilo da Spring Boot con preferiti, statistiche, raccomandazioni e recensioni da MongoDB; un utente presente solo in `Ratings.csv` apre comunque la scheda, con le sezioni vuote dichiarate.
* **`Recommendations.csv` e `Stats.csv`:** dataset dinamici in MongoDB, con modelli Mongoose `Recommendation` e `Stats` (campi dichiarati con validatori, colonne extra del CSV scartate dallo schema) e route dedicate sul server MongoDB, esposte anche dal Main Server.
* **Tipi:** in PostgreSQL le chiavi numeriche sono `BIGINT`, `favorites` è `INTEGER`, `days_watched` e `mean_score` sono `DOUBLE PRECISION`, tutto il resto `TEXT` (come i tipi `Long`/`Integer`/`Double`/`String` delle entità); nessuna chiave esterna, perché il dataset contiene riferimenti non risolti e le query sono scritte per tollerarli (`LEFT JOIN`).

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
