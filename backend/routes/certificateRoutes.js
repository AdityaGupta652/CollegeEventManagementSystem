
const express = require('express');
const router = express.Router();

const {
    issueCertificate,
    getMyCertificates
} = require('../controllers/certificateController');

const verifyToken = require('../middleware/authMiddleware');
const authorizeRole = require('../middleware/roleMiddleware');

// Coordinator issues certificate
router.post(
    '/',
    verifyToken,
    authorizeRole('coordinator'),
    issueCertificate
);

// Student views certificates
router.get(
    '/my',
    verifyToken,
    authorizeRole('student'),
    getMyCertificates
);

module.exports = router;
