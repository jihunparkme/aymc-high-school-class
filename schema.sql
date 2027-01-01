DROP TABLE IF EXISTS weekly_records CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS grades CASCADE;
DROP TABLE IF EXISTS class_teachers CASCADE;
DROP TABLE IF EXISTS teacher_weekly_records CASCADE;
DROP TABLE IF EXISTS teacher_teams CASCADE;
DROP TABLE IF EXISTS teams CASCADE;

-- Enable UUID extension (optional, but good practice)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Grades Table
CREATE TABLE grades (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Teachers Table
CREATE TABLE teachers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('남', '여')), -- Added gender
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Classes Table
CREATE TABLE classes (
    id SERIAL PRIMARY KEY,
    grade_id INTEGER REFERENCES grades(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Class Teachers Junction Table
CREATE TABLE class_teachers (
    class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE CASCADE,
    PRIMARY KEY (class_id, teacher_id)
);

-- 5. Students Table
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('남', '여')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Weekly Records Table (Students)
CREATE TABLE weekly_records (
    id BIGSERIAL PRIMARY KEY,
    student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
    week_id VARCHAR(50) NOT NULL, -- Format: 'YYYY년 MM월 N주차'
    attendance BOOLEAN DEFAULT false,
    notes TEXT,
    prayer_requests TEXT, -- Stored as newline-separated text
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, week_id)
);

-- 7. Teacher Weekly Records Table (New)
CREATE TABLE teacher_weekly_records (
    id BIGSERIAL PRIMARY KEY,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE CASCADE,
    week_id VARCHAR(50) NOT NULL, -- Format: 'YYYY년 MM월 N주차'
    attendance BOOLEAN DEFAULT false,
    notes TEXT,
    prayer_requests TEXT, -- Stored as newline-separated text
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(teacher_id, week_id)
);

CREATE TABLE teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE teacher_teams (
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE CASCADE,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    PRIMARY KEY (teacher_id, team_id)
);


-- RLS Policies
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_weekly_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_teams ENABLE ROW LEVEL SECURITY;

-- Public access policies
CREATE POLICY "Allow public read access on grades" ON grades FOR SELECT USING (true);
CREATE POLICY "Allow public read access on teachers" ON teachers FOR SELECT USING (true);
CREATE POLICY "Allow public read access on classes" ON classes FOR SELECT USING (true);
CREATE POLICY "Allow public read access on class_teachers" ON class_teachers FOR SELECT USING (true);
CREATE POLICY "Allow public read access on students" ON students FOR SELECT USING (true);
CREATE POLICY "Allow public read access on weekly_records" ON weekly_records FOR SELECT USING (true);
CREATE POLICY "Allow public read access on teacher_weekly_records" ON teacher_weekly_records FOR SELECT USING (true);
CREATE POLICY "Allow public read access on teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Allow public read access on teacher_teams" ON teacher_teams FOR SELECT USING (true);

CREATE POLICY "Allow public insert access on grades" ON grades FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on teachers" ON teachers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on classes" ON classes FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on class_teachers" ON class_teachers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on students" ON students FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on weekly_records" ON weekly_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on teacher_weekly_records" ON teacher_weekly_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert access on teams" ON teams FOR INSERT WITH CHECK (true); -- New RLS
CREATE POLICY "Allow public insert access on teacher_teams" ON teacher_teams FOR INSERT WITH CHECK (true); -- New RLS

CREATE POLICY "Allow public update access on grades" ON grades FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on teachers" ON teachers FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on classes" ON classes FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on class_teachers" ON class_teachers FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on students" ON students FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on weekly_records" ON weekly_records FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on teacher_weekly_records" ON teacher_weekly_records FOR UPDATE USING (true);
CREATE POLICY "Allow public update access on teams" ON teams FOR UPDATE USING (true); -- New RLS
CREATE POLICY "Allow public update access on teacher_teams" ON teacher_teams FOR UPDATE USING (true); -- New RLS

CREATE POLICY "Allow public delete access on grades" ON grades FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on teachers" ON teachers FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on classes" ON classes FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on class_teachers" ON class_teachers FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on students" ON students FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on weekly_records" ON weekly_records FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on teacher_weekly_records" ON teacher_weekly_records FOR DELETE USING (true);
CREATE POLICY "Allow public delete access on teams" ON teams FOR DELETE USING (true); -- New RLS
CREATE POLICY "Allow public delete access on teacher_teams" ON teacher_teams FOR DELETE USING (true); -- New RLS

-- --- SAMPLE DATA INSERTION ---

-- 1. Insert Grades
INSERT INTO grades (name) VALUES ('1학년'), ('2학년'), ('3학년');

-- 2. Insert Teachers (with gender)
INSERT INTO teachers (name, gender) VALUES
('김이선생님', '남'), ('이선생님', '여'), ('박선생님', '남'), ('누구선생', '여'),
('최선생님', '남'), ('한선생님', '여'), ('권선생님', '남'),
('조선생님', '여'), ('유선생님', '남'), ('강선생님', '여'), ('윤선생님', '남'),
('장선생님', '여'), ('임선생님', '남'), ('오선생님', '여');

-- New: Insert special team teachers
INSERT INTO teachers (name, gender) VALUES
('강은신', '여'), ('김연희', '여'), ('명예식', '남'), -- 삼겹줄기도팀
('김아현', '여'), ('김지애', '여'), ('조희애', '여'), ('최이롭', '남'), -- 임마누엘예배팀
('이명수', '남'), ('이숙진', '여'), -- 임원
('김은중', '남'); -- 새가족

-- 3. Insert Classes
INSERT INTO classes (grade_id, name) VALUES
(1, '1반'), (1, '2반'), (1, '3반'), (1, '4반'),
(2, '1반'), (2, '2반'), (2, '3반'),
(3, '1반'), (3, '2반'), (3, '3반');

INSERT INTO classes (grade_id, name)
VALUES (1, '보고싶어요'),
       (2, '보고싶어요'),
       (3, '보고싶어요');

-- 4. Insert Class Teachers (Linking)
INSERT INTO class_teachers (class_id, teacher_id) VALUES
(1, 1), (1, 10), -- 1-1 김이선생님, 윤선생님 (공동 담임)
(2, 2), -- 1-2 이선생님
(3, 3), -- 1-3 박선생님
(4, 11), -- 1-4 장선생님
(5, 4), -- 2-1 최선생님
(6, 5), -- 2-2 한선생님
(7, 6), -- 2-3 권선생님
(8, 7), -- 3-1 조선생님
(9, 8), -- 3-2 유선생님
(10, 9), -- 3-3 강선생님
(10, 12); -- 3-3 임선생님 (공동 담임)

INSERT INTO class_teachers (class_id, teacher_id)
VALUES (11, 22),
       (12, 13),
       (13, 24);


-- New: Insert Teams
INSERT INTO teams (name) VALUES
('삼겹줄기도팀'),
('임마누엘예배팀'),
('임원'),
('새가족');

-- New: Insert Teacher Teams (Linking special team teachers to teams)
INSERT INTO teacher_teams (teacher_id, team_id) VALUES
((SELECT id FROM teachers WHERE name = '강은신'), (SELECT id FROM teams WHERE name = '삼겹줄기도팀')),
((SELECT id FROM teachers WHERE name = '김연희'), (SELECT id FROM teams WHERE name = '삼겹줄기도팀')),
((SELECT id FROM teachers WHERE name = '명예식'), (SELECT id FROM teams WHERE name = '삼겹줄기도팀')),
((SELECT id FROM teachers WHERE name = '김아현'), (SELECT id FROM teams WHERE name = '임마누엘예배팀')),
((SELECT id FROM teachers WHERE name = '김지애'), (SELECT id FROM teams WHERE name = '임마누엘예배팀')),
((SELECT id FROM teachers WHERE name = '조희애'), (SELECT id FROM teams WHERE name = '임마누엘예배팀')),
((SELECT id FROM teachers WHERE name = '최이롭'), (SELECT id FROM teams WHERE name = '임마누엘예배팀')),
((SELECT id FROM teachers WHERE name = '이명수'), (SELECT id FROM teams WHERE name = '임원')),
((SELECT id FROM teachers WHERE name = '이숙진'), (SELECT id FROM teams WHERE name = '임원')),
((SELECT id FROM teachers WHERE name = '김은중'), (SELECT id FROM teams WHERE name = '새가족'));

-- 5. Insert Students
INSERT INTO students (class_id, name, gender) VALUES
-- 1학년 1반 (Class ID 1)
(1, '이준호', '남'), (1, '김하늘', '여'), (1, '박미현', '여'), (1, '정성은', '여'), (1, '이서윤', '여'),
(1, '오준석', '남'), (1, '정유진', '여'), (1, '최은준', '남'), (1, '한지원', '여'), (1, '강동현', '남'),
(1, '김민수', '남'), (1, '이수진', '여'),
-- 1학년 2반 (Class ID 2)
(2, '박준혁', '남'), (2, '정예은', '여'), (2, '김진호', '남'), (2, '이현지', '여'), (2, '최민준', '남'),
(2, '권서진', '여'), (2, '오지수', '여'), (2, '박선주', '여'), (2, '한승환', '남'), (2, '정민지', '여'),
(2, '김태태', '남'), (2, '이영희', '여'),
-- 1학년 3반 (Class ID 3)
(3, '강민수', '남'), (3, '이소현', '여'), (3, '김지호', '남'), (3, '박영준', '남'), (3, '정다은', '여'),
(3, '오예진', '여'), (3, '최준서', '남'), (3, '한나연', '여'), (3, '권혜진', '여'), (3, '이우진', '남'),
-- 1학년 4반 (Class ID 4)
(4, '김철수', '남'), (4, '이영자', '여'), (4, '박명수', '남'), (4, '최지우', '여'), (4, '정준하', '남'),
(4, '유재석', '남'), (4, '하동훈', '남'), (4, '노홍철', '남'), (4, '길성준', '남'), (4, '전진', '남'),
-- 2학년 1반 (Class ID 5)
(5, '박준영', '남'), (5, '정서은', '여'), (5, '김준호', '남'), (5, '이나영', '여'), (5, '오은정', '여'),
(5, '강현진', '남'), (5, '최지환', '남'), (5, '한승현', '남'), (5, '권준호', '남'), (5, '정혜미', '여'),
-- 2학년 2반 (Class ID 6)
(6, '이준혁', '남'), (6, '박지은', '여'), (6, '김소정', '여'), (6, '정우진', '남'), (6, '오미정', '여'),
(6, '최서영', '여'), (6, '한준석', '남'), (6, '권지현', '여'), (6, '강나연', '여'), (6, '정민서', '여'),
-- 2학년 3반 (Class ID 7)
(7, '박현준', '남'), (7, '이지은', '여'), (7, '김준서', '남'), (7, '정혜진', '여'), (7, '오준영', '남'),
(7, '최은지', '여'), (7, '한민준', '남'), (7, '권혜선', '여'), (7, '강서진', '남'), (7, '정준호', '남'),
-- 3학년 1반 (Class ID 8)
(8, '이현준', '남'), (8, '박서영', '여'), (8, '김준호', '남'), (8, '정지은', '여'), (8, '오은준', '남'),
(8, '최민지', '여'), (8, '한준영', '남'), (8, '권소정', '여'), (8, '강준호', '남'), (8, '정나연', '여'),
-- 3학년 2반 (Class ID 9)
(9, '박준혁', '남'), (9, '이예은', '여'), (9, '김지호', '남'), (9, '정준서', '남'), (9, '오서진', '남'),
(9, '최준호', '남'), (9, '한지은', '여'), (9, '권민준', '남'), (9, '강혜진', '여'), (9, '정우진', '남'),
-- 3학년 3반 (Class ID 10)
(10, '이준호', '남'), (10, '박은진', '여'), (10, '김준서', '남'), (10, '정나영', '여'), (10, '오지현', '여'),
(10, '최수진', '여'), (10, '한준영', '남'), (10, '권준호', '남'), (10, '강은지', '여'), (10, '정혜은', '여');

-- 6. Insert Weekly Records
-- Assuming current week is '2026년 02월 2주차'
-- 1-1-1 이준호 (ID 1)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(1, '2026년 02월 2주차', true, '컨디션 좋음', '이번 주 시험 잘 보게 해주세요\n가족 건강'),
(1, '2026년 02월 1주차', true, '', '학업 스트레스 해소');

-- 1-1-2 김하늘 (ID 2)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(2, '2026년 02월 2주차', true, '', '친구 관계 원만하게');

-- 1-1-3 박미현 (ID 3)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(3, '2026년 02월 2주차', false, '감기 몸살', '빨리 낫게 해주세요');

-- 1-1-4 정성은 (ID 4)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(4, '2026년 02월 2주차', true, '', '');

-- 2-1-1 박준영 (ID 47)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(47, '2026년 02월 2주차', true, '지각함', '진로 고민 해결');

-- 3-1-1 이현준 (ID 77)
INSERT INTO weekly_records (student_id, week_id, attendance, notes, prayer_requests) VALUES
(77, '2026년 02월 2주차', false, '가족 여행', '');

-- More random attendance data
INSERT INTO weekly_records (student_id, week_id, attendance) VALUES
(5, '2026년 02월 2주차', true),
(6, '2026년 02월 2주차', true),
(7, '2026년 02월 2주차', false),
(8, '2026년 02월 2주차', true),
(9, '2026년 02월 2주차', true),
(10, '2026년 02월 2주차', true),
(11, '2026년 02월 2주차', false),
(12, '2026년 02월 2주차', true);

-- 7. Insert Teacher Weekly Records (Sample)
INSERT INTO teacher_weekly_records (teacher_id, week_id, attendance, notes, prayer_requests) VALUES
(1, '2026년 02월 2주차', true, '교사 회의 참석', '반 아이들 건강'),
(2, '2026년 02월 2주차', true, '', '가족 평안');


-- ============================================================
-- PRAYER REQUEST BACKUP (지난 해 기도제목 백업)
--
-- 주의: 운영 DB에서는 schema.sql 전체를 실행하지 말 것 (상단의 DROP TABLE로 데이터가 삭제됨).
--       이 구역만 복사해서 Supabase SQL Editor에서 실행한다. 여러 번 실행해도 안전하다.
-- ============================================================

-- 원본 학생/교사가 삭제되어도 백업이 남도록 FK 없이 이름/성별을 복사해 둔다.
CREATE TABLE IF NOT EXISTS prayer_request_backups (
    id BIGSERIAL PRIMARY KEY,
    backup_year INTEGER NOT NULL,
    week_id VARCHAR(50) NOT NULL, -- 주일 주차 정보: 'YYYY년 MM월 N주차'
    input_date TIMESTAMP WITH TIME ZONE, -- 입력 날짜 (원본 created_at)
    name VARCHAR(100) NOT NULL,
    gender VARCHAR(10),
    grade_name VARCHAR(100), -- 학년
    class_name VARCHAR(100), -- 반
    homeroom_teacher_names TEXT, -- 담임 이름, 공동 담임은 ', '로 연결
    attendance BOOLEAN, -- 해당 주차 출결 여부
    prayer_requests TEXT NOT NULL,
    notes TEXT, -- 특이사항
    source_type VARCHAR(10) NOT NULL CHECK (source_type IN ('student', 'teacher')),
    source_id INTEGER NOT NULL, -- 중복 백업 방지용 (동명이인 구분)
    backed_up_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(source_type, source_id, week_id)
);

-- 반/담임/출결/특이사항 컬럼 없이 이미 만든 테이블에도 적용되도록 추가
ALTER TABLE prayer_request_backups
    ADD COLUMN IF NOT EXISTS grade_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS class_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS homeroom_teacher_names TEXT,
    ADD COLUMN IF NOT EXISTS attendance BOOLEAN,
    ADD COLUMN IF NOT EXISTS notes TEXT;

-- 앱에서는 조회만 가능 (추가/수정/삭제 정책 없음)
ALTER TABLE prayer_request_backups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access on prayer_request_backups" ON prayer_request_backups;
CREATE POLICY "Allow public read access on prayer_request_backups" ON prayer_request_backups FOR SELECT USING (true);
GRANT SELECT ON prayer_request_backups TO anon, authenticated;

-- 2026년 데이터 백업 (학생만, 기도제목이 있는 기록만).
-- 다시 실행하면 기도제목/출결/특이사항은 최신 값으로 갱신하고, 반/담임은 처음 백업한 값을 유지한다.
-- 기존 데이터 삭제와 새 학년 편성 전에 마지막으로 한 번 더 실행한다.
-- 반/담임은 해당 주차 시점이 아니라 이 쿼리를 실행하는 시점의 편성 기준이다.
INSERT INTO prayer_request_backups AS b
    (backup_year, week_id, input_date, name, gender, grade_name, class_name, homeroom_teacher_names,
     attendance, prayer_requests, notes, source_type, source_id)
SELECT 2026, r.week_id, r.created_at, s.name, s.gender, g.name, c.name,
    (SELECT STRING_AGG(t.name, ', ' ORDER BY t.name)
     FROM class_teachers ct
     JOIN teachers t ON t.id = ct.teacher_id
     WHERE ct.class_id = s.class_id),
    r.attendance, r.prayer_requests, NULLIF(BTRIM(r.notes, E' \t\r\n'), ''), 'student', s.id
FROM weekly_records r
JOIN students s ON s.id = r.student_id
LEFT JOIN classes c ON c.id = s.class_id
LEFT JOIN grades g ON g.id = c.grade_id
WHERE r.week_id LIKE '2026년%'
  AND BTRIM(r.prayer_requests, E' \t\r\n') <> ''
ON CONFLICT (source_type, source_id, week_id) DO UPDATE SET
    grade_name = COALESCE(b.grade_name, EXCLUDED.grade_name),
    class_name = COALESCE(b.class_name, EXCLUDED.class_name),
    homeroom_teacher_names = COALESCE(b.homeroom_teacher_names, EXCLUDED.homeroom_teacher_names),
    prayer_requests = EXCLUDED.prayer_requests,
    attendance = EXCLUDED.attendance,
    notes = EXCLUDED.notes
-- DB를 초기화해 같은 id가 다른 학생에게 다시 쓰인 경우, 이전 학생의 백업을 덮어쓰지 않는다.
WHERE b.name = EXCLUDED.name;

-- 백업 결과 확인: 학년, 반, 학생 이름 순으로 조회 (SQL Editor는 마지막 쿼리의 결과를 보여준다)
SELECT
    week_id AS "주차",
    grade_name AS "학년",
    class_name AS "반",
    name AS "학생 이름",
    gender AS "성별",
    homeroom_teacher_names AS "담임",
    attendance AS "출결",
    prayer_requests AS "기도제목",
    notes AS "특이사항",
    input_date AS "입력 날짜"
FROM prayer_request_backups
WHERE backup_year = 2026 AND source_type = 'student'
ORDER BY week_id, grade_name, class_name, name;
