import { useCallback, useEffect, useState } from 'react';
import StudentList from '../components/StudentList';
import { fetchStudents, fetchStudentStats } from '../services/studentApi';
import { navigateTo } from '../utils/router';

function readInitialQueryFilters() {
  const params = new URLSearchParams(window.location.search);
  return {
    search: params.get('search') || '',
    department: params.get('department') || '',
    year: params.get('year') || '',
  };
}

export default function StudentDirectoryPage({
  refreshKey,
  onDeleteRequest,
}) {
  const initial = readInitialQueryFilters();
  const [searchInput, setSearchInput] = useState(initial.search);
  const [debouncedSearch, setDebouncedSearch] = useState(initial.search);
  const [departmentFilter, setDepartmentFilter] = useState(initial.department);
  const [yearFilter, setYearFilter] = useState(initial.year);
  const [sortValue, setSortValue] = useState('id:desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [students, setStudents] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [availableDepartments, setAvailableDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce search input before hitting backend API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Sync URL query parameters if navigated with ?department= or ?year=
  useEffect(() => {
    const handlePopState = () => {
      const next = readInitialQueryFilters();
      setSearchInput(next.search);
      setDebouncedSearch(next.search);
      setDepartmentFilter(next.department);
      setYearFilter(next.year);
      setPage(1);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const buildQueryParams = useCallback(() => {
    const [sortBy, sortOrder] = sortValue.split(':');
    return {
      search: debouncedSearch,
      department: departmentFilter,
      year: yearFilter,
      sortBy,
      sortOrder,
      page,
      limit,
    };
  }, [debouncedSearch, departmentFilter, yearFilter, sortValue, page, limit]);

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError('');
    fetchStudents(buildQueryParams())
      .then((result) => {
        setStudents(result.students);
        setTotalCount(result.total);
        setPagination(result.pagination);
        setError('');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(
          err?.message || 'Unable to load students from backend server.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [buildQueryParams]);

  useEffect(() => {
    const controller = new AbortController();
    fetchStudents(buildQueryParams(), controller.signal)
      .then((result) => {
        setStudents(result.students);
        setTotalCount(result.total);
        setPagination(result.pagination);
        setError('');

        if (
          result.pagination &&
          result.pagination.page > result.pagination.totalPages &&
          page > 1
        ) {
          setPage(result.pagination.totalPages);
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(
          err?.message || 'Unable to load students from backend server.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [buildQueryParams, page, refreshKey]);

  // Fetch active department names from PostgreSQL stats so filter options reflect real DB values
  useEffect(() => {
    const controller = new AbortController();
    fetchStudentStats(controller.signal)
      .then((stats) => {
        setAvailableDepartments(
          stats.departmentBreakdown.map((item) => item.department)
        );
      })
      .catch(() => {
        // Non-blocking: presets remain available in dropdown
      });
    return () => controller.abort();
  }, [refreshKey]);

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDepartmentFilter('');
    setYearFilter('');
    setPage(1);
    if (window.location.search) {
      navigateTo('/students');
    }
  };

  return (
    <div className="page-stack">
      <StudentList
        students={students}
        totalCount={totalCount}
        pagination={pagination}
        isLoading={isLoading}
        error={error}
        searchQuery={searchInput}
        departmentFilter={departmentFilter}
        yearFilter={yearFilter}
        sortValue={sortValue}
        limit={limit}
        availableDepartments={availableDepartments}
        onSearchChange={setSearchInput}
        onDepartmentChange={(val) => {
          setDepartmentFilter(val);
          setPage(1);
        }}
        onYearChange={(val) => {
          setYearFilter(val);
          setPage(1);
        }}
        onSortChange={(val) => {
          setSortValue(val);
          setPage(1);
        }}
        onLimitChange={(val) => {
          setLimit(val);
          setPage(1);
        }}
        onPageChange={setPage}
        onClearFilters={handleClearFilters}
        onRetry={handleRetry}
        onAddNew={() => navigateTo('/students/new')}
        onView={(student) => navigateTo(`/students/${student.id}`)}
        onEdit={(student) => navigateTo(`/students/${student.id}/edit`)}
        onDeleteRequest={onDeleteRequest}
      />
    </div>
  );
}
