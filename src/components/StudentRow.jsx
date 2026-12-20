import { formatDisplayDate } from '../utils/dateUtils';

export default function StudentRow({
  student,
  onView,
  onEdit,
  onDeleteRequest,
}) {
  return (
    <tr className="student-row">
      <td data-label="DB ID">
        <span className="db-id-tag">#{student.id}</span>
      </td>
      <td data-label="Student ID">
        <span className="id-pill">{student.studentId}</span>
      </td>
      <td data-label="Name">
        <div className="student-name-cell">
          <button
            type="button"
            className="student-name-link"
            onClick={() => onView(student)}
          >
            {student.fullName}
          </button>
          <span className="student-meta">
            {student.gender || 'Not specified'} • DOB:{' '}
            {formatDisplayDate(student.dateOfBirth)}
          </span>
          {student.address && (
            <span className="student-address" title={student.address}>
              {student.address}
            </span>
          )}
        </div>
      </td>
      <td data-label="Email">
        <span className="student-email">{student.email}</span>
      </td>
      <td data-label="Phone">
        <span className="student-phone">{student.phone}</span>
      </td>
      <td data-label="Department">
        <span className="dept-text">{student.department}</span>
      </td>
      <td data-label="Year">
        <span className="year-badge">{student.year}</span>
      </td>
      <td data-label="Registered">
        <span className="student-date">
          {formatDisplayDate(student.createdAt)}
        </span>
      </td>
      <td data-label="Actions" className="actions-cell">
        <div className="row-actions">
          <button
            type="button"
            className="btn-action btn-action--view"
            onClick={() => onView(student)}
            aria-label={`View details for ${student.fullName}`}
          >
            View
          </button>
          <button
            type="button"
            className="btn-action btn-action--edit"
            onClick={() => onEdit(student)}
            aria-label={`Edit ${student.fullName}`}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn-action btn-action--delete"
            onClick={() => onDeleteRequest(student)}
            aria-label={`Delete ${student.fullName}`}
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
