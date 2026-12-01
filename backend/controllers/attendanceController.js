
const pool = require('../db');

// Coordinator marks attendance
const markAttendance = async (req, res) => {
    try {
        const { registration_id, attendance_status } = req.body;
        const coordinatorId = req.user.coordinatorId;

        if (!registration_id || !attendance_status) {
            return res.status(400).json({
                success: false,
                message: 'Registration ID and attendance status are required.'
            });
        }

        if (!['Present', 'Absent'].includes(attendance_status)) {
            return res.status(400).json({
                success: false,
                message: 'Attendance must be Present or Absent.'
            });
        }

        // Verify that the registration belongs to this coordinator's event
        const [registrations] = await pool.query(
            `SELECT r.registration_id
             FROM Registration r
             JOIN Event e ON r.event_id = e.event_id
             WHERE r.registration_id = ?
             AND e.coordinator_id = ?`,
            [registration_id, coordinatorId]
        );

        if (registrations.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found or access denied.'
            });
        }

        // Insert or update attendance
        await pool.query(
            `INSERT INTO Attendance
                (registration_id, attendance_status)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE
                attendance_status = ?,
                marked_at = CURRENT_TIMESTAMP`,
            [registration_id, attendance_status, attendance_status]
        );

        res.status(200).json({
            success: true,
            message: 'Attendance marked successfully.'
        });

    } catch (error) {
        console.error('Attendance error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to mark attendance.'
        });
    }
};


// Student views their attendance
const getMyAttendance = async (req, res) => {
    try {
        const studentId = req.user.studentId;

        const [attendance] = await pool.query(
            `SELECT
                a.attendance_id,
                a.attendance_status,
                a.marked_at,
                e.event_id,
                e.event_name,
                e.event_date,
                e.venue
             FROM Attendance a
             JOIN Registration r
                ON a.registration_id = r.registration_id
             JOIN Event e
                ON r.event_id = e.event_id
             WHERE r.student_id = ?
             ORDER BY e.event_date DESC`,
            [studentId]
        );

        res.status(200).json({
            success: true,
            count: attendance.length,
            data: attendance
        });

    } catch (error) {
        console.error('Error fetching attendance:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch attendance.'
        });
    }
};

module.exports = {
    markAttendance,
    getMyAttendance
};
