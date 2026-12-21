const express = require('express');
const cors = require('cors');
const path = require('path');
const { engine } = require('express-handlebars');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

// Importiamo i nostri file di rotte
const indexRouter = require('./routes/index');
const usersRouter = require('./routes/users');

const { CORS_ORIGINS } = require('./config');

const app = express();

// --- CONFIGURAZIONE MIDDLEWARE ---
// CORS ristretto alle origini locali del Main Server, configurabili
// con la variabile CORS_ORIGINS separata da virgole.
app.use(cors({ origin: CORS_ORIGINS }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- CONFIGURAZIONE HANDLEBARS ---
app.engine('handlebars', engine({
    partialsDir: path.join(__dirname, 'views', 'partials')
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// --- CONFIGURAZIONE SWAGGER ---
// Documento OpenAPI 3.0 generato dai commenti @swagger nelle rotte:
// ogni rotta dichiara tag, parametri, schemi $ref, esempi e le risposte
// che restituisce davvero. Il percorso e assoluto (path.join con
// __dirname) cosi la generazione funziona da qualsiasi directory di avvio.
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Anime Database - Main API Gateway',
            version: '1.0.0',
            description: 'API Gateway centrale per il progetto TWEB. Inoltra le richieste ai server Spring Boot e MongoDB e renderizza le pagine Handlebars. Tutte le rotte sono GET, quindi nessuna dichiara un requestBody.'
        },
        tags: [
            { name: 'Pagine', description: 'Pagine HTML renderizzate con Handlebars' },
            { name: 'API Anime', description: 'Proxy JSON verso il server Spring Boot per gli anime' },
            { name: 'API Personaggi', description: 'Proxy JSON verso il server Spring Boot per i personaggi' },
            { name: 'API Profili', description: 'Proxy JSON verso il server MongoDB per i profili' }
        ]
    },
    apis: [path.join(__dirname, 'routes/*.js')]
};
const swaggerDocument = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- AGGANCIO DELLE ROTTE ---
app.use('/', indexRouter);
app.use('/', usersRouter);

// --- PAGINA 404 ---
// Rotte inesistenti: pagina di errore coerente con il sito invece
// dell'errore grezzo di Express. Le API rispondono in JSON.
/**
 * Handler finale per le rotte inesistenti: 404 in JSON per le API,
 * pagina di errore HTML per il resto. Non e documentato in Swagger
 * perche non e una rotta dichiarata in routes/.
 * @param {import('express').Request} req - Richiesta Express.
 * @param {import('express').Response} res - Risposta Express.
 * @returns {import('express').Response|void} La risposta 404 inviata.
 */
app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Risorsa non trovata' });
    }
    res.status(404).render('error', {
        title: 'Pagina non trovata - Anime Hub Gateway',
        status: 404,
        heading: 'Pagina non trovata',
        message: 'La pagina che stai cercando non esiste o è stata spostata. Controlla l\'indirizzo oppure torna alla home per continuare a esplorare il catalogo.'
    });
});

module.exports = app;
