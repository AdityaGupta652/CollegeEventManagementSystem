
-- CREATE DATABASE IF NOT EXISTS college_event_management;

-- USE college_event_management;

-- -- 1. Student
-- CREATE TABLE IF NOT EXISTS Student (
--     student_id INT AUTO_INCREMENT PRIMARY KEY,
--     usn VARCHAR(20) NOT NULL UNIQUE,
--     name VARCHAR(100) NOT NULL,
--     email VARCHAR(100) NOT NULL UNIQUE,
--     password VARCHAR(255) NOT NULL,
--     department VARCHAR(50) NOT NULL,
--     semester INT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- -- 2. Coordinator
-- CREATE TABLE IF NOT EXISTS Coordinator (
--     coordinator_id INT AUTO_INCREMENT PRIMARY KEY,
--     name VARCHAR(100) NOT NULL,
--     email VARCHAR(100) NOT NULL UNIQUE,
--     password VARCHAR(255) NOT NULL,
--     department VARCHAR(50) NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- -- 3. Event
-- CREATE TABLE IF NOT EXISTS Event (
--     event_id INT AUTO_INCREMENT PRIMARY KEY,
--     coordinator_id INT NOT NULL,
--     event_name VARCHAR(150) NOT NULL,
--     description TEXT,
--     event_date DATE NOT NULL,
--     venue VARCHAR(100) NOT NULL,
--     capacity INT NOT NULL,
--     registration_deadline DATE NOT NULL,
--     status VARCHAR(20) DEFAULT 'Upcoming',
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (coordinator_id)
--         REFERENCES Coordinator(coordinator_id),
--     CHECK (capacity > 0)
-- );

-- -- 4. Registration
-- CREATE TABLE IF NOT EXISTS Registration (
--     registration_id INT AUTO_INCREMENT PRIMARY KEY,
--     student_id INT NOT NULL,
--     event_id INT NOT NULL,
--     registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     status VARCHAR(20) DEFAULT 'Registered',
--     FOREIGN KEY (student_id)
--         REFERENCES Student(student_id),
--     FOREIGN KEY (event_id)
--         REFERENCES Event(event_id),
--     UNIQUE (student_id, event_id)
-- );

-- -- 5. Attendance
-- CREATE TABLE IF NOT EXISTS Attendance (
--     attendance_id INT AUTO_INCREMENT PRIMARY KEY,
--     registration_id INT NOT NULL UNIQUE,
--     attendance_status VARCHAR(10) NOT NULL,
--     marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (registration_id)
--         REFERENCES Registration(registration_id),
--     CHECK (attendance_status IN ('Present', 'Absent'))
-- );

-- -- 6. Certificate
-- CREATE TABLE IF NOT EXISTS Certificate (
--     certificate_id INT AUTO_INCREMENT PRIMARY KEY,
--     registration_id INT NOT NULL UNIQUE,
--     certificate_number VARCHAR(50) NOT NULL UNIQUE,
--     issue_date DATE NOT NULL,
--     certificate_path VARCHAR(255),
--     FOREIGN KEY (registration_id)
--         REFERENCES Registration(registration_id)
-- );
