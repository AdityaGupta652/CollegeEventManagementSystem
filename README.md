# CampusConnect

CampusConnect is a college event and workshop registration system. Students can discover events, register, and review their attendance and certificates. Coordinators can create and manage events, review registrations, mark attendance, issue certificates, and view registration reports.

## Features

- Separate student and coordinator registration and login.
- JWT-protected dashboard routes and role-specific API access.
- Event discovery, capacity-aware registration, and registration deadline checks.
- Coordinator event creation, editing, and deletion.
- Registration review, attendance tracking, and certificate issuance.
- Registration summary, popularity, and event report views.
- Responsive vanilla HTML, CSS, and JavaScript frontend.

## Technology

- Frontend: HTML, CSS, vanilla JavaScript, Lucide icons
- Backend: Node.js, Express
- Database: MySQL using `mysql2`
- Authentication: JWT; passwords are hashed with `bcrypt`

The frontend uses the Inter font, Lucide icons, and Unsplash event images from external URLs. Event image cards have a CSS fallback if an image cannot load.

## Project layout

```text
CampusEventManagementSystem/
|-- frontend/
|   |-- index.html
|   |-- student-dashboard.html
|   |-- coordinator-dashboard.html
|   |-- css/style.css
|   `-- js/
|       |-- auth.js
|       |-- student-dashboard.js
|       `-- coordinator-dashboard.js
|-- backend/
|   |-- server.js
|   |-- db.js
|   |-- routes/
|   |-- controllers/
|   `-- middleware/
|-- database/
|   |-- schema.sql
|   `-- queries.sql
`-- README.md
```

## Prerequisites

- Node.js and npm
- MySQL Server (MySQL 8 or later recommended)
- Python 3, or another static HTTP server, to serve the frontend

## Setup

### 1. Create and prepare the database

Create the database in MySQL:

```sql
CREATE DATABASE college_event_management;
USE college_event_management;
```

The table definitions are in [`database/schema.sql`](database/schema.sql). **The SQL statements in that file are currently commented out**, so uncomment and execute the `CREATE TABLE` statements before starting the application. The schema defines `Student`, `Coordinator`, `Event`, `Registration`, `Attendance`, and `Certificate`.

The SQL examples in [`database/queries.sql`](database/queries.sql) are also commented out. The coordinator registration-summary and stored-procedure report features require the `EventRegistrationSummary` view and `GetEventRegistrationDetails` procedure defined there. Create these objects in the selected database if you plan to use those reports.

### 2. Configure the backend

Create `backend/.env` with your local settings:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=college_event_management
JWT_SECRET=replace_with_a_long_random_secret
```

Keep `.env` private; it is excluded by `backend/.gitignore`.

Install dependencies and start the API from the project root:

```powershell
cd backend
npm install
node server.js
```

The API listens on port `3000` by default (or the value of `PORT`). Check that the server is running at [http://localhost:3000/](http://localhost:3000/). The database health endpoint is [http://localhost:3000/test-db](http://localhost:3000/test-db).

### 3. Serve the frontend

From the project root, start a static server in a second terminal:

```powershell
python -m http.server 8765 --directory frontend
```

Open [http://localhost:8765/](http://localhost:8765/) in a browser. The frontend is static; it does not have a separate npm install or build step.

### 4. Create accounts and use the app

Use the registration forms on the landing page to create a coordinator account and a student account. Log in with the appropriate role. Coordinators can create events; students can then browse and register for events. Coordinators can view registrants, mark attendance, and issue a certificate to a student marked present.

## Using another device on your local network

`localhost` refers to the device making the request. To use CampusConnect from another device on the same trusted Wi-Fi:

1. Find the host computer's IPv4 address with `ipconfig` on Windows.
2. Start the frontend server so it accepts network connections:

   ```powershell
   python -m http.server 8765 --bind 0.0.0.0 --directory frontend
   ```


3. Update the `API_URL` constant in `frontend/js/auth.js`, `frontend/js/student-dashboard.js`, and `frontend/js/coordinator-dashboard.js` from `http://localhost:3000api` to `http://<host-ip>:3000/api`./
4. If required, allow inbound TCP ports `8765` and `3000` through Windows Firewall for a private network.

The frontend sends API requests to the computer hosting the backend. Do not expose this development setup or its HTTP traffic to the public internet.

## API overview

The API base path is `/api`. Routes marked **Student** or **Coordinator** require a bearer token for that role.

| Area | Endpoint | Access |
|---|---|---|
| Students | `POST /students` | Register |
| Students | `POST /students/login` | Login |
| Students | `GET /students`, `GET /students/:id` | Public |
| Students | `GET /students/profile` | Authenticated |
| Coordinators | `POST /coordinators/register` | Register |
| Coordinators | `POST /coordinators/login` | Login |
| Events | `GET /events`, `GET /events/:id` | Public |
| Events | `GET /events/my`, `POST /events`, `PUT /events/:id`, `DELETE /events/:id` | Coordinator |
| Registrations | `POST /registrations`, `GET /registrations/my` | Student |
| Registrations | `GET /registrations/event/:eventId` | Coordinator |
| Attendance | `GET /attendance/my` | Student |
| Attendance | `POST /attendance` | Coordinator |
| Certificates | `GET /certificates/my` | Student |
| Certificates | `POST /certificates` | Coordinator |
| Coordinator reports | `GET /coordinators/event-insights` | Coordinator |
| Coordinator reports | `GET /coordinators/event-registration-summary` | Coordinator |
| Coordinator reports | `GET /coordinators/event-registration-report` | Coordinator |

Protected requests use the `Authorization: Bearer <token>` header. Login tokens expire after two hours.

## Notes

- The frontend API base URL is currently hardcoded in the three JavaScript files listed above.
- Coordinator report endpoints that query the view or stored procedure will not work until those database objects have been created.
- The backend's `npm test` script is currently a placeholder; no automated test suite is configured.