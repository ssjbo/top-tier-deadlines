GATE: PASS

# 디자인 재검증

1440px에서 T1과 ‘내 학회’ 버튼은 모두 x=105px에서 시작하고, 지평선 양끝은 x=80px과 1360px다. 820px·768px에서 학회 행과 지평선은 각각 x=48–772px과 48–720px를 채운다. 실제 제목은 웹폰트 로드 후 320–390px의 71개 정수 폭 모두에서 잘림 없이 두 줄이다. [브라우저 실측](design-measurements.json)

## 전체 검사와 면제

비교 대상인 이전 커밋은 `4945c3a`다. `consistency.mjs`를 같은 다섯 폭으로 다시 실행해 원시 FAIL 68건에서 54건, WARN 108건을 얻었다. 이전 열은 당시 지적의 처리 결과이고, 이후 열은 이번 실행에서 검사가 낸 모든 FAIL의 판정이다. 간헐적으로 재현되는 모션 관련 지적은 두 실행에서 개수가 다를 수 있다. [개별 원자료](design-findings.json) [측정 근거별 면제](../.taste-skill/full-consistency-waivers.json)

이번 전체 검사에서는 화면 단위 배치 규칙을 1024px에도 추가 적용했다. 그 추가 범위가 7건이고, 이전과 같은 범위만 비교하면 68건에서 47건이다.

| 규칙 | 이전 | 이전 중 고침 | 이전 중 면제 | 이후 원시 | 이후 면제 | 이후 남음 | 근거 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `off-grid` | 4 | 4 | 0 | 0 | 0 | 0 | 티어·즐겨찾기 버튼과 태블릿 필터 정렬 |
| `container-edges` | 14 | 6 | 8 | 10 | 10 | 0 | 지평선 양끝, 태블릿 검색 너비, 모바일 자료 링크와 목록 건수. 달력·마감 카드 내부의 글자는 해당 카드 선으로 검증 |
| `row-lines` | 10 | 6 | 4 | 4 | 4 | 0 | 태블릿 학회 행과 지평선의 너비. 달력 일곱 열과 모바일 전용 가로 스크롤은 실측 면제 |
| `heading-scale` | 2 | 2 | 0 | 0 | 0 | 0 | 태블릿 섹션 제목 36px, 달력 표제 최대 28px, 카운트다운 최대 31px |
| `section-height` | 27 | 3 | 24 | 30 | 30 | 0 | 모바일 지평선 높이와 다음 목록 시작점. 목록을 펼칠 때 바뀌는 목록·푸터 위치는 기존 면제 |
| `one-section` | 5 | 1 | 4 | 4 | 4 | 0 | 모바일 지평선 다음 화면의 겹침 해결. 목록 끝에 이어지는 푸터는 기존 면제 |
| `cut-text` | 4 | 0 | 4 | 4 | 4 | 0 | 모션이 끝난 두 카운터의 표시 숫자 및 접근성 이름 일치 |
| `loop-pause` | 1 | 0 | 1 | 1 | 1 | 0 | 1440px·768px에서 7.5초 정지 후 재생과 다음 화면 전환 확인 |
| `text-contrast` | 1 | 0 | 1 | 1 | 1 | 0 | 짙은 불투명 마감 카드의 실제 라벨 대비 실측 |
| **합계** | 68 | 22 | 46 | 54 | 54 | 0 | |

### 실측 면제 근거

- `cut-text`는 카운터가 회전하는 동안 뒤에 있는 숫자 칸을 집계한다. 네 폭에서 회전 후 실제 보이는 값과 접근성 이름은 194와 45였다. 390px의 정적 숫자도 일치했다.
- `loop-pause`는 일시정지 단추를 인식하지 못했다. 1440px과 768px에서 단추가 정확히 하나이며 포인터를 밖으로 옮긴 뒤에도 7.5초 동안 같은 화면이 유지됐다. 재생하자 다음 화면으로 넘어갔다.
- `text-contrast`는 글자 뒤 장식 색을 배경으로 읽었다. 다섯 폭에서 #e4e4e4 글자와 바로 뒤의 불투명한 #232323 패널의 실제 대비는 12.36:1이었다.
- 카드 내부의 날짜, 요일, 주간 건수는 각 카드의 열과 경계에 맞았다. 전체 페이지 가로 넘침은 다섯 폭 모두 0px였고, 지평선의 가로 스크롤은 390px에서만 298px였다.
- 목록을 펼친 상태는 페이지와 함께 스크롤된다. 예를 들어 1440px에서 기본 목록 높이 1598px가 전체 펼침에서 12698px로 늘어나 출처 푸터가 그만큼 아래로 내려갔다.

### 게이트 판정

게이트용 면제에 실제 한글 제목을 추가했다. 다섯 항목의 범위와 이유를 아래에 적었다. 전체 검사용 면제 기록은 별도 파일에 보존하며 두 검사기의 출력을 그대로 유지한다. [게이트 면제](../.taste-skill/waivers.json)

