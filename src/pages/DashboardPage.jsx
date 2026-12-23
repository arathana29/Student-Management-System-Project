import { useCallback, useEffect, useState } from 'react';
import DashboardStats from '../components/DashboardStats';
import { fetchStudentStats } from '../services/studentApi';
import { formatDisplayDate } from '../utils/dateUtils';
import { navigateTo } from '../utils/router';

export default function DashboardPage({ refreshKey }) {
  const [stats, setStats] = useState({
    totalStudents: 0,
    departmentCount: 0,
    recentlyAddedCount: 0,
    departmentBreakdown: [],
    yearBreakdown: [],
    genderBreakdown: [],
    recentStudents: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAndSetStats = useCallback((signal) => {
    return fetchStudentStats(signal)
      .then((data) => {
        setStats(data);
        setError('');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(
          err?.message || 'Unable to load dashboard statistics from backend.'
        );
      })
      .finally(() => {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      });
  }, []);

  const handleRefresh = useCallback(() => {
    setIsLoading(true);
    setError('');
    fetchAndSetStats();
  }, [fetchAndSetStats]);

  useEffect(() => {
    const controller = new AbortController();
    fetchStudentStats(controller.signal)
      .then((data) => {
        setStats(data);
        setError('');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(
          err?.message || 'Unable to load dashboard statistics from backend.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [refreshKey]);

  const maxDepartmentCount = Math.max(
    1,
    ...stats.departmentBreakdown.map((item) => item.count)
  );
  const maxYearCount = Math.max(
    1,
    ...stats.yearBreakdown.map((item) => item.count)
  );

  return (
    <div className="page-stack">
      {error && (
        <div className="alert-banner alert-banner--error alert-banner--between" role="alert">
          <div>
            <strong>Backend Connection Issue:</strong> {error}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRefresh}
          >
            Retry
          </button>
        </div>
      )}

      <DashboardStats
        totalStudents={stats.totalStudents}
        departmentCount={stats.departmentCount}
        recentlyAddedCount={stats.recentlyAddedCount}
        isLoading={isLoading}
      />

      <section className="card quick-actions-card" aria-label="Quick Actions">
        <div className="quick-actions-copy">
          <h2 className="card-title">Quick Actions</h2>
          <p className="card-subtitle">
            Manage records synchronized directly with PostgreSQL
          </p>
        </div>
        <div className="quick-actions-buttons">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigateTo('/students/new')}
          >
            Register New Student
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigateTo('/students')}
          >
            Open Student Directory
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            {isLoading ? 'Refreshing...' : 'Refresh Stats'}
          </button>
        </div>
      </section>

      <div className="dashboard-panels">
        <section className="card" aria-labelledby="dept-breakdown-heading">
          <div className="card-header">
            <div>
              <h2 id="dept-breakdown-heading" className="card-title">
                Students by Department
              </h2>
              <p className="card-subtitle">
                Click a department to filter the directory
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="panel-loading" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading distribution...</span>
            </div>
          ) : stats.departmentBreakdown.length === 0 ? (
            <div className="panel-empty">
              <p>No department data available yet.</p>
            </div>
          ) : (
            <ul className="breakdown-list">
              {stats.departmentBreakdown.map((item) => {
                const widthPct = Math.round(
                  (item.count / maxDepartmentCount) * 100
                );
                return (
                  <li key={item.department} className="breakdown-item">
                    <button
                      type="button"
                      className="breakdown-btn"
                      onClick={() =>
                        navigateTo(
                          `/students?department=${encodeURIComponent(item.department)}`
                        )
                      }
                    >
                      <div className="breakdown-label-row">
                        <span className="breakdown-name">{item.department}</span>
                        <span className="breakdown-count">
                          {item.count} {item.count === 1 ? 'student' : 'students'}
                        </span>
                      </div>
                      <div className="breakdown-track" aria-hidden="true">
                        <div
                          className="breakdown-fill breakdown-fill--primary"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="year-breakdown-heading">
          <div className="card-header">
            <div>
              <h2 id="year-breakdown-heading" className="card-title">
                Academic Year Distribution
              </h2>
              <p className="card-subtitle">
                Enrollment breakdown across academic years
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="panel-loading" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>Loading year distribution...</span>
            </div>
          ) : stats.yearBreakdown.length === 0 ? (
            <div className="panel-empty">
              <p>No academic year data available yet.</p>
            </div>
          ) : (
            <ul className="breakdown-list">
              {stats.yearBreakdown.map((item) => {
                const widthPct = Math.round((item.count / maxYearCount) * 100);
                return (
                  <li key={item.year} className="breakdown-item">
                    <button
                      type="button"
                      className="breakdown-btn"
                      onClick={() =>
                        navigateTo(
                          `/students?year=${encodeURIComponent(item.year)}`
                        )
                      }
                    >
                      <div className="breakdown-label-row">
                        <span className="breakdown-name">{item.year}</span>
                        <span className="breakdown-count">
                          {item.count} {item.count === 1 ? 'student' : 'students'}
                        </span>
                      </div>
                      <div className="breakdown-track" aria-hidden="true">
                        <div
                          className="breakdown-fill breakdown-fill--info"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="recent-registrations-heading">
        <div className="card-header">
          <div>
            <h2 id="recent-registrations-heading" className="card-title">
              Recent Student Registrations
            </h2>
            <p className="card-subtitle">
              Latest 5 records persisted in PostgreSQL
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigateTo('/students')}
          >
            View All
          </button>
        </div>

        {isLoading ? (
          <div className="panel-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Loading recent registrations...</span>
          </div>
        ) : stats.recentStudents.length === 0 ? (
          <div className="empty-state" role="status">
            <p className="empty-title">No students registered yet</p>
            <p className="empty-description">
              Register your first student to populate the dashboard.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigateTo('/students/new')}
            >
              Add First Student
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="student-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Student ID</th>
                  <th scope="col">Full Name</th>
                  <th scope="col">Department</th>
                  <th scope="col">Year</th>
                  <th scope="col">Registered</th>
                  <th scope="col" className="th-actions">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recentStudents.map((student) => (
                  <tr key={student.id} className="student-row">
                    <td data-label="ID">
                      <span className="db-id-tag">#{student.id}</span>
                    </td>
                    <td data-label="Student ID">
                      <span className="id-pill">{student.studentId}</span>
                    </td>
                    <td data-label="Full Name">
                      <button
                        type="button"
                        className="student-name-link"
                        onClick={() => navigateTo(`/students/${student.id}`)}
                      >
                        {student.fullName}
                      </button>
                    </td>
                    <td data-label="Department">{student.department}</td>
                    <td data-label="Year">
                      <span className="year-badge">{student.year}</span>
                    </td>
                    <td data-label="Registered">
                      {formatDisplayDate(student.createdAt)}
                    </td>
                    <td data-label="Actions" className="actions-cell">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn-action btn-action--view"
                          onClick={() => navigateTo(`/students/${student.id}`)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="btn-action btn-action--edit"
                          onClick={() =>
                            navigateTo(`/students/${student.id}/edit`)
                          }
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
