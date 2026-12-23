-- Safe, repeatable fictional demo seed data for public demonstration.
-- Uses ON CONFLICT DO NOTHING so existing records are never modified or deleted.
-- Omit explicit id values so GENERATED ALWAYS AS IDENTITY maintains sequence integrity.

INSERT INTO students (
  student_id,
  full_name,
  email,
  phone,
  department,
  year,
  date_of_birth,
  gender,
  address
) VALUES
  (
    'DEMO2026_001',
    'Aarav Nair',
    'aarav.nair@example.edu',
    '9000000001',
    'Computer Science Engineering',
    '3rd Year',
    '2005-03-14',
    'Male',
    '14 Demo Campus Road, Bengaluru'
  ),
  (
    'DEMO2026_002',
    'Diya Menon',
    'diya.menon@example.edu',
    '9000000002',
    'Artificial Intelligence & Data Science',
    '2nd Year',
    '2006-07-22',
    'Female',
    '28 Sample Hostel Block, Kochi'
  ),
  (
    'DEMO2026_003',
    'Karthik Subramanian',
    'karthik.subramanian@example.edu',
    '9000000003',
    'Information Technology',
    '4th Year',
    '2004-11-05',
    'Male',
    '92 Academic Avenue, Chennai'
  ),
  (
    'DEMO2026_004',
    'Meera Iyer',
    'meera.iyer@example.edu',
    '9000000004',
    'Electronics & Communication Engineering',
    '1st Year',
    '2007-01-19',
    'Female',
    '5 Innovation Enclave, Coimbatore'
  ),
  (
    'DEMO2026_005',
    'Rohan Kulkarni',
    'rohan.kulkarni@example.edu',
    '9000000005',
    'Mechanical Engineering',
    '3rd Year',
    '2005-09-08',
    'Male',
    '41 Tech Park Lane, Pune'
  ),
  (
    'DEMO2026_006',
    'Sneha Verma',
    'sneha.verma@example.edu',
    '9000000006',
    'Computer Science Engineering',
    '2nd Year',
    '2006-04-27',
    'Female',
    '18 University Quarters, Hyderabad'
  )
ON CONFLICT DO NOTHING;

-- Ensure identity sequence stays aligned with MAX(id)
SELECT setval(
  pg_get_serial_sequence('students', 'id'),
  COALESCE((SELECT MAX(id) FROM students), 1),
  (SELECT COUNT(*) > 0 FROM students)
);
