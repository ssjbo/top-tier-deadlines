# 탑티어 학회 마감

컴퓨터과학 연구자가 194개 학회의 다음 초록·논문 마감과 변경 이력을 확인하는 개인용 도구다. Vite, TypeScript, Node 22를 쓴다. 즐겨찾기는 브라우저에 저장되고 검색어, 티어, 분야, AI 45종, 내 학회, 개최지 미정 보기와 정렬은 URL에 저장된다.

## 실행

```sh
npm ci
npm run validate
npm test
npm run collect
npm run dev
npm run build
npm run preview
```

검증 시 원본 파일을 첫 인수로 지정하면 Poppler의 `pdftotext`로 코드, 약칭, 정식명, 티어, AI 표식을 대조한다. 일반 검증과 배포에는 원본 파일이 필요 없다. 티어별 수는 37, 44, 54, 59다. 요청서에 실제로 열거된 18개 분야에 194개가 한 번씩 속한다. `data/conferences.yml`에서 주제, 키워드, 공식 링크, 약칭 별칭을 관리한다. AI 지정 목록에서 CWS는 ICWS로 읽었다.

## 일정 자료

2026년 12월 7일에 각 자료의 형식과 최근 갱신을 확인했다. 자동 수집은 학회 공식 일정, 자료 원본, 원래 시간대와 라운드 번호를 보존한다.

