-- ============================================================================
-- ApprenticeTrack — Initial Schema (MySQL 8.0+)
-- Section 6: Database Design — all 18 tables.
-- Idempotent: every statement uses CREATE TABLE IF NOT EXISTS with inline
-- indexes, foreign keys and CHECK constraints, so the file can be re-run safely.
--
-- Column naming: entity fields map to snake_case columns (UserID -> user_id).
-- Status/enum fields use VARCHAR + CHECK (portable) rather than MySQL ENUM.
-- AuditLog.timestamp -> event_time (timestamp is a reserved data-type keyword).
-- ============================================================================

-- Optional: create + select the schema. Comment out if running inside an
-- existing database.
CREATE DATABASE IF NOT EXISTS apprenticetrack
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE apprenticetrack;

-- 1. User -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id       BIGINT       NOT NULL AUTO_INCREMENT,
  name          VARCHAR(150) NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password      VARCHAR(255) NOT NULL,
  phone         VARCHAR(15)  NOT NULL,
  institute_id  BIGINT       NULL,
  status        VARCHAR(15)  NOT NULL DEFAULT 'Active',
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  KEY ix_users_role (role),
  CONSTRAINT chk_users_role   CHECK (role   IN ('Trainee','Employer','Assessor','PlacementOfficer','StipendAdmin','Admin')),
  CONSTRAINT chk_users_status CHECK (status IN ('Active','Inactive','Graduated'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. TradeCourse ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS trade_courses (
  course_id           BIGINT       NOT NULL AUTO_INCREMENT,
  course_name         VARCHAR(150) NOT NULL,
  trade_code          VARCHAR(50)  NOT NULL,
  sector              VARCHAR(100) NOT NULL,
  duration_weeks      INT          NOT NULL,
  classroom_weeks     INT          NOT NULL,
  ojt_weeks           INT          NOT NULL,
  qualification_level VARCHAR(10)  NOT NULL,
  status              VARCHAR(15)  NOT NULL DEFAULT 'Active',
  PRIMARY KEY (course_id),
  UNIQUE KEY uq_courses_trade_code (trade_code),
  KEY ix_courses_sector (sector),
  CONSTRAINT chk_courses_qual   CHECK (qualification_level IN ('Level1','Level2','Level3','Level4')),
  CONSTRAINT chk_courses_status CHECK (status IN ('Active','Discontinued')),
  CONSTRAINT chk_courses_weeks  CHECK (duration_weeks > 0 AND classroom_weeks >= 0 AND ojt_weeks >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. CompetencyUnit ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS competency_units (
  unit_id              BIGINT        NOT NULL AUTO_INCREMENT,
  course_id            BIGINT        NOT NULL,
  unit_name            VARCHAR(200)  NOT NULL,
  unit_code            VARCHAR(50)   NOT NULL,
  performance_criteria VARCHAR(2000) NULL,
  evidence_required    VARCHAR(2000) NULL,
  assessment_method    VARCHAR(20)   NOT NULL,
  status               VARCHAR(15)   NOT NULL DEFAULT 'Active',
  PRIMARY KEY (unit_id),
  UNIQUE KEY uq_units_course_code (course_id, unit_code),
  KEY ix_units_course (course_id),
  CONSTRAINT fk_units_course     FOREIGN KEY (course_id) REFERENCES trade_courses (course_id),
  CONSTRAINT chk_units_method    CHECK (assessment_method IN ('Practical','Written','Observation','Portfolio')),
  CONSTRAINT chk_units_status    CHECK (status IN ('Active','Inactive'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Trainee ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS trainees (
  trainee_id               BIGINT       NOT NULL AUTO_INCREMENT,
  user_id                  BIGINT       NOT NULL,
  name                     VARCHAR(150) NOT NULL,
  date_of_birth            DATE         NOT NULL,
  gender                   VARCHAR(10)  NOT NULL,
  education_level          VARCHAR(100) NOT NULL,
  address                  VARCHAR(500) NULL,
  phone                    VARCHAR(15)  NOT NULL,
  emergency_contact_name   VARCHAR(150) NULL,
  emergency_contact_phone  VARCHAR(15)  NULL,
  status                   VARCHAR(15)  NOT NULL DEFAULT 'Active',
  PRIMARY KEY (trainee_id),
  UNIQUE KEY uq_trainees_user (user_id),
  KEY ix_trainees_status (status),
  CONSTRAINT fk_trainees_user   FOREIGN KEY (user_id) REFERENCES users (user_id),
  CONSTRAINT chk_trainees_gender CHECK (gender IN ('Male','Female','Other')),
  CONSTRAINT chk_trainees_status CHECK (status IN ('Active','Placed','Completed','Dropout'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. TrainingBatch ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS training_batches (
  batch_id    BIGINT      NOT NULL AUTO_INCREMENT,
  course_id   BIGINT      NOT NULL,
  batch_code  VARCHAR(50) NOT NULL,
  start_date  DATE        NOT NULL,
  end_date    DATE        NOT NULL,
  trainer_id  BIGINT      NULL,
  venue_id    BIGINT      NULL,
  capacity    INT         NOT NULL,
  status      VARCHAR(15) NOT NULL DEFAULT 'Upcoming',
  PRIMARY KEY (batch_id),
  UNIQUE KEY uq_batches_code (batch_code),
  KEY ix_batches_course (course_id),
  KEY ix_batches_status (status),
  CONSTRAINT fk_batches_course   FOREIGN KEY (course_id) REFERENCES trade_courses (course_id),
  CONSTRAINT chk_batches_status  CHECK (status IN ('Upcoming','Active','Completed')),
  CONSTRAINT chk_batches_cap     CHECK (capacity > 0),
  CONSTRAINT chk_batches_dates   CHECK (end_date > start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. CourseEnrollment -------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_enrollments (
  enrollment_id            BIGINT      NOT NULL AUTO_INCREMENT,
  trainee_id               BIGINT      NOT NULL,
  course_id                BIGINT      NOT NULL,
  batch_id                 BIGINT      NOT NULL,
  enrollment_date          DATE        NOT NULL,
  expected_completion_date DATE        NULL,
  ojt_start_date           DATE        NULL,
  status                   VARCHAR(20) NOT NULL DEFAULT 'Enrolled',
  PRIMARY KEY (enrollment_id),
  UNIQUE KEY uq_enroll_trainee_batch (trainee_id, batch_id),
  KEY ix_enroll_status (status),
  KEY ix_enroll_trainee (trainee_id),
  CONSTRAINT fk_enroll_trainee FOREIGN KEY (trainee_id) REFERENCES trainees (trainee_id),
  CONSTRAINT fk_enroll_course  FOREIGN KEY (course_id)  REFERENCES trade_courses (course_id),
  CONSTRAINT fk_enroll_batch   FOREIGN KEY (batch_id)   REFERENCES training_batches (batch_id),
  CONSTRAINT chk_enroll_status CHECK (status IN ('Enrolled','OJTInProgress','AssessmentPending','Completed','Withdrawn'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Employer ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS employers (
  employer_id             BIGINT       NOT NULL AUTO_INCREMENT,
  company_name            VARCHAR(200) NOT NULL,
  industry_sector         VARCHAR(100) NOT NULL,
  address                 VARCHAR(500) NULL,
  contact_person          VARCHAR(150) NOT NULL,
  apprenticeship_capacity INT          NOT NULL,
  registration_date       DATE         NOT NULL,
  status                  VARCHAR(15)  NOT NULL DEFAULT 'Active',
  PRIMARY KEY (employer_id),
  KEY ix_employers_status (status),
  KEY ix_employers_sector (industry_sector),
  CONSTRAINT chk_employers_status CHECK (status IN ('Active','Suspended','Deregistered')),
  CONSTRAINT chk_employers_cap    CHECK (apprenticeship_capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. ApprenticeshipVacancy --------------------------------------------------
CREATE TABLE IF NOT EXISTS apprenticeship_vacancies (
  vacancy_id      BIGINT        NOT NULL AUTO_INCREMENT,
  employer_id     BIGINT        NOT NULL,
  trade_required  VARCHAR(100)  NOT NULL,
  vacancy_count   INT           NOT NULL,
  filled_count    INT           NOT NULL DEFAULT 0,
  stipend_offered DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  posted_date     DATE          NOT NULL,
  status          VARCHAR(20)   NOT NULL DEFAULT 'Open',
  PRIMARY KEY (vacancy_id),
  KEY ix_vacancies_employer (employer_id),
  KEY ix_vacancies_status (status),
  KEY ix_vacancies_trade (trade_required),
  CONSTRAINT fk_vacancies_employer FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
  CONSTRAINT chk_vacancies_status  CHECK (status IN ('Open','PartiallyFilled','Filled','Expired')),
  CONSTRAINT chk_vacancies_counts  CHECK (vacancy_count > 0 AND filled_count >= 0 AND filled_count <= vacancy_count),
  CONSTRAINT chk_vacancies_stipend CHECK (stipend_offered >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Placement --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS placements (
  placement_id     BIGINT       NOT NULL AUTO_INCREMENT,
  trainee_id       BIGINT       NOT NULL,
  vacancy_id       BIGINT       NOT NULL,
  employer_id      BIGINT       NOT NULL,
  supervisor_name  VARCHAR(150) NOT NULL,
  supervisor_phone VARCHAR(15)  NOT NULL,
  placement_date   DATE         NOT NULL,
  status           VARCHAR(15)  NOT NULL DEFAULT 'Active',
  PRIMARY KEY (placement_id),
  KEY ix_placements_status (status),
  KEY ix_placements_trainee (trainee_id),
  KEY ix_placements_employer (employer_id),
  CONSTRAINT fk_placements_trainee  FOREIGN KEY (trainee_id)  REFERENCES trainees (trainee_id),
  CONSTRAINT fk_placements_vacancy  FOREIGN KEY (vacancy_id)  REFERENCES apprenticeship_vacancies (vacancy_id),
  CONSTRAINT fk_placements_employer FOREIGN KEY (employer_id) REFERENCES employers (employer_id),
  CONSTRAINT chk_placements_status  CHECK (status IN ('Active','Completed','Terminated'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. OJTLog ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ojt_logs (
  log_id                 BIGINT        NOT NULL AUTO_INCREMENT,
  placement_id           BIGINT        NOT NULL,
  trainee_id             BIGINT        NOT NULL,
  log_date               DATE          NOT NULL,
  tasks_performed        VARCHAR(1000) NULL,
  hours_worked           DECIMAL(4,2)  NULL,
  trainee_submitted_at   DATETIME      NULL,
  supervisor_confirmed_at DATETIME     NULL,
  rejection_reason       VARCHAR(500)  NULL,
  status                 VARCHAR(20)   NOT NULL DEFAULT 'Submitted',
  PRIMARY KEY (log_id),
  UNIQUE KEY uq_ojtlog_placement_date (placement_id, log_date),
  KEY ix_ojtlog_date (log_date),
  KEY ix_ojtlog_placement (placement_id),
  KEY ix_ojtlog_status (status),
  CONSTRAINT fk_ojtlog_placement FOREIGN KEY (placement_id) REFERENCES placements (placement_id),
  CONSTRAINT fk_ojtlog_trainee   FOREIGN KEY (trainee_id)   REFERENCES trainees (trainee_id),
  CONSTRAINT chk_ojtlog_status   CHECK (status IN ('Submitted','SupervisorConfirmed','Rejected')),
  CONSTRAINT chk_ojtlog_hours    CHECK (hours_worked IS NULL OR (hours_worked >= 0 AND hours_worked <= 24))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. OJTAttendanceSummary --------------------------------------------------
CREATE TABLE IF NOT EXISTS ojt_attendance_summaries (
  summary_id         BIGINT       NOT NULL AUTO_INCREMENT,
  placement_id       BIGINT       NOT NULL,
  trainee_id         BIGINT       NOT NULL,
  `month`            INT          NOT NULL,
  `year`             INT          NOT NULL,
  working_days       INT          NOT NULL DEFAULT 0,
  days_attended      INT          NOT NULL DEFAULT 0,
  attendance_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  stipend_eligible   BOOLEAN      NOT NULL DEFAULT FALSE,
  status             VARCHAR(15)  NOT NULL DEFAULT 'Draft',
  PRIMARY KEY (summary_id),
  UNIQUE KEY uq_attsum_place_period (placement_id, `year`, `month`),
  KEY ix_attsum_period (`year`, `month`),
  CONSTRAINT fk_attsum_placement FOREIGN KEY (placement_id) REFERENCES placements (placement_id),
  CONSTRAINT fk_attsum_trainee   FOREIGN KEY (trainee_id)   REFERENCES trainees (trainee_id),
  CONSTRAINT chk_attsum_status   CHECK (status IN ('Draft','Submitted','Approved','Rejected')),
  CONSTRAINT chk_attsum_month    CHECK (`month` BETWEEN 1 AND 12),
  CONSTRAINT chk_attsum_days     CHECK (days_attended >= 0 AND working_days >= 0 AND days_attended <= working_days)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. TradeTest -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS trade_tests (
  test_id        BIGINT      NOT NULL AUTO_INCREMENT,
  course_id      BIGINT      NOT NULL,
  batch_id       BIGINT      NOT NULL,
  assessor_id    BIGINT      NULL,
  venue_id       BIGINT      NULL,
  parent_test_id BIGINT      NULL,
  test_date      DATE        NOT NULL,
  status         VARCHAR(20) NOT NULL DEFAULT 'Scheduled',
  PRIMARY KEY (test_id),
  KEY ix_tests_course (course_id),
  KEY ix_tests_batch (batch_id),
  KEY ix_tests_assessor (assessor_id),
  KEY ix_tests_date (test_date),
  CONSTRAINT fk_tests_course   FOREIGN KEY (course_id)      REFERENCES trade_courses (course_id),
  CONSTRAINT fk_tests_batch    FOREIGN KEY (batch_id)       REFERENCES training_batches (batch_id),
  CONSTRAINT fk_tests_assessor FOREIGN KEY (assessor_id)    REFERENCES users (user_id),
  CONSTRAINT fk_tests_parent   FOREIGN KEY (parent_test_id) REFERENCES trade_tests (test_id),
  CONSTRAINT chk_tests_status  CHECK (status IN ('Scheduled','Conducted','ResultsDeclared','Cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. CompetencyResult ------------------------------------------------------
CREATE TABLE IF NOT EXISTS competency_results (
  result_id         BIGINT       NOT NULL AUTO_INCREMENT,
  test_id           BIGINT       NOT NULL,
  trainee_id        BIGINT       NOT NULL,
  unit_id           BIGINT       NOT NULL,
  assessment_method VARCHAR(20)  NOT NULL,
  marks_obtained    DECIMAL(6,2) NOT NULL,
  max_marks         DECIMAL(6,2) NOT NULL,
  outcome           VARCHAR(20)  NOT NULL,
  assessed_by_id    BIGINT       NULL,
  assessment_date   DATE         NOT NULL,
  PRIMARY KEY (result_id),
  UNIQUE KEY uq_compres_test_trainee_unit (test_id, trainee_id, unit_id),
  KEY ix_compres_trainee (trainee_id),
  CONSTRAINT fk_compres_test    FOREIGN KEY (test_id)        REFERENCES trade_tests (test_id),
  CONSTRAINT fk_compres_trainee FOREIGN KEY (trainee_id)     REFERENCES trainees (trainee_id),
  CONSTRAINT fk_compres_unit    FOREIGN KEY (unit_id)        REFERENCES competency_units (unit_id),
  CONSTRAINT fk_compres_by      FOREIGN KEY (assessed_by_id) REFERENCES users (user_id),
  CONSTRAINT chk_compres_method CHECK (assessment_method IN ('Practical','Written','Observation','Portfolio')),
  CONSTRAINT chk_compres_out    CHECK (outcome IN ('Competent','NotYetCompetent')),
  CONSTRAINT chk_compres_marks  CHECK (marks_obtained >= 0 AND max_marks > 0 AND marks_obtained <= max_marks)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 14. TradeTestResult -------------------------------------------------------
CREATE TABLE IF NOT EXISTS trade_test_results (
  final_result_id       BIGINT      NOT NULL AUTO_INCREMENT,
  test_id               BIGINT      NOT NULL,
  trainee_id            BIGINT      NOT NULL,
  course_id             BIGINT      NOT NULL,
  overall_outcome       VARCHAR(10) NOT NULL,
  reassessment_required BOOLEAN     NOT NULL DEFAULT FALSE,
  published_date        DATE        NULL,
  status                VARCHAR(15) NOT NULL DEFAULT 'Draft',
  PRIMARY KEY (final_result_id),
  UNIQUE KEY uq_ttr_test_trainee (test_id, trainee_id),
  KEY ix_ttr_trainee (trainee_id),
  KEY ix_ttr_status (status),
  CONSTRAINT fk_ttr_test    FOREIGN KEY (test_id)    REFERENCES trade_tests (test_id),
  CONSTRAINT fk_ttr_trainee FOREIGN KEY (trainee_id) REFERENCES trainees (trainee_id),
  CONSTRAINT fk_ttr_course  FOREIGN KEY (course_id)  REFERENCES trade_courses (course_id),
  CONSTRAINT chk_ttr_out    CHECK (overall_outcome IN ('Pass','Fail','Absent')),
  CONSTRAINT chk_ttr_status CHECK (status IN ('Draft','Published'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 15. StipendDisbursement ---------------------------------------------------
CREATE TABLE IF NOT EXISTS stipend_disbursements (
  disbursement_id    BIGINT        NOT NULL AUTO_INCREMENT,
  trainee_id         BIGINT        NOT NULL,
  placement_id       BIGINT        NOT NULL,
  `month`            INT           NOT NULL,
  `year`             INT           NOT NULL,
  attendance_percent DECIMAL(5,2)  NOT NULL DEFAULT 0.00,
  stipend_amount     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  disbursed_date     DATE          NULL,
  status             VARCHAR(15)   NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (disbursement_id),
  UNIQUE KEY uq_stipend_place_period (placement_id, `year`, `month`),
  KEY ix_stipend_period (`year`, `month`),
  KEY ix_stipend_trainee (trainee_id),
  KEY ix_stipend_status (status),
  CONSTRAINT fk_stipend_trainee   FOREIGN KEY (trainee_id)   REFERENCES trainees (trainee_id),
  CONSTRAINT fk_stipend_placement FOREIGN KEY (placement_id) REFERENCES placements (placement_id),
  CONSTRAINT chk_stipend_status   CHECK (status IN ('Pending','Approved','Disbursed','Withheld')),
  CONSTRAINT chk_stipend_month    CHECK (`month` BETWEEN 1 AND 12),
  CONSTRAINT chk_stipend_amount   CHECK (stipend_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 16. TradeCertificate ------------------------------------------------------
CREATE TABLE IF NOT EXISTS trade_certificates (
  certificate_id      BIGINT       NOT NULL AUTO_INCREMENT,
  trainee_id          BIGINT       NOT NULL,
  course_id           BIGINT       NOT NULL,
  issued_by_id        BIGINT       NULL,
  certificate_number  VARCHAR(50)  NOT NULL,
  qualification_level VARCHAR(10)  NOT NULL,
  revocation_reason   VARCHAR(500) NULL,
  issued_date         DATE         NOT NULL,
  status              VARCHAR(15)  NOT NULL DEFAULT 'Issued',
  PRIMARY KEY (certificate_id),
  UNIQUE KEY uq_cert_number (certificate_number),
  KEY ix_cert_trainee (trainee_id),
  KEY ix_cert_status (status),
  CONSTRAINT fk_cert_trainee FOREIGN KEY (trainee_id)   REFERENCES trainees (trainee_id),
  CONSTRAINT fk_cert_course  FOREIGN KEY (course_id)    REFERENCES trade_courses (course_id),
  CONSTRAINT fk_cert_by      FOREIGN KEY (issued_by_id) REFERENCES users (user_id),
  CONSTRAINT chk_cert_qual   CHECK (qualification_level IN ('Level1','Level2','Level3','Level4')),
  CONSTRAINT chk_cert_status CHECK (status IN ('Issued','Revoked'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 17. Notification ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  notification_id BIGINT       NOT NULL AUTO_INCREMENT,
  user_id         BIGINT       NOT NULL,
  message         VARCHAR(500) NOT NULL,
  category        VARCHAR(20)  NOT NULL,
  status          VARCHAR(15)  NOT NULL DEFAULT 'Unread',
  created_date    DATETIME     NOT NULL,
  PRIMARY KEY (notification_id),
  KEY ix_notif_user (user_id),
  KEY ix_notif_status (status),
  KEY ix_notif_category (category),
  CONSTRAINT fk_notif_user     FOREIGN KEY (user_id) REFERENCES users (user_id),
  CONSTRAINT chk_notif_category CHECK (category IN ('Enrollment','Placement','OJT','Assessment','Stipend','Certification')),
  CONSTRAINT chk_notif_status   CHECK (status IN ('Unread','Read','Dismissed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 18. AuditLog --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id   BIGINT        NOT NULL AUTO_INCREMENT,
  user_id    BIGINT        NULL,
  action     VARCHAR(100)  NOT NULL,
  module     VARCHAR(50)   NOT NULL,
  event_time DATETIME      NOT NULL,
  ip_address VARCHAR(45)   NULL,
  details    VARCHAR(1000) NULL,
  PRIMARY KEY (audit_id),
  KEY ix_audit_user (user_id),
  KEY ix_audit_module (module),
  KEY ix_audit_time (event_time),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
