import { useState, useEffect } from 'react'
import useWeekNavigation from '../hooks/useWeekNavigation'
import { loadWeekData } from '../utils/dataManager'
import LoadingIndicator from './LoadingIndicator'
import '../styles/PrayerView.css'

const formatCreatedAt = (isoString) => {
  if (!isoString) return null
  const d = new Date(isoString)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`
}

/**
 * Shared component for PrayerView and NotesView.
 * Props:
 *   - data: app data (grades/classes/students/teachers structure)
 *   - title: header title string
 *   - emptyMessage: message when no items
 *   - countLabel: label prefix for item count
 *   - itemClassName: CSS class for each item row
 *   - extractItems: (weekData) => Array<string> — extracts content items from a week record
 */
export default function WeeklyListView({
  data,
  title, emptyMessage, countLabel, itemClassName,
  showCount = true,
  extractItems
}) {
  const { weekId, weekDateRange, goToPrevWeek, goToNextWeek, goToThisWeek } = useWeekNavigation()

  const [dailyData, setDailyData] = useState({})
  const [teacherDailyData, setTeacherDailyData] = useState({})
  // 현재 dailyData/teacherDailyData가 어느 주차에 대한 응답인지 추적한다.
  // 주차 이동 직후 fetch가 끝나기 전에는 이 값이 화면에 보여줄 주차와
  // 달라지므로, 옛 주차 데이터를 새 라벨 아래 잘못 표시하지 않고 로딩
  // 중(빈 상태)으로 취급한다.
  const [loadedWeekId, setLoadedWeekId] = useState(null)

  useEffect(() => {
    let cancelled = false
    loadWeekData(weekId).then(({ dailyData: weekDaily, teacherDailyData: weekTeacherDaily }) => {
      if (cancelled) return
      setDailyData(weekDaily)
      setTeacherDailyData(weekTeacherDaily)
      setLoadedWeekId(weekId)
    })
    return () => { cancelled = true }
  }, [weekId])

  // 아직 이 주차에 대한 fetch가 끝나지 않았다면(주차 이동 직후) 옛 데이터를
  // 재사용하지 않고 빈 상태로 렌더링한다.
  const isWeekDataLoading = loadedWeekId !== weekId
  const displayDailyData = isWeekDataLoading ? {} : dailyData
  const displayTeacherDailyData = isWeekDataLoading ? {} : teacherDailyData

  const [searchTerm, setSearchTerm] = useState('')

  const allItems = []

  // 학생 데이터 수집
  data.grades.forEach(grade => {
    grade.classes.forEach(classItem => {
      classItem.students.forEach(student => {
        const weekData = displayDailyData[student.studentId]?.[weekId]
        if (!weekData) return
        const items = extractItems(weekData)
        items.forEach(content => {
          allItems.push({
            type: 'student',
            gradeName: grade.gradeName,
            className: classItem.className,
            studentName: student.name,
            gender: student.gender,
            content,
            attendance: weekData.attendance || false,
            createdAt: weekData.createdAt || null
          })
        })
      })
    })
  })

  // 교사 데이터 수집
  if (data.teachers && displayTeacherDailyData) {
    data.teachers.forEach(teacher => {
      const weekData = displayTeacherDailyData[teacher.id]?.[weekId]
      if (!weekData) return
      const items = extractItems(weekData)
      items.forEach(content => {
        allItems.push({
          type: 'teacher',
          gradeName: '교사',
          className: '전체',
          studentName: teacher.name,
          gender: teacher.gender,
          content,
          attendance: weekData.attendance || false,
          createdAt: weekData.createdAt || null
        })
      })
    })
  }

  // 정렬: 교사 먼저, 그 다음 학년순, 반순, 이름순
  allItems.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'teacher' ? -1 : 1
    }
    if (a.gradeName !== b.gradeName) return a.gradeName.localeCompare(b.gradeName)
    if (a.className !== b.className) return a.className.localeCompare(b.className)
    return a.studentName.localeCompare(b.studentName)
  })

  const filteredItems = allItems.filter(item => 
    item.studentName.includes(searchTerm) || 
    item.className.includes(searchTerm) ||
    item.gradeName.includes(searchTerm) ||
    item.content.includes(searchTerm)
  )

  return (
    <div className="prayer-view">
      <div className="prayer-header-section">
        <h2>{title}</h2>
        <div className="week-info">
          {weekId}
          <span className="week-date-range">{weekDateRange}</span>
        </div>
      </div>

      <div className="date-navigation">
        <button onClick={goToPrevWeek}>← 이전주</button>
        <button className="today-btn" onClick={goToThisWeek}>오늘</button>
        <button onClick={goToNextWeek}>다음주 →</button>
      </div>

      <div className="search-section">
        <input 
          type="text" 
          placeholder="검색 (이름, 반, 내용)" 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      {showCount && <h3>{countLabel} ({filteredItems.length}개)</h3>}
      
      {isWeekDataLoading ? (
        <LoadingIndicator />
      ) : filteredItems.length === 0 ? (
        <p className="empty-message">
          {searchTerm ? '검색 결과가 없습니다.' : emptyMessage}
        </p>
      ) : (
        <div className="prayers-list">
          {filteredItems.map((item, idx) => (
            <div key={idx} className={`${itemClassName} ${item.type === 'teacher' ? 'teacher-item' : ''}`}>
              <div className="prayer-header-info">
                <div>
                  <span className={`grade-class ${item.type === 'teacher' ? 'teacher-badge' : ''}`}>
                    {item.gradeName} {item.type === 'student' ? item.className : ''}
                  </span>
                  <span className="student-name">{item.studentName}</span>
                  <span className="gender-emoji">
                    {item.gender === '남' ? '🙋🏼‍♂️' : '🙋🏻‍♀️'}
                  </span>
                </div>
                <span className="attendance-emoji">{item.attendance ? '✅' : '❌'}</span>
              </div>
              <p className="prayer-text">{item.content}</p>
              {formatCreatedAt(item.createdAt) && (
                <span className="created-at">{formatCreatedAt(item.createdAt)}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}