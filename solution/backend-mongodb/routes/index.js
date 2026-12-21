const express = require('express');
const router = express.Router();
const controller = require('../controllers/controller');

/**
 * @swagger
 * components:
 *   schemas:
 *     VoceListaPersonale:
 *       type: object
 *       description: 'Voce di lista personale. Un voto assente e esposto come null.'
 *       properties:
 *         id: { type: string, example: 507f1f77bcf86cd799439011 }
 *         username: { type: string, example: utente_esempio }
 *         anime_id: { type: integer, example: 1 }
 *         status: { type: string, nullable: true, enum: [watching, completed, on_hold, dropped, plan_to_watch], example: completed }
 *         score: { type: number, nullable: true, minimum: 1, maximum: 10, example: 9 }
 *         is_rewatching: { type: boolean, example: false }
 *         num_watched_episodes: { type: integer, minimum: 0, example: 24 }
 *       required: [id, username, anime_id, score, is_rewatching, num_watched_episodes]
 *     ListaPersonaleConRiepilogo:
 *       type: object
 *       properties:
 *         entries: { type: array, items: { $ref: '#/components/schemas/VoceListaPersonale' } }
 *         totalEntries: { type: integer, description: 'Voci totali in lista, anche senza voto', example: 120 }
 *         ratedEntries: { type: integer, description: 'Voti assegnati, score maggiore di 0', example: 90 }
 *         averageScore: { type: number, nullable: true, description: 'Media solo sui voti assegnati; null se nessuno', example: 8.4 }
 *         statusCounts: { type: object, additionalProperties: { type: integer }, example: { completed: 80, watching: 20 } }
 *         nextCursor: { type: string, nullable: true, pattern: '^[a-fA-F0-9]{24}$', description: 'Ultimo id della pagina, da passare come afterId; null se pagina vuota', example: 507f1f77bcf86cd799439011 }
 *         hasMore: { type: boolean, description: 'Vero se esistono altre voci dopo questa pagina', example: true }
 *       required: [entries, totalEntries, ratedEntries, averageScore, statusCounts, nextCursor, hasMore]
 *     RaccomandazioniAnime:
 *       type: object
 *       description: 'Relazione anime-anime'
 *       properties:
 *         mal_id: { type: integer, example: 1 }
 *         recommendations:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               mal_id: { type: integer, example: 1 }
 *               recommendation_mal_id: { type: integer, example: 5 }
 *             required: [mal_id, recommendation_mal_id]
 *       required: [mal_id, recommendations]
 *     StatisticheAggregateAnime:
 *       type: object
 *       description: 'Statistiche aggregate per anime'
 *       properties:
 *         mal_id: { type: integer, example: 1 }
 *         watching: { type: integer, example: 100 }
 *         completed: { type: integer, example: 900 }
 *         on_hold: { type: integer, example: 20 }
 *         dropped: { type: integer, example: 10 }
 *         plan_to_watch: { type: integer, example: 50 }
 *         total: { type: integer, example: 1080 }
 *         scoreDistribution:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               score: { type: integer, minimum: 1, maximum: 10, example: 9 }
 *               votes: { type: integer, example: 200 }
 *               percentage: { type: number, example: 22.2 }
 *             required: [score, votes, percentage]
 *       required: [mal_id, watching, completed, on_hold, dropped, plan_to_watch, total, scoreDistribution]
 *     DatiDinamiciUtente:
 *       type: object
 *       description: 'Preferiti paginati con totali e lista personale'
 *       properties:
 *         username: { type: string, example: utente_esempio }
 *         exists: { type: boolean, example: true }
 *         favorites: { type: object, additionalProperties: { type: array, items: { type: object, properties: { id: { type: integer, example: 1 } } } } }
 *         favoriteTotals: { type: object, additionalProperties: { type: integer }, example: { anime: 12, characters: 3, people: 1, companies: 0 } }
 *         favoritePagination: { type: object, additionalProperties: { type: object, properties: { nextCursor: { type: string, nullable: true }, hasMore: { type: boolean }, shown: { type: integer } } } }
 *         unknownFavoriteTypes: { type: array, items: { type: string }, example: [] }
 *         listEntries: { type: array, items: { $ref: '#/components/schemas/VoceListaPersonale' } }
 *         listSummary: { type: object, additionalProperties: true }
 *         listNextCursor: { type: string, nullable: true, pattern: '^[a-fA-F0-9]{24}$', description: 'Cursore della prima pagina lista personale, da passare come afterId', example: 507f1f77bcf86cd799439011 }
 *         listHasMore: { type: boolean, description: 'Vero se la lista personale ha altre voci dopo la prima pagina', example: true }
 *       required: [username, exists, favorites, favoriteTotals, favoritePagination, unknownFavoriteTypes, listEntries, listSummary, listNextCursor, listHasMore]
 *     Errore:
 *       type: object
 *       properties:
 *         error: { type: string, example: Errore interno del server MongoDB }
 *       required: [error]
 */

