const express = require('express');
const router = express.Router();

const {
    registerForEvent,
    getMyRegistrations,
    getEventRegistrations
} = require('../controllers/registrationController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

router.post('/', verifyToken, authorizeRole('student'), registerForEvent);

router.get('/my', verifyToken, authorizeRole('student'), getMyRegistrations);

router.get(
    '/event/:eventId',
    verifyToken,
    authorizeRole('coordinator'),
    getEventRegistrations
);

module.exports = router;
