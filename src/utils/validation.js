export const DEPARTMENTS = [
  'Artificial Intelligence & Data Science',
  'Computer Science Engineering',
  'Information Technology',
  'Electronics & Communication Engineering',
  'Electrical & Electronics Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Other',
];

export const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export const INITIAL_FORM_VALUES = {
  fullName: '',
  email: '',
  phone: '',
  department: '',
  year: '',
  studentId: '',
  dateOfBirth: '',
  gender: '',
  address: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9_-]{2,30}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidPastOrTodayDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;

  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }

  const now = new Date();
  const todayUtc = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return date.getTime() <= todayUtc;
}

/**
 * Validates all student registration/edit form fields, matching backend rules.
 * Returns an object mapping field names to inline error strings.
 */
export function validateStudentForm(values) {
  const errors = {};

  const trimmedName = values.fullName.trim();
  if (!trimmedName) {
    errors.fullName = 'Full name is required.';
  } else if (trimmedName.length < 3 || trimmedName.length > 100) {
    errors.fullName = 'Full name must be between 3 and 100 characters.';
  }

  const trimmedStudentId = values.studentId.trim();
  if (!trimmedStudentId) {
    errors.studentId = 'Student ID is required.';
  } else if (!STUDENT_ID_REGEX.test(trimmedStudentId)) {
    errors.studentId =
      'Student ID must be 2–30 characters using letters, numbers, hyphens, or underscores.';
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (trimmedEmail.length > 150 || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  const trimmedPhone = values.phone.trim();
  if (!trimmedPhone) {
    errors.phone = 'Phone number is required.';
  } else if (!/^\d+$/.test(trimmedPhone) || trimmedPhone.length !== 10) {
    errors.phone = 'Phone number must contain 10 digits.';
  } else if (!INDIAN_MOBILE_REGEX.test(trimmedPhone)) {
    errors.phone =
      'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  }

  if (!values.department || !values.department.trim()) {
    errors.department = 'Please select a department.';
  } else if (values.department.trim().length > 100) {
    errors.department = 'Department must not exceed 100 characters.';
  }

  if (!values.year || !values.year.trim()) {
    errors.year = 'Please select an academic year.';
  } else if (values.year.trim().length > 20) {
    errors.year = 'Academic year must not exceed 20 characters.';
  }

  if (!values.dateOfBirth) {
    errors.dateOfBirth = 'Date of birth is required.';
  } else if (!isValidPastOrTodayDate(values.dateOfBirth)) {
    errors.dateOfBirth = 'Date of birth must be a valid date not in the future.';
  }

  if (!values.gender) {
    errors.gender = 'Please select a gender.';
  } else if (!GENDERS.includes(values.gender)) {
    errors.gender = 'Please select a valid gender option.';
  }

  if (values.address && values.address.trim().length > 500) {
    errors.address = 'Address must not exceed 500 characters.';
  }

  return errors;
}
