
-- USE college_event_management;

-- -- In the application query examples, ? marks are mysql2 prepared-statement
-- -- parameters. Replace them with values when running those examples manually.

-- -- =========================================
-- -- 1. BASIC SQL QUERIES
-- -- =========================================

-- -- Student queries
-- -- Get all students
-- SELECT
--     student_id, usn, name, email, department, semester, created_at
-- FROM Student;

-- -- Get student by ID
-- SELECT
--     student_id, usn, name, email, department, semester
-- FROM Student
-- WHERE student_id = ?;

-- -- Find students in a department (DISTINCT removes repeated departments)
-- SELECT DISTINCT department
-- FROM Student
-- ORDER BY department;

-- -- Register a new student
-- INSERT INTO Student
-- (usn, name, email, password, department, semester)
-- VALUES (?, ?, ?, ?, ?, ?);

-- -- Find student during login
-- SELECT *
-- FROM Student
-- WHERE email = ?;

-- -- Coordinator queries
-- -- Register a coordinator
-- INSERT INTO Coordinator
-- (name, email, password, department)
-- VALUES (?, ?, ?, ?);

-- -- Find coordinator during login
-- SELECT *
-- FROM Coordinator
-- WHERE email = ?;

-- -- Event queries
-- -- Get all events with coordinator details
-- SELECT
--     E.event_id,
--     E.event_name,
--     E.description,
--     E.event_date,
--     E.venue,
--     E.capacity,
--     E.registration_deadline,
--     E.status,
--     C.name AS coordinator_name
-- FROM Event E
-- JOIN Coordinator C
-- ON E.coordinator_id = C.coordinator_id
-- ORDER BY E.event_date;

-- -- Get event by ID
-- SELECT *
-- FROM Event
-- WHERE event_id = ?;

-- -- Find events whose names start with "Workshop"
-- SELECT event_id, event_name, event_date, venue
-- FROM Event
-- WHERE event_name LIKE 'Workshop%';

-- -- Find events scheduled within a date range
-- SELECT event_id, event_name, event_date
-- FROM Event
-- WHERE event_date BETWEEN '2026-01-01' AND '2026-12-31'
-- ORDER BY event_date;

-- -- Create an event
-- INSERT INTO Event
-- (coordinator_id, event_name, description, event_date,
--  venue, capacity, registration_deadline)
-- VALUES (?, ?, ?, ?, ?, ?, ?);

-- -- Update an event belonging to a coordinator
-- UPDATE Event
-- SET event_name = ?,
--     description = ?,
--     event_date = ?,
--     venue = ?,
--     capacity = ?,
--     registration_deadline = ?,
--     status = ?
-- WHERE event_id = ?
-- AND coordinator_id = ?;

-- -- Get events created by a coordinator with registration counts
-- SELECT
--     E.*,
--     COUNT(R.registration_id) AS total_registrations
-- FROM Event E
-- LEFT JOIN Registration R
-- ON E.event_id = R.event_id
-- WHERE E.coordinator_id = ?
-- GROUP BY E.event_id;

-- -- Aggregate functions: event count, total and average capacity, date range
-- SELECT
--     COUNT(*) AS total_events,
--     SUM(capacity) AS combined_capacity,
--     AVG(capacity) AS average_capacity,
--     MIN(event_date) AS first_event_date,
--     MAX(event_date) AS last_event_date
-- FROM Event;

-- -- Delete an event after checking its registrations
-- DELETE FROM Event
-- WHERE event_id = ?
-- AND coordinator_id = ?;


-- -- Registration queries
-- -- Lock event row before checking registration capacity
-- SELECT *
-- FROM Event
-- WHERE event_id = ?
-- FOR UPDATE;

-- -- Check whether student already registered
-- SELECT registration_id
-- FROM Registration
-- WHERE student_id = ?
-- AND event_id = ?;

-- -- Count registrations for an event
-- SELECT COUNT(*) AS total_registrations
-- FROM Registration
-- WHERE event_id = ?;

-- -- Register student for an event
-- INSERT INTO Registration
-- (student_id, event_id)
-- VALUES (?, ?);

