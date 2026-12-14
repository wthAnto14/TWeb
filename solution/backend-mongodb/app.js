const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const apiRoutes = require('./routes/index');

const app = express();

// La connessione a MongoDB avviene in bin/www con await connectDB()
// prima di server.listen: qui non si apre nessuna connessione,
// cosi' importare app (es. nei test) non ha effetti collaterali.

app.use(cors());
app.use(express.json());

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'MongoDB Microservice API',
        version: '1.0.0',
        description: 'Microservizio per la gestione dei dati dinamici: Profili, Preferiti e Recensioni (Ratings).'
    },
    paths: {
        '/api/profiles': { get: { summary: 'Ottiene i primi 100 profili', responses: { '200': { description: 'Lista profili' } } } },
        '/api/ratings/anime/{id}': { get: { summary: 'Ottiene le recensioni di un anime', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'Lista recensioni formattate' } } } },
        '/api/users/{username}': { get: { summary: 'Ottiene profilo e preferiti', parameters: [{ in: 'path', name: 'username', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Dati utente completi' } } } }
    }
};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/', apiRoutes);

module.exports = app;