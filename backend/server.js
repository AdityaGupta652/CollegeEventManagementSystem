require('dotenv').config();

const express = require('express');
const pool = require('./db');
const studentRoutes = require('./routes/studentRoutes');
const eventRoutes = require('./routes/eventRoutes');
const coordinatorRoutes = require('./routes/coordinatorRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('College Event Management System Backend');
});

app.get('/test-db', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT 1 AS result');

        res.json({
            message: 'Database connected successfully!',
            data: rows
        });
    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});

app.use('/api/students', studentRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/coordinators', coordinatorRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/certificates', certificateRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
