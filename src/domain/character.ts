export type CharacterKind = 'drop' | 'bread' | 'mochi' | 'bean' | 'star' | 'tteok';

export type CharacterInfo = {
  name: string;
  /** 몸 색 · 체크 · 막대 · 달력 고리 */
  color: string;
  /** 카드 아이콘 칸 · 칩 바탕 */
  tint: string;
  /** 흰 바탕 위 글자(퍼센트 등) */
  text: string;
};

/** Figma 몽글이 보드(400:1326) 색 */
export const CHARACTERS: Record<CharacterKind, CharacterInfo> = {
  drop: { name: '물방울', color: '#4F86F0', tint: '#E8F0FE', text: '#2F6AD9' },
  bread: { name: '식빵', color: '#2EC27E', tint: '#E3F7EC', text: '#1E8F5B' },
  mochi: { name: '찹쌀', color: '#F5CC3D', tint: '#FDF6DA', text: '#9A7412' },
  bean: { name: '콩', color: '#6FD3DA', tint: '#E4F7F8', text: '#2A8F96' },
  star: { name: '별', color: '#FF8A66', tint: '#FFEDE6', text: '#C4512F' },
  tteok: { name: '떡', color: '#A7B9C9', tint: '#EEF2F5', text: '#5B6B7A' },
};

/** 목표 고치기 시트의 순서 */
export const CHARACTER_ORDER: CharacterKind[] = ['bread', 'bean', 'mochi', 'star', 'drop', 'tteok'];

/** 새 목표의 기본 캐릭터: 아직 안 쓴 것 중 첫째 */
export function pickCharacter(used: CharacterKind[]): CharacterKind {
  return CHARACTER_ORDER.find((k) => !used.includes(k)) ?? CHARACTER_ORDER[used.length % CHARACTER_ORDER.length];
}
