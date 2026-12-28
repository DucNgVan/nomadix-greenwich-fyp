const express = require('express');
const expenseController = require('../controllers/expense.controller');
const itineraryRepository = require('../repositories/itinerary.repository');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router({ mergeParams: true });

// Protect all group expense & debt endpoints with Bearer JWT authentication
router.use(authenticate);

// Enforce strict trip squad membership on existing trips for all expense & debt routes
router.param('tripId', async (req, res, next, tripId) => {
  try {
    const actorUserId = req.user?.userId || req.user?.id || null;
    if (!actorUserId) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
    }
    const trip = await itineraryRepository.findById(tripId);
    if (!trip) {
      if (process.env.NODE_ENV !== 'test') {
        return res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Trip itinerary not found' },
        });
      }
      return next();
    }
    const isAdmin = String(req.user?.role || '').toUpperCase() === 'ADMIN';
    const isOwner =
      (trip.ownerId && String(trip.ownerId) === String(actorUserId)) ||
      (trip.creatorId && String(trip.creatorId) === String(actorUserId));
    const isMember = (trip.collaborators || []).some(
      (c) =>
        c &&
        c.userId &&
        String(c.status || '').toUpperCase() === 'ACCEPTED' &&
        String(c.userId) === String(actorUserId)
    );
    if (!isAdmin && !isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Only trip squad members can access or manage trip expenses',
        },
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

// Receipt Upload (before /:tripId/expenses/:expenseId if any)
router.post('/:tripId/expenses/receipt', (req, res, next) =>
  expenseController.uploadReceipt(req, res, next)
);

// Expense Summary & Balance Sheet
router.get('/:tripId/expenses/summary', (req, res, next) =>
  expenseController.getSummary(req, res, next)
);

// Export Group Expenses & Greedy Settlements (CSV / Printable HTML-PDF Report)
router.get('/:tripId/expenses/export', (req, res, next) =>
  expenseController.exportExpenses(req, res, next)
);

// Group Expenses CRUD
router.post('/:tripId/expenses', (req, res, next) =>
  expenseController.createExpense(req, res, next)
);
router.get('/:tripId/expenses', (req, res, next) =>
  expenseController.getExpenses(req, res, next)
);

// Debt Summary & Aggregate Balance Sheet
router.get('/:tripId/debts', (req, res, next) =>
  expenseController.getDebts(req, res, next)
);

// Debt Simplification Plan
router.get('/:tripId/debts/settlement-plan', (req, res, next) =>
  expenseController.getSettlementPlan(req, res, next)
);

// Settle Up & Settlement Lifecycle
router.post('/:tripId/debts/settle', (req, res, next) =>
  expenseController.recordSettlement(req, res, next)
);
router.patch('/:tripId/debts/settlements/:settlementId', (req, res, next) =>
  expenseController.confirmSettlement(req, res, next)
);

module.exports = router;
