# Shiksha Vertex Certificate Management System

Development project using **HTML, CSS, browser JavaScript, Node.js, Express and MySQL**. No React is used.

## Database compatibility

This project is configured for the `shiksha_vertex` database and the five-table schema supplied for this project:

- `admins`
- `courses`
- `students`
- `certificate_templates`
- `generated_certificates`

The backend SQL queries use the column names in `sql/schema.sql`. If you have already executed that schema in MySQL Workbench, **do not drop or recreate your database**. Keep your existing database and follow the connection steps below. `sql/verify_database.sql` lets you inspect its tables, columns and foreign keys. `npm run check-db` checks that the required tables and columns exist without changing any data.

## Included modules

- Admin login/logout with bcrypt password hashing and session-protected APIs
- Dashboard counts from MySQL
- Individual student entry and student list
- CSV bulk student import and separate bulk-imported list
- Course creation and course list
- Certificate template upload (PNG/JPG/SVG) using the uploaded artwork as the certificate background
- Certificate generation from saved student/course/template records
- Generated certificate list; generated output is a printable HTML certificate linked to the separate `public/css/certificate.css` stylesheet and uses the selected uploaded template image as its background

## Requirements

- Node.js 18+
- MySQL 8+ (or compatible MySQL server)

## Setup on Windows / VS Code

1. Extract this project and open the `ShikshaVertex` folder in VS Code.
2. Copy `.env.example` to `.env` in the project root.
3. Edit `.env` with the same MySQL host, port, username and password you use in MySQL Workbench. Keep `DB_NAME=shiksha_vertex`. Set a long random `SESSION_SECRET` and a unique strong `ADMIN_PASSWORD`. Never share or commit `.env`.
4. If you already created the five tables using the supplied schema, **skip the schema creation step**. Otherwise, open `sql/schema.sql` in MySQL Workbench and execute it once.
5. In the VS Code terminal, run `npm install`.
6. Run `npm run check-db`. It should report that all five tables match. This check does not modify the database.
7. If an admin account does not already exist, run `npm run create-admin` once. Do not run it repeatedly with the same username/email because those fields are unique.
8. Run `npm run dev`.
9. Open `http://localhost:3000`.

## Test flow

1. Sign in using `ADMIN_EMAIL` (or `ADMIN_USERNAME`) and `ADMIN_PASSWORD` from `.env`.
2. Add a course.
3. Add a student and optionally associate the course.
4. Upload a blank certificate template image (PNG, JPG or SVG).
5. Generate a certificate and open the generated printable HTML file. Use the browser print dialog to save it as PDF.
6. Confirm dashboard totals and Generated Certificates list.

## Bulk CSV format

Required header: `student_name`. Optional headers: `email`, `mobile`, `enrollment_id`, `batch`. A sample file is available at `/sample-students.csv`. Current upload limit is 5 MB. The importer reports row-level rejects; successful rows are committed together as one import request.

## API overview

- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/session`
- `GET /api/dashboard`
- `GET/POST /api/students`, `POST /api/students/bulk`, `GET /api/students/bulk`
- `GET/POST /api/courses`, `PUT/DELETE /api/courses/:id`
- `GET/POST /api/templates`
- `GET /api/certificates`, `POST /api/certificates/generate`
- `GET /api/health`

All management APIs except login/logout/session/health require an authenticated session. Postman requests must retain the `shiksha.sid` cookie after login.

## Development defaults and limitations to confirm

- Student fields: student name, email, mobile, enrollment ID, optional course and batch.
- Duplicate email and enrollment ID are rejected by database unique constraints.
- Bulk upload currently supports CSV only, max 5 MB; no preview screen.
- Template upload requires a PNG, JPG or SVG image and stores its file path in `certificate_templates.file_path`. Certificate generation uses that image as the background and overlays the student name, course name, completion date and certificate number. Text positions are initial defaults in `public/css/certificate.css` and may need adjustment for each artwork. Use a blank template image without preprinted sample student/course/date text.
- Certificates are generated as printable HTML; browser Print > Save as PDF creates a PDF. Certificate number is generated using a timestamp-based development rule.
- No public QR verification, student login, email/SMS delivery, payment/LMS, multi-tenant support or mobile app, matching the out-of-scope section of the specification.
- Before production, add HTTPS, persistent session storage (for example MySQL/Redis), CSRF protection, rate limiting, audit logging, backup procedures and stricter upload validation. Do not use the default development session secret.

## Important

This is a generated development starter. Back up your existing `ShikshaVertex` folder before copying files over it. If you already have working files, compare and merge rather than overwriting blindly. The app connects to your existing local MySQL database; it does not include your `.env` secrets or database records.


## Certificate template styling

- Uploaded artwork is stored in `uploads/templates/`.
- Generated HTML certificates are stored in `generated/`.
- Certificate layout and text positions are maintained in `public/css/certificate.css` (not inside the JavaScript route).
- The server exposes `/uploads` and `/generated` as static folders.
- After changing `certificate.css`, generate a new certificate and refresh its browser tab. Previously generated HTML files use the updated stylesheet too, unless the CSS URL is cached by the browser; use Ctrl+F5 to refresh.
- The included CSS is tuned as a starting point for the blank white-and-gold landscape template. Adjust `.student-name`, `.course-name`, `.completion-date` and `.certificate-number` positions if your template artwork differs.


## Simple code notes

This project uses regular Express routes and MySQL queries so each module is easy to follow.

- `server.js` starts the application and connects the routes.
- `config/db.js` creates the MySQL connection pool.
- `middleware/authMiddleware.js` protects admin pages and API routes.
- `routes/` contains the login, dashboard, student, course, template and certificate operations.
- `public/` contains the existing HTML, CSS and browser JavaScript.
- `scripts/` contains the database check and admin setup scripts.

Keep your real `.env` file private. Do not upload it to GitHub or replace it with `.env.example`. The SQL schema is provided for reference; do not run it over a database containing important records without taking a backup first.
