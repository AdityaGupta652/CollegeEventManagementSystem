const pool = require('../db');

const registerForEvent = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const { event_id } = req.body;

        // Student ID comes from the verified JWT
        const studentId = req.user.studentId;

        if (!event_id || !Number.isInteger(Number(event_id)) || Number(event_id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid event ID.'
            });
        }

        await connection.beginTransaction();

        // Lock the event row while checking capacity
        const [events] = await connection.query(
            `SELECT event_id, capacity, registration_deadline, status
             FROM Event
             WHERE event_id = ?
             FOR UPDATE`,
            [event_id]
        );

        if (events.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Event not found.'
            });
        }

        const event = events[0];

        // Check event status
        if (event.status !== 'Upcoming') {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'This event is not open for registration.'
            });
        }

        // Check registration deadline
        const [dateCheck] = await connection.query(
            'SELECT CURDATE() AS today'
        );

        const today = new Date(dateCheck[0].today);
        const deadline = new Date(event.registration_deadline);

        if (today > deadline) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Registration deadline has passed.'
            });
        }

        // Check duplicate registration
        const [existing] = await connection.query(
            `SELECT registration_id
             FROM Registration
             WHERE student_id = ? AND event_id = ?`,
            [studentId, event_id]
        );

        if (existing.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'You have already registered for this event.'
            });
        }

        // Check available capacity
        const [countResult] = await connection.query(
            `SELECT COUNT(*) AS total
             FROM Registration
             WHERE event_id = ?`,
            [event_id]
        );

        if (countResult[0].total >= event.capacity) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Event is full. Registration is unavailable.'
            });
        }

        // Insert registration
        const [result] = await connection.query(
            `INSERT INTO Registration (student_id, event_id)
             VALUES (?, ?)`,
            [studentId, event_id]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Successfully registered for the event.',
            registrationId: result.insertId
        });

    } catch (error) {
        await connection.rollback();

        console.error('Registration error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'You have already registered for this event.'
            });
        }

        if (error.code === 'ER_SIGNAL_EXCEPTION') {
            return res.status(400).json({
                success: false,
                message: error.sqlMessage || 'Registration was rejected by a database rule.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Unable to register for the event.'
        });

    } finally {
        connection.release();
    }
};

const getMyRegistrations = async (req, res) => {
    try {
        const studentId = req.user.studentId;

        const [registrations] = await pool.query(
            `SELECT
                r.registration_id,
                r.registration_date,
                r.status AS registration_status,
                e.event_id,
                e.event_name,
                e.description,
                e.event_date,
                e.venue,
                e.registration_deadline,
                e.status AS event_status,
                c.name AS coordinator_name
            FROM Registration r
            JOIN Event e
                ON r.event_id = e.event_id
            JOIN Coordinator c
                ON e.coordinator_id = c.coordinator_id
            WHERE r.student_id = ?
            ORDER BY e.event_date ASC`,
            [studentId]
        );

        res.status(200).json({
            success: true,
            count: registrations.length,
            data: registrations
        });

    } catch (error) {
        console.error('Error fetching registrations:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch your registrations.'
        });
    }
};

const getEventRegistrations = async (req, res) => {
    try {
        const { eventId } = req.params;
        const coordinatorId = req.user.coordinatorId;

        // Check whether this event belongs to the coordinator
        const [events] = await pool.query(
            `SELECT event_id, event_name
             FROM Event
             WHERE event_id = ? AND coordinator_id = ?`,
            [eventId, coordinatorId]
        );

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found or you do not own this event.'
            });
        }

        // Fetch registered students
        const [students] = await pool.query(
            `SELECT
                r.registration_id,
                r.registration_date,
                r.status AS registration_status,
                s.student_id,
                s.usn,
                s.name,
                s.email,
                s.department,
                s.semester
             FROM Registration r
             JOIN Student s
                ON r.student_id = s.student_id
             WHERE r.event_id = ?
             ORDER BY r.registration_date ASC`,
            [eventId]
        );

        res.status(200).json({
            success: true,
            event: events[0],
            count: students.length,
            data: students
        });

    } catch (error) {
        console.error('Error fetching event registrations:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch event registrations.'
        });
    }
};

module.exports = {
    registerForEvent,
    getMyRegistrations,
    getEventRegistrations
};