| 자료 | 형식 및 최근 갱신 | 사용 방법 |
| --- | --- | --- |
| [CCF Deadlines](https://github.com/ccfddl/ccf-deadlines) | MIT, 분야별 YAML, 12월 6일 | 176개 학회 연결. 여러 회차와 초록을 포함한 주 자료 |
| [Hugging Face AI Deadlines](https://github.com/huggingface/ai-deadlines) | MIT, 학회별 YAML, 일정 파일 9월 1일 | 39개 연결. paper, submission, abstract 사용 |
| [DS Deadlines](https://github.com/DS-Deadlines/DS-Deadlines.github.io) | MIT, 단일 YAML, 11월 4일 | 35개 연결. DISC 등을 보완 |
| [CHES 2027](https://ches.iacr.org/2027/papersubmission.php) | 주최자 HTML, 현행표와 취소선으로 구분된 이전 표 | 날짜 사실만 읽는다. 3차 연장과 4차 취소가 커뮤니티 자료에 남아 있어 이 회차는 현행표 우선 |
| [IEEE NetSoft 2027](https://www.comsoc.org/conferences-events/ieee-international-conference-network-softwarization-2027) | IEEE ComSoc HTML의 기술 논문 마감 및 개최일 | 커뮤니티에 누락된 2027년 회차를 수집한다. 화면에 날짜만 명시되어 AoE 23:59 가정을 표시한다. |
| [Security and Privacy Deadlines](https://github.com/sec-deadlines/sec-deadlines.github.io) | YAML과 상대연도 패턴, 12월 5일, 저장소 라이선스 미표시 | 채택 보류. 보안 자료가 겹치며 추정 일정이 섞일 수 있다 |
| [Systems Conference CFPs](https://github.com/IsaacKhor/cscfp.org) | CSV, 10월 23일, 저장소 라이선스 미표시 | 시간대와 시각 정보가 제한적이라 채택 보류 |
| [WikiCFP](https://www.wikicfp.com/cfp/) | 행사별 커뮤니티 웹 페이지 | 대량 수집 형식 및 이용 조건을 이번 작업에서 확인하지 못해 제외 |

CHES와 IEEE NetSoft의 웹페이지에서 별도 개방형 데이터 라이선스를 확인하지 못했다. 두 페이지에서는 일정 날짜와 개최 장소만 추출하고 CFP 본문은 저장하거나 배포하지 않는다.

**우선순위**는 사용자 수정, 해당 주최자의 공식 현행표(CHES·NetSoft 2027), CCF, Hugging Face, DS 순이다. 마지막 세 자료는 연도와 회차별로 병합한다. 원본의 회차 순서를 유지하며 같은 학회의 다른 연도·회차는 별도로 남긴다. 순서가 다른 자료를 결합하면 회차가 잘못 연결될 수 있으므로 원본 링크와 회차 설명도 상세에 제공한다. 약칭은 대소문자와 문장부호를 정규화하되 명시된 별칭과 일치해야 한다. 동명 FSE, SEC, SAC는 정식명으로 구분한다. 커뮤니티의 `확정`은 해당 주기 마감이 자료에 있다는 뜻이다. CFP 정정이 먼저 발표될 수 있다.

날짜만 있으면 그날 23:59 AoE로 가정하고 가정을 화면에 표시한다. AoE는 UTC−12이고 PT는 미국 서부의 해당 날짜 서머타임을 따른다. 한국 시간은 브라우저의 지역에 관계없이 Asia/Seoul이다. 미정, 미발표 표식은 빈 날짜로 보존한다. 다가오는 확인 일정이 없으면 회차별로 원래 지역의 지난 마감에 1년만 더해 예상한다. 예상 일정은 행사 주기, 개최 확정, 개최 장소를 보장하지 않는다. 격년 학회에도 적용되는 산술 예상이므로 투고 전 공식 사이트를 확인한다. 달력은 한국 날짜에 초록과 논문 마감을 각각 한 건으로 표시한다. 날짜를 누르면 그날의 전체 마감을 볼 수 있다. 목록은 학회별 가장 가까운 일정으로 묶고 각 묶음 안에서 정렬한다.

`data/overrides.yml`은 배열이다. `id`, `year`, `slot`(1부터), 공식 근거 `source`가 필요하다. `paper`, `abstract`, `timezone`, `label`, `event`, `place`, `url` 중 수정할 값만 더한다. 시각은 `YYYY-MM-DD HH:mm:ss`, 날짜는 `YYYY-MM-DD` 형식이다. 빈 마감(`null`)은 철회를 뜻한다.

## 자동 갱신과 변경 이력

GitHub Actions가 매시 17분 UTC에 수집하며 수동 실행도 지원한다. 외부 자료가 갱신된 뒤 최대 한 시간마다 확인한다. Actions 혼잡, 자료 제공 중단, 탭의 5분 확인 간격 때문에 더 늦어질 수 있다. 필요한 자료 중 하나라도 실패하면 파일을 쓰기 전에 작업이 실패한다. 이전 데이터와 이력은 계속 이용할 수 있다.

`public/deadlines.json`에는 학회별 최근 주기 및 다가오는 모든 확정 회차, 추정 회차, 상태가 있다. `public/changes.json`에는 추가, 연장, 조정, 철회의 이전·새 시각과 감지 시각, 근거가 있다. 처음 수집할 때부터 존재한 마감은 변경으로 세지 않는다. 자료 내용과 상태가 같으면 파일과 수집 시각을 그대로 두고 커밋을 생략한다. 변경 커밋 후에는 같은 워크플로가 공개 및 Pages 허용 여부를 확인하고 그 커밋으로 배포한다. 브라우저는 최초, 5분마다, 탭 복귀 시 캐시 없이 파일을 읽고 변경 알림을 표시한다. 하단은 브라우저 파일 확인 시각과 자료가 바뀐 마지막 수집 시각을 구분한다.

공개 저장소에서는 60일 동안 저장소 활동이 없으면 GitHub가 예약 실행을 중지한다. 필요한 경우 아래 명령으로 복구한다. 비공개 저장소에는 계정의 Actions 사용량 한도가 적용된다. [GitHub 예약 실행 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

```sh
gh workflow enable collect.yml --repo ssjbo/top-tier-deadlines
gh workflow run collect.yml --repo ssjbo/top-tier-deadlines --ref main
```

공개 Pages에서 하단의 마지막 자료 확인은 성공한 수집 워크플로의 종료 시각을 조회한다. 로컬 실행이나 GitHub API 장애 시에는 마지막 저장 시각을 ‘저장된 자료’로 표시한다. 개별 학회의 상세 창에는 이 두 시각을 함께 제공한다.

## 공개와 배포

공개 사이트는 `main`의 앱 변경을 GitHub Actions로 빌드해 배포한다. 수동 재배포에는 아래 명령을 쓴다. [학회 마감 사이트](https://ssjbo.github.io/top-tier-deadlines/)

```sh
gh workflow run pages.yml --repo ssjbo/top-tier-deadlines --ref main
```

## 검증 자료

`npm run build && npm run test:browser`는 로컬 Chrome과 네트워크를 사용한다. 별도 사본에서 실제 수집기를 돌려 기존 탭의 변경 알림과 즐겨찾기, .ics 파일, 320px 폭을 확인한다. 실행 후 사본을 삭제한다. 한국어 UI 숫자 폭과 공식 CFP 대조 결과, 디자인 검사 및 캡처는 [검증 보고서](docs/verification.md)에 있다.

## 디자인과 라이선스

첫 화면에 다음 마감과 이번 주 마감, 아래에 월별 달력과 개최국 지도, 학회 목록이 있다. 194개 행과 정식 명칭, 분야, 선택된 회차의 마감·개최 정보를 처음부터 읽을 수 있다. 묶음 제목과 ‘모두 접기’·‘모두 펼치기’로 바꾼 상태는 자료를 갱신해도 유지된다. 검색·티어·분야·AI 45종·즐겨찾기는 달력, 지도와 목록에 함께 적용된다. 필터가 있으면 전체 학회 수와 결과 수를 함께 표시한다.

달력은 자료가 있는 처음부터 마지막 달까지 이동하며 한국 시간의 자정에 날짜를 나눈다. 날짜 칸을 누르면 그날의 모든 마감이 열린다. 월별 목록의 이전·다음으로 순서대로 읽거나 ‘전체 보기’에서 그달의 모든 마감을 한 번에 읽는다. 학회 약칭을 누르면 해당 회차의 상세가 열린다. ‘예상 포함’을 끄면 달력에서 예상 마감이 사라진다. 홈페이지 링크는 해당 회차의 공식 주소를 우선한다. 예상 회차에는 시리즈 홈페이지를 제공하고 지난 개최지와 날짜는 상세의 지난 회차에만 표시한다.

개최 정보는 CCF의 `date/place`, Hugging Face의 시작·종료일 및 장소, DS와 공식 자료를 병합한다. MODELS 2027 개최일은 [공식 일정](https://conf.researchr.org/home/models-2027)으로 보완한다. 원문과 함께 `eventStart`, `eventEnd`, `placeKo`, 국가 코드·도시 좌표인 `hosts`를 저장한다. 지도는 목록에서 표시 중인 회차를 집계한다. ‘이 달에 마감되는 학회만’에서는 선택한 달에 초록·논문 마감이 있는 회차를 집계한다. 한 학회가 한 국가에서 여러 번 마감되어도 국가별 학회 수는 한 번만 센다. 온라인 개최는 별도 집계하며 최근 회차만 남은 학회는 해당 회차 연도를 보여 준다.

지도는 Equal Earth 투영을 쓰며 국경과 도시 좌표를 자체 호스팅한다. 1:50m 국경에는 싱가포르·홍콩·마카오가 포함되어 있다. 원자료와 라이선스는 [world-atlas](https://github.com/topojson/world-atlas)와 [GeoNames](https://www.geonames.org/export/)에서 확인할 수 있다. 키보드로는 개최 국가 선택 상자를 사용한다.

`public/assets`에서 사용 중인 tasteskill 런타임 파일은 원본 그대로 제공한다. Vite 빌드는 실제 사용하는 파일만 복사한다. 라틴 글꼴은 Onest, 한글은 Noto Sans KR이며 한글 웹폰트는 화면과 학회 데이터에 등장하는 글리프로 줄였다. 글꼴 OFL 및 자료 라이선스는 `public/licenses`에 있다.
