const express = require('express');
const router = express.Router();

const {
    markAttendance,
    getMyAttendance
} = require('../controllers/attendanceController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

// Coordinator marks attendance
router.post(
    '/',
    verifyToken,
    authorizeRole('coordinator'),
    markAttendance
);

// Student views attendance
router.get(
    '/my',
    verifyToken,
    authorizeRole('student'),
    getMyAttendance
);

module.exports = router;
