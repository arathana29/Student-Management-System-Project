const RAW_API_BASE = import.meta.env?.VITE_API_BASE_URL ?? '';
export const API_BASE_URL = RAW_API_BASE.trim().replace(/\/+$/, '');
const IS_PROD_BUILD = Boolean(import.meta.env?.PROD);

const BACKEND_FIELD_TO_FRONTEND = {
  student_id: 'studentId',
  full_name: 'fullName',
  email: 'email',
  phone: 'phone',
  department: 'department',
  year: 'year',
  date_of_birth: 'dateOfBirth',
  gender: 'gender',
  address: 'address',
};

export class ApiError extends Error {
  constructor(
    message,
    {
      status = 0,
      errors = [],
      fieldErrors = {},
      field = null,
      isNetworkError = false,
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.fieldErrors = fieldErrors;
    this.field = field;
    this.isNetworkError = isNetworkError;
  }
}

export function normalizeStudent(record) {
  if (!record || typeof record !== 'object') return null;

  return {
    id: record.id,
    studentId: record.student_id ?? record.studentId ?? '',
    fullName: record.full_name ?? record.fullName ?? '',
    email: record.email ?? '',
    phone: record.phone ?? '',
    department: record.department ?? '',
    year: record.year ?? '',
    dateOfBirth: record.date_of_birth ?? record.dateOfBirth ?? '',
    gender: record.gender ?? '',
    address: record.address ?? '',
    createdAt: record.created_at ?? record.createdAt ?? '',
    updatedAt: record.updated_at ?? record.updatedAt ?? '',
  };
}

export function toApiStudentPayload(values) {
  return {
    student_id: values.studentId.trim(),
    full_name: values.fullName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    department: values.department.trim(),
    year: values.year.trim(),
    date_of_birth: values.dateOfBirth,
    gender: values.gender,
    address: values.address?.trim() || '',
  };
}

function mapFieldErrors(rawFieldErrors = {}, conflictField = null, message = '') {
  const mapped = {};

  for (const [key, value] of Object.entries(rawFieldErrors)) {
    const frontendKey = BACKEND_FIELD_TO_FRONTEND[key] || key;
    mapped[frontendKey] = value;
  }

  if (conflictField) {
    const frontendKey = BACKEND_FIELD_TO_FRONTEND[conflictField] || conflictField;
    mapped[frontendKey] = message || 'Already exists.';
  }

  return mapped;
}

function buildUrl(path, queryParams = null) {
  const basePath = `${API_BASE_URL}${path}`;
  if (!queryParams) return basePath;

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  }

  const qs = searchParams.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

async function requestJson(path, options = {}) {
  const { query, ...fetchOptions } = options;

  if (IS_PROD_BUILD && !API_BASE_URL) {
    throw new ApiError(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your Vercel frontend environment variables.',
      { isNetworkError: true }
    );
  }

  const url = buildUrl(path, query);

  let response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers: {
        Accept: 'application/json',
        ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
        ...(fetchOptions.headers || {}),
      },
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      'Unable to reach the backend server. Ensure the Express API and PostgreSQL are running.',
      { isNetworkError: true }
    );
  }

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || (body && body.success === false)) {
    const isProxyGatewayError =
      !body && (response.status === 502 || response.status === 503 || response.status === 504);
    const message = isProxyGatewayError
      ? `Backend server unreachable (${response.status}). Ensure the Express API and PostgreSQL are running.`
      : body?.message ||
        `Request failed with status ${response.status} (${response.statusText || 'Error'})`;
    const fieldErrors = mapFieldErrors(
      body?.fieldErrors,
      body?.field,
      message
    );

    throw new ApiError(message, {
      status: response.status,
      errors: Array.isArray(body?.errors) ? body.errors : [],
      fieldErrors,
      field: body?.field
        ? BACKEND_FIELD_TO_FRONTEND[body.field] || body.field
        : null,
    });
  }

  return body;
}

export async function checkApiHealth(signal) {
  return requestJson('/api/health', { signal });
}

export async function fetchStudents(params = {}, signal) {
  const body = await requestJson('/api/students', {
    query: params,
    signal,
  });

  const rows = Array.isArray(body?.data) ? body.data : [];
  return {
    students: rows.map(normalizeStudent),
    total: body?.total ?? rows.length,
    pagination: body?.pagination ?? null,
  };
}

export async function fetchStudentStats(signal) {
  const body = await requestJson('/api/students/stats', { signal });
  const data = body?.data || {};

  return {
    totalStudents: data.totalStudents ?? 0,
    departmentCount: data.departmentCount ?? 0,
    recentlyAddedCount: data.recentlyAddedCount ?? 0,
    departmentBreakdown: Array.isArray(data.departmentBreakdown)
      ? data.departmentBreakdown
      : [],
    yearBreakdown: Array.isArray(data.yearBreakdown) ? data.yearBreakdown : [],
    genderBreakdown: Array.isArray(data.genderBreakdown)
      ? data.genderBreakdown
      : [],
    recentStudents: Array.isArray(data.recentStudents)
      ? data.recentStudents.map(normalizeStudent)
      : [],
  };
}

export async function fetchStudentById(id, signal) {
  const body = await requestJson(`/api/students/${encodeURIComponent(id)}`, {
    signal,
  });
  return normalizeStudent(body?.data);
}

export async function createStudent(formValues) {
  const body = await requestJson('/api/students', {
    method: 'POST',
    body: JSON.stringify(toApiStudentPayload(formValues)),
  });
  return normalizeStudent(body?.data);
}

export async function updateStudent(id, formValues) {
  const body = await requestJson(`/api/students/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(toApiStudentPayload(formValues)),
  });
  return normalizeStudent(body?.data);
}

export async function deleteStudent(id) {
  return requestJson(`/api/students/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