-- -- Get registrations of a student with event details
-- SELECT
--     R.*,
--     E.event_name,
--     E.event_date,
--     E.venue,
--     C.name AS coordinator_name
-- FROM Registration R
-- JOIN Event E
-- ON R.event_id = E.event_id
-- JOIN Coordinator C
-- ON E.coordinator_id = C.coordinator_id
-- WHERE R.student_id = ?;

-- -- Get registrations for a coordinator's event
-- SELECT
--     R.registration_id,
--     R.registration_date,
--     R.status,
--     S.student_id,
--     S.usn,
--     S.name,
--     S.email,
--     S.department,
--     S.semester
-- FROM Registration R
-- JOIN Student S
-- ON R.student_id = S.student_id
-- JOIN Event E
-- ON R.event_id = E.event_id
-- WHERE E.event_id = ?
-- AND E.coordinator_id = ?;


-- -- Attendance queries
-- -- Verify registration belongs to coordinator's event
-- SELECT R.registration_id
-- FROM Registration R
-- JOIN Event E
-- ON R.event_id = E.event_id
-- WHERE R.registration_id = ?
-- AND E.coordinator_id = ?;

-- -- Insert or update attendance
-- INSERT INTO Attendance
-- (registration_id, attendance_status)
-- VALUES (?, ?)
-- ON DUPLICATE KEY UPDATE
-- attendance_status = VALUES(attendance_status),
-- marked_at = CURRENT_TIMESTAMP;

-- -- Get attendance of a student
-- SELECT
--     A.attendance_id,
--     A.attendance_status,
--     A.marked_at,
--     E.event_name,
--     E.event_date
-- FROM Attendance A
-- JOIN Registration R
-- ON A.registration_id = R.registration_id
-- JOIN Event E
-- ON R.event_id = E.event_id
-- WHERE R.student_id = ?;


-- -- Certificate queries
-- -- Verify registration, event ownership and attendance
-- SELECT
--     R.registration_id,
--     A.attendance_status
-- FROM Registration R
-- JOIN Event E
-- ON R.event_id = E.event_id
-- JOIN Attendance A
-- ON R.registration_id = A.registration_id
-- WHERE R.registration_id = ?
-- AND E.coordinator_id = ?;

-- -- Issue certificate
-- INSERT INTO Certificate
-- (registration_id, certificate_number, issue_date)
-- VALUES (?, ?, CURDATE());

-- -- Get certificates of a student
-- SELECT
--     C.certificate_id,
--     C.certificate_number,
--     C.issue_date,
--     C.certificate_path,
--     E.event_name
-- FROM Certificate C
-- JOIN Registration R
-- ON C.registration_id = R.registration_id
-- JOIN Event E
-- ON R.event_id = E.event_id
-- WHERE R.student_id = ?;


-- -- =========================================
-- -- 2. SUBQUERIES
-- -- =========================================

-- -- Find events whose registration count is above the average
-- -- among events that have at least one registration.
-- SELECT
--     E.event_id,
--     E.event_name,
--     COUNT(R.registration_id) AS total_registrations
-- FROM Event E
-- JOIN Registration R
-- ON E.event_id = R.event_id
-- GROUP BY E.event_id, E.event_name
-- HAVING COUNT(R.registration_id) > (
--     SELECT AVG(event_counts.registration_count)
--     FROM (
--         SELECT COUNT(*) AS registration_count
--         FROM Registration
--         GROUP BY event_id
--     ) AS event_counts
-- )
-- ORDER BY total_registrations DESC;


-- -- =========================================
-- -- 3. VIEWS
-- -- =========================================

-- -- Create a view with event details and each event's registration count.
-- -- The coordinator_id lets coordinator reports show only their own events.
-- CREATE OR REPLACE VIEW EventRegistrationSummary AS
-- SELECT
--     E.event_id,
--     E.coordinator_id,
--     E.event_name,
--     E.event_date,
--     E.venue,
--     E.capacity,
--     COUNT(R.registration_id) AS total_registrations
-- FROM Event E
-- LEFT JOIN Registration R
-- ON E.event_id = R.event_id
-- GROUP BY
--     E.event_id,
--     E.coordinator_id,
--     E.event_name,
--     E.event_date,
--     E.venue,
--     E.capacity;

-- -- Read the event registration summary from the view
-- SELECT *
-- FROM EventRegistrationSummary
-- ORDER BY event_date;


-- -- =========================================
-- -- 4. HAVING
-- -- =========================================

