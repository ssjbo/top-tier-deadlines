GATE: OPEN 3 (rounds used up)

[비공개 저장소](https://github.com/ssjbo/top-tier-deadlines)

## 디자인 게이트 판정

세 차례의 게이트에서 열린 항목 수는 27, 16, 3개였다. 라운드별 기록과 전체 검사에서 발견한 항목을 저장했다. [디자인 검사 원자료](design-findings.json)

### 적용한 면제

- `section-height` section#schedule "학회별 투고 일정 학회 검색분야전체 분야AI·기계학습HCI·VR/AR고성" — 194개 학회의 묶음을 펼치면 문서가 함께 길어져야 한다. 일정표를 고정 높이로 자르면 별도 스크롤이 필요하다.
- `section-height` footer#sources "마감 자료 출처 외부 자료가 갱신된 뒤 최대 한 시간마다 확인합니다. 예" — 출처는 펼친 일정 목록 바로 다음에 온다. 앞 목록 높이가 달라져 정수 화면 배수에서 시작하지 않는다.
- `one-section` div.closing__cta.close--word > div.section-head--split > div > h2 "마감 자료 출처" — 학회 목록 뒤에 출처가 이어져 목록 끝과 출처 제목을 한 화면에서 볼 수 있다. 목록의 연속 스크롤을 유지한다.
- `neighbour` #schedule section.section "학회별 투고 일정 학회 검색분야전체 분야AI·기계학습HCI" — 목록 끝에서 푸터가 일부 보인다. 사용자가 목록을 펼친 길이만큼 페이지가 늘어나기 때문이다.

### 열린 게이트 항목

1440px에서 티어 버튼의 왼쪽 정렬이 공통선에서 9px 벗어나고 지평선의 오른쪽 끝이 콘텐츠 영역보다 8px 짧았다. 390px에서 도구가 제목을 34자로 늘린 경우 세 줄이 되어 두 줄 기준을 넘었다. 실제 제목은 두 줄이다.

| 검사 | 화면 폭 | 위치와 측정 결과 |
| --- | --- | --- |
| `off-grid` | 1440 | div#filters > div.filter-buttons > button:nth-of-type(1) "T1" — left edge at 114px, 9px off a common edge of its section at 105px (7 elements, like summary); 1 more in this section off the grid too (button#stars at 413px) |
| `container-edges` | 1440 | div#ruler > div.ticks "마감 눈금. 방향키로 이동하고 엔터로 학회 행을 엽니다." — a box over half the container wide runs 80-1352px, not on the container's lines at 80-1360px (SR-6) |
| `hero-lines` | 390 | section.hero h1 — the check fills the h1 to 34 characters (this hero's maxChars in heroes.json), not the page's own: it takes 3 lines at 390, 2 at most |

### 전수 디자인 검사

| 검사 | 결과 |
| --- | --- |
| `copy-lint.mjs` | dist/index.html (112 words) 0 FAIL, 0 WARN |
| `consistency.mjs` | 1440, 1024, 820, 768, 390px에서 68 FAIL, 114 WARN. 실패 판정 규칙은 cut-text, loop-pause, heading-scale, off-grid, text-contrast, section-height, one-section, container-edges, row-lines이다. 개별 항목은 원자료에 있다. |
| `layout/check.mjs` | 실제 원고와 34자 스트레스 원고를 모두 점검했다. 1440px screen-height, 1440px neighbour, 1024px neighbour, 390px screen-height, 390px hero-lines. |
| `shoot.mjs` | 다섯 폭에서 실데이터 화면을 캡처했다. 제목의 한글 단어 줄바꿈, 작은 화면의 헤더 및 달력 겹침, 지평선의 가로 스크롤, 모션 일시정지 버튼을 점검했다. |
| `perf.mjs` | SUMMARY dist/index.html: 0 FAIL, 0 WARN -> PASS |
| 브라우저 숫자 폭 | 11:11:11, 00:00:00, 88:88:88 각각 86.625px. 초가 바뀌어도 숫자 폭이 같다. |

전수 검사에는 카운터 모션의 숨겨진 숫자가 잘린다는 판정과 일시정지 버튼 및 768px 라벨 대비 판정이 포함됐다. 별도 브라우저 검사에서 버튼은 하나였다. 클릭 후 달력 전환이 7.2초간 멈추고 재생도 동작했다. 768px 다음 마감의 실제 라벨과 패널 색은 각각 `#e4e4e4`와 `#232323`으로 대비는 12.36:1이었다. 자동 검사 판정은 원자료에 보존했다. [폭별 세부 검사 결과](design-findings.json)

아래 명령은 빌드 결과를 대상으로 실행했다. `$DESIGN_SKILL`은 design-taste-frontend 2.5.1 폴더다.

```sh
node "$DESIGN_SKILL/scripts/copy-lint.mjs" dist/index.html --kind software
node "$DESIGN_SKILL/scripts/consistency.mjs" dist/index.html --root dist --widths 1440,1024,820,768,390 --rhythm-widths 1440,820,768,390 --profile .taste-skill/chrome-check --page software --category "컴퓨터과학 학회 투고 마감 추적기" --primary "마감 일정 보기"
node "$DESIGN_SKILL/assets/layout/check.mjs" --url dist/index.html --root dist --sizes 1440x900,1024x768,820x1180,768x1024,390x844 --profile .taste-skill/chrome-layout --shots .scratch/layout
for size in 1440:900 1024:768 820:1180 768:1024 390:844; do
  width=${size%:*}; height=${size#*:}
  node "$DESIGN_SKILL/scripts/shoot.mjs" --url dist/index.html --root dist --w "$width" --h "$height" --wait 1800 --out "docs/screenshots/$width.png" --tiles .scratch/tiles --profile .taste-skill/chrome-shoot
done
node "$DESIGN_SKILL/scripts/perf.mjs" dist/index.html --root dist --profile .taste-skill/chrome-perf
node "$DESIGN_SKILL/scripts/gate.mjs" dist/index.html --root dist --profile .taste-skill/chrome-gate
```

# 비공개 학회 마감 추적기 검증

검증일은 2026년 12월 7일(한국 시간)이다. 개인용 웹사이트에 학회 194개의 주제, 원래 시간대와 한국 시각, 다음 투고 마감, 변경 이력을 담았다. 출처 데이터가 바뀌면 매시간 수집 작업이 이를 감지한다. 사용자가 열어 둔 페이지는 5분마다, 또는 탭으로 돌아왔을 때 갱신한다.

## 검증 1–6

| 번호 | 명령과 관찰 |
| --- | --- |
| 1. 원본 대조 | `npm run validate -- ../*.pdf`로 외부 원본 6쪽을 읽었다. 코드·약칭·정식명·티어·AI 표식이 모두 일치했다. S001–S194 중복·누락 0, 티어별 37/44/54/59, AI 45종이다. 분야별 명단을 별도로 대조한 결과 모든 학회가 18개 분야 중 하나에 속했다. |
| 2. 단위 테스트 | `npm test`에서 Vitest 22/22 통과. AoE 날짜의 다음 날 UTC 변환, 미국 서부 서머타임, 자료 우선순위, 중간 라운드 삽입, 변경·철회·예상과 남은 시간 표기 경계를 검사했다. |
| 3. 실제 수집·공식 대조 | `npm run collect`에서 CCF 176종, Hugging Face 39종, DS 35종이 연결됐다. 출처 간 학회는 겹친다. CHES와 NetSoft는 공식 현행표를 읽었다. 바로 다시 실행한 출력은 `Unchanged. No files written.`이다. 고정 시드 표본 12종 중 커뮤니티 논문 마감일이 11종 일치했고 CHES 정정 후 12종이 일치했다. [12종의 날짜와 공식 CFP](cfp.md) |
| 4. 빌드·브라우저·디자인 | `npm run build`에서 TypeScript 및 Vite 빌드 성공. 빌드 결과를 로컬 HTTP로 띄웠다. 1440·1024·820·768·390px 전체 캡처를 검토했다. 320px에서도 메뉴, 접기, 페이지 폭을 검사했다. 디자인 검사별 결과는 아래에 기록했다. |
| 5. 변경 재현·복원 | `npm run test:browser`에서 복사한 ACL 논문 마감을 하루 당긴 뒤 실수집을 실행했다. `changes.json`에 이전/새 UTC 값이 한 건 추가됐다. 로드한 페이지는 탭 복귀 후 ‘ACL 논문 마감이 1월 4일 20:59에서 1월 5일 20:59로 바뀌었습니다.’를 표시했다. 해당 행의 ‘변경됨’도 확인했다. 임시 사본은 자동 삭제했다. 실제 이력에는 CHES의 연장·철회와 NetSoft의 신규 마감 추가만 남았다. 추가로 CHES와 IEEE NetSoft HTTP 실패를 각각 주입했을 때 종료값은 1이고 두 데이터 파일이 바이트 단위로 같았다. |
| 6. 비공개 원격 실행 | 처음 푸시 후 `gh workflow run collect.yml --repo ssjbo/top-tier-deadlines --ref main`과 `gh run watch`로 수집 작업의 성공과 배포 생략을 확인했다. [실행 기록](https://github.com/ssjbo/top-tier-deadlines/actions/runs/47748007246) |

브라우저 기능 검사는 하위 경로 `/top-tier-deadlines/`에서 URL 필터 복원, 브라우저 즐겨찾기, 상세 창, ICS 다운로드, 키보드 눈금 이동과 해당 행 열기, 빈 결과도 확인했다. 외부 자료 정오표는 전체 학회와 모든 초록 시각을 대상으로 한 검사가 아니다. [공식 대조 범위](cfp.md)

## 일정 범위

| 확정 | 작년 기준 예상 | 마감 지남 | 일정 미정 | 합계 |
| ---: | ---: | ---: | ---: | ---: |
| 55 | 122 | 5 | 12 | 194 |

**일정 미정 12종**은 CASES, ESOP, TACAS, ANCS, ECRTS, FASE, HiPC, HPG, I3D, ISLPED, STACS, VRST다. 해당 학회의 공식 링크는 제공한다. **마감 지남 5종**은 ICCV, CSCW, IPSN, LREC, VEE다.

- CCF Deadlines는 12월 6일까지 갱신된 MIT 분야별 YAML로 범위가 가장 넓다. Hugging Face는 MIT 학회별 YAML로 9월 1일까지 일정 파일이 갱신됐다. DS Deadlines는 11월 4일 갱신된 MIT 단일 YAML로 분산시스템 자료를 보완한다. 같은 회차의 우선순위는 사용자가 넣은 수정, 해당 주최자의 공식 현행표, CCF, Hugging Face, DS 순이다. [출처와 병합 규칙](../README.md#일정-자료)
- 보안 전용 sec-deadlines와 시스템 분야 cscfp.org는 서비스와 데이터를 확인했으나 저장소에 라이선스가 명시되지 않았다. 전자는 연도 상대 표기가 있고 후자는 시간대와 마감 시각이 제한적이다. WikiCFP는 대량 이용 조건과 형식을 확인하지 못해 제외했다. [후보 자료 조사](../README.md#일정-자료)
- 공식 홈 194개에 접속해 잘못되거나 응답하지 않는 링크 9개를 확인한 공식 시리즈·개최 홈페이지 및 주최자 제출 페이지로 교체했다. 네 곳(SIGGRAPH ASIA, PerCom, SODA, SDM)은 사이트가 자동 접근에 403을 반환해 본문을 검증하지 못했다. 조사 중 발견한 IEEE NetSoft의 2027년 1월 15일을 자동 수집에 추가했다. 공식 일정에는 마감일만 명시돼 AoE 23:59 가정을 표시한다. [IEEE ComSoc 일정](https://www.comsoc.org/conferences-events/ieee-international-conference-network-softwarization-2027)
- CHES 2027 3차는 1월 15일에서 2월 15일로 연장됐고 4차는 취소됐다. 지금은 수집기가 주최자의 현행표를 매회 읽는다. KDD 2027 두 번째 주기의 공식 안내에서 2월 회차는 확인되지만 확인한 연구 트랙 CFP에는 그 회차의 날짜가 없어 전년도 날짜를 예상으로 구분한다. [CHES 현행표](https://ches.iacr.org/2027/papersubmission.php) [KDD 연구 트랙](https://kdd2027.kdd.org/research-track-call-for-papers/)

## 확정한 디자인과 조정

- 소프트웨어 도구로 등록했다. 주 행동은 ‘마감 일정 보기’다. 딜 결과인 `white-mint-tiles`로 달력의 선택 날짜와 지평선의 눈금을 표시했다. 히어로는 `triptych`, 배경은 `sky`와 `silk-folds`, 푸터 수치의 모션은 `counter-rolls`다. `solid` 버튼, `soft` 모서리, `dots` 표식, `footer-dark`, `close-word`, `dark-band`를 사용했다. 별도 대형 장면은 쓰지 않았다.
- 사진을 요구하는 최초 `nav-cards`를 사진 없는 도구에 맞게 `nav-split`으로 다시 뽑았다. 처음 글꼴 `instrument`와 재딜 `onest`에 한글 글리프가 없어 재딜 조합 Onest / JetBrains Mono에 한글용 Noto Sans KR을 보충했다. 현재 데이터와 화면에 쓰는 글리프를 자체 호스팅한다. 데이터는 가변폭 UI 글꼴, 카운트다운은 고정폭 숫자 기능을 쓴다. OFL 라이선스는 `public/licenses`에 있다. 사용자 지정 변경에 따라 새벽/해질녘 전환은 제공하지 않는다.
- 문체는 `technical-dry`다. 연구자가 판단할 수 있도록 ‘초록’, ‘논문’, ‘확정’, ‘작년 기준 예상’을 짧게 표시한다. 숫자는 명단과 수집 자료에서 계산한다. 이름은 사용자가 지정한 제목을 사용했다. 가상의 고객, 사진, 후기, 폼 전송 주소, 외부 도메인을 가정하지 않았다.
- 기획서에 ‘16개’라고 적혀 있지만 실제 열거는 18개다. 명단에 있는 18개 분야를 그대로 지켰다. 원본 AI 명단의 CWS는 지정대로 ICWS로 해석했다. 출처별 같은 회차에서 값이 다르면 우선순위가 높은 기록을 취한다. 최종 사용 전 공식 CFP 확인이 필요하다.
- 좁은 화면에서 지평선은 좌우로 스크롤하며, 가까운 마감이 겹칠 때 선택할 수 있도록 네이티브 선택 메뉴와 키보드 이동을 제공한다. 학회 목록은 기간별로 접을 수 있고 첫 묶음을 펼쳐 둔다. 사용자가 묶음을 추가로 펼치면 페이지 자체가 길어진다.
- 주요 글자 대비 실측값은 본문 `#232323` / 흰색 15.72:1, 보조 `#686868` / 흰색 5.57:1, 분야 라벨 `#545454` / 흰색 7.57:1, 민트 바탕 위 짙은 글자 13.23:1, 짙은 바탕 위 보조 글자 10.71:1이다. 모두 일반 텍스트 AA 기준인 4.5:1 이상이다.

## 캡처

[1440 × 900](screenshots/1440.png) · [1024 × 768](screenshots/1024.png) · [820 × 1180](screenshots/820.png) · [768 × 1024](screenshots/768.png) · [390 × 844](screenshots/390.png). 링크에 표시한 크기는 캡처 뷰포트이며, 파일은 페이지 전체를 담는다.

## 향후 공개 배포

현재 비공개이고 Pages는 꺼져 있다. 사용자가 공개를 결정하면 다음을 실행한다.

```sh
gh repo edit ssjbo/top-tier-deadlines --visibility public --accept-visibility-change-consequences
gh api --method POST repos/ssjbo/top-tier-deadlines/pages -f build_type=workflow
gh variable set PAGES_ENABLED --repo ssjbo/top-tier-deadlines --body true
gh workflow run pages.yml --repo ssjbo/top-tier-deadlines --ref main
```

GitHub 예약 실행 지연은 외부 자료 자체의 갱신 지연과 별개다. 공개 이후 저장소 활동이 60일간 없으면 예약 작업이 꺼질 수 있다. 실제 공개 Pages URL, 공개 Actions API를 통한 확인 시각과 공개 배포는 실행하지 않았다. [자동 갱신과 복구 명령](../README.md#자동-갱신과-변경-이력)
