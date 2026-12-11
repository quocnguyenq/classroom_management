-- >>>
CREATE EXTENSION IF NOT EXISTS pgcrypto
-- >>>
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('STUDENT', 'PARENT', 'TEACHER', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$
-- >>>
DO $$ BEGIN
  CREATE TYPE session_status AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELLED', 'RESCHEDULED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$
-- >>>
DO $$ BEGIN
  CREATE TYPE attendance_status AS ENUM ('PENDING', 'PRESENT', 'LATE', 'ABSENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$
-- >>>
DO $$ BEGIN
  CREATE TYPE attendance_method AS ENUM ('WIFI', 'MANUAL', 'SYSTEM');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$
-- >>>
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name text NOT NULL,
  code text NOT NULL UNIQUE,
  role user_role NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE TABLE IF NOT EXISTS parent_students (
  parent_id uuid NOT NULL REFERENCES users(id),
  student_id uuid NOT NULL REFERENCES users(id),
  PRIMARY KEY (parent_id, student_id)
)
-- >>>
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  ssid_display text NOT NULL,
  agent_url text NOT NULL,
  secret_encrypted text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE TABLE IF NOT EXISTS classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE TABLE IF NOT EXISTS enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id),
  student_id uuid NOT NULL REFERENCES users(id),
  active_from timestamptz NOT NULL,
  active_to timestamptz,
  UNIQUE (class_id, student_id)
)
-- >>>
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id),
  room_id uuid NOT NULL REFERENCES rooms(id),
  teacher_id uuid NOT NULL REFERENCES users(id),
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status session_status NOT NULL DEFAULT 'SCHEDULED',
  attendance_finalized_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE TABLE IF NOT EXISTS attendances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id),
  student_id uuid NOT NULL REFERENCES users(id),
  status attendance_status NOT NULL,
  method attendance_method,
  checked_in_at timestamptz,
  late_minutes integer,
  reason text,
  confirmed_by uuid REFERENCES users(id),
  matched_room_id uuid REFERENCES rooms(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, student_id),
  CONSTRAINT attendances_pending_method CHECK (status <> 'PENDING' OR method IS NULL),
  CONSTRAINT attendances_late_minutes CHECK (status <> 'LATE' OR (late_minutes IS NOT NULL AND late_minutes >= 1)),
  CONSTRAINT attendances_present_minutes CHECK (status <> 'PRESENT' OR late_minutes IS NULL),
  CONSTRAINT attendances_absent_minutes CHECK (status <> 'ABSENT' OR late_minutes IS NULL),
  CONSTRAINT attendances_wifi_time CHECK (method IS DISTINCT FROM 'WIFI' OR checked_in_at IS NOT NULL),
  CONSTRAINT attendances_system_reason CHECK (
    method IS DISTINCT FROM 'SYSTEM' OR reason IN ('Quá thời gian điểm danh', 'Không điểm danh')
  )
)
-- >>>
CREATE TABLE IF NOT EXISTS attendance_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid NOT NULL REFERENCES attendances(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES users(id),
  from_status attendance_status,
  to_status attendance_status NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE TABLE IF NOT EXISTS wifi_nonces (
  nonce text PRIMARY KEY,
  expires_at timestamptz NOT NULL
)
-- >>>
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  event_type text NOT NULL,
  session_id uuid REFERENCES sessions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
)
-- >>>
CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
)
-- >>>
CREATE INDEX IF NOT EXISTS sessions_teacher_start_idx ON sessions (teacher_id, start_at)
-- >>>
CREATE INDEX IF NOT EXISTS sessions_room_start_idx ON sessions (room_id, start_at)
-- >>>
CREATE INDEX IF NOT EXISTS sessions_class_idx ON sessions (class_id)
-- >>>
CREATE INDEX IF NOT EXISTS notifications_recipient_idx ON notifications (recipient_id, created_at DESC)
-- >>>
CREATE INDEX IF NOT EXISTS wifi_nonces_expires_idx ON wifi_nonces (expires_at)
