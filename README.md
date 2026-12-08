# Student Management System (Full Stack)

A full-stack Student Management System built to match the Concept Interface (Figure 4.5.1) and Database Schema (Figure 4.5.2):

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`public/`)
- **Backend:** Node.js + Express REST API (`server.js`)
- **Database:** MySQL (`schema.sql`, `mysql2/promise`) with automatic local SQLite fallback (`node:sqlite`) when MySQL is not running

## Database Schema (`students`)

| Column | Type | Constraints |
|---|---|---|
| `student_id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `register_no` | `VARCHAR(20)` | `NOT NULL`, `UNIQUE` |
| `department` | `VARCHAR(100)` | `NOT NULL` |
| `year` | `INT` | `NOT NULL` |
| `email` | `VARCHAR(100)` | `NOT NULL` |
| `phone` | `VARCHAR(15)` | `NOT NULL` |

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional, for MySQL) Import `schema.sql` into MySQL and copy `.env.example` to `.env` with your MySQL credentials:
   ```bash
   cp .env.example .env
   ```
   If MySQL is not running locally and `DB_MODE=auto` (default), the server automatically uses a local SQLite database at `data/student_management.db` with the exact same schema.
3. Start the application:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser.

## API Endpoints

- `GET /api/health` — Server and database engine status
- `GET /api/students?q=...` — List or search students by name, register number, or department
- `GET /api/students/:id` — Get a single student record
- `POST /api/students` — Add a new student
- `PUT /api/students/:id` — Update an existing student
- `DELETE /api/students/:id` — Delete a student

## Running Tests

```bash
npm test
```
