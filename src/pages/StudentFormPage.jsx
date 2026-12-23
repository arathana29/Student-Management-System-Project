import { useEffect, useState } from 'react';
import StudentForm from '../components/StudentForm';
import {
  createStudent,
  fetchStudentById,
  updateStudent,
} from '../services/studentApi';
import { navigateTo } from '../utils/router';

export default function StudentFormPage({
  mode = 'create',
  studentId = null,
  onSuccess,
}) {
  const isEditing = mode === 'edit';

  const [initialStudent, setInitialStudent] = useState(null);
  const [isLoadingStudent, setIsLoadingStudent] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [loadErrorStatus, setLoadErrorStatus] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    if (!isEditing || !studentId) return undefined;

    const controller = new AbortController();
    fetchStudentById(studentId, controller.signal)
      .then((record) => {
        setInitialStudent(record);
        setLoadError('');
        setLoadErrorStatus(0);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load student for editing.');
        setLoadErrorStatus(err?.status || 0);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingStudent(false);
        }
      });
    return () => controller.abort();
  }, [isEditing, studentId]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    setServerFieldErrors({});

    try {
      if (isEditing) {
        const updated = await updateStudent(studentId, payload);
        onSuccess('Student record updated in PostgreSQL!', `/students/${updated.id}`);
      } else {
        await createStudent(payload);
        onSuccess('Student registered and saved to PostgreSQL!', '/students');
      }
    } catch (err) {
      if (err?.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setServerFieldErrors(err.fieldErrors);
      }
      const detailMessage =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? `${err.message}: ${err.errors.join(', ')}`
          : err?.message || 'Failed to save student record.';
      setServerError(detailMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingStudent) {
    return (
      <section className="card loading-state" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>Loading student record...</p>
      </section>
    );
  }

  if (isEditing && (loadError || !initialStudent)) {
    return (
      <section className="card empty-state" role="alert">
        <h2 className="empty-title">
          {loadErrorStatus === 404
            ? 'Student Record Not Found'
            : loadErrorStatus === 400
              ? 'Invalid Student ID'
              : 'Unable to Load Student'}
        </h2>
        <p className="empty-description">
          {loadError || 'Could not locate the requested student record.'}
        </p>
        <div className="empty-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigateTo('/students')}
          >
            Back to Student Directory
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="form-page-container">
      <StudentForm
        key={isEditing ? `edit-${initialStudent.id}` : 'create-student'}
        initialStudent={initialStudent}
        isSubmitting={isSubmitting}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onSubmit={handleSubmit}
        onCancel={() =>
          navigateTo(isEditing ? `/students/${studentId}` : '/students')
        }
      />
    </div>
  );
}
