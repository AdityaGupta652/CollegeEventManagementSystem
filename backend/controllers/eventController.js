const pool = require('../db');

const getAllEvents = async (req, res) => {
    try {
        const [events] = await pool.query(
            `SELECT
                e.event_id,
                e.event_name,
                e.description,
                e.event_date,
                e.venue,
                e.capacity,
                e.registration_deadline,
                e.status,
                e.coordinator_id,
                c.name AS coordinator_name
             FROM Event e
             JOIN Coordinator c
             ON e.coordinator_id = c.coordinator_id
             ORDER BY e.event_date ASC`
        );

        res.status(200).json({
            success: true,
            count: events.length,
            data: events
        });

    } catch (error) {
        console.error('Error fetching events:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch events'
        });
    }
};

const getEventById = async (req, res) => {
    try {
        const { id } = req.params;

        const [events] = await pool.query(
            `SELECT
                e.event_id,
                e.event_name,
                e.description,
                e.event_date,
                e.venue,
                e.capacity,
                e.registration_deadline,
                e.status,
                e.coordinator_id,
                c.name AS coordinator_name
             FROM Event e
             JOIN Coordinator c
             ON e.coordinator_id = c.coordinator_id
             WHERE e.event_id = ?`,
            [id]
        );

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        res.status(200).json({
            success: true,
            data: events[0]
        });

    } catch (error) {
        console.error('Error fetching event:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch event'
        });
    }
};

const createEvent = async (req, res) => {
    try {
        const {
            event_name,
            description,
            event_date,
            venue,
            capacity,
            registration_deadline
        } = req.body;

        // Validate required fields
        if (
            !event_name ||
            !event_date ||
            !venue ||
            !capacity ||
            !registration_deadline
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required event details.'
            });
        }

        // Validate capacity
        if (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Capacity must be a positive integer.'
            });
        }

        // Get coordinator ID from the verified JWT
        const coordinatorId = req.user.coordinatorId;

        const [result] = await pool.query(
            `INSERT INTO Event
            (coordinator_id, event_name, description, event_date,
             venue, capacity, registration_deadline)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                coordinatorId,
                event_name,
                description || null,
                event_date,
                venue,
                Number(capacity),
                registration_deadline
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            eventId: result.insertId
        });

    } catch (error) {
        console.error('Error creating event:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to create event'
        });
    }
};

const updateEvent = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            event_name,
            description,
            event_date,
            venue,
            capacity,
            registration_deadline
        } = req.body;

        if (
            !event_name ||
            !event_date ||
            !venue ||
            !capacity ||
            !registration_deadline
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required event details.'
            });
        }

        if (!Number.isInteger(Number(capacity)) || Number(capacity) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Capacity must be a positive integer.'
            });
        }

        const coordinatorId = req.user.coordinatorId;

        const [result] = await pool.query(
            `UPDATE Event
             SET event_name = ?,
                 description = ?,
                 event_date = ?,
                 venue = ?,
                 capacity = ?,
                 registration_deadline = ?
             WHERE event_id = ? AND coordinator_id = ?`,
            [
                event_name,
                description || null,
                event_date,
                venue,
                Number(capacity),
                registration_deadline,
                id,
                coordinatorId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Event not found or you do not own this event.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Event updated successfully'
        });

    } catch (error) {
        console.error('Error updating event:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to update event'
        });
    }
};

const deleteEvent = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const { id } = req.params;
        const coordinatorId = req.user.coordinatorId;

        await connection.beginTransaction();

        // Check whether this event belongs to the coordinator
        const [events] = await connection.query(
            `SELECT event_id
             FROM Event
             WHERE event_id = ? AND coordinator_id = ?
             FOR UPDATE`,
            [id, coordinatorId]
        );

        if (events.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Event not found or you do not own this event.'
            });
        }

        // Check whether students have registered
        const [registrations] = await connection.query(
            `SELECT registration_id
             FROM Registration
             WHERE event_id = ?
             LIMIT 1`,
            [id]
        );

        if (registrations.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Cannot delete an event that has student registrations.'
            });
        }

        // Delete the event
        await connection.query(
            `DELETE FROM Event
             WHERE event_id = ? AND coordinator_id = ?`,
            [id, coordinatorId]
        );

        await connection.commit();

        res.status(200).json({
            success: true,
            message: 'Event deleted successfully'
        });

    } catch (error) {
        await connection.rollback();

        console.error('Error deleting event:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to delete event'
        });

    } finally {
        connection.release();
    }
};

const getMyEvents = async (req, res) => {
    try {
        const coordinatorId = req.user.coordinatorId;

        const [events] = await pool.query(
            `SELECT
                e.event_id,
                e.event_name,
                e.description,
                e.event_date,
                e.venue,
                e.capacity,
                e.registration_deadline,
                e.status,
                COUNT(r.registration_id) AS total_registrations
            FROM Event e
            LEFT JOIN Registration r
                ON e.event_id = r.event_id
            WHERE e.coordinator_id = ?
            GROUP BY
                e.event_id,
                e.event_name,
                e.description,
                e.event_date,
                e.venue,
                e.capacity,
                e.registration_deadline,
                e.status
            ORDER BY e.event_date ASC`,
            [coordinatorId]
        );

        res.status(200).json({
            success: true,
            count: events.length,
            data: events
        });

    } catch (error) {
        console.error('Error fetching coordinator events:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch your events.'
        });
    }
};

module.exports = {
    getAllEvents,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    getMyEvents
};