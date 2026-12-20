const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../config/db');
const app = require('../server');
const {
  parsePositiveId,
  validateStudentPayload,
} = require('../utils/validation');
const {
  escapeLikePattern,
  parsePagination,
  buildStudentListQuery,
} = require('../utils/queryBuilder');

test('Validation: accepts valid student payload and normalizes email/whitespace', () => {
  const result = validateStudentPayload({
    student_id: ' STU2026_01 ',
    full_name: '  Arathana RK  ',
    email: '  STUDENT@Example.COM ',
    phone: '9876543210',
    department: 'Computer Science Engineering',
    year: '3rd Year',
    date_of_birth: '2005-08-14',
    gender: 'Female',
    address: '  Chennai  ',
  });

  assert.equal(result.isValid, true);
  assert.equal(result.data.student_id, 'STU2026_01');
  assert.equal(result.data.full_name, 'Arathana RK');
  assert.equal(result.data.email, 'student@example.com');
  assert.equal(result.data.address, 'Chennai');
});

test('Validation: rejects invalid calendar dates, future DOB, invalid IDs, and returns fieldErrors', () => {
  const futureResult = validateStudentPayload({
    student_id: 'bad id!',
    full_name: 'AB',
    email: 'bad-email',
    phone: '1234567890',
    department: '',
    year: '',
    date_of_birth: '2099-01-01',
    gender: 'Unknown',
  });

  assert.equal(futureResult.isValid, false);
  assert.ok(futureResult.fieldErrors.student_id);
  assert.ok(futureResult.fieldErrors.full_name);
  assert.ok(futureResult.fieldErrors.email);
  assert.ok(futureResult.fieldErrors.phone);
  assert.ok(futureResult.fieldErrors.department);
  assert.ok(futureResult.fieldErrors.year);
  assert.ok(futureResult.fieldErrors.date_of_birth);
  assert.ok(futureResult.fieldErrors.gender);

  const feb30 = validateStudentPayload({
    student_id: 'STU001',
    full_name: 'Valid Name',
    email: 'valid@example.com',
    phone: '9876543210',
    department: 'CSE',
    year: '1st Year',
    date_of_birth: '2005-02-30',
    gender: 'Male',
  });
  assert.equal(feb30.isValid, false);
  assert.ok(feb30.fieldErrors.date_of_birth);
});

test('parsePositiveId: accepts positive integers and rejects invalid values', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('42'), 42);
  assert.equal(parsePositiveId('0'), null);
  assert.equal(parsePositiveId('-5'), null);
  assert.equal(parsePositiveId('abc'), null);
  assert.equal(parsePositiveId('12abc'), null);
});

test('Query Builder: builds safe parameterized search, filter, sort, and pagination SQL', () => {
  assert.equal(escapeLikePattern('100%_test\\'), '100\\%\\_test\\\\');

  assert.equal(parsePagination({}), null);
  assert.deepEqual(parsePagination({ page: '2', limit: '15' }), {
    page: 2,
    limit: 15,
    offset: 15,
  });

  const built = buildStudentListQuery({
    search: 'ara_100%',
    department: 'Computer Science Engineering',
    year: '3rd Year',
    sortBy: 'DROP TABLE students;--',
    sortOrder: 'asc',
    page: '2',
    limit: '10',
  });

  assert.match(built.listSql, /ILIKE \$1 ESCAPE '\\'/);
  assert.match(built.listSql, /LOWER\(department\) = LOWER\(\$2\)/);
  assert.match(built.listSql, /LOWER\(year\) = LOWER\(\$3\)/);
  assert.match(built.listSql, /ORDER BY id ASC/);
  assert.match(built.listSql, /LIMIT \$4 OFFSET \$5$/);
  assert.deepEqual(built.listParams, [
    '%ara\\_100\\%%',
    'Computer Science Engineering',
    '3rd Year',
    10,
    10,
  ]);
});

test('Mocked HTTP endpoints: search, pagination, stats, and CRUD error paths', async (t) => {
  const originalQuery = pool.query.bind(pool);
  let server;
  let baseUrl;

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  t.after(async () => {
    pool.query = originalQuery;
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  });

  await t.test('GET /api/students supports search, filters, and pagination', async () => {
    const calls = [];
    pool.query = async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)::int AS total')) {
        return { rows: [{ total: 1 }] };
      }
      return {
        rows: [
          {
            id: 7,
            student_id: 'STU007',
            full_name: 'Arathana RK',
            email: 'arathana@example.com',
            phone: '9876543210',
            department: 'Computer Science Engineering',
            year: '3rd Year',
            date_of_birth: '2005-05-15',
            gender: 'Female',
            address: 'Chennai',
            created_at: '2026-12-10T09:00:00.000Z',
            updated_at: '2026-12-10T09:00:00.000Z',
          },
        ],
      };
    };

    const res = await fetch(
      `${baseUrl}/api/students?search=ara&department=Computer%20Science%20Engineering&page=1&limit=10&sortBy=full_name&sortOrder=asc`
    );
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.total, 1);
    assert.equal(body.pagination.page, 1);
    assert.equal(body.pagination.totalPages, 1);
    assert.equal(body.data.length, 1);
    assert.equal(calls.length, 2);
  });

  await t.test('GET /api/students/stats returns aggregated counts and recent students', async () => {
    pool.query = async (sql) => {
      if (sql.includes('recently_added_count')) {
        return {
          rows: [
            { total_students: 4, department_count: 2, recently_added_count: 3 },
          ],
        };
      }
      if (sql.includes('GROUP BY department')) {
        return {
          rows: [
            { department: 'Computer Science Engineering', count: 3 },
            { department: 'Information Technology', count: 1 },
          ],
        };
      }
      if (sql.includes('GROUP BY year')) {
        return { rows: [{ year: '3rd Year', count: 4 }] };
      }
      if (sql.includes('GROUP BY COALESCE')) {
        return { rows: [{ gender: 'Female', count: 4 }] };
      }
      return {
        rows: [{ id: 1, student_id: 'STU001', full_name: 'Arathana RK' }],
      };
    };

    const res = await fetch(`${baseUrl}/api/students/stats`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.totalStudents, 4);
    assert.equal(body.data.departmentCount, 2);
    assert.equal(body.data.recentlyAddedCount, 3);
    assert.equal(body.data.departmentBreakdown.length, 2);
    assert.equal(body.data.recentStudents.length, 1);
  });

  await t.test('POST /api/students returns 409 with conflict field on duplicate student_id', async () => {
    pool.query = async () => ({
      rows: [
        { id: 1, student_id: 'STU001', email: 'other@example.com' },
      ],
    });

    const res = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        student_id: 'STU001',
        full_name: 'Test Student',
        email: 'new@example.com',
        phone: '9876543210',
        department: 'Computer Science Engineering',
        year: '2nd Year',
        date_of_birth: '2005-05-10',
        gender: 'Female',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
    assert.equal(body.field, 'student_id');
  });

  await t.test('PUT and DELETE return 404 when record does not exist', async () => {
    pool.query = async () => ({ rows: [] });

    const putRes = await fetch(`${baseUrl}/api/students/999`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        student_id: 'STU999',
        full_name: 'Missing Student',
        email: 'missing@example.com',
        phone: '9876543210',
        department: 'Information Technology',
        year: '1st Year',
        date_of_birth: '2006-01-10',
        gender: 'Male',
      }),
    });
    assert.equal(putRes.status, 404);

    const delRes = await fetch(`${baseUrl}/api/students/999`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 404);
  });
});
