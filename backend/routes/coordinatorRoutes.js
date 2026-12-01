
const express = require('express');

const router = express.Router();

const {
    registerCoordinator,
    loginCoordinator,
    getEventInsights,
    getEventRegistrationSummary,
    getEventRegistrationReport
} = require('../controllers/coordinatorController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

router.post('/register', registerCoordinator);

router.post('/login', loginCoordinator);

// Event registration insights using SQL subquery
router.get(
    '/event-insights',
    verifyToken,
    authorizeRole('coordinator'),
    getEventInsights
);

router.get(
    '/event-registration-summary',
    verifyToken,
    authorizeRole('coordinator'),
    getEventRegistrationSummary
);

router.get(
    '/event-registration-report',
    verifyToken,
    authorizeRole('coordinator'),
    getEventRegistrationReport
);

module.exports = router;
