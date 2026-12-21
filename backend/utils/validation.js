const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9_-]{2,30}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

/**
 * Validates that a route :id parameter is a positive integer.
 */
function parsePositiveId(rawId) {
  if (!/^[1-9]\d*$/.test(String(rawId || ''))) {
    return null;
  }
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Checks that a YYYY-MM-DD string represents a real calendar date not in the future.
 */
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

  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  return date.getTime() <= todayUtc;
}

/**
 * Validates and normalizes incoming student registration/update payload.
 */
function validateStudentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      isValid: false,
      errors: ['Request body must be a valid JSON object'],
    };
  }

  const errors = [];
  const fieldErrors = {};

  function addError(field, message) {
    errors.push(message);
    if (!fieldErrors[field]) {
      fieldErrors[field] = message;
    }
  }

  const student_id =
    typeof body.student_id === 'string' ? body.student_id.trim() : '';
  const full_name =
    typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const department =
    typeof body.department === 'string' ? body.department.trim() : '';
  const year = typeof body.year === 'string' ? body.year.trim() : '';
  const date_of_birth =
    typeof body.date_of_birth === 'string' ? body.date_of_birth.trim() : '';
  const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
  const address =
    typeof body.address === 'string' && body.address.trim() !== ''
      ? body.address.trim()
      : null;

  if (!student_id) {
    addError('student_id', 'student_id is required');
  } else if (!STUDENT_ID_REGEX.test(student_id)) {
    addError(
      'student_id',
      'student_id must be 2-30 characters and contain only letters, numbers, hyphens, or underscores'
    );
  }

  if (!full_name) {
    addError('full_name', 'full_name is required');
  } else if (full_name.length < 3 || full_name.length > 100) {
    addError('full_name', 'full_name must be between 3 and 100 characters');
  }

  if (!email) {
    addError('email', 'email is required');
  } else if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    addError('email', 'Please provide a valid email address');
  }

  if (!phone) {
    addError('phone', 'phone is required');
  } else if (!INDIAN_PHONE_REGEX.test(phone)) {
    addError(
      'phone',
      'phone must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9'
    );
  }

  if (!department) {
    addError('department', 'department is required');
  } else if (department.length > 100) {
    addError('department', 'department must not exceed 100 characters');
  }

  if (!year) {
    addError('year', 'year is required');
  } else if (year.length > 20) {
    addError('year', 'year must not exceed 20 characters');
  }

  if (!date_of_birth) {
    addError('date_of_birth', 'date_of_birth is required');
  } else if (!isValidPastOrTodayDate(date_of_birth)) {
    addError(
      'date_of_birth',
      'date_of_birth must be a valid date in YYYY-MM-DD format and not in the future'
    );
  }

  if (!gender) {
    addError('gender', 'gender is required');
  } else if (!ALLOWED_GENDERS.includes(gender)) {
    addError('gender', `gender must be one of: ${ALLOWED_GENDERS.join(', ')}`);
  }

  if (address && address.length > 500) {
    addError('address', 'address must not exceed 500 characters');
  }

  if (errors.length > 0) {
    return { isValid: false, errors, fieldErrors };
  }

  return {
    isValid: true,
    data: {
      student_id,
      full_name,
      email,
      phone,
      department,
      year,
      date_of_birth,
      gender,
      address,
    },
  };
}

module.exports = {
  parsePositiveId,
  validateStudentPayload,
};
