const fs = require('node:fs');
const path = require('node:path');

const SEED_STUDENTS = [
  {
    name: 'Aarav Sharma',
    register_no: '2024CA001',
    department: 'Computer Applications',
    year: 2,
    email: 'aarav.sharma@college.edu',
    phone: '9876543210',
  },
  {
    name: 'Priya Nair',
    register_no: '2024CA002',
    department: 'Computer Applications',
    year: 2,
    email: 'priya.nair@college.edu',
    phone: '9876543211',
  },
  {
    name: 'Karthik Raj',
    register_no: '2024CA003',
    department: 'Computer Applications',
    year: 3,
    email: 'karthik.raj@college.edu',
    phone: '9876543212',
  },
  {
    name: 'Divya Menon',
    register_no: '2024CA004',
    department: 'Computer Applications',
    year: 1,
    email: 'divya.menon@college.edu',
    phone: '9876543213',
  },
];

function createDuplicateError() {
  const err = new Error('A student with this register number already exists.');
  err.statusCode = 409;
  err.code = 'DUPLICATE_REGISTER_NO';
  return err;
}

function normalizeRow(row) {
  if (!row) return null;
  return {
    student_id: Number(row.student_id),
    name: row.name,
    register_no: row.register_no,
    department: row.department,
    year: Number(row.year),
    email: row.email,
    phone: row.phone,
  };
}

/**
 * Creates a MySQL-backed student repository using mysql2/promise.
 */
async function createMysqlAdapter(config) {
  const mysql = require('mysql2/promise');

  const bootstrapConn = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    connectTimeout: 3000,
  });

  try {
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.database.replace(/`/g, '')}\``
    );
  } finally {
    await bootstrapConn.end();
  }

  const pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      student_id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      register_no VARCHAR(20) NOT NULL UNIQUE,
      department VARCHAR(100) NOT NULL,
      year INT NOT NULL,
      email VARCHAR(100) NOT NULL,
      phone VARCHAR(15) NOT NULL
    )
  `);

  const [countRows] = await pool.query('SELECT COUNT(*) AS total FROM students');
  if (countRows[0].total === 0 && config.seedIfEmpty) {
    for (const student of SEED_STUDENTS) {
      await pool.query(
        'INSERT INTO students (name, register_no, department, year, email, phone) VALUES (?, ?, ?, ?, ?, ?)',
        [
          student.name,
          student.register_no,
          student.department,
          student.year,
          student.email,
          student.phone,
        ]
      );
    }
  }

  return {
    engine: 'mysql',
    label: `MySQL (${config.host}:${config.port}/${config.database})`,

    async listStudents(query = '') {
      const trimmed = query.trim();
      if (trimmed) {
        const pattern = `%${trimmed}%`;
        const [rows] = await pool.query(
          `SELECT student_id, name, register_no, department, year, email, phone
           FROM students
           WHERE name LIKE ? OR register_no LIKE ? OR department LIKE ?
           ORDER BY student_id ASC`,
          [pattern, pattern, pattern]
        );
        return rows.map(normalizeRow);
      }

      const [rows] = await pool.query(
        `SELECT student_id, name, register_no, department, year, email, phone
         FROM students
         ORDER BY student_id ASC`
      );
      return rows.map(normalizeRow);
    },

    async getStudentById(id) {
      const [rows] = await pool.query(
        `SELECT student_id, name, register_no, department, year, email, phone
         FROM students
         WHERE student_id = ?`,
        [id]
      );
      return normalizeRow(rows[0]);
    },

    async createStudent(data) {
      try {
        const [result] = await pool.query(
          `INSERT INTO students (name, register_no, department, year, email, phone)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [data.name, data.register_no, data.department, data.year, data.email, data.phone]
        );
        return this.getStudentById(result.insertId);
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          throw createDuplicateError();
        }
        throw err;
      }
    },

    async updateStudent(id, data) {
      try {
        const [result] = await pool.query(
          `UPDATE students
           SET name = ?, register_no = ?, department = ?, year = ?, email = ?, phone = ?
           WHERE student_id = ?`,
          [data.name, data.register_no, data.department, data.year, data.email, data.phone, id]
        );
        if (result.affectedRows === 0) return null;
        return this.getStudentById(id);
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          throw createDuplicateError();
        }
        throw err;
      }
    },

    async deleteStudent(id) {
      const [result] = await pool.query('DELETE FROM students WHERE student_id = ?', [id]);
      return result.affectedRows > 0;
    },

    async close() {
      await pool.end();
    },
  };
}

/**
 * Creates a SQLite-backed student repository using Node's built-in node:sqlite.
 * Uses the exact same table and column definitions as Figure 4.5.2.
 */
