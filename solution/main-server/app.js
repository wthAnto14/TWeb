const express = require('express');
const cors = require('cors');
const path = require('path');
const { engine } = require('express-handlebars');
const swaggerUi = require('swagger-ui-express');

// Importiamo i nostri file di rotte
const indexRouter = require('./routes/index');
const usersRouter = require('./routes/users');

const app = express();

// --- CONFIGURAZIONE MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- CONFIGURAZIONE HANDLEBARS ---
app.engine('handlebars', engine());
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// --- CONFIGURAZIONE SWAGGER ---
const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Anime Database - Main API Gateway',
        version: '1.0.0',
        description: 'API Gateway centrale per il progetto TWEB. Inoltra le richieste ai server Spring Boot e MongoDB.'
    },
    paths: {
        '/api/anime': { get: { summary: 'Recupera la lista degli anime', responses: { '200': { description: 'Successo' } } } },
        '/api/characters': { get: { summary: 'Recupera la lista dei personaggi', responses: { '200': { description: 'Successo' } } } },
        '/api/people': { get: { summary: 'Recupera la lista paginata delle persone (ricerca q oppure lettera, ordinamento, pagina)', responses: { '200': { description: 'Successo' }, '400': { description: 'Parametri non validi' }, '404': { description: 'Risorsa non trovata' }, '500': { description: 'Errore del backend' }, '504': { description: 'Timeout del backend' } } } },
        '/api/profiles': { get: { summary: 'Recupera i profili utente', responses: { '200': { description: 'Successo' } } } }
    }
};
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- AGGANCIO DELLE ROTTE ---
app.use('/', indexRouter);
app.use('/', usersRouter);

// --- PAGINA 404 ---
// Rotte inesistenti: pagina di errore coerente con il sito invece
// dell'errore grezzo di Express. Le API rispondono in JSON.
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
