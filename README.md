# 🎬 Anime Database Architecture - Progetto TWEB 2025/2026

Progetto realizzato per l'esame di Tecnologie Web (TWEB) presso UniTO.
Il sistema è una piattaforma web per l'esplorazione di un vasto catalogo di anime, personaggi, doppiatori e recensioni, basata su un'architettura a microservizi.

## 👥 Gruppo di Lavoro
* **Antonio Bartolomeo** - (Matricola: 1096222)
* **Alessandro Mavar** - (Matricola: 1111049)

---

## 🏗️ Architettura del Sistema

Il progetto è suddiviso in tre componenti principali, in conformità con le specifiche dell'assignment:

1. **Main Gateway & Frontend (Node.js/Express):** Server centrale in ascolto sulla porta `3000`. Gestisce il routing, effettua le chiamate asincrone tramite Axios ai microservizi di backend e renderizza l'interfaccia utente utilizzando **Handlebars**, HTML5, CSS e Bootstrap 5.
2. **Static Data Microservice (Java Spring Boot):** Server backend in ascolto sulla porta `8080`. Si interfaccia con un database **PostgreSQL** tramite JPA/Hibernate per gestire i dati relazionali complessi e prevalentemente statici (Anime, Personaggi, Staff).
3. **Dynamic Data Microservice (Node.js/Express):** Server backend in ascolto sulla porta `3001`. Si interfaccia con un database **MongoDB** (tramite Mongoose) per gestire in modo flessibile i dati altamente dinamici (Profili utente, Preferiti, Recensioni).

---

## 🚀 Istruzioni per l'Avvio

Per eseguire correttamente l'applicazione in locale, è necessario avviare i database e i tre server in sequenza. Non è richiesta l'installazione manuale di librerie globali, in quanto gestite interamente in modo automatico dai package manager (`npm` e `Gradle`).

### 1. Configurazione dei Database
* **PostgreSQL (Porta 5432):**
  * Creare un database nominato esattamente: `tweb_anime_DB`
  * Username di default: `postgres`
  * **ATTENZIONE - Password:** Per questioni di sicurezza, il file `application.properties` legge la password dalla variabile d'ambiente `POSTGRES_PASSWORD`. Prima di avviare Spring Boot, configurare questa variabile nel proprio sistema operativo oppure sostituire temporaneamente `${POSTGRES_PASSWORD}` con la propria password in chiaro nel file `solution/backend-springboot/src/main/resources/application.properties`.
  * *Dati:* Assicurarsi di aver importato i dati CSV forniti per l'esame all'interno di questo database.
* **MongoDB (Porta 27017):**
  * Il servizio locale deve essere attivo. Il database `tweb_anime_db` verrà gestito automaticamente da Mongoose all'avvio.

### 2. Avvio del Microservizio Java (Dati Statici)
Navigare nella cartella del backend Spring Boot ed eseguire l'applicazione tramite il wrapper Gradle:

```bash
cd solution/backend-postgres
./gradlew bootRun
```

* Status: Il server sarà in ascolto su http://localhost:8080

* API Docs: La documentazione Swagger generata automaticamente è consultabile su http://localhost:8080/swagger-ui.html

### 3. Avvio del Microservizio Node.js (Dati Dinamici)
  Navigare nella cartella del microservizio MongoDB per installare le dipendenze e avviarlo:

```bash
cd solution/backend-mongodb
npm install
node server.js
```

* Status: Il server sarà in ascolto su http://localhost:3001

* API Docs: La documentazione Swagger è consultabile su http://localhost:3001/api-docs

### 4. Avvio del Main Gateway (Frontend)
Navigare nella cartella del Gateway principale:

```bash
cd solution/main-server
npm install
node server.js
```

* Status: Il server sarà in ascolto su http://localhost:3000

* API Docs: La mappa delle rotte di interfacciamento è su http://localhost:3000/api-docs

### 🌐 Utilizzo dell'Applicazione
Una volta avviati tutti i servizi (i due database e i tre server), aprire un browser web e navigare su:

**👉 http://localhost:3000**

Da qui sarà possibile esplorare l'intero catalogo anime, filtrare per genere/lingua, consultare le schede anagrafiche di doppiatori e personaggi e visualizzare le recensioni aggregate in tempo reale dai vari microservizi.