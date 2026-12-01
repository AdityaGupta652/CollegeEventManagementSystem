const pool = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const registerCoordinator = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            department
        } = req.body;

        // 1. Validate required fields
        if (!name || !email || !password || !department) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // 2. Validate email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email address'
            });
        }

        // 3. Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4. Insert coordinator
        const [result] = await pool.query(
            `INSERT INTO Coordinator
            (name, email, password, department)
            VALUES (?, ?, ?, ?)`,
            [
                name.trim(),
                email.trim().toLowerCase(),
                hashedPassword,
                department.trim()
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Coordinator registered successfully',
            coordinatorId: result.insertId
        });

    } catch (error) {
        console.error('Coordinator registration error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Email already registered'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Unable to register coordinator'
        });
    }
};

const loginCoordinator = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find coordinator
        const [coordinators] = await pool.query(
            `SELECT coordinator_id, name, email,
                    password, department
             FROM Coordinator
             WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        if (coordinators.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const coordinator = coordinators[0];

        // Verify password
        const isPasswordCorrect = await bcrypt.compare(
            password,
            coordinator.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate coordinator JWT
        const token = jwt.sign(
            {
                coordinatorId: coordinator.coordinator_id,
                role: 'coordinator'
            },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        res.status(200).json({
            success: true,
            message: 'Coordinator login successful',
            token,
            coordinator: {
                coordinator_id: coordinator.coordinator_id,
                name: coordinator.name,
                email: coordinator.email,
                department: coordinator.department
            }
        });

    } catch (error) {
        console.error('Coordinator login error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to process login'
        });
    }
};


const getEventInsights = async (req, res) => {
    try {
        const coordinatorId = req.user.coordinatorId;

        const sql = `
            SELECT
                e.event_id,
                e.event_name,
                e.event_date,
                e.venue,
                e.capacity,
                COUNT(r.registration_id) AS total_registrations,
                CASE
                    WHEN COUNT(r.registration_id) <= 5 THEN 'Low'
                    WHEN COUNT(r.registration_id) <= 15 THEN 'Medium'
                    ELSE 'High'
                END AS registration_category
            FROM Event e
            INNER JOIN Registration r
                ON e.event_id = r.event_id
            WHERE e.coordinator_id = ?
            GROUP BY
                e.event_id,
                e.event_name,
                e.event_date,
                e.venue,
                e.capacity
            HAVING COUNT(r.registration_id) >= (
                SELECT AVG(registration_count)
                FROM (
                    SELECT COUNT(r2.registration_id) AS registration_count
                    FROM Registration r2
                    INNER JOIN Event e2
                        ON e2.event_id = r2.event_id
                    WHERE e2.coordinator_id = ?
                    GROUP BY r2.event_id
                ) AS event_counts
            )
            ORDER BY total_registrations DESC
        `;

        const [results] = await pool.query(sql, [coordinatorId, coordinatorId]);

        res.status(200).json({
            success: true,
            events: results
        });

    } catch (error) {
        console.error('Event insights error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch event insights'
        });
    }
};

const getEventRegistrationSummary = async (req, res) => {
    try {
        const coordinatorId = req.user.coordinatorId;
        const minimumRegistrations = req.query.minRegistrations;
        let results;

        if (minimumRegistrations === undefined) {
            [results] = await pool.query(
                `SELECT
                    event_id,
                    event_name,
                    event_date,
                    venue,
                    capacity,
                    total_registrations,
                    CASE
                        WHEN total_registrations <= 5 THEN 'Low'
                        WHEN total_registrations <= 15 THEN 'Medium'
                        ELSE 'High'
                    END AS registration_category
                 FROM EventRegistrationSummary
                 WHERE coordinator_id = ?
                 ORDER BY event_date`,
                [coordinatorId]
            );
        } else {
            if (
                typeof minimumRegistrations !== 'string' ||
                !/^\d+$/.test(minimumRegistrations) ||
                !Number.isSafeInteger(Number(minimumRegistrations))
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Minimum registrations must be a non-negative integer.'
                });
            }

            [results] = await pool.query(
                `SELECT
                    e.event_id,
                    e.event_name,
                    e.event_date,
                    e.venue,
                    e.capacity,
                    COUNT(r.registration_id) AS total_registrations,
                    CASE
                        WHEN COUNT(r.registration_id) <= 5 THEN 'Low'
                        WHEN COUNT(r.registration_id) <= 15 THEN 'Medium'
                        ELSE 'High'
                    END AS registration_category
                 FROM Event e
                 LEFT JOIN Registration r
                    ON e.event_id = r.event_id
                 WHERE e.coordinator_id = ?
                 GROUP BY
                    e.event_id,
                    e.event_name,
                    e.event_date,
                    e.venue,
                    e.capacity
                 HAVING COUNT(r.registration_id) >= ?
                 ORDER BY e.event_date`,
                [coordinatorId, Number(minimumRegistrations)]
            );
        }

        res.status(200).json({
            success: true,
            count: results.length,
            events: results
        });
    } catch (error) {
        console.error('Event registration summary error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch event registration summary'
        });
    }
};

const getEventRegistrationReport = async (req, res) => {
    try {
        const coordinatorId = req.user.coordinatorId;
        const [resultSets] = await pool.query(
            'CALL GetEventRegistrationDetails(?)',
            [coordinatorId]
        );

        const events = resultSets[0];

        res.status(200).json({
            success: true,
            count: events.length,
            events
        });
    } catch (error) {
        console.error('Event registration report error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch event registration report'
        });
    }
};

module.exports = {
    registerCoordinator,
    loginCoordinator,
    getEventInsights,
    getEventRegistrationSummary,
    getEventRegistrationReport
};