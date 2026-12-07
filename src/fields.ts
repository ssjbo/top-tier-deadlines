import { html } from './helpers'
const clusters: Record<string, string[]> = {
  amber: ['AI·기계학습', '로보틱스'],
  blue: ['컴퓨터 비전·멀티미디어', '그래픽스·시각화', 'HCI·VR/AR'],
  rose: ['자연어처리·음성', '바이오인포매틱스'],
  teal: ['데이터베이스', '데이터마이닝·정보검색·웹'],
  slate: ['고성능·병렬·분산 컴퓨팅', '시스템·스토리지·클라우드', '네트워크·모바일·성능평가'],
  olive: ['소프트웨어 공학', '프로그래밍 언어·검증', '이론·알고리즘'],
  clay: ['보안·암호', '컴퓨터 구조·설계자동화', '실시간·임베디드'],
}
export const fieldColors = new Map(
  Object.entries(clusters).flatMap(([color, fields]) => fields.map((f) => [f, color] as const)),
)
export const fieldTag = (field: string) =>
  '<span class="field-name" data-field-color="' +
  (fieldColors.get(field) ?? 'slate') +
  '">' +
  html(field) +
  '</span>'
