const PlacesService = require('../services/places.service');
const { runMultiAgentPlanner } = require('../agents/planner/orchestrator');
const { startPlannerJob, getPlannerJob } = require('../services/plannerJob.service');

const placesService = new PlacesService();

class PlacesController {
  async searchCities(req, res, next) {
    try {
      const q = req.query.q || req.query.query || '';
      const limit = req.query.limit || 20;
      const country = req.query.country || '';
      const cities = await placesService.searchGlobalCities({ q, limit, country });
      return res.status(200).json({
        success: true,
        data: cities,
      });
    } catch (err) {
      next(err);
    }
  }

  async listCountries(req, res, next) {
    try {
      const countries = placesService.getSupportedCountries();
      return res.status(200).json({
        success: true,
        data: countries,
      });
    } catch (err) {
      next(err);
    }
  }

  async search(req, res, next) {
    try {
      const places = await placesService.searchPlaces(req.query);
      return res.status(200).json({
        success: true,
        data: places,
      });
    } catch (err) {
      next(err);
    }
  }

  async discoverTiered(req, res, next) {
    try {
      const result = await placesService.searchPlacesTiered(req.query);
      return res.status(200).json({
        success: true,
        data: result.places,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  }

  async createUgcPlace(req, res, next) {
    try {
      const place = await placesService.createUgcPlace({
        ...req.body,
        authorName: req.body?.authorName || req.user?.fullName || 'Nomadix Explorer',
      });
      return res.status(201).json({
        success: true,
        data: place,
      });
    } catch (err) {
      next(err);
    }
  }

  async checkInPlace(req, res, next) {
    try {
      const place = await placesService.checkInPlace(req.params.placeId);
      return res.status(200).json({
        success: true,
        data: place,
      });
    } catch (err) {
      next(err);
    }
  }

  async cacheSelectedPlace(req, res, next) {
    try {
      const place = await placesService.cacheSelectedExternalPlace(req.body);
      return res.status(201).json({
        success: true,
        data: place,
      });
    } catch (err) {
      next(err);
    }
  }

  async generateAiPlan(req, res, next) {
    try {
      const { places, durationDays } = req.body;
      const plan = placesService.clusterPlacesIntoDays(places, durationDays);
      return res.status(200).json({
        success: true,
        data: plan,
      });
    } catch (err) {
      next(err);
    }
  }

  async generateMultiAgentPlan(req, res, next) {
    try {
      const plan = await runMultiAgentPlanner(req.body || {});
      return res.status(200).json({
        success: true,
        data: plan,
      });
    } catch (err) {
      next(err);
    }
  }

  async resolveLocation(req, res, next) {
    try {
      const result = await placesService.resolveLocationCard({
        name: req.query.name,
        city: req.query.city,
        lat: req.query.lat,
        lng: req.query.lng,
        fallbackPhotoUri: req.query.photoUri || req.query.fallbackPhotoUri,
      });
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async listFavorites(req, res, next) {
    try {
      const userId = req.user?.userId || req.user?.id;
      const favorites = await placesService.listFavoritePlaces(userId, {
        city: req.query.city || '',
      });
      return res.status(200).json({
        success: true,
        data: { favorites },
      });
    } catch (err) {
      next(err);
    }
  }

  async toggleFavorite(req, res, next) {
    try {
      const userId = req.user?.userId || req.user?.id;
      const result = await placesService.toggleFavoritePlace(userId, req.body || {});
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async removeFavorite(req, res, next) {
    try {
      const userId = req.user?.userId || req.user?.id;
      const result = await placesService.removeFavoritePlace(userId, req.params.idOrKey);
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
  async createMultiAgentPlanJob(req, res, next) {
    try {
      const jobMeta = startPlannerJob(req.body || {});
      return res.status(202).json({
        success: true,
        data: jobMeta,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMultiAgentPlanJob(req, res, next) {
    try {
      const job = await getPlannerJob(req.params.jobId);
      if (!job) {
        return res.status(404).json({
          success: false,
          error: { code: 'JOB_NOT_FOUND', message: 'Planner job not found or expired' },
        });
      }
      return res.status(200).json({
        success: true,
        data: job,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new PlacesController();
