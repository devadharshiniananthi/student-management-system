require('dotenv').config();
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { initDatabase } = require('./db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,15}$/;

/**
 * Validates and normalizes a student payload against the Figure 4.5.2 schema constraints.
 */
function validateStudentPayload(body) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const register_no = typeof body?.register_no === 'string' ? body.register_no.trim() : '';
  const department = typeof body?.department === 'string' ? body.department.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const year = Number(body?.year);

  if (!name || name.length > 100) {
    errors.push('Name is required and must be at most 100 characters.');
  }
  if (!register_no || register_no.length > 20) {
    errors.push('Register No. is required and must be at most 20 characters.');
  }
  if (!department || department.length > 100) {
    errors.push('Department is required and must be at most 100 characters.');
  }
  if (!Number.isInteger(year) || year < 1 || year > 6) {
    errors.push('Year must be a whole number between 1 and 6.');
  }
  if (!email || email.length > 100 || !EMAIL_REGEX.test(email)) {
    errors.push('A valid Email (max 100 characters) is required.');
  }
  if (!phone || phone.length > 15 || !PHONE_REGEX.test(phone)) {
    errors.push('Phone must be 7-15 characters (digits, +, -, spaces, parentheses).');
  }

  return {
    errors,
    data: { name, register_no, department, year, email, phone },
  };
}

function parseStudentId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Creates the Express application wired to the provided student repository.
 */
function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      engine: db.engine,
      databaseLabel: db.label,
    });
  });

  app.get('/api/students', async (req, res, next) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const students = await db.listStudents(q);
      res.json({ students });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/students/:id', async (req, res, next) => {
    try {
      const id = parseStudentId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid student ID.' });
      }
      const student = await db.getStudentById(id);
      if (!student) {
        return res.status(404).json({ error: 'Student not found.' });
      }
      res.json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/students', async (req, res, next) => {
    try {
      const { errors, data } = validateStudentPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], errors });
      }
      const student = await db.createStudent(data);
      res.status(201).json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/students/:id', async (req, res, next) => {
    try {
      const id = parseStudentId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid student ID.' });
      }
      const { errors, data } = validateStudentPayload(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ error: errors[0], errors });
      }
      const student = await db.updateStudent(id, data);
      if (!student) {
        return res.status(404).json({ error: 'Student not found.' });
      }
      res.json({ student });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/students/:id', async (req, res, next) => {
    try {
      const id = parseStudentId(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'Invalid student ID.' });
      }
      const deleted = await db.deleteStudent(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Student not found.' });
      }
      res.json({ deleted: true, student_id: id });
    } catch (err) {
      next(err);
    }
  });

  app.use((err, req, res, next) => {
    const status = err.statusCode || 500;
    res.status(status).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const db = await initDatabase();
  const app = createApp(db);

  const server = app.listen(port, () => {
    console.log(`Student Management System running at http://localhost:${port}`);
    console.log(`Database connected: ${db.label}`);
  });

  const shutdown = async () => {
    server.close();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start Student Management System:', err);
    process.exit(1);
  });
}

module.exports = {
  createApp,
  validateStudentPayload,
};
