import { DEPARTMENTS, YEARS } from '../utils/validation';
import SearchBar from './SearchBar';
import StudentRow from './StudentRow';

const SORT_OPTIONS = [
  { value: 'id:desc', label: 'Newest First' },
  { value: 'id:asc', label: 'Oldest First' },
  { value: 'full_name:asc', label: 'Name (A–Z)' },
  { value: 'full_name:desc', label: 'Name (Z–A)' },
  { value: 'student_id:asc', label: 'Student ID (A–Z)' },
  { value: 'department:asc', label: 'Department (A–Z)' },
];

export default function StudentList({
  students,
  totalCount,
  pagination,
  isLoading,
  error,
  searchQuery,
  departmentFilter,
  yearFilter,
  sortValue,
  limit,
  availableDepartments = [],
  onSearchChange,
  onDepartmentChange,
  onYearChange,
  onSortChange,
  onLimitChange,
  onPageChange,
  onClearFilters,
  onRetry,
  onAddNew,
  onView,
  onEdit,
  onDeleteRequest,
}) {
  const hasActiveFilters = Boolean(
    searchQuery.trim() || departmentFilter || yearFilter
  );

  const mergedDepartments = Array.from(
    new Set([...DEPARTMENTS, ...availableDepartments].filter(Boolean))
  );

  const page = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const startRecord =
    totalCount === 0 ? 0 : (page - 1) * (pagination?.limit ?? limit) + 1;
  const endRecord = Math.min(
    page * (pagination?.limit ?? limit),
    totalCount
  );

  return (
    <section className="card list-card" aria-labelledby="student-list-heading">
      <div className="card-header list-header">
        <div>
          <h2 id="student-list-heading" className="card-title">
            Registered Students
          </h2>
          <p className="card-subtitle">
            {isLoading
              ? 'Loading records from PostgreSQL...'
              : hasActiveFilters
                ? `${totalCount} matching ${totalCount === 1 ? 'record' : 'records'} found`
                : `${totalCount} ${totalCount === 1 ? 'student' : 'students'} in database`}
          </p>
        </div>

        <div className="list-header-actions">
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClearFilters}
            >
              Reset Filters
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetry}
            disabled={isLoading}
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="directory-controls">
        <div className="directory-search-col">
          <SearchBar searchQuery={searchQuery} onSearchChange={onSearchChange} />
        </div>

        <div className="directory-filters">
          <div className="filter-group">
            <label htmlFor="filter-department" className="sr-only">
              Filter by department
            </label>
            <select
              id="filter-department"
              className="input-control filter-select"
              value={departmentFilter}
              onChange={(e) => onDepartmentChange(e.target.value)}
            >
              <option value="">All Departments</option>
              {mergedDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-year" className="sr-only">
              Filter by year
            </label>
            <select
              id="filter-year"
              className="input-control filter-select"
              value={yearFilter}
              onChange={(e) => onYearChange(e.target.value)}
            >
              <option value="">All Years</option>
              {YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="sort-students" className="sr-only">
              Sort students
            </label>
            <select
              id="sort-students"
              className="input-control filter-select"
              value={sortValue}
              onChange={(e) => onSortChange(e.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Sort: {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group filter-group--compact">
            <label htmlFor="page-size" className="sr-only">
              Rows per page
            </label>
            <select
              id="page-size"
              className="input-control filter-select"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <div className="empty-state empty-state--error" role="alert">
          <p className="empty-title">Failed to load student records</p>
          <p className="empty-description">{error}</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onRetry}
          >
            Try Again
          </button>
        </div>
      ) : isLoading && students.length === 0 ? (
        <div className="loading-state" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Fetching student records from PostgreSQL...</p>
        </div>
      ) : students.length === 0 && !hasActiveFilters ? (
        <div className="empty-state" role="status">
          <div className="empty-icon" aria-hidden="true">
            <svg
              width="38"
              height="38"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
          </div>
          <p className="empty-title">No students registered yet</p>
          <p className="empty-description">
            Add your first student record to store it in PostgreSQL.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onAddNew}
          >
            Register First Student
          </button>
        </div>
      ) : students.length === 0 ? (
        <div className="empty-state" role="status">
          <div className="empty-icon" aria-hidden="true">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <p className="empty-title">No matching students found</p>
          <p className="empty-description">
            Try adjusting your search query or selected department/year filters.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClearFilters}
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className={isLoading ? 'table-wrapper is-loading' : 'table-wrapper'}>
            <table className="student-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Student ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Phone</th>
                  <th scope="col">Department</th>
                  <th scope="col">Year</th>
                  <th scope="col">Registered</th>
                  <th scope="col" className="th-actions">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    onView={onView}
                    onEdit={onEdit}
                    onDeleteRequest={onDeleteRequest}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {pagination && (
            <div className="pagination-bar">
              <p className="pagination-summary">
                Showing <strong>{startRecord}</strong>–<strong>{endRecord}</strong> of{' '}
                <strong>{totalCount}</strong>{' '}
                {totalCount === 1 ? 'student' : 'students'}
              </p>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => onPageChange(page - 1)}
                >
                  Previous
                </button>
                <span className="pagination-page-label">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => onPageChange(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
