export function formatDate(date: Date, style: 'long' | 'short' = 'long') {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (style === 'short') return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;
  return `${y}년 ${m}월 ${d}일`;
}
