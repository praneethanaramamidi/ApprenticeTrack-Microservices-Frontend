-- ============================================================================
-- ApprenticeTrack — Rollback (MySQL)
-- Drops all 18 tables. FK checks are disabled so drop order is irrelevant and
-- the script is idempotent (DROP TABLE IF EXISTS). This DESTROYS ALL DATA.
-- ============================================================================
USE apprenticetrack;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS trade_certificates;
DROP TABLE IF EXISTS stipend_disbursements;
DROP TABLE IF EXISTS trade_test_results;
DROP TABLE IF EXISTS competency_results;
DROP TABLE IF EXISTS trade_tests;
DROP TABLE IF EXISTS ojt_attendance_summaries;
DROP TABLE IF EXISTS ojt_logs;
DROP TABLE IF EXISTS placements;
DROP TABLE IF EXISTS apprenticeship_vacancies;
DROP TABLE IF EXISTS employers;
DROP TABLE IF EXISTS course_enrollments;
DROP TABLE IF EXISTS training_batches;
DROP TABLE IF EXISTS trainees;
DROP TABLE IF EXISTS competency_units;
DROP TABLE IF EXISTS trade_courses;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;
