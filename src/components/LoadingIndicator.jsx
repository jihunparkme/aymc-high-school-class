import '../styles/LoadingIndicator.css'

// 화면 일부(주차/반 데이터 등)가 비동기로 조회되는 동안 표시하는 공용 로딩 UI.
// 전체 화면 로딩(App.jsx의 초기 로드)과 달리, 이미 그려진 헤더/필터 등은
// 유지한 채 데이터 영역에만 인라인으로 표시한다.
export default function LoadingIndicator({ message = '데이터를 불러오는 중...' }) {
  return (
    <div className="loading-indicator">
      <span className="loading-spinner" />
      <span className="loading-text">{message}</span>
    </div>
  )
}
