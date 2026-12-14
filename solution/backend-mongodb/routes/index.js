const express = require('express');
const router = express.Router();
const controller = require('../controllers/controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     Profilo:
 *       type: object
 *       description: 'Documento profilo MongoDB; lo schema Mongoose non e rigido, possono esserci altri campi del dataset'
 *       additionalProperties: true
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         joined: { type: string, nullable: true, example: '2020-01-15' }
 *         location: { type: string, nullable: true, example: Torino }
 *         gender: { type: string, nullable: true, example: Male }
 *         birthday: { type: string, nullable: true, example: '2000-05-20' }
 *         days_watched: { type: number, example: 120.5 }
 *         mean_score: { type: number, example: 7.85 }
 *     Recensione:
 *       type: object
 *       description: 'Recensione formattata dal controller a partire dal documento Rating'
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         rating: { type: number, example: 9 }
 *         reviewText: { type: string, example: 'Capolavoro, da vedere assolutamente.' }
 *       required: [username, rating, reviewText]
 *     ProfiloUtente:
 *       type: object
 *       description: 'Profilo con preferiti suddivisi per categoria'
 *       properties:
 *         profile: { $ref: '#/components/schemas/Profilo' }
 *         favorites:
 *           type: object
 *           properties:
 *             anime: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             characters: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             people: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *             companies: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } }
 *         statistics:
 *           type: array
 *           description: 'Sempre array vuoto nella implementazione attuale'
 *           items: { type: object }
 *           example: []
 *     Errore:
 *       type: object
 *       description: 'Corpo JSON di errore del server MongoDB'
 *       properties:
 *         error: { type: string, example: Errore interno del server MongoDB }
 *       required: [error]
 */

/**
 * @swagger
 * /api/profiles:
 *   get:
 *     tags: [Profili]
 *     summary: 'Lista dei profili utente'
 *     description: 'Restituisce al massimo i primi 100 profili. Nessun parametro e nessun 400 o 404: solo 200 oppure 500 in caso di errore del database.'
 *     responses:
 *       '200':
 *         description: 'Lista di profili'
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Profilo'
 *             example:
 *               - username: utente_esempio
 *                 mean_score: 7.85
 *       '500':
 *         description: 'Errore interno del server MongoDB'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Errore interno del server MongoDB
 */
router.get('/api/profiles', controller.getProfiles);

/**
 * @swagger
 * /api/ratings/anime/{id}:
 *   get:
 *     tags: [Recensioni]
 *     summary: 'Recensioni di un anime'
 *     description: 'Restituisce al massimo 5 recensioni formattate per l''anime indicato, cercato nei campi anime_id, anime_uid e anime_mal_id. Un id non numerico o senza recensioni da 200 con lista vuota: nessun 400 e nessun 404.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: 'ID dell''anime'
 *         schema:
 *           type: integer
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
 *     summary: 'Profilo e preferiti di un utente'
 *     description: 'Restituisce profilo, preferiti suddivisi per categoria (massimo 50) e statistiche, sempre array vuoto nella implementazione attuale. Nessun 400: l''unico errore applicativo e il 404 per utente inesistente.'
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
 *         description: 'Profilo completo con preferiti'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfiloUtente'
 *             example:
 *               profile: { username: utente_esempio, mean_score: 7.85 }
 *               favorites: { anime: [{ id: 1 }], characters: [], people: [], companies: [] }
 *               statistics: []
 *       '404':
 *         description: 'Utente non trovato'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Errore'
 *             example:
 *               error: Utente non trovato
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

module.exports = router;