function createSqliteAdapter({ dbPath, seedIfEmpty = true }) {
  const { DatabaseSync } = require('node:sqlite');

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      student_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL,
      register_no VARCHAR(20) NOT NULL UNIQUE,
      department VARCHAR(100) NOT NULL,
      year INT NOT NULL,
      email VARCHAR(100) NOT NULL,
      phone VARCHAR(15) NOT NULL
    )
  `);

  const countRow = db.prepare('SELECT COUNT(*) AS total FROM students').get();
  if (countRow.total === 0 && seedIfEmpty) {
    const insertStmt = db.prepare(
      'INSERT INTO students (name, register_no, department, year, email, phone) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const student of SEED_STUDENTS) {
      insertStmt.run(
        student.name,
        student.register_no,
        student.department,
        student.year,
        student.email,
        student.phone
      );
    }
  }

  return {
    engine: 'sqlite',
    label: dbPath === ':memory:' ? 'SQLite (in-memory)' : `SQLite (${path.basename(dbPath)})`,

    async listStudents(query = '') {
      const trimmed = query.trim();
      if (trimmed) {
        const pattern = `%${trimmed}%`;
        const rows = db
          .prepare(
            `SELECT student_id, name, register_no, department, year, email, phone
             FROM students
             WHERE name LIKE ? OR register_no LIKE ? OR department LIKE ?
             ORDER BY student_id ASC`
          )
          .all(pattern, pattern, pattern);
        return rows.map(normalizeRow);
      }

      const rows = db
        .prepare(
          `SELECT student_id, name, register_no, department, year, email, phone
           FROM students
           ORDER BY student_id ASC`
        )
        .all();
      return rows.map(normalizeRow);
    },

    async getStudentById(id) {
      const row = db
        .prepare(
          `SELECT student_id, name, register_no, department, year, email, phone
           FROM students
           WHERE student_id = ?`
        )
        .get(id);
      return normalizeRow(row);
    },

    async createStudent(data) {
      try {
        const result = db
          .prepare(
            `INSERT INTO students (name, register_no, department, year, email, phone)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(data.name, data.register_no, data.department, data.year, data.email, data.phone);
        return this.getStudentById(Number(result.lastInsertRowid));
      } catch (err) {
        if (String(err.message).includes('UNIQUE constraint failed')) {
          throw createDuplicateError();
        }
        throw err;
      }
    },

    async updateStudent(id, data) {
      try {
        const result = db
          .prepare(
            `UPDATE students
             SET name = ?, register_no = ?, department = ?, year = ?, email = ?, phone = ?
             WHERE student_id = ?`
          )
          .run(data.name, data.register_no, data.department, data.year, data.email, data.phone, id);
        if (result.changes === 0) return null;
        return this.getStudentById(id);
      } catch (err) {
        if (String(err.message).includes('UNIQUE constraint failed')) {
          throw createDuplicateError();
        }
        throw err;
      }
    },

    async deleteStudent(id) {
      const result = db.prepare('DELETE FROM students WHERE student_id = ?').run(id);
      return result.changes > 0;
    },

    async close() {
      db.close();
    },
  };
}

/**
 * Initializes the database adapter based on DB_MODE ("auto", "mysql", or "sqlite").
 */
async function initDatabase(options = {}) {
  const mode = (options.mode || process.env.DB_MODE || 'auto').toLowerCase();
  const seedIfEmpty = options.seedIfEmpty !== undefined ? options.seedIfEmpty : true;
  const sqlitePath =
    options.sqlitePath || path.join(__dirname, 'data', 'student_management.db');

  if (mode === 'sqlite') {
    return createSqliteAdapter({ dbPath: sqlitePath, seedIfEmpty });
  }

  const mysqlConfig = {
    host: options.host || process.env.DB_HOST || 'localhost',
    port: Number(options.port || process.env.DB_PORT || 3306),
    user: options.user || process.env.DB_USER || 'root',
    password: options.password !== undefined ? options.password : (process.env.DB_PASSWORD || ''),
    database: options.database || process.env.DB_NAME || 'student_management',
    seedIfEmpty,
  };

  try {
    return await createMysqlAdapter(mysqlConfig);
  } catch (err) {
    if (mode === 'mysql') {
      throw err;
    }
    console.warn(
      `[DB] MySQL unavailable (${err.message}). Falling back to local SQLite database.`
    );
    return createSqliteAdapter({ dbPath: sqlitePath, seedIfEmpty });
  }
}

module.exports = {
  initDatabase,
  SEED_STUDENTS,
};
