const pool = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const getAllStudents = async (req, res) => {
    try {
        const [students] = await pool.query(
            `SELECT 
                student_id,
                usn,
                name,
                email,
                department,
                semester,
                created_at
             FROM Student`
        );

        res.status(200).json({
            success: true,
            count: students.length,
            data: students
        });

    } catch (error) {
        console.error('Error fetching students:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch students'
        });
    }
};

const getStudentById = async (req, res) => {
    try {
        const { id } = req.params;

        const [students] = await pool.query(
            `SELECT
                student_id,
                usn,
                name,
                email,
                department,
                semester,
                created_at
             FROM Student
             WHERE student_id = ?`,
            [id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        res.status(200).json({
            success: true,
            data: students[0]
        });

    } catch (error) {
        console.error('Error fetching student:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch student'
        });
    }
};

const registerStudent = async (req, res) => {
    try {
        const {
            usn,
            name,
            email,
            password,
            department,
            semester
        } = req.body;

        // 1. Validate required fields
        if (!usn || !name || !email || !password ||
            !department || semester === undefined) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // 2. Validate semester
        const semesterNumber = Number(semester);

        if (!Number.isInteger(semesterNumber) ||
            semesterNumber < 1 || semesterNumber > 8) {
            return res.status(400).json({
                success: false,
                message: 'Semester must be between 1 and 8'
            });
        }

        // 3. Validate email format
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email address'
            });
        }

        // 4. Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 5. Insert student into database
        const [result] = await pool.query(
            `INSERT INTO Student
            (usn, name, email, password, department, semester)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                usn.trim(),
                name.trim(),
                email.trim().toLowerCase(),
                hashedPassword,
                department.trim(),
                semesterNumber
            ]
        );

        // 6. Send successful response
        res.status(201).json({
            success: true,
            message: 'Student registered successfully',
            studentId: result.insertId
        });

    } catch (error) {
        console.error('Registration error:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'USN or email already registered'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Unable to register student'
        });
    }
};

const loginStudent = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // 2. Find student by email
        const [students] = await pool.query(
            `SELECT student_id, usn, name, email,
                    password, department, semester
             FROM Student
             WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        if (students.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const student = students[0];

        // 3. Compare entered password with stored hash
        const isPasswordCorrect = await bcrypt.compare(
            password,
            student.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // 4. Generate JWT
        const token = jwt.sign(
            {
                studentId: student.student_id,
                role: 'student'
            },
            process.env.JWT_SECRET,
            { expiresIn: '2h' }
        );

        // 5. Return token and student details
        res.status(200).json({
            success: true,
            message: 'Login successful',
            token: token,
            student: {
                student_id: student.student_id,
                usn: student.usn,
                name: student.name,
                email: student.email,
                department: student.department,
                semester: student.semester
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to process login'
        });
    }
};

const getMyProfile = async (req, res) => {
    try {
        const studentId = req.user.studentId;

        const [students] = await pool.query(
            `SELECT
                student_id,
                usn,
                name,
                email,
                department,
                semester
             FROM Student
             WHERE student_id = ?`,
            [studentId]
        );

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        res.status(200).json({
            success: true,
            data: students[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch profile'
        });
    }
};

module.exports = {
    getAllStudents,
    getStudentById,
    registerStudent,
    loginStudent,
    getMyProfile
};