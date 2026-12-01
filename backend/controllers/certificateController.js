
const pool = require('../db');
const crypto = require('crypto');

// Coordinator issues a certificate
const issueCertificate = async (req, res) => {
    try {
        const { registration_id } = req.body;
        const coordinatorId = req.user.coordinatorId;

        if (!registration_id || !Number.isInteger(Number(registration_id)) || Number(registration_id) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid registration ID is required.'
            });
        }

        // Check registration, attendance and event ownership
        const [records] = await pool.query(
            `SELECT
                r.registration_id,
                a.attendance_status
             FROM Registration r
             JOIN Event e
                ON r.event_id = e.event_id
             JOIN Attendance a
                ON r.registration_id = a.registration_id
             WHERE r.registration_id = ?
             AND e.coordinator_id = ?`,
            [registration_id, coordinatorId]
        );

        if (records.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found or attendance not marked.'
            });
        }

        if (records[0].attendance_status !== 'Present') {
            return res.status(400).json({
                success: false,
                message: 'Certificate can only be issued to students marked Present.'
            });
        }

        // Generate a unique certificate number
        const certificateNumber =
            'CERT-' + crypto.randomBytes(6).toString('hex').toUpperCase();

        const [result] = await pool.query(
            `INSERT INTO Certificate
                (registration_id, certificate_number, issue_date)
             VALUES (?, ?, CURDATE())`,
            [registration_id, certificateNumber]
        );

        res.status(201).json({
            success: true,
            message: 'Certificate issued successfully.',
            certificateId: result.insertId,
            certificateNumber
        });

    } catch (error) {
        console.error('Certificate error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'A certificate has already been issued for this registration.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Unable to issue certificate.'
        });
    }
};


// Student views their certificates
const getMyCertificates = async (req, res) => {
    try {
        const studentId = req.user.studentId;

        const [certificates] = await pool.query(
            `SELECT
                c.certificate_id,
                c.certificate_number,
                c.issue_date,
                c.certificate_path,
                e.event_name,
                e.event_date
             FROM Certificate c
             JOIN Registration r
                ON c.registration_id = r.registration_id
             JOIN Event e
                ON r.event_id = e.event_id
             WHERE r.student_id = ?
             ORDER BY c.issue_date DESC`,
            [studentId]
        );

        res.status(200).json({
            success: true,
            count: certificates.length,
            data: certificates
        });

    } catch (error) {
        console.error('Certificate retrieval error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch certificates.'
        });
    }
};

module.exports = {
    issueCertificate,
    getMyCertificates
};
