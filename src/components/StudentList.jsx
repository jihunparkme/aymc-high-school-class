import { useState, useEffect, useRef } from 'react'
import '../styles/StudentList.css'
import StudentCard from './StudentCard'
import InputModal from './InputModal'
import LoadingIndicator from './LoadingIndicator'
import useWeekNavigation from '../hooks/useWeekNavigation'
import { applyOptimisticUpdate } from '../utils/optimisticUpdate'
import { updateAttendance, updateNotes, addPrayerRequest, loadStudentsWeekData } from '../utils/dataManager'
import { addPendingWrite, removePendingWrite } from '../utils/pendingWrites'

export default function StudentList({ 
  data,
  selectedGrade, 
  selectedClass, 
  onBack,
  onHome
}) {
  const { weekId, weekDateRange, goToPrevWeek, goToNextWeek, goToThisWeek } = useWeekNavigation()

  const [selectedStudent, setSelectedStudent] = useState(null)
  const [modalType, setModalType] = useState(null)
  const [filterType, setFilterType] = useState('all')


  const [dailyData, setDailyData] = useState({})
  // 현재 dailyData가 어느 반/주차 조합에 대한 응답인지 추적한다. 주차/반을
  // 이동한 직후 아직 fetch가 끝나지 않은 사이에는 이 값이 화면에 보여줄
  // 반/주차와 달라지므로, 옛 반/주차의 데이터를 새 라벨 아래 잘못 표시하지
  // 않고 로딩 중(빈 상태)으로 취급한다.
  const [loadedKey, setLoadedKey] = useState(null)
  // 서버에 저장 중(update/addPrayerRequest 등)인 학생 id를 추적한다. 이 화면에
  // 진입/주차 변경 시마다 다시 조회하는 백그라운드 fetch가, 사용자가 방금
  // 낙관적으로 반영한 값을 아직 서버에 반영되지 않은 옛 값으로 덮어쓰지
  // 않도록 저장 중인 학생의 로컬 값은 그대로 보존한다. 같은 학생에 대해
  // 출결 토글과 기도제목/특이사항 저장이 동시에 진행 중일 수 있으므로
  // 참조 카운트(Map)로 추적한다.
  const pendingWritesRef = useRef(new Map())

  const currentClass = data?.grades
    ?.find(g => g.gradeId === selectedGrade?.gradeId)
    ?.classes?.find(c => c.classId === selectedClass?.classId) || selectedClass

  const students = currentClass.students
  const viewKey = `${currentClass.classId}::${weekId}`

  useEffect(() => {
    let cancelled = false
    const studentIds = students.map(s => s.studentId)
    loadStudentsWeekData(studentIds, weekId).then(result => {
      if (cancelled) return
      setDailyData(prev => {
        const merged = { ...result }
        pendingWritesRef.current.forEach((_count, id) => {
          if (prev[id]) merged[id] = prev[id]
        })
        return merged
      })
      setLoadedKey(viewKey)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekId, currentClass.classId, students.length])

  // 아직 이 반/주차에 대한 fetch가 끝나지 않았다면(반/주차 이동 직후) 옛
  // 데이터를 재사용하지 않고 빈 상태로 렌더링한다.
  const isWeekDataLoading = loadedKey !== viewKey
  const displayDailyData = isWeekDataLoading ? {} : dailyData

  const filteredStudents = students.filter(s => {
    if (filterType === 'all') return true
    const weekData = displayDailyData[s.studentId]?.[weekId]
    if (filterType === 'attendance') return weekData?.attendance === true
    if (filterType === 'absent') return weekData?.attendance !== true
    return true
  })

  const handleOpenModal = (student, type) => {
    setSelectedStudent(student)
    setModalType(type)
  }

  const handleCloseModal = () => {
    setSelectedStudent(null)
    setModalType(null)
  }

  const handleSave = async (content) => {
    if (!selectedStudent) return
    
    const id = selectedStudent.studentId
    const type = modalType
    handleCloseModal()

    addPendingWrite(pendingWritesRef, id)
    try {
      if (type === 'prayer') {
        setDailyData(prev => applyOptimisticUpdate(prev, id, weekId, w => { w.prayerRequests = content }))
        await addPrayerRequest(id, weekId, content)
      } else if (type === 'notes') {
        setDailyData(prev => applyOptimisticUpdate(prev, id, weekId, w => { w.notes = content }))
        await updateNotes(id, weekId, content)
      }
    } finally {
      removePendingWrite(pendingWritesRef, id)
    }
  }

  const handleToggleAttendance = async (studentId) => {
    const current = displayDailyData[studentId]?.[weekId]?.attendance || false
    const newAttendance = !current
    addPendingWrite(pendingWritesRef, studentId)
    try {
      setDailyData(prev => applyOptimisticUpdate(prev, studentId, weekId, w => { w.attendance = newAttendance }))
      await updateAttendance(studentId, weekId, newAttendance)
    } finally {
      removePendingWrite(pendingWritesRef, studentId)
    }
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
            <button onClick={onBack}>{selectedGrade.gradeName}</button>
          </div>
          <div className="class-title-section">
            <h1>{currentClass.className}</h1>
            <p className="teacher-info">{currentClass.teacherName}</p>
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

      <div className="filter-buttons">
        <button
          className={`filter-btn ${filterType === 'all' ? 'active' : ''}`}
          onClick={() => setFilterType('all')}
        >
          전체 ({students.length}명)
        </button>
        <button
          className={`filter-btn ${filterType === 'attendance' ? 'active' : ''}`}
          onClick={() => setFilterType('attendance')}
        >
          출석 ({students.filter(s => {
            const weekData = displayDailyData[s.studentId]?.[weekId]
            return weekData?.attendance
          }).length}명)
        </button>
        <button
          className={`filter-btn ${filterType === 'absent' ? 'active' : ''}`}
          onClick={() => setFilterType('absent')}
        >
          부재 ({students.filter(s => {
            const weekData = displayDailyData[s.studentId]?.[weekId]
            return !weekData?.attendance
          }).length}명)
        </button>
      </div>

      <div className="students-container">
        {isWeekDataLoading ? (
          <LoadingIndicator />
        ) : (
          filteredStudents.map(student => {
            const dayData = displayDailyData[student.studentId]?.[weekId] || {
              prayerRequests: '',
              notes: '',
              attendance: false
            }
            return (
              <StudentCard
                key={student.studentId}
                student={student}
                dayData={dayData}
                onPrayerClick={() => handleOpenModal(student, 'prayer')}
                onNotesClick={() => handleOpenModal(student, 'notes')}
                onAttendanceClick={() => handleToggleAttendance(student.studentId)}
              />
            )
          })
        )}
      </div>

      {modalType && selectedStudent && (
        <InputModal
          key={`${selectedStudent.studentId}-${modalType}-${weekId}`}
          student={selectedStudent}
          modalType={modalType}
          currentContent={selectedStudent && modalType === 'prayer' 
            ? (displayDailyData[selectedStudent.studentId]?.[weekId]?.prayerRequests || '')
            : (displayDailyData[selectedStudent.studentId]?.[weekId]?.notes || '')}
          onClose={handleCloseModal}
          onSave={handleSave}
        />
      )}
    </div>
  )
}
