import test from 'node:test';
import assert from 'node:assert/strict';
import { validateStudentForm, INITIAL_FORM_VALUES } from '../utils/validation.js';
import { calculateAge, formatDisplayDate } from '../utils/dateUtils.js';
import { parseRoute } from '../utils/router.js';
import {
  normalizeStudent,
  toApiStudentPayload,
  fetchStudents,
  createStudent,
  ApiError,
} from '../services/studentApi.js';

test('Frontend validation: accepts complete valid student form', () => {
  const errors = validateStudentForm({
    fullName: 'Arathana RK',
    studentId: '2026CSE014',
    email: 'arathana@example.com',
    phone: '9876543210',
    department: 'Computer Science Engineering',
    year: '3rd Year',
    dateOfBirth: '2005-05-15',
    gender: 'Female',
    address: 'Chennai',
  });

  assert.deepEqual(errors, {});
});

test('Frontend validation: flags missing fields, bad studentId, bad phone, and future DOB', () => {
  const emptyErrors = validateStudentForm(INITIAL_FORM_VALUES);
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.studentId);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.department);
  assert.ok(emptyErrors.year);
  assert.ok(emptyErrors.dateOfBirth);
  assert.ok(emptyErrors.gender);

  const invalidErrors = validateStudentForm({
    fullName: 'Al',
    studentId: 'bad id!',
    email: 'invalid-email',
    phone: '1234567890',
    department: 'Computer Science Engineering',
    year: '2nd Year',
    dateOfBirth: '2099-12-01',
    gender: 'Female',
    address: 'A'.repeat(501),
  });
  assert.ok(invalidErrors.fullName);
  assert.ok(invalidErrors.studentId);
  assert.ok(invalidErrors.email);
  assert.ok(invalidErrors.phone);
  assert.ok(invalidErrors.dateOfBirth);
  assert.ok(invalidErrors.address);
});

test('Date utilities: formats YYYY-MM-DD and computes age cleanly', () => {
  assert.equal(formatDisplayDate('2006-05-15'), '15 May 2006');
  assert.equal(formatDisplayDate(''), '—');
  const age = calculateAge('2000-01-01');
  assert.ok(typeof age === 'number' && age >= 20);
});

test('Router: parses dashboard, directory, create, details, edit, and 404 paths', () => {
  assert.equal(parseRoute('/').page, 'dashboard');
  assert.equal(parseRoute('/students').page, 'directory');
  assert.equal(parseRoute('/students/new').page, 'create');
  assert.deepEqual(parseRoute('/students/42'), {
    page: 'details',
    studentId: '42',
    path: '/students/42',
  });
  assert.deepEqual(parseRoute('/students/42/edit'), {
    page: 'edit',
    studentId: '42',
    path: '/students/42/edit',
  });
  assert.equal(parseRoute('/unknown/route').page, 'notFound');
});

test('API client mappers & fetch error handling', async (t) => {
  const normalized = normalizeStudent({
    id: 5,
    student_id: 'STU005',
    full_name: 'Maya Krishnan',
    email: 'maya@example.com',
    phone: '9876501234',
    department: 'Information Technology',
    year: '2nd Year',
    date_of_birth: '2006-03-11',
    gender: 'Female',
    address: 'Coimbatore',
    created_at: '2026-12-01T10:00:00.000Z',
    updated_at: '2026-12-01T10:00:00.000Z',
  });

  assert.equal(normalized.id, 5);
  assert.equal(normalized.studentId, 'STU005');
  assert.equal(normalized.fullName, 'Maya Krishnan');
  assert.equal(normalized.dateOfBirth, '2006-03-11');

  const payload = toApiStudentPayload(normalized);
  assert.equal(payload.student_id, 'STU005');
  assert.equal(payload.full_name, 'Maya Krishnan');
  assert.equal(payload.date_of_birth, '2006-03-11');

  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (url) => {
    assert.match(String(url), /\/api\/students\?search=maya&page=1&limit=10/);
    return new Response(
      JSON.stringify({
        success: true,
        total: 1,
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        data: [
          {
            id: 5,
            student_id: 'STU005',
            full_name: 'Maya Krishnan',
            email: 'maya@example.com',
            phone: '9876501234',
            department: 'Information Technology',
            year: '2nd Year',
            date_of_birth: '2006-03-11',
            gender: 'Female',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const listResult = await fetchStudents({
    search: 'maya',
    page: 1,
    limit: 10,
  });
  assert.equal(listResult.students.length, 1);
  assert.equal(listResult.students[0].studentId, 'STU005');

  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        success: false,
        message: 'Student ID already exists',
        field: 'student_id',
      }),
      { status: 409, headers: { 'Content-Type': 'application/json' } }
    );

  await assert.rejects(
    () => createStudent(normalized),
    (err) =>
      err instanceof ApiError &&
      err.status === 409 &&
      err.field === 'studentId' &&
      err.fieldErrors.studentId === 'Student ID already exists'
  );
});
