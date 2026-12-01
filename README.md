# Shiksha Vertex Certificate Management System

Development project using **HTML, CSS, browser JavaScript, Node.js, Express and MySQL**. No React is used.

## Database compatibility

This project is configured for the `shiksha_vertex` database and the five-table schema supplied for this project:

- `admins`
- `courses`
- `students`
- `certificate_templates`
- `generated_certificates`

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
6. Run `npm run check-db`. It should report that all five tables match.  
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

 
