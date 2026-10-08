const express = require('express');
const router = express.Router();
const controller = require('../controllers/controller');

router.get('/api/profiles', controller.getProfiles);
router.get('/api/ratings/anime/:id', controller.getRatingsByAnimeId);
router.get('/api/users/:username', controller.getUserProfile);

module.exports = router;