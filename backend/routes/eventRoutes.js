
const express = require('express');
const router = express.Router();

const {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getMyEvents
} = require('../controllers/eventController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

router.get('/', getAllEvents);

router.get('/my', verifyToken, authorizeRole('coordinator'), getMyEvents);

router.post('/', verifyToken, authorizeRole('coordinator'), createEvent);

router.put('/:id', verifyToken, authorizeRole('coordinator'), updateEvent);

router.delete('/:id', verifyToken, authorizeRole('coordinator'), deleteEvent);

router.get('/:id', getEventById);

module.exports = router;