/**
 * @swagger
 * /api/anime/{id}/list-entries:
 *   get:
 *     tags: [Lista personale]
 *     summary: 'Utenti che hanno un anime in lista in ordine stabile, con riepilogo voti'
 *     description: 'Paginazione a cursore afterId/nextCursor con hasMore, ordine stabile per _id. I voti assenti sono esclusi da ratedEntries e averageScore. Lista vuota: 200 con totali a zero.'
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer, minimum: 1 }, example: 1 }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 20, default: 5 }, example: 5 }
 *       - { in: query, name: afterId, required: false, schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }, description: 'Cursore: ultimo id restituito (nextCursor)' }
 *     responses:
 *       '200': { description: 'Voci campione e riepilogo', content: { application/json: { schema: { $ref: '#/components/schemas/ListaPersonaleConRiepilogo' } } } }
 *       '400': { description: 'Parametro non valido', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/anime/:id/list-entries', controller.getAnimeListEntries);

/**
 * @swagger
 * /api/users/{username}:
 *   get:
 *     tags: [Profili]
 *     summary: 'Preferiti con totali e riepilogo lista personale'
 *     description: 'Ogni categoria preferiti espone la prima pagina, il totale e il cursore per continuare senza limite complessivo. Nessun 404 per dati dinamici assenti.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *     responses:
 *       '200': { description: 'Dati dinamici utente', content: { application/json: { schema: { $ref: '#/components/schemas/DatiDinamiciUtente' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/users/:username', controller.getUserProfile);

/**
 * @swagger
 * /api/users/{username}/favorites:
 *   get:
 *     tags: [Profili]
 *     summary: 'Pagina di preferiti di una categoria'
 *     description: 'Paginazione a cursore afterId/nextCursor con hasMore, ordine stabile per _id e nessun limite complessivo per categoria.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *       - { in: query, name: category, required: true, schema: { type: string, enum: [anime, characters, people, companies] }, example: anime }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 20, default: 12 }, example: 12 }
 *       - { in: query, name: afterId, required: false, schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }, description: 'Cursore: ultimo id restituito (nextCursor)' }
 *     responses:
 *       '200':
 *         description: 'Pagina di preferiti'
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 category: { type: string, example: anime }
 *                 items: { type: array, items: { type: object, properties: { entryId: { type: string }, id: { type: integer } } } }
 *                 nextCursor: { type: string, nullable: true }
 *                 hasMore: { type: boolean }
 *       '400': { description: 'Parametro non valido', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/users/:username/favorites', controller.getUserFavorites);

/**
 * @swagger
 * /api/users/{username}/list-entries:
 *   get:
 *     tags: [Lista personale]
 *     summary: 'Lista personale di un utente, con riepilogo voti'
 *     description: 'Paginazione a cursore afterId/nextCursor con hasMore, ordine stabile per _id. Un voto assente e esposto come null. Utente senza voci: 200 con totali a zero.'
 *     parameters:
 *       - { in: path, name: username, required: true, schema: { type: string }, example: utente_esempio }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 20, default: 5 }, example: 5 }
 *       - { in: query, name: afterId, required: false, schema: { type: string, pattern: '^[a-fA-F0-9]{24}$' }, description: 'Cursore: ultimo id restituito (nextCursor)' }
 *     responses:
 *       '200': { description: 'Voci lista e riepilogo', content: { application/json: { schema: { $ref: '#/components/schemas/ListaPersonaleConRiepilogo' } } } }
 *       '400': { description: 'Parametro non valido', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/users/:username/list-entries', controller.getUserListEntries);

/**
 * @swagger
 * /api/anime/{malId}/recommendations:
 *   get:
 *     tags: [Raccomandazioni]
 *     summary: 'Anime raccomandati a partire da un anime'
 *     description: 'Relazione mal_id verso recommendation_mal_id. Nessuna raccomandazione: 200 con lista vuota.'
 *     parameters:
 *       - { in: path, name: malId, required: true, schema: { type: integer, minimum: 1 }, example: 1 }
 *       - { in: query, name: limit, required: false, schema: { type: integer, minimum: 1, maximum: 100, default: 12 }, example: 12 }
 *     responses:
 *       '200': { description: 'Raccomandazioni anime-anime', content: { application/json: { schema: { $ref: '#/components/schemas/RaccomandazioniAnime' } } } }
 *       '400': { description: 'Parametro non valido', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/anime/:malId/recommendations', controller.getAnimeRecommendations);

/**
 * @swagger
 * /api/anime/{malId}/stats:
 *   get:
 *     tags: [Statistiche]
 *     summary: 'Statistiche aggregate di un anime'
 *     description: 'Stati e distribuzione dei voti per anime.'
 *     parameters:
 *       - { in: path, name: malId, required: true, schema: { type: integer, minimum: 1 }, example: 1 }
 *     responses:
 *       '200': { description: 'Statistiche aggregate anime', content: { application/json: { schema: { $ref: '#/components/schemas/StatisticheAggregateAnime' } } } }
 *       '400': { description: 'Parametro non valido', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '404': { description: 'Nessuna statistica aggregata per questo anime', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 *       '500': { description: 'Errore interno', content: { application/json: { schema: { $ref: '#/components/schemas/Errore' } } } }
 */
router.get('/api/anime/:malId/stats', controller.getAnimeStats);

module.exports = router;
