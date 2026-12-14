const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const apiRoutes = require('./routes/index');

const app = express();

// La connessione a MongoDB avviene in bin/www con await connectDB()
// prima di server.listen: qui non si apre nessuna connessione,
// cosi' importare app (es. nei test) non ha effetti collaterali.

app.use(cors());
app.use(express.json());

// Documento OpenAPI 3.0 generato dai commenti @swagger nelle rotte.
// Il percorso e assoluto (path.join con __dirname) cosi la generazione
// funziona da qualsiasi directory di avvio.
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'MongoDB Microservice API',
            version: '1.0.0',
            description: 'Microservizio per la gestione dei dati dinamici: Profili, Preferiti e Recensioni (Ratings). Tutte le rotte sono GET, quindi nessuna dichiara un requestBody.'
        },
        tags: [
            { name: 'Profili', description: 'Profili utente e preferiti' },
            { name: 'Recensioni', description: 'Valutazioni e recensioni degli anime' }
        ]
    },
    apis: [path.join(__dirname, 'routes/*.js')]
};
const swaggerDocument = swaggerJsdoc(swaggerOptions);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/', apiRoutes);

module.exports = app;