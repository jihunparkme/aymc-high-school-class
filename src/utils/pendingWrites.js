// 동시에 여러 저장 요청(출결 토글, 기도제목/특이사항 저장 등)이 같은
// id(학생/교사)에 대해 겹칠 수 있으므로, 단순 Set이 아닌 참조 카운트(Map)로
// "몇 개의 저장이 아직 진행 중인지"를 추적한다. 카운트가 0이 될 때만 해당
// id를 더 이상 저장 중이 아닌 것으로 간주해, 한 저장이 끝났다고 해서 아직
// 끝나지 않은 다른 저장의 낙관적 업데이트가 백그라운드 조회 결과로
// 덮어써지는 것을 막는다.

// pendingRef: useRef(new Map()) — id -> in-flight write count
export function addPendingWrite(pendingRef, id) {
  const count = pendingRef.current.get(id) || 0
  pendingRef.current.set(id, count + 1)
}

export function removePendingWrite(pendingRef, id) {
  const count = pendingRef.current.get(id) || 0
  if (count <= 1) {
    pendingRef.current.delete(id)
  } else {
    pendingRef.current.set(id, count - 1)
  }
}

export function hasPendingWrite(pendingRef, id) {
  return pendingRef.current.has(id)
}
