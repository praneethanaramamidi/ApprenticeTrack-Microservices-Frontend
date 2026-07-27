# ApprenticeTrack — Database Schema & Migrations (MySQL)

Initial schema for the 18 tables in Section 6 of the project document, plus seed
and rollback scripts. Target engine: **MySQL 8.0+** (CHECK constraints require 8.0.16+).

## Files (run in order)

| # | File | Purpose |
|---|------|---------|
| 1 | [`mysql/01_schema.sql`](mysql/01_schema.sql) | Creates the database + all 18 tables with PKs, FKs, indexes, and CHECK constraints. Idempotent. |
| 2 | [`mysql/02_seed.sql`](mysql/02_seed.sql) | Seeds 1 Admin user, 3 trade courses (with competency units) and 1 training batch. Idempotent. |
| — | [`mysql/99_rollback.sql`](mysql/99_rollback.sql) | Drops all 18 tables (destroys data). |

### Run

```bash
mysql -u root -p < mysql/01_schema.sql
mysql -u root -p < mysql/02_seed.sql
# to tear down:
mysql -u root -p < mysql/99_rollback.sql
```

All scripts assume/create a database named `apprenticetrack` and `USE` it. If you
run inside an existing database, comment out the `CREATE DATABASE` / `USE` lines
at the top of each file.

## The 18 tables

`users`, `trade_courses`, `competency_units`, `trainees`, `training_batches`,
`course_enrollments`, `employers`, `apprenticeship_vacancies`, `placements`,
`ojt_logs`, `ojt_attendance_summaries`, `trade_tests`, `competency_results`,
`trade_test_results`, `stipend_disbursements`, `trade_certificates`,
`notifications`, `audit_logs`.

### Conventions
- **Naming:** entity fields map to `snake_case` columns (`UserID` → `user_id`), matching Spring Boot / Hibernate defaults. `AuditLog.timestamp` → `event_time` (`timestamp` is a reserved data-type keyword in MySQL).
- **Status/enum fields** use `VARCHAR` + a `CHECK` constraint (portable and readable) rather than native `ENUM`. Values match the document exactly, e.g. `users.status IN ('Active','Inactive','Graduated')`.
- **Identity:** `BIGINT AUTO_INCREMENT` primary keys.
- **Money:** `DECIMAL(12,2)` (`stipend_offered`, `stipend_amount`); percentages `DECIMAL(5,2)`; hours `DECIMAL(4,2)`.
- **Booleans:** `reassessment_required`, `stipend_eligible`.

### Key relationships (FKs)
- `trainees.user_id → users`
- `competency_units.course_id → trade_courses`
- `training_batches.course_id → trade_courses`
- `course_enrollments.{trainee_id,course_id,batch_id} → trainees / trade_courses / training_batches`
- `apprenticeship_vacancies.employer_id → employers`
- `placements.{trainee_id,vacancy_id,employer_id} → trainees / apprenticeship_vacancies / employers`
- `ojt_logs.{placement_id,trainee_id}`, `ojt_attendance_summaries.{placement_id,trainee_id}`
- `trade_tests.{course_id,batch_id,assessor_id→users,parent_test_id→trade_tests}` (self-ref for reassessment tests)
- `competency_results.{test_id,trainee_id,unit_id,assessed_by_id→users}`
- `trade_test_results.{test_id,trainee_id,course_id}`
- `stipend_disbursements.{trainee_id,placement_id}`
- `trade_certificates.{trainee_id,course_id,issued_by_id→users}`
- `notifications.user_id → users`, `audit_logs.user_id → users`

### Indexes (per the AC)
- `users.email` (UNIQUE), `users.role`
- `trainees.status`
- `course_enrollments.status`
- `placements.status`
- `ojt_logs.log_date`
- `stipend_disbursements (year, month)`
- plus supporting indexes on every FK column and other status/lookup columns.

## Idempotency
- Schema uses `CREATE TABLE IF NOT EXISTS` with **inline** indexes, FKs and CHECKs, so re-running skips existing tables cleanly.
- Seed uses `INSERT IGNORE` keyed on the relevant UNIQUE constraints (email, trade_code, `(course_id, unit_code)`, batch_code) — re-running inserts nothing new.
- Rollback uses `DROP TABLE IF EXISTS` with `FOREIGN_KEY_CHECKS=0`.

## Seed credentials
`admin@apprenticetrack.local` / `password` — the stored value is the well-known
BCrypt hash of `"password"`. **Change it immediately** in any real environment
(see the comment header in `02_seed.sql` for how to generate a new hash).

## Note on the microservices split
The running backend uses a **database-per-service** layout (`apprentice_auth`,
`apprentice_training`, `apprentice_assessment`, `apprentice_placement`,
`apprentice_ojt_stipend`, `apprentice_platform`), so cross-service foreign keys
don't physically exist there. This script presents the Section 6 design as a
**single unified schema** (all FKs enforced), which is ideal for a consolidated
/ reporting database or local development. To use it per-service, split the
tables by service and drop the cross-service FK constraints (keep the ID columns).
