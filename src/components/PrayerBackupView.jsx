import { useState, useEffect } from 'react'
import { loadPrayerBackupYears, searchPrayerBackups } from '../utils/dataManager'
import { formatDateTime } from '../utils/formatDateTime'
import LoadingIndicator from './LoadingIndicator'
import '../styles/PrayerView.css'
import '../styles/PrayerBackupView.css'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

// 'YYYY년 MM월 N주차' → { month, week }
const parseWeekId = (weekId) => {
  const [, month, week] = weekId.match(/(\d+)월 (\d+)주차/) ?? []
  return { month: Number(month), week: Number(week) }
}

const scrollToMonth = (id) => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
}

export default function PrayerBackupView() {
  const [years, setYears] = useState(undefined) // undefined: 불러오는 중, null: 실패
  const [yearsRequest, setYearsRequest] = useState(0) // 다시 시도할 때 증가
  const [chosenYear, setChosenYear] = useState(null)
  const year = chosenYear ?? years?.[0] // 고르기 전에는 가장 최근 백업 연도
  const [name, setName] = useState('')
  const [query, setQuery] = useState(null) // 검색 버튼을 누르기 전에는 null (조회하지 않음)
  // 어느 검색의 응답인지 함께 보관해, 새 검색 중에 이전 결과가 보이지 않게 한다.
  const [result, setResult] = useState({ query: null, items: [] })

  useEffect(() => {
    let cancelled = false
    loadPrayerBackupYears().then(list => {
      if (!cancelled) setYears(list)
    })
    return () => { cancelled = true }
  }, [yearsRequest])

  useEffect(() => {
    if (!query) return
    let cancelled = false
    searchPrayerBackups(query.year, query.name).then(items => {
      if (!cancelled) setResult({ query, items })
    })
    return () => { cancelled = true }
  }, [query])

  const [selectedStudentId, setSelectedStudentId] = useState(null) // 검색된 여러 학생 중 고른 학생

  const handleRetryYears = () => {
    setYears(undefined)
    setYearsRequest(count => count + 1)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setSelectedStudentId(null)
    setQuery({ year, name: trimmed })
  }

  const handleYearChange = (e) => {
    setChosenYear(Number(e.target.value))
    setQuery(null)
  }

  const renderResult = () => {
    if (!query) return <p className="empty-message">학생 이름을 입력한 후 검색해 주세요.</p>
    if (result.query !== query) return <LoadingIndicator />
    if (result.items === null) {
      return <p className="empty-message">조회하지 못했습니다. 다시 검색해 주세요.</p>
    }
    if (result.items.length === 0) {
      return (
        <p className="empty-message">
          {query.year}년 백업에 이름에 '{query.name}'이(가) 포함된 학생이 없습니다.
        </p>
      )
    }

    // 'YYYY년 MM월 N주차'는 문자열 정렬이 날짜순과 같다.
    const items = [...result.items].sort((a, b) => a.weekId.localeCompare(b.weekId))
    // 여러 학생의 기록이 섞이지 않도록 학생별로 묶고, 학생 정보는 묶음마다 한 번만 보여준다.
    const students = [...new Set(items.map(item => item.studentId))]
      .map(studentId => items.filter(item => item.studentId === studentId))

    // 여러 명(동명이인, 이름 일부 검색)이면 먼저 한 명을 고르게 한다.
    const hasMultiple = students.length > 1
    const records = hasMultiple
      ? students.find(list => list[0].studentId === selectedStudentId)
      : students[0]

    if (!records) {
      const choices = [...students].sort((a, b) =>
        a[0].name.localeCompare(b[0].name)
          || a[0].gradeName.localeCompare(b[0].gradeName)
          || a[0].className.localeCompare(b[0].className)
      )

      return (
        <>
          <p className="backup-choose" role="status">
            '{query.name}' 검색 결과 학생이 {students.length}명입니다. 확인할 학생을 선택해 주세요.
          </p>
          <ul className="backup-choices">
            {choices.map(list => {
              const { studentId, gradeName, className, gender, teacherNames, name: studentName } = list[0]

              return (
                <li key={studentId}>
                  <button type="button" className="backup-choice" onClick={() => setSelectedStudentId(studentId)}>
                    <strong>{studentName}</strong>
                    <span>{`${gradeName} ${className}`.trim() || '반 정보 없음'}</span>
                    <span>{gender}</span>
                    <span className="backup-count">{list.length}건</span>
                    {teacherNames && <span className="backup-homeroom">담임 {teacherNames}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )
    }

    const { studentId, gradeName, className, teacherNames, name: studentName, gender } = records[0]
    const months = MONTHS
      .map(month => ({ month, items: records.filter(item => parseWeekId(item.weekId).month === month) }))
    const monthId = (month) => `backup-${studentId}-${month}`

    return (
      <section className="backup-student">
        {hasMultiple && (
          <button type="button" className="backup-back" onClick={() => setSelectedStudentId(null)} autoFocus>
            ← 다른 학생 선택
          </button>
        )}
        <header className="backup-profile">
          <h3>{studentName}</h3>
          <span>{`${gradeName} ${className}`.trim()}</span>
          <span>{gender}</span>
          <span className="backup-count">기록 {records.length}건</span>
          {teacherNames && <p className="backup-homeroom">담임 {teacherNames}</p>}
        </header>

        <nav className="backup-months" aria-label={`${studentName} 월별 기록`}>
          {months.map(({ month, items: monthItems }) => (
            <button
              key={month}
              type="button"
              className="backup-month-cell"
              disabled={monthItems.length === 0}
              onClick={() => scrollToMonth(monthId(month))}
              aria-label={`${month}월 기록 ${monthItems.length}건`}
            >
              {month}
            </button>
          ))}
        </nav>
        <p className="backup-hint">색이 있는 달을 누르면 그 달로 이동합니다.</p>

        {months.filter(({ items: monthItems }) => monthItems.length > 0).map(({ month, items: monthItems }) => (
          <div key={month} id={monthId(month)} className="backup-month">
            <h4>{month}월</h4>
            <ol>
              {monthItems.map(item => (
                <li key={item.id} className="backup-entry">
                  <span className="backup-week-label">{parseWeekId(item.weekId).week}주</span>
                  <div>
                    <p className="backup-prayer">{item.prayerRequests}</p>
                    {item.notes && (
                      <p className="backup-notes"><strong>특이사항</strong> {item.notes}</p>
                    )}
                    {item.inputDate && (
                      <span className="backup-date">작성 {formatDateTime(item.inputDate)}</span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    )
  }

  const renderSearch = () => {
    if (years === undefined) return <LoadingIndicator />
    if (years === null) {
      return (
        <div className="empty-message" role="alert">
          <p>백업 연도를 불러오지 못했습니다.</p>
          <button type="button" className="backup-button" onClick={handleRetryYears}>다시 시도</button>
        </div>
      )
    }
    if (years.length === 0) return <p className="empty-message">백업된 기도제목이 없습니다.</p>

    return (
      <>
        <form className="backup-search" onSubmit={handleSearch}>
          <select
            className="backup-select"
            aria-label="연도 선택"
            value={year}
            onChange={handleYearChange}
          >
            {years.map(option => (
              <option key={option} value={option}>{option}년</option>
            ))}
          </select>
          <input
            type="search"
            placeholder="학생 이름"
            aria-label="학생 이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="search-input backup-input"
          />
          <button type="submit" className="backup-button" disabled={!name.trim()}>검색</button>
        </form>

        {renderResult()}
      </>
    )
  }

  return (
    <div className="prayer-view">
      <div className="prayer-header-section">
        <h2>지난 기도제목</h2>
      </div>

      {renderSearch()}
    </div>
  )
}
