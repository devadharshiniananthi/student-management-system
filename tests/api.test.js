const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { initDatabase } = require('../db');
const { createApp } = require('../server');

describe('Student Management System API', () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = await initDatabase({
      mode: 'sqlite',
      sqlitePath: ':memory:',
      seedIfEmpty: true,
    });
    const app = createApp(db);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db) {
      await db.close();
    }
  });

  it('lists seeded students and health status', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.engine, 'sqlite');

    const res = await fetch(`${baseUrl}/api/students`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.students.length, 4);
    assert.equal(body.students[0].register_no, '2024CA001');
  });

  it('creates, searches, updates, and deletes a student', async () => {
    // Create
    const createRes = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Meera Krishnan',
        register_no: '2024CA099',
        department: 'Computer Applications',
        year: 2,
        email: 'meera.k@college.edu',
        phone: '9876500001',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).student;
    assert.equal(created.name, 'Meera Krishnan');

    // Duplicate register_no returns 409
    const dupRes = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Student',
        register_no: '2024CA099',
        department: 'Computer Applications',
        year: 1,
        email: 'dup@college.edu',
        phone: '9876500002',
      }),
    });
    assert.equal(dupRes.status, 409);

    // Search by register_no
    const searchRes = await fetch(`${baseUrl}/api/students?q=2024CA099`);
    assert.equal(searchRes.status, 200);
    const searchBody = await searchRes.json();
    assert.equal(searchBody.students.length, 1);
    assert.equal(searchBody.students[0].student_id, created.student_id);

    // Update
    const updateRes = await fetch(`${baseUrl}/api/students/${created.student_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Meera K.',
        register_no: '2024CA099',
        department: 'Computer Science',
        year: 3,
        email: 'meera.k@college.edu',
        phone: '9876500099',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = (await updateRes.json()).student;
    assert.equal(updated.department, 'Computer Science');
    assert.equal(updated.year, 3);

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/students/${created.student_id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 200);

    const afterDeleteRes = await fetch(`${baseUrl}/api/students/${created.student_id}`);
    assert.equal(afterDeleteRes.status, 404);
  });

  it('rejects invalid input payloads', async () => {
    const res = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '',
        register_no: '2024CA100',
        department: 'IT',
        year: 9,
        email: 'not-an-email',
        phone: '12',
      }),
    });
    assert.equal(res.status, 400);
  });
});
