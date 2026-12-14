const express = require('express');
const router = express.Router();
const controller = require('../controllers/controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     Recensione:
 *       type: object
 *       description: 'Recensione formattata dal controller a partire dal documento Rating'
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         rating: { type: number, example: 9 }
 *         reviewText: { type: string, example: 'Capolavoro, da vedere assolutamente.' }
 *       required: [username, rating, reviewText]
 *     Raccomandazione:
 *       type: object
 *       description: 'Documento della collezione recommendations; lo schema Mongoose dichiara i campi noti ma conserva tutte le colonne del CSV'
 *       additionalProperties: true
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         user_id: { type: integer, example: 1 }
 *         anime_id: { type: integer, example: 1 }
 *         recommended_anime_id: { type: integer, example: 5 }
 *     Statistica:
 *       type: object
 *       description: 'Documento della collezione stats; lo schema Mongoose dichiara i campi noti ma conserva tutte le colonne del CSV'
 *       additionalProperties: true
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         user_id: { type: integer, example: 1 }
 *         days_watched: { type: number, example: 120.5 }
 *         mean_score: { type: number, example: 7.85 }
 *     DatiDinamiciUtente:
 *       type: object
 *       description: 'Preferiti, statistiche e recensioni di un utente, con flag di esistenza in almeno una sorgente dinamica; il profilo statico sta in PostgreSQL e viene aggregato dal Main Server'
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         exists: { type: boolean, description: 'Vero se lo username compare in preferiti, statistiche o recensioni', example: true }
 *         favorites:
 *           type: object
 *           properties:
 *             anime: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             characters: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             people: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             companies: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *         statistics:
 *           type: array
 *           description: 'Documenti della collezione stats per questo utente, vuota se non ce ne sono'
 *           items: { $ref: '#/components/schemas/Statistica' }
 *         ratings:
 *           type: array
 *           description: 'Recensioni dalla collezione ratings per questo utente, vuota se non ce ne sono'
 *           items:
 *             type: object
 *             properties:
 *               anime_id: { type: integer, nullable: true, example: 1 }
 *               rating: { type: number, nullable: true, example: 9 }
 *               reviewText: { type: string, nullable: true, example: Capolavoro }
 *     Errore:
 *       type: object
 *       description: 'Corpo JSON di errore del server MongoDB'
 *       properties:
 *         error: { type: string, example: Errore interno del server MongoDB }
 *       required: [error]
 */

/**
 * @swagger
 * /api/ratings/anime/{id}:
 *   get:
 *     tags: [Recensioni]
 *     summary: 'Recensioni di un anime'
 *     description: 'Restituisce al massimo 5 recensioni formattate per l''anime indicato, cercato nei campi anime_id, anime_uid e anime_mal_id. Un id non numerico o non positivo da 400; un id senza recensioni da 200 con lista vuota.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID dell''anime'
 *         schema:
 *           type: integer
 *           minimum: 1
 *         example: 1
 *     responses:
 *       '200':
 *         description: 'Lista di recensioni formattate, vuota se non ce ne sono'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Recensione'
 *             example:
 *               - username: utente_esempio
 *                 rating: 9
 *                 reviewText: Capolavoro, da vedere assolutamente.
 *       '400':
 *         description: 'Parametro id non valido'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: 'Parametro id non valido: intero positivo.'
 *       '500':
 *         description: 'Errore interno del server MongoDB'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/ratings/anime/:id', controller.getRatingsByAnimeId);

/**
 * @swagger
 * /api/users/{username}:
 *   get:
 *     tags: [Profili]
 *     summary: 'Preferiti, statistiche e recensioni di un utente'
 *     description: 'Restituisce preferiti suddivisi per categoria (massimo 50), statistiche dalla collezione stats, recensioni dalla collezione ratings (massimo 12, cercate in username, profile o user_id numerico) e il flag exists, vero se lo username compare in almeno una sorgente dinamica, recensioni incluse. Il profilo statico sta in PostgreSQL: un utente senza dati dinamici da liste vuote ed exists falso, nessun 404.'
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: 'Nome utente'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *     responses:
 *       '200':
 *         description: 'Preferiti, statistiche, recensioni ed esistenza dell''utente'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DatiDinamiciUtente'
 *             example:
 *               username: utente_esempio
 *               exists: true
 *               favorites: { anime: [{ id: 1 }], characters: [], people: [], companies: [] }
 *               statistics: []
 *               ratings: [{ anime_id: 1, rating: 9, reviewText: Capolavoro }]
 *       '500':
 *         description: 'Errore interno del server MongoDB'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/users/:username', controller.getUserProfile);

/**
 * @swagger
 * /api/recommendations:
 *   get:
 *     tags: [Raccomandazioni]
 *     summary: 'Raccomandazioni, filtrate per utente e/o anime'
 *     description: 'Restituisce i documenti della collezione recommendations, filtrati opzionalmente per username e/o anime_id (cercato in anime_id, recommended_anime_id e mal_id). Senza filtri restituisce al massimo le prime 50.'
 *     parameters:
 *       - in: query
 *         name: username
 *         required: false
 *         description: 'Nome utente a cui appartengono le raccomandazioni'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *       - in: query
 *         name: anime_id
 *         required: false
 *         description: 'ID anime a cui si riferiscono le raccomandazioni'
 *         schema:
 *           type: integer
 *           minimum: 1
 *         example: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: 'Numero massimo di raccomandazioni, da 1 a 100'
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         example: 50
 *     responses:
 *       '200':
 *         description: 'Lista di raccomandazioni, vuota se non ce ne sono'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Raccomandazione'
 *             example:
 *               - username: utente_esempio
 *                 anime_id: 1
 *                 recommended_anime_id: 5
 *       '400':
 *         description: 'Parametro username, anime_id o limit non valido'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: 'Parametro limit non valido: intero tra 1 e 100.'
 *       '500':
 *         description: 'Errore interno del server MongoDB'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/recommendations', controller.getRecommendations);

/**
 * @swagger
 * /api/stats/{username}:
 *   get:
 *     tags: [Statistiche]
 *     summary: 'Statistiche di un utente'
 *     description: 'Restituisce i documenti della collezione stats per l''utente indicato, al massimo 50.'
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         description: 'Nome utente'
 *         schema:
 *           type: string
 *         example: utente_esempio
 *     responses:
 *       '200':
 *         description: 'Statistiche dell''utente'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Statistica'
 *             example:
 *               - username: utente_esempio
 *                 days_watched: 120.5
 *                 mean_score: 7.85
 *       '404':
 *         description: 'Nessuna statistica per questo utente'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Statistiche non trovate per questo utente
 *       '500':
 *         description: 'Errore interno del server MongoDB'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/stats/:username', controller.getStatsByUsername);

module.exports = router;
