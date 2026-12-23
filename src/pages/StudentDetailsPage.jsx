import { useCallback, useEffect, useState } from 'react';
import { fetchStudentById } from '../services/studentApi';
import {
  calculateAge,
  formatDateTime,
  formatDisplayDate,
} from '../utils/dateUtils';
import { navigateTo } from '../utils/router';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function StudentDetailsPage({
  studentId,
  refreshKey,
  onDeleteRequest,
}) {
  const [student, setStudent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(0);

  const applyStudentFetch = useCallback(
    (signal) => {
      return fetchStudentById(studentId, signal)
        .then((record) => {
          setStudent(record);
          setError('');
          setErrorStatus(0);
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setError(err?.message || 'Unable to load student details.');
          setErrorStatus(err?.status || 0);
        })
        .finally(() => {
          setIsLoading(false);
        });
    },
    [studentId]
  );

  const handleRetry = useCallback(() => {
    setIsLoading(true);
    setError('');
    setErrorStatus(0);
    applyStudentFetch();
  }, [applyStudentFetch]);

  useEffect(() => {
    const controller = new AbortController();
    fetchStudentById(studentId, controller.signal)
      .then((record) => {
        setStudent(record);
        setError('');
        setErrorStatus(0);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to load student details.');
        setErrorStatus(err?.status || 0);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [studentId, refreshKey]);

  if (isLoading) {
    return (
      <section className="card loading-state" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Loading student profile from PostgreSQL...</p>
      </section>
    );
  }

  if (error || !student) {
    return (
      <section className="card empty-state" role="alert">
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
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h2 className="empty-title">
          {errorStatus === 404
            ? 'Student Record Not Found'
            : errorStatus === 400
              ? 'Invalid Student ID'
              : 'Unable to Load Student'}
        </h2>
        <p className="empty-description">
          {error || 'The requested student record does not exist.'}
        </p>
        <div className="empty-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigateTo('/students')}
          >
            Back to Student Directory
          </button>
          {errorStatus !== 404 && errorStatus !== 400 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleRetry}
            >
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  const age = calculateAge(student.dateOfBirth);

  return (
    <div className="page-stack">
      <section className="card profile-hero">
        <div className="profile-hero-main">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(student.fullName)}
          </div>
          <div className="profile-identity">
            <div className="profile-badges">
              <span className="db-id-tag">DB ID #{student.id}</span>
              <span className="id-pill">{student.studentId}</span>
              <span className="year-badge">{student.year}</span>
            </div>
            <h2 className="profile-name">{student.fullName}</h2>
            <p className="profile-department">{student.department}</p>
          </div>
        </div>

        <div className="profile-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigateTo('/students')}
          >
            Directory
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigateTo(`/students/${student.id}/edit`)}
          >
            Edit Student
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDeleteRequest(student)}
          >
            Delete
          </button>
        </div>
      </section>

      <div className="details-grid">
        <section className="card" aria-labelledby="contact-info-heading">
          <h3 id="contact-info-heading" className="detail-card-title">
            Contact Information
          </h3>
          <dl className="detail-list">
            <div className="detail-row">
              <dt>Email Address</dt>
              <dd>
                <a className="detail-link" href={`mailto:${student.email}`}>
                  {student.email}
                </a>
              </dd>
            </div>
            <div className="detail-row">
              <dt>Phone Number</dt>
              <dd>
                <a className="detail-link" href={`tel:${student.phone}`}>
                  {student.phone}
                </a>
              </dd>
            </div>
            <div className="detail-row">
              <dt>Residential Address</dt>
              <dd>{student.address || 'Not provided'}</dd>
            </div>
          </dl>
        </section>

        <section className="card" aria-labelledby="academic-info-heading">
          <h3 id="academic-info-heading" className="detail-card-title">
            Academic &amp; Personal Details
          </h3>
          <dl className="detail-list">
            <div className="detail-row">
              <dt>Student ID</dt>
              <dd>{student.studentId}</dd>
            </div>
            <div className="detail-row">
              <dt>Department</dt>
              <dd>{student.department}</dd>
            </div>
            <div className="detail-row">
              <dt>Academic Year</dt>
              <dd>{student.year}</dd>
            </div>
            <div className="detail-row">
              <dt>Date of Birth</dt>
              <dd>
                {formatDisplayDate(student.dateOfBirth)}
                {age !== null ? ` (${age} yrs)` : ''}
              </dd>
            </div>
            <div className="detail-row">
              <dt>Gender</dt>
              <dd>{student.gender || 'Not specified'}</dd>
            </div>
          </dl>
        </section>

        <section
          className="card details-span-full"
          aria-labelledby="system-info-heading"
        >
          <h3 id="system-info-heading" className="detail-card-title">
            PostgreSQL Record Metadata
          </h3>
          <dl className="detail-list detail-list--horizontal">
            <div className="detail-row">
              <dt>Database Primary Key</dt>
              <dd>#{student.id}</dd>
            </div>
            <div className="detail-row">
              <dt>Created At</dt>
              <dd>{formatDateTime(student.createdAt)}</dd>
            </div>
            <div className="detail-row">
              <dt>Last Updated</dt>
              <dd>{formatDateTime(student.updatedAt)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
