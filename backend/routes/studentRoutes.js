const express = require('express');

const router = express.Router();

const {
    getAllStudents,
    getStudentById,
    registerStudent,
    loginStudent,
    getMyProfile
} = require('../controllers/studentController');

const verifyToken = require('../middleware/authMiddleware');

// Student routes
router.get('/', getAllStudents);

router.get('/profile', verifyToken, getMyProfile);

router.post('/login', loginStudent);

router.post('/', registerStudent);

router.get('/:id', getStudentById);

module.exports = router;