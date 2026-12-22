const express = require('express');
const placesController = require('../controllers/places.controller');
const { authenticate, optionalAuthenticate } = require('../middlewares/auth.middleware');
const {
  validate,
  validateQuery,
  placesSearchSchema,
  placesAiPlanSchema,
} = require('../middlewares/validate.middleware');

const router = express.Router();

// GET /api/v1/places/cities - Global city & destination autocomplete (135k+ cities worldwide)
router.get('/cities', placesController.searchCities);

// GET /api/v1/places/countries - Supported global countries directory (ISO-2 + city counts)
router.get('/countries', placesController.listCountries);

// GET /api/v1/places/search - Query cached & curated places
router.get('/search', validateQuery(placesSearchSchema), placesController.search);

// GET /api/v1/places/discover - 3-Tier OnDetour Places Engine (Curated VN -> UGC -> On-Demand Cache)
router.get('/discover', optionalAuthenticate, placesController.discoverTiered);

// GET /api/v1/places/resolve - Location Detail Card photo & metadata resolution (UGC -> Locate)
router.get('/resolve', optionalAuthenticate, placesController.resolveLocation);

// Saved / Favorite Places from Explore Locate -> Profile & Plan Wizard
router.get('/favorites', authenticate, placesController.listFavorites);
router.post('/favorites/toggle', authenticate, placesController.toggleFavorite);
router.delete('/favorites/:idOrKey', authenticate, placesController.removeFavorite);

// POST /api/v1/places/ugc - User Check-in / Crowdsourced Hidden Gem creation
router.post('/ugc', optionalAuthenticate, placesController.createUgcPlace);

// POST /api/v1/places/:placeId/checkin - Increment place popularity check-in counter
router.post('/:placeId/checkin', optionalAuthenticate, placesController.checkInPlace);

// POST /api/v1/places/cache-select - Persist an external API place selected by user into local DB
router.post('/cache-select', optionalAuthenticate, placesController.cacheSelectedPlace);

// POST /api/v1/places/ai-plan - AI clustering of selected places into daily itinerary
router.post('/ai-plan', validate(placesAiPlanSchema), placesController.generateAiPlan);

// POST /api/v1/places/multi-agent-plan - Multi-Agent Gemini + Weather + Budget + Critic Planner
router.post('/multi-agent-plan', optionalAuthenticate, placesController.generateMultiAgentPlan);

// Async long-running AI planner jobs (prevents gateway timeout during multi-round deep reasoning)
router.post('/multi-agent-plan/jobs', optionalAuthenticate, placesController.createMultiAgentPlanJob);
router.get('/multi-agent-plan/jobs/:jobId', optionalAuthenticate, placesController.getMultiAgentPlanJob);

module.exports = router;
