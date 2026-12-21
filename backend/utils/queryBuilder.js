const SORT_COLUMN_MAP = {
  id: 'id',
  student_id: 'student_id',
  full_name: 'full_name',
  email: 'email',
  department: 'department',
  year: 'year',
  created_at: 'created_at',
  updated_at: 'updated_at',
};

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 10;

/**
 * Escapes SQL LIKE/ILIKE wildcard characters (% and _) in user search terms.
 */
function escapeLikePattern(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

/**
 * Parses and validates optional pagination parameters from query string.
 */
function parsePagination(query = {}) {
  const hasPagination =
    query.page !== undefined || query.limit !== undefined;

  if (!hasPagination) {
    return null;
  }

  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_LIMIT)
      : DEFAULT_LIMIT;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Builds parameterized WHERE, ORDER BY, and optional LIMIT/OFFSET clauses
 * for GET /api/students queries.
 */
function buildStudentListQuery(query = {}) {
  const conditions = [];
  const params = [];

  const search =
    typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    params.push(pattern);
    const idx = params.length;
    conditions.push(
      `(full_name ILIKE $${idx} ESCAPE '\\' OR student_id ILIKE $${idx} ESCAPE '\\' OR email ILIKE $${idx} ESCAPE '\\' OR phone ILIKE $${idx} ESCAPE '\\' OR department ILIKE $${idx} ESCAPE '\\')`
    );
  }

  const department =
    typeof query.department === 'string' ? query.department.trim() : '';
  if (department && department.toLowerCase() !== 'all') {
    params.push(department);
    conditions.push(`LOWER(department) = LOWER($${params.length})`);
  }

  const year = typeof query.year === 'string' ? query.year.trim() : '';
  if (year && year.toLowerCase() !== 'all') {
    params.push(year);
    conditions.push(`LOWER(year) = LOWER($${params.length})`);
  }

  const gender = typeof query.gender === 'string' ? query.gender.trim() : '';
  if (gender && gender.toLowerCase() !== 'all') {
    params.push(gender);
    conditions.push(`LOWER(gender) = LOWER($${params.length})`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sortByKey =
    typeof query.sortBy === 'string' ? query.sortBy.trim() : 'id';
  const sortColumn = SORT_COLUMN_MAP[sortByKey] || 'id';
  const sortOrder =
    typeof query.sortOrder === 'string' &&
    query.sortOrder.trim().toLowerCase() === 'asc'
      ? 'ASC'
      : 'DESC';

  const orderByClause =
    sortColumn === 'id'
      ? `ORDER BY id ${sortOrder}`
      : `ORDER BY ${sortColumn} ${sortOrder}, id DESC`;

  const pagination = parsePagination(query);

  const countSql = `SELECT COUNT(*)::int AS total FROM students ${whereClause}`;
  const countParams = [...params];

  let listSql = `SELECT * FROM students ${whereClause} ${orderByClause}`;
  const listParams = [...params];

  if (pagination) {
    listParams.push(pagination.limit, pagination.offset);
    listSql += ` LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`;
  }

  return {
    countSql,
    countParams,
    listSql,
    listParams,
    pagination,
    hasFilters: Boolean(search || department || year || gender),
  };
}

module.exports = {
  escapeLikePattern,
  parsePagination,
  buildStudentListQuery,
  SORT_COLUMN_MAP,
};
