-- ============================================================================
-- ApprenticeTrack — Seed data (MySQL)
-- Idempotent: INSERT IGNORE relies on the UNIQUE keys (email, trade_code,
-- (course_id,unit_code), batch_code) so re-running inserts nothing new.
--
-- Seed admin credentials: admin@apprenticetrack.local / "password"
-- The password column stores a BCrypt hash. The hash below is the well-known
-- BCrypt of the string "password" (cost 10). CHANGE IT immediately in any real
-- environment. To generate your own:
--   Spring:  new BCryptPasswordEncoder().encode("YourPassword")
--   CLI:     htpasswd -bnBC 10 "" "YourPassword" | tr -d ':\n' | sed 's/$2y/$2a/'
-- ============================================================================
USE apprenticetrack;

-- 1 Admin user -------------------------------------------------------------
INSERT IGNORE INTO users (name, role, email, password, phone, institute_id, status)
VALUES ('System Administrator', 'Admin', 'admin@apprenticetrack.local',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
        '9000000000', 1, 'Active');

-- 3 Trade courses ----------------------------------------------------------
INSERT IGNORE INTO trade_courses (course_name, trade_code, sector, duration_weeks, classroom_weeks, ojt_weeks, qualification_level, status) VALUES
  ('Electrician',       'ELE-101', 'Electrical',    52, 20, 32, 'Level2', 'Active'),
  ('Welding Technician','WEL-101', 'Manufacturing', 40, 16, 24, 'Level2', 'Active'),
  ('Plumbing',          'PLU-101', 'Construction',  36, 14, 22, 'Level1', 'Active');

-- Competency units (course resolved by trade_code) -------------------------
INSERT IGNORE INTO competency_units (course_id, unit_name, unit_code, performance_criteria, evidence_required, assessment_method, status) VALUES
  ((SELECT course_id FROM trade_courses WHERE trade_code='ELE-101'), 'Electrical Safety & Wiring',   'ELE-U1', 'Apply safety norms; wire a distribution board', 'Practical demonstration + logbook', 'Practical',   'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='ELE-101'), 'Circuit Theory',               'ELE-U2', 'Explain and compute AC/DC circuit values',       'Written test',                     'Written',     'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='ELE-101'), 'Motor Installation',           'ELE-U3', 'Install and commission a 3-phase motor',         'Supervised observation',           'Observation', 'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='WEL-101'), 'Arc Welding Fundamentals',     'WEL-U1', 'Produce sound butt and fillet welds',            'Practical demonstration',          'Practical',   'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='WEL-101'), 'Weld Inspection & Safety',     'WEL-U2', 'Identify weld defects; apply PPE norms',          'Written test + portfolio',         'Written',     'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='PLU-101'), 'Pipe Fitting',                 'PLU-U1', 'Measure, cut and join pipes to spec',            'Practical demonstration',          'Practical',   'Active'),
  ((SELECT course_id FROM trade_courses WHERE trade_code='PLU-101'), 'Sanitary Systems',             'PLU-U2', 'Install a basic sanitary drainage system',       'Portfolio of work',                'Portfolio',   'Active');

-- 1 Training batch (for the Electrician course) ----------------------------
INSERT IGNORE INTO training_batches (course_id, batch_code, start_date, end_date, trainer_id, venue_id, capacity, status) VALUES
  ((SELECT course_id FROM trade_courses WHERE trade_code='ELE-101'), 'ELE-101-B1', '2026-02-01', '2027-01-31', NULL, 1, 25, 'Upcoming');