-- -- Find this coordinator's events meeting the requested minimum count.
-- -- Bind coordinator_id first and minimum_registrations second.
-- SELECT
--     E.event_id,
--     E.event_name,
--     COUNT(R.registration_id) AS total_registrations
-- FROM Event E
-- LEFT JOIN Registration R
-- ON E.event_id = R.event_id
-- WHERE E.coordinator_id = ?
-- GROUP BY E.event_id, E.event_name
-- HAVING COUNT(R.registration_id) >= ?
-- ORDER BY total_registrations DESC;


-- -- =========================================
-- -- 5. CASE
-- -- =========================================

-- -- Categorize events by registration count:
-- -- Low = 0-5, Medium = 6-15, High = more than 15.
-- SELECT
--     E.event_id,
--     E.event_name,
--     COUNT(R.registration_id) AS total_registrations,
--     CASE
--         WHEN COUNT(R.registration_id) <= 5 THEN 'Low'
--         WHEN COUNT(R.registration_id) <= 15 THEN 'Medium'
--         ELSE 'High'
--     END AS registration_category
-- FROM Event E
-- LEFT JOIN Registration R
-- ON E.event_id = R.event_id
-- GROUP BY E.event_id, E.event_name
-- ORDER BY total_registrations DESC;


-- -- =========================================
-- -- 6. INDEXES
-- -- =========================================

-- -- Speed up searches and sorting by event date.
-- -- Run once; Student email/USN and table IDs already have indexes
-- -- from their UNIQUE/PRIMARY KEY constraints.
-- CREATE INDEX idx_event_event_date
-- ON Event(event_date);


-- -- =========================================
-- -- 7. TRANSACTIONS
-- -- =========================================

-- -- Use valid, unused student_id/event_id values from your database.
-- -- Run the COMMIT example or the ROLLBACK example, not both with the
-- -- same IDs. The registration must also satisfy the event's constraints.

-- -- Commit a registration permanently
-- START TRANSACTION;
-- INSERT INTO Registration (student_id, event_id)
-- VALUES (1, 1);
-- COMMIT;

-- -- Demonstrate undoing a registration instead (use another valid pair)
-- START TRANSACTION;
-- INSERT INTO Registration (student_id, event_id)
-- VALUES (2, 1);
-- ROLLBACK;


-- -- =========================================
-- -- 8. STORED PROCEDURES
-- -- =========================================

-- -- Display the selected coordinator's events and registration counts.
-- -- Recreate the procedure when this definition changes.
-- DELIMITER $$
-- DROP PROCEDURE IF EXISTS GetEventRegistrationDetails$$
-- CREATE PROCEDURE GetEventRegistrationDetails(IN p_coordinator_id INT)
-- BEGIN
--     SELECT
--         event_id,
--         event_name,
--         event_date,
--         venue,
--         capacity,
--         total_registrations,
--         CASE
--             WHEN total_registrations <= 5 THEN 'Low'
--             WHEN total_registrations <= 15 THEN 'Medium'
--             ELSE 'High'
--         END AS registration_category
--     FROM EventRegistrationSummary
--     WHERE coordinator_id = p_coordinator_id
--     ORDER BY total_registrations DESC;
-- END$$
-- DELIMITER ;

-- -- Call the stored procedure
-- CALL GetEventRegistrationDetails(?);


-- -- =========================================
-- -- 9. TRIGGERS
-- -- =========================================

-- -- Prevent registration after the event's registration deadline.
-- -- The deadline column is defined on Event in the existing schema.
-- -- Recreate the trigger when this definition changes.
-- DELIMITER $$
-- DROP TRIGGER IF EXISTS CheckRegistrationDeadline$$
-- CREATE TRIGGER CheckRegistrationDeadline
-- BEFORE INSERT ON Registration
-- FOR EACH ROW
-- BEGIN
--     DECLARE event_deadline DATE;

--     SELECT registration_deadline
--     INTO event_deadline
--     FROM Event
--     WHERE event_id = NEW.event_id;

--     IF CURRENT_DATE() > event_deadline THEN
--         SIGNAL SQLSTATE '45000'
--             SET MESSAGE_TEXT = 'Registration deadline has passed';
--     END IF;
-- END$$
-- DELIMITER ;
