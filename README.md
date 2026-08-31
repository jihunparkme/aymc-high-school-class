# 고등부 학생 관리 시스템 (AYMC High School Class Management)

교회 고등부 분반 담임선생님들이 학생/교사의 출결, 기도제목, 특이사항을 효율적으로 관리할 수 있도록 돕는 웹 애플리케이션입니다. 별도 라우터 없이 React state(`appState`)와 `window.history`로 화면 전환을 구현한 Vite 기반 SPA입니다.

### **학생/교사 관리 (선생님용)**

<img width="640" height="1384" alt="Image" src="https://github.com/user-attachments/assets/6bd502a4-2af0-4bf7-b12a-45800f8302c2" />

### **관리자 모드**

<img width="640" height="1384" alt="Image" src="https://github.com/user-attachments/assets/2c58355b-6ac2-4aad-b42a-2c1fc6195265" />

## 🚀 주요 기능

### 1. 학생 관리 (선생님용)
*   **학년/반 선택**: 직관적인 카드형 UI로 담당 학년과 반을 선택할 수 있습니다.
*   **주간별 관리**: 주차별(`week_id`)로 학생 데이터를 관리하며, 이전/다음 주차로 쉽게 이동할 수 있습니다.
*   **출석 체크**: 버튼 클릭 한 번으로 간편하게 출석/결석을 체크할 수 있습니다.
*   **기도제목 & 특이사항**: 학생별로 기도제목과 특이사항을 기록하고 관리할 수 있습니다.
*   **필터링**: 전체/출석/결석 학생을 필터링하여 볼 수 있습니다.

### 2. 교사 관리
*   **교사 목록**: 전체 교사 목록을 조회하고 관리할 수 있습니다.
*   **교사 출결**: 교사들의 주간 출결, 기도제목, 특이사항을 기록하고 관리할 수 있습니다.

### 3. 관리자 모드
*   **비밀번호 보호**: 관리자 모드 진입 시 비밀번호 확인 모달을 거칩니다.
*   **출결 관리**: 학년별, 반별, 교사별 주간 출결 현황을 한눈에 파악할 수 있습니다.
*   **주간 목록 조회**: 주차별 전체 출결/기록 목록을 리스트 형태로 확인할 수 있습니다.
*   **기도제목/특이사항 조회**: 전체 학생 및 교사의 기도제목과 특이사항을 모아서 보고 검색할 수 있습니다.
*   **반 관리**: 학년별 반을 추가, 수정, 삭제하고 담임 교사를 배정할 수 있습니다.
*   **교사 관리**: 교사를 추가, 수정, 삭제하고 담당 반/팀을 확인할 수 있습니다.
*   **학생 관리**: 반별 학생을 추가, 수정, 삭제할 수 있으며 성별 정보를 포함합니다.
*   **데이터 관리**:
    *   연간/월별 출결 현황을 그래프와 표로 시각화하여 제공합니다.
    *   현재 데이터를 JSON 파일로 백업하거나 복원할 수 있습니다.

## 🛠 기술 스택

*   **Frontend**: React 19, Vite 7
*   **Backend (Database)**: Supabase (`@supabase/supabase-js`, PostgreSQL) + RLS(Row Level Security) 정책 적용
*   **보조 서버**: Express + cors (프론트엔드 빌드와 별개 스크립트)
*   **Styling**: Plain CSS (컴포넌트별 CSS 파일, Apple Human Interface Guidelines 스타일 적용)
*   **Linting**: ESLint 9 (Flat Config)
*   **Deployment**: Vercel (권장)

## 📂 프로젝트 구조

```
src/
├── components/              # UI 컴포넌트
│   ├── AdminPanel.jsx           # 관리자 패널 메인
│   ├── AdminPasswordModal.jsx   # 관리자 모드 비밀번호 확인 모달
│   ├── AttendanceManagement.jsx # 출결 현황 조회 (학생/교사)
│   ├── ClassManagement.jsx      # 반 관리
│   ├── ClassSelector.jsx        # 반 선택 화면
│   ├── DataManagement.jsx       # 데이터 통계 및 백업/복원
│   ├── GradeSelector.jsx        # 학년 선택 (메인) 화면
│   ├── InputModal.jsx           # 입력 모달
│   ├── NotesView.jsx            # 특이사항 조회
│   ├── PrayerView.jsx           # 기도제목 조회
│   ├── ScrollToTopButton.jsx    # 맨 위로 이동 버튼
│   ├── StudentCard.jsx          # 학생 카드
│   ├── StudentList.jsx          # 학생 목록 화면
│   ├── StudentManagement.jsx    # 학생 관리
│   ├── TeacherList.jsx          # 교사 목록 화면
│   ├── TeacherManagement.jsx    # 교사 관리
│   └── WeeklyListView.jsx       # 주간 목록 조회 화면
├── hooks/
│   └── useWeekNavigation.js     # 주차 이동(이전/다음) 커스텀 훅
├── styles/                  # 컴포넌트별 CSS 스타일
├── utils/                   # 유틸리티 함수
│   ├── dataManager.js           # 데이터 처리 및 Supabase 연동 로직
│   ├── optimisticUpdate.js      # 낙관적 UI 업데이트 헬퍼
│   └── supabaseClient.js        # Supabase 클라이언트 설정
├── App.jsx                  # 메인 앱 컴포넌트 (상태 기반 화면 전환)
└── main.jsx                 # 진입점

data/                        # 초기 데이터 백업(JSON) 및 운영용 스키마
schema.sql                   # Supabase 테이블 정의 (grades, teachers, classes,
                              # class_teachers, students, weekly_records,
                              # teacher_weekly_records, teams, teacher_teams)
```

## 🏁 설치 및 실행 방법

### 0. 필수 요구사항

*   Node.js `v20.19.0+` 또는 `v22.12.0+`
*   npm `10.8.2+`

### 1. 저장소 클론 및 의존성 설치

```bash
git clone [repository-url]
cd aymc-high-school-class
npm install
```

### 2. Supabase 설정

1.  [Supabase](https://supabase.com/) 프로젝트를 생성합니다.
2.  SQL 에디터에서 `schema.sql` 파일의 내용을 실행하여 테이블을 생성합니다.
3.  프로젝트 루트에 `.env`(로컬) / `.env.development` / `.env.production` 파일을 생성하고 아래 내용을 입력합니다.

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173`으로 접속하여 확인합니다.

### 4. 그 외 명령어

```bash
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 미리보기
npm run lint      # ESLint 검사
```

## 🎨 디자인 컨셉

*   **Minimalism & Clean**: 불필요한 장식을 배제하고 컨텐츠에 집중할 수 있는 깔끔한 디자인.
*   **Apple Style**: San Francisco 폰트, 부드러운 둥근 모서리, 은은한 그림자, 블러 효과 등을 사용하여 세련된 사용자 경험 제공.
*   **Responsive**: 모바일과 데스크탑 환경 모두에서 최적화된 레이아웃.

## 📝 라이선스

This project is licensed under the MIT License.
