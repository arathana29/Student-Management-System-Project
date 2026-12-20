require('dotenv').config();

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const { pool, connectDatabase } = require('../config/db');

let server;
let baseUrl;
let dbConnected = false;
let dbConnectionError = null;

async function requestJson(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json();
  return { status: response.status, body };
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  try {
    await connectDatabase();
    dbConnected = true;
  } catch (error) {
    dbConnectionError = error;
  }
});

test.after(async () => {
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

test('1. API health check (GET /)', async () => {
  const { status, body } = await requestJson('/');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.message, 'Student Management REST API is running');
  assert.equal(body.endpoints.students, '/api/students');
});

test('10. Missing required fields returns 400 Bad Request', async () => {
  const { status, body } = await requestJson('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: 'Incomplete Student' }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Validation failed');
  assert.ok(Array.isArray(body.errors));
  assert.ok(body.errors.includes('student_id is required'));
  assert.ok(body.errors.includes('email is required'));
  assert.ok(body.errors.includes('phone is required'));
});

test('11. Invalid email returns 400 Bad Request', async () => {
  const { status, body } = await requestJson('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      student_id: 'TEST_VAL_01',
      full_name: 'Validation Student',
      email: 'not-an-email',
      phone: '9876543210',
      department: 'Computer Science Engineering',
      year: '2nd Year',
      date_of_birth: '2005-04-10',
      gender: 'Female',
    }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.ok(body.errors.includes('Please provide a valid email address'));
});

test('12. Invalid mobile number returns 400 Bad Request', async () => {
  const { status, body } = await requestJson('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      student_id: 'TEST_VAL_02',
      full_name: 'Validation Student',
      email: 'valid@example.com',
      phone: '12345',
      department: 'Computer Science Engineering',
      year: '2nd Year',
      date_of_birth: '2005-04-10',
      gender: 'Male',
    }),
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.ok(
    body.errors.includes(
      'phone must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9'
    )
  );
});

test('13. Invalid student ID returns 400 Bad Request', async () => {
  const { status, body } = await requestJson('/api/students/abc');
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.equal(
    body.message,
    'Invalid student ID. ID must be a positive integer.'
  );
});

test('Malformed JSON payload returns 400 Bad Request', async () => {
  const { status, body } = await requestJson('/api/students', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Invalid JSON payload in request body');
});

test('PostgreSQL connectivity and full CRUD integration suite', async (t) => {
  assert.ok(
    dbConnected,
    `PostgreSQL connection unavailable (${dbConnectionError?.code || 'ERROR'}): ${dbConnectionError?.message || 'Check .env DB_PASSWORD and database setup'}`
  );

  const uniqueSuffix = Date.now();
  const primaryStudent = {
    student_id: `TEST_${uniqueSuffix}_1`,
    full_name: 'Automated Test Student',
    email: `test_${uniqueSuffix}_1@example.com`,
    phone: '9876543210',
    department: 'Artificial Intelligence and Data Science',
    year: '2nd Year',
    date_of_birth: '2006-05-15',
    gender: 'Female',
    address: 'Test Campus, Chennai',
  };

  let createdId = null;

  try {
    await t.test('15. Database connectivity and schema check', async () => {
      const result = await pool.query(
        "SELECT to_regclass('public.students') AS table_name"
      );
      assert.equal(result.rows[0].table_name, 'students');
    });

    await t.test('2. Successful student registration (POST /api/students)', async () => {
      const { status, body } = await requestJson('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(primaryStudent),
      });
      assert.equal(status, 201);
      assert.equal(body.success, true);
      assert.equal(body.data.student_id, primaryStudent.student_id);
      assert.equal(body.data.date_of_birth, primaryStudent.date_of_birth);
      createdId = body.data.id;
      assert.ok(Number.isInteger(createdId));
    });

    await t.test('3. Retrieval of all students (GET /api/students)', async () => {
      const { status, body } = await requestJson('/api/students');
      assert.equal(status, 200);
      assert.equal(body.success, true);
      assert.ok(Array.isArray(body.data));
      assert.ok(body.data.some((s) => s.id === createdId));
    });

    await t.test('4. Retrieval of student by ID (GET /api/students/:id)', async () => {
      const { status, body } = await requestJson(`/api/students/${createdId}`);
      assert.equal(status, 200);
      assert.equal(body.success, true);
      assert.equal(body.data.id, createdId);
      assert.equal(body.data.email, primaryStudent.email);
    });

    await t.test('8. Duplicate email rejection returns 409 Conflict', async () => {
      const { status, body } = await requestJson('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...primaryStudent,
          student_id: `TEST_${uniqueSuffix}_2`,
        }),
      });
      assert.equal(status, 409);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Email address already exists');
    });

    await t.test('9. Duplicate student ID rejection returns 409 Conflict', async () => {
      const { status, body } = await requestJson('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...primaryStudent,
          email: `test_${uniqueSuffix}_2@example.com`,
        }),
      });
      assert.equal(status, 409);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Student ID already exists');
    });

    await t.test('5 & 6. Update student and verify updated_at changes', async () => {
      const beforeRes = await requestJson(`/api/students/${createdId}`);
      const beforeUpdatedAt = new Date(beforeRes.body.data.updated_at).getTime();

      await new Promise((resolve) => setTimeout(resolve, 25));

      const { status, body } = await requestJson(`/api/students/${createdId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...primaryStudent,
          year: '3rd Year',
          address: 'Updated Campus, Bengaluru',
        }),
      });
      assert.equal(status, 200);
      assert.equal(body.success, true);
      assert.equal(body.data.year, '3rd Year');
      const afterUpdatedAt = new Date(body.data.updated_at).getTime();
      assert.ok(
        afterUpdatedAt > beforeUpdatedAt,
        'Expected updated_at timestamp to advance after UPDATE'
      );
    });

    await t.test('17. Database persistence verified directly in PostgreSQL', async () => {
      const persisted = await pool.query(
        'SELECT id, student_id, year, address, created_at, updated_at FROM students WHERE id = $1',
        [createdId]
      );
      assert.equal(persisted.rows.length, 1);
      assert.equal(persisted.rows[0].student_id, primaryStudent.student_id);
      assert.equal(persisted.rows[0].year, '3rd Year');
      assert.equal(persisted.rows[0].address, 'Updated Campus, Bengaluru');
      assert.ok(
        new Date(persisted.rows[0].updated_at).getTime() >
          new Date(persisted.rows[0].created_at).getTime()
      );
    });

    await t.test('14. Retrieval of nonexistent student returns 404 Not Found', async () => {
      const { status, body } = await requestJson('/api/students/99999999');
      assert.equal(status, 404);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Student not found');
    });

    await t.test('7. Successful student deletion (DELETE /api/students/:id)', async () => {
      const { status, body } = await requestJson(`/api/students/${createdId}`, {
        method: 'DELETE',
      });
      assert.equal(status, 200);
      assert.equal(body.success, true);
      assert.equal(body.message, 'Student deleted successfully');

      const verifyGone = await requestJson(`/api/students/${createdId}`);
      assert.equal(verifyGone.status, 404);

      const dbCheck = await pool.query(
        'SELECT id FROM students WHERE id = $1',
        [createdId]
      );
      assert.equal(dbCheck.rows.length, 0);
      createdId = null;
    });
  } finally {
    if (createdId !== null) {
      await pool.query('DELETE FROM students WHERE id = $1', [createdId]);
    }
  }
});
