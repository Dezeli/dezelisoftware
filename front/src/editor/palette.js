// front/src/editor/palette.js
// 글자 색은 어두운 배경에서 잘 보이는 테마 색만 쓴다. 저장은 data-color 이름으로 해서 색 값이 바뀌어도 글은 그대로다.
export const TEXT_COLORS = [
    { value: 'green', label: '초록', hex: '#34d399' },
    { value: 'cyan', label: '청록', hex: '#22d3ee' },
    { value: 'yellow', label: '노랑', hex: '#fcd34d' },
    { value: 'red', label: '빨강', hex: '#f87171' },
    { value: 'gray', label: '회색', hex: '#a1a1aa' },
]

export const TEXT_COLOR_VALUES = TEXT_COLORS.map(c => c.value)
export const ALIGN_VALUES = ['left', 'center', 'right']
