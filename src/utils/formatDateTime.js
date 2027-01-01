// ISO 문자열을 'YYYY-MM-DD HH:mm'(현지 시각)으로 변환한다. 값이 없으면 null.
export const formatDateTime = (isoString) => {
  if (!isoString) return null
  const d = new Date(isoString)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`
}