- `section-height` section#schedule — 194개 학회의 묶음을 펼치면 문서가 함께 길어져야 한다. 일정표를 고정 높이로 자르면 별도 스크롤이 필요하다.
- `section-height` footer#sources — 출처는 펼친 일정 목록 바로 다음에 온다. 앞 목록 높이가 달라져 정수 화면 배수에서 시작하지 않는다.
- `one-section` div.closing__cta.close--word — 학회 목록 뒤에 출처가 이어져 목록 끝과 출처 제목을 한 화면에서 볼 수 있다. 목록의 연속 스크롤을 유지한다.
- `neighbour` #schedule section.section — 목록 끝에서 푸터가 일부 보인다. 사용자가 목록을 펼친 길이만큼 페이지가 늘어나기 때문이다.
- `hero-lines` section.hero h1 — 실제 한글 제목은 웹폰트 로드 후 320–390px의 모든 정수 폭 71개에서 잘림 없이 정확히 두 줄이다. 390px에서만 34자로 늘린 시험 원고가 세 줄이다.

### 재실행 결과

- `npm test`에서 22/22가 통과했고 `npm run build`에서 TypeScript와 Vite 번들을 생성했다.
- `layout/check.mjs`의 다섯 폭 원시 지적은 1440px screen-height, 1440px neighbour, 1024px screen-height, 768px neighbour, 390px screen-height, 390px hero-lines이다. 항목별 위치는 검사 원자료에 담았다.
- `shoot.mjs`로 다섯 폭의 캡처를 갱신했다. [1440px](screenshots/1440.png) [1024px](screenshots/1024.png) [820px](screenshots/820.png) [768px](screenshots/768.png) [390px](screenshots/390.png)
- 820px의 324개 마감 눈금에서 그려진 위치와 의도한 위치의 차이는 1px 이하였다. 마우스와 방향키 선택 후 학회 행으로 이동했다.
- 1024px 히어로의 일정 패널은 키트가 지정한 12열 중 여섯째 열부터 오른쪽 경계 944px까지 차지한다. 이는 해당 폭의 전체 검사에서 페이지 양끝을 잇는 단일 패널로 판정됐다.
- `copy-lint.mjs`와 `perf.mjs`에서 각각 0 FAIL, 0 WARN이었다. `npm run test:browser`는 하위 경로, 필터 복원, 즐겨찾기, 키보드, ICS, 변경 알림을 통과했다. 카운트다운 세 패턴의 글자 폭은 모두 86.625px였다.

다섯 폭 검사의 실행 인수는 다음과 같다. `SKILL`은 design-taste-frontend 2.5.1 폴더다.

```sh
node "$SKILL/scripts/consistency.mjs" dist/index.html --root dist --widths 1440,1024,820,768,390 --rhythm-widths 1440,1024,820,768,390 --profile .taste-skill/chrome-check --page software --category "컴퓨터과학 학회 투고 마감 추적기" --primary "마감 일정 보기"
node "$SKILL/assets/layout/check.mjs" --url dist/index.html --root dist --profile .taste-skill/chrome-layout --sizes 1440x900,1024x768,820x1180,768x1024,390x844
node "$SKILL/scripts/gate.mjs" dist/index.html --root dist --profile .taste-skill/chrome-gate
```

### 열린 FAIL

게이트와 측정 근거를 적용한 전체 검사에 열린 FAIL은 0건이다.

# 비공개 학회 마감 추적기 검증

검증일은 2026년 12월 7일(한국 시간)이다. 개인용 웹사이트에 학회 194개의 주제, 원래 시간대와 한국 시각, 다음 투고 마감, 변경 이력을 담았다. 출처 데이터가 바뀌면 매시간 수집 작업이 이를 감지한다. 사용자가 열어 둔 페이지는 5분마다, 또는 탭으로 돌아왔을 때 갱신한다.

## 검증 1–6

| 번호 | 명령과 관찰 |
| --- | --- |
| 1. 원본 대조 | `npm run validate -- ../*.pdf`로 외부 원본 6쪽을 읽었다. 코드·약칭·정식명·티어·AI 표식이 모두 일치했다. S001–S194 중복·누락 0, 티어별 37/44/54/59, AI 45종이다. 분야별 명단을 별도로 대조한 결과 모든 학회가 18개 분야 중 하나에 속했다. |
| 2. 단위 테스트 | `npm test`에서 Vitest 22/22 통과. AoE 날짜의 다음 날 UTC 변환, 미국 서부 서머타임, 자료 우선순위, 중간 라운드 삽입, 변경·철회·예상과 남은 시간 표기 경계를 검사했다. |
| 3. 실제 수집·공식 대조 | `npm run collect`에서 CCF 176종, Hugging Face 39종, DS 35종이 연결됐다. 출처 간 학회는 겹친다. CHES와 NetSoft는 공식 현행표를 읽었다. 바로 다시 실행한 출력은 `Unchanged. No files written.`이다. 고정 시드 표본 12종 중 커뮤니티 논문 마감일이 11종 일치했고 CHES 정정 후 12종이 일치했다. [12종의 날짜와 공식 CFP](cfp.md) |
| 4. 빌드·브라우저·디자인 | `npm run build`에서 TypeScript 및 Vite 빌드 성공. 빌드 결과를 로컬 HTTP로 띄웠다. 1440·1024·820·768·390px 전체 캡처를 검토했다. 320px에서도 메뉴, 접기, 페이지 폭을 검사했다. 최신 디자인 검사 결과는 이 보고서 첫 부분에 기록했다. |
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
