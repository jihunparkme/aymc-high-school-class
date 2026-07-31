import { useState, useEffect, useRef } from 'react'
import '../styles/StudentList.css'
import '../styles/ClassManagement.css' // Reusing styles for filter chips
import StudentCard from './StudentCard'
import InputModal from './InputModal'
import LoadingIndicator from './LoadingIndicator'
import useWeekNavigation from '../hooks/useWeekNavigation'
import { applyOptimisticUpdate } from '../utils/optimisticUpdate'
import { updateTeacherAttendance, updateTeacherNotes, addTeacherPrayerRequest, loadTeachersWeekData } from '../utils/dataManager'
import { addPendingWrite, removePendingWrite } from '../utils/pendingWrites'

export default function TeacherList({ 
  data, 
  onBack,
  onHome
}) {
  const { weekId, weekDateRange, goToPrevWeek, goToNextWeek, goToThisWeek } = useWeekNavigation()

  const [selectedTeacher, setSelectedTeacher] = useState(null)
  const [modalType, setModalType] = useState(null)
  const [filterType, setFilterType] = useState('all') // 'all' | 'attendance' | 'absent'
  const [assignmentFilter, setAssignmentFilter] = useState({ type: 'all', id: null }) // { type: 'grade' | 'team' | 'unassigned' | 'all', id: gradeId | teamId }
  const [searchTerm, setSearchTerm] = useState('')
  const [teacherDailyData, setTeacherDailyData] = useState({})
  // 현재 teacherDailyData가 어느 주차에 대한 응답인지 추적한다. 주차 이동
  // 직후 fetch가 끝나기 전에는 이 값이 화면에 보여줄 주차와 달라지므로,
  // 옛 주차 데이터를 새 라벨 아래 잘못 표시하지 않고 로딩 중(빈 상태)으로
  // 취급한다.
  const [loadedWeekId, setLoadedWeekId] = useState(null)
  // 서버에 저장 중인 교사 id를 추적해, 화면 진입/주차 이동 시마다 다시
  // 조회하는 백그라운드 fetch가 사용자가 방금 낙관적으로 반영한 값을
  // 아직 반영되지 않은 옛 값으로 덮어쓰지 않도록 한다. 같은 교사에 대해
  // 출결 토글과 기도제목/특이사항 저장이 동시에 진행 중일 수 있으므로
  // 참조 카운트(Map)로 추적한다.
  const pendingWritesRef = useRef(new Map())

  useEffect(() => {
    let cancelled = false
    loadTeachersWeekData(weekId).then(result => {
      if (cancelled) return
      setTeacherDailyData(prev => {
        const merged = { ...result }
        pendingWritesRef.current.forEach((_count, id) => {
          if (prev[id]) merged[id] = prev[id]
        })
        return merged
      })
      setLoadedWeekId(weekId)
    })
    return () => { cancelled = true }
  }, [weekId])

  // 아직 이 주차에 대한 fetch가 끝나지 않았다면(주차 이동 직후) 옛 데이터를
  // 재사용하지 않고 빈 상태로 렌더링한다.
  const isWeekDataLoading = loadedWeekId !== weekId
  const displayTeacherDailyData = isWeekDataLoading ? {} : teacherDailyData

  const teachers = data.teachers || []
  const teams = data.teams || []

  const handleAssignmentFilterClick = (type, id = null) => {
    if (assignmentFilter.type === type && assignmentFilter.id === id) {
      setAssignmentFilter({ type: 'all', id: null }) // Toggle off
    } else {
      setAssignmentFilter({ type, id })
    }
  }

  const filteredTeachers = teachers.filter(t => {
    // 0. Name search
    if (searchTerm && !t.name.includes(searchTerm)) return false

    // 1. Assignment Filter (Grade/Team/Unassigned)
    let assignmentMatch = true
    switch (assignmentFilter.type) {
      case 'all':
        assignmentMatch = true
        break
      
      case 'grade': {
        const grade = data.grades.find(g => g.gradeId === assignmentFilter.id)
        if (!grade) assignmentMatch = false
        else {
          assignmentMatch = grade.classes.some(cls => cls.teacherIds && cls.teacherIds.includes(t.id))
        }
        break
      }

      case 'team':
        if (assignmentFilter.id === 'all_teams') {
          assignmentMatch = t.teamIds && t.teamIds.length > 0
        } else {
          assignmentMatch = t.teamIds && t.teamIds.includes(assignmentFilter.id)
        }
        break

      case 'unassigned': {
        const isAssignedToClass = data.grades.some(grade => 
          grade.classes.some(cls => cls.teacherIds && cls.teacherIds.includes(t.id))
        )
        const isAssignedToTeam = t.teamIds && t.teamIds.length > 0
        assignmentMatch = !isAssignedToClass && !isAssignedToTeam
        break
      }

      default:
        assignmentMatch = true
    }
    if (!assignmentMatch) return false

    // 2. Attendance Filter
    if (filterType === 'all') return true
    const weekData = displayTeacherDailyData[t.id]?.[weekId]
    if (filterType === 'attendance') return weekData?.attendance === true
    if (filterType === 'absent') return weekData?.attendance !== true
    return true
  })

  const handleOpenModal = (teacher, type) => {
    setSelectedTeacher(teacher)
    setModalType(type)
  }

  const handleCloseModal = () => {
    setSelectedTeacher(null)
    setModalType(null)
  }

  const handleSave = async (content) => {
    if (!selectedTeacher) return
    
    const id = selectedTeacher.id
    const type = modalType
    handleCloseModal()

    addPendingWrite(pendingWritesRef, id)
    try {
      if (type === 'prayer') {
        setTeacherDailyData(prev => applyOptimisticUpdate(prev, id, weekId, w => { w.prayerRequests = content }))
        await addTeacherPrayerRequest(id, weekId, content)
      } else if (type === 'notes') {
        setTeacherDailyData(prev => applyOptimisticUpdate(prev, id, weekId, w => { w.notes = content }))
        await updateTeacherNotes(id, weekId, content)
      }
    } finally {
      removePendingWrite(pendingWritesRef, id)
    }
  }

  const handleToggleAttendance = async (teacherId) => {
    const current = displayTeacherDailyData[teacherId]?.[weekId]?.attendance || false
    const newAttendance = !current
    addPendingWrite(pendingWritesRef, teacherId)
    try {
      setTeacherDailyData(prev => applyOptimisticUpdate(prev, teacherId, weekId, w => { w.attendance = newAttendance }))
      await updateTeacherAttendance(teacherId, weekId, newAttendance)
    } finally {
      removePendingWrite(pendingWritesRef, teacherId)
    }
  }

  const getAssignmentText = (teacher) => {
    const assignments = [teacher.assignedClasses, teacher.assignedTeams].filter(Boolean).join(', ')
    return assignments || '없음'
  }

  return (
    <div className="student-list">
      <header className="header">
        <div className="header-top">
          <button className="back-button" onClick={onBack}>← 뒤로가기</button>
          <button className="home-button" onClick={onHome}>🏠 홈</button>
        </div>
        <div className="header-content">
          <div className="breadcrumb">
            <button onClick={onHome}>홈</button>
            <span>&gt;</span>
            <span>교사 관리</span>
          </div>
          <div className="class-title-section">
            <h1>교사 목록</h1>
            <p className="teacher-info">전체 교사 ({teachers.length}명)</p>
          </div>
        </div>
      </header>

      <div className="date-selector-container">
        <div className="week-navigation">
          <button className="week-btn" onClick={goToPrevWeek}>← 이전 주</button>
          <span className="week-range">
            {weekId}
            <span className="week-date-range">{weekDateRange}</span>
          </span>
          <button className="week-btn" onClick={goToNextWeek}>다음 주 →</button>
        </div>
        
        <div className="today-action">
           <button className="today-btn" onClick={goToThisWeek}>이번 주차로 이동</button>
        </div>
      </div>

      <div className="search-section">
        <input
          type="text"
          placeholder="선생님 이름 검색"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Assignment Filter (Grade/Team) */}
      <div className="filter-container">
        <button
          onClick={() => handleAssignmentFilterClick('all')}
          className={`filter-chip ${assignmentFilter.type === 'all' ? 'active' : ''}`}
        >
          전체
        </button>
        {data?.grades?.map(grade => (
          <button
            key={grade.gradeId}
            onClick={() => handleAssignmentFilterClick('grade', grade.gradeId)}
            className={`filter-chip ${assignmentFilter.type === 'grade' && assignmentFilter.id === grade.gradeId ? 'active' : ''}`}
          >
            {grade.gradeName}
          </button>
        ))}
        <button
          onClick={() => handleAssignmentFilterClick('team', 'all_teams')}
          className={`filter-chip ${assignmentFilter.type === 'team' ? 'active' : ''}`}
        >
          기타
        </button>
        <button
          onClick={() => handleAssignmentFilterClick('unassigned')}
          className={`filter-chip ${assignmentFilter.type === 'unassigned' ? 'active' : ''}`}
        >
          미지정
        </button>
      </div>

      {assignmentFilter.type === 'team' && (
        <div className="filter-container sub-filter-container">
          {teams.map(team => (
            <button
              key={team.id}
              onClick={() => handleAssignmentFilterClick('team', team.id)}
              className={`filter-chip ${assignmentFilter.id === team.id ? 'active' : ''}`}
            >
              {team.name}
            </button>
          ))}
        </div>
      )}

      <div className="filter-buttons">
        <button
          className={`filter-btn ${filterType === 'all' ? 'active' : ''}`}
          onClick={() => setFilterType('all')}
        >
          전체 ({filteredTeachers.length}명)
        </button>
        <button
          className={`filter-btn ${filterType === 'attendance' ? 'active' : ''}`}
          onClick={() => setFilterType('attendance')}
        >
          출석 ({filteredTeachers.filter(t => {
            const weekData = displayTeacherDailyData[t.id]?.[weekId]
            return weekData?.attendance
          }).length}명)
        </button>
        <button
          className={`filter-btn ${filterType === 'absent' ? 'active' : ''}`}
          onClick={() => setFilterType('absent')}
        >
          부재 ({filteredTeachers.filter(t => {
            const weekData = displayTeacherDailyData[t.id]?.[weekId]
            return !weekData?.attendance
          }).length}명)
        </button>
      </div>

      <div className="students-container">
        {isWeekDataLoading ? (
          <LoadingIndicator />
        ) : (
          filteredTeachers.map(teacher => {
            const dayData = displayTeacherDailyData[teacher.id]?.[weekId] || {
              prayerRequests: '',
              notes: '',
              attendance: false
            }
            return (
              <StudentCard
                key={teacher.id}
                student={{ ...teacher, assignedText: getAssignmentText(teacher) }} // Pass assignment info
                dayData={dayData}
                onPrayerClick={() => handleOpenModal(teacher, 'prayer')}
                onNotesClick={() => handleOpenModal(teacher, 'notes')}
                onAttendanceClick={() => handleToggleAttendance(teacher.id)}
              />
            )
          })
        )}
      </div>

      {modalType && selectedTeacher && (
        <InputModal
          key={`${selectedTeacher.id}-${modalType}-${weekId}`}
          student={selectedTeacher}
          modalType={modalType}
          currentContent={selectedTeacher && modalType === 'prayer' 
            ? (displayTeacherDailyData[selectedTeacher.id]?.[weekId]?.prayerRequests || '')
            : (displayTeacherDailyData[selectedTeacher.id]?.[weekId]?.notes || '')}
          onClose={handleCloseModal}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
