import { useState } from 'react';
import { getTodayInputDate } from '../utils/dateUtils';
import {
  DEPARTMENTS,
  GENDERS,
  INITIAL_FORM_VALUES,
  YEARS,
  validateStudentForm,
} from '../utils/validation';

function ErrorMessage({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error" role="alert">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{message}</span>
    </p>
  );
}

function buildInitialValues(initialStudent) {
  if (!initialStudent) return INITIAL_FORM_VALUES;
  return {
    fullName: initialStudent.fullName || '',
    email: initialStudent.email || '',
    phone: initialStudent.phone || '',
    department: initialStudent.department || '',
    year: initialStudent.year || '',
    studentId: initialStudent.studentId || '',
    dateOfBirth: initialStudent.dateOfBirth || '',
    gender: initialStudent.gender || '',
    address: initialStudent.address || '',
  };
}

export default function StudentForm({
  initialStudent = null,
  isSubmitting = false,
  serverError = '',
  serverFieldErrors = {},
  onSubmit,
  onCancel,
}) {
  const [formValues, setFormValues] = useState(() =>
    buildInitialValues(initialStudent)
  );
  const [clientErrors, setClientErrors] = useState({});
  const [clearedServerFields, setClearedServerFields] = useState({});

  const isEditing = Boolean(initialStudent);

  const mergedErrors = {
    ...Object.fromEntries(
      Object.entries(serverFieldErrors).filter(
        ([field]) => !clearedServerFields[field]
      )
    ),
    ...clientErrors,
  };

  const departmentOptions =
    formValues.department && !DEPARTMENTS.includes(formValues.department)
      ? [formValues.department, ...DEPARTMENTS]
      : DEPARTMENTS;

  const yearOptions =
    formValues.year && !YEARS.includes(formValues.year)
      ? [formValues.year, ...YEARS]
      : YEARS;

  const handleChange = (event) => {
    const { name, value } = event.target;

    const nextValue =
      name === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;

    setFormValues((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (clientErrors[name]) {
      setClientErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }

    if (serverFieldErrors[name] && !clearedServerFields[name]) {
      setClearedServerFields((prev) => ({ ...prev, [name]: true }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateStudentForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setClientErrors(validationErrors);
      return;
    }

    setClientErrors({});
    setClearedServerFields({});

    await onSubmit({
      fullName: formValues.fullName.trim(),
      email: formValues.email.trim(),
      phone: formValues.phone.trim(),
      department: formValues.department.trim(),
      year: formValues.year.trim(),
      studentId: formValues.studentId.trim(),
      dateOfBirth: formValues.dateOfBirth,
      gender: formValues.gender,
      address: formValues.address.trim(),
    });
  };

  const maxDob = getTodayInputDate();

  return (
    <section className="card form-card form-card--page" aria-labelledby="student-form-heading">
      <div className="card-header">
        <div>
          <h2 id="student-form-heading" className="card-title">
            {isEditing ? 'Edit Student Record' : 'Student Registration'}
          </h2>
          <p className="card-subtitle">
            {isEditing
              ? `Updating PostgreSQL record #${initialStudent.id} (${initialStudent.studentId})`
              : 'Enter the student information below to save a new record in PostgreSQL'}
          </p>
        </div>
        {isEditing && <span className="mode-badge">Editing #{initialStudent.id}</span>}
      </div>

      {serverError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <strong>Submission Error:</strong> {serverError}
        </div>
      )}

      <form className="student-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-field form-field--full">
            <label htmlFor="fullName" className="field-label">
              Full Name <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="e.g. Aarav Nair (fictional demo name)"
              value={formValues.fullName}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.fullName ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.fullName)}
              aria-describedby={mergedErrors.fullName ? 'fullName-error' : undefined}
            />
            <ErrorMessage id="fullName-error" message={mergedErrors.fullName} />
          </div>

          <div className="form-field">
            <label htmlFor="studentId" className="field-label">
              Student ID / Register Number{' '}
              <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="studentId"
              name="studentId"
              type="text"
              placeholder="e.g. 2026CSE014"
              value={formValues.studentId}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.studentId ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.studentId)}
              aria-describedby={mergedErrors.studentId ? 'studentId-error' : undefined}
            />
            <ErrorMessage id="studentId-error" message={mergedErrors.studentId} />
          </div>

          <div className="form-field">
            <label htmlFor="phone" className="field-label">
              Phone Number <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={formValues.phone}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.phone ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.phone)}
              aria-describedby={mergedErrors.phone ? 'phone-error' : undefined}
            />
            <ErrorMessage id="phone-error" message={mergedErrors.phone} />
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="email" className="field-label">
              Email Address <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="student@example.com"
              value={formValues.email}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.email ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.email)}
              aria-describedby={mergedErrors.email ? 'email-error' : undefined}
            />
            <ErrorMessage id="email-error" message={mergedErrors.email} />
          </div>

          <div className="form-field">
            <label htmlFor="department" className="field-label">
              Department <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              id="department"
              name="department"
              value={formValues.department}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.department ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.department)}
              aria-describedby={mergedErrors.department ? 'department-error' : undefined}
            >
              <option value="">Select department</option>
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            <ErrorMessage id="department-error" message={mergedErrors.department} />
          </div>

          <div className="form-field">
            <label htmlFor="year" className="field-label">
              Academic Year <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              id="year"
              name="year"
              value={formValues.year}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.year ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.year)}
              aria-describedby={mergedErrors.year ? 'year-error' : undefined}
            >
              <option value="">Select year</option>
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <ErrorMessage id="year-error" message={mergedErrors.year} />
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="dateOfBirth" className="field-label">
              Date of Birth <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              max={maxDob}
              value={formValues.dateOfBirth}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.dateOfBirth ? 'input-control input-error' : 'input-control'}
              aria-required="true"
              aria-invalid={Boolean(mergedErrors.dateOfBirth)}
              aria-describedby={mergedErrors.dateOfBirth ? 'dateOfBirth-error' : undefined}
            />
            <ErrorMessage id="dateOfBirth-error" message={mergedErrors.dateOfBirth} />
          </div>

          <div className="form-field form-field--full">
            <fieldset className="gender-fieldset" disabled={isSubmitting}>
              <legend className="field-label">
                Gender <span className="required-mark" aria-hidden="true">*</span>
              </legend>
              <div
                className="radio-group"
                role="radiogroup"
                aria-invalid={Boolean(mergedErrors.gender)}
                aria-describedby={mergedErrors.gender ? 'gender-error' : undefined}
              >
                {GENDERS.map((genderOption) => (
                  <label key={genderOption} className="radio-option">
                    <input
                      type="radio"
                      name="gender"
                      value={genderOption}
                      checked={formValues.gender === genderOption}
                      onChange={handleChange}
                      disabled={isSubmitting}
                    />
                    <span>{genderOption}</span>
                  </label>
                ))}
              </div>
              <ErrorMessage id="gender-error" message={mergedErrors.gender} />
            </fieldset>
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="address" className="field-label">
              Address <span className="optional-label">(Optional)</span>
            </label>
            <textarea
              id="address"
              name="address"
              rows={3}
              maxLength={500}
              placeholder="Enter residential address (optional, fictional demo data)"
              value={formValues.address}
              onChange={handleChange}
              disabled={isSubmitting}
              className={mergedErrors.address ? 'input-control textarea-control input-error' : 'input-control textarea-control'}
              aria-invalid={Boolean(mergedErrors.address)}
              aria-describedby={mergedErrors.address ? 'address-error' : undefined}
            />
            <ErrorMessage id="address-error" message={mergedErrors.address} />
          </div>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? isEditing
                ? 'Saving Changes...'
                : 'Registering Student...'
              : isEditing
                ? 'Save Changes'
                : 'Register Student'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
