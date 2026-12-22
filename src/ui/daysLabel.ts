export const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

export function daysLabel(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  const s = sorted.join(',');
  if (s === '0,1,2,3,4,5,6') return '매일';
  if (s === '1,2,3,4,5') return '월–금만';
  if (s === '0,6') return '주말만';
  return sorted.map((d) => DAY_NAMES[d]).join(' · ');
}

/** 매일 도는 목표는 "· 매일"을 뺀다 */
export const metaText = (streak: number, days: number[], hasLink: boolean) => {
  const label = daysLabel(days);
  return `${streak}일 연속 완료${label === '매일' ? '' : ` · ${label}`}${hasLink ? ' · 링크 1개' : ''}`;
};
