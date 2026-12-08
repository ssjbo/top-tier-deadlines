<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/lamda-dark.png" />
  <img src="docs/readme/lamda.png" width="320" alt="LAMDA Lab" />
</picture>

# LAMDA LaB을 위한 Top-Tier 학회 일정

**컴퓨터과학 탑티어 학회 194곳의 투고 마감 · D-day · 개최지를 한국 표준시 · UTC · 학회 기준 시각으로**

[![사이트 바로가기](https://img.shields.io/badge/%F0%9F%8C%90%20%EC%82%AC%EC%9D%B4%ED%8A%B8%20%EB%B0%94%EB%A1%9C%EA%B0%80%EA%B8%B0-ssjbo.github.io%2Ftop--tier--deadlines-0E341B?style=for-the-badge)](https://ssjbo.github.io/top-tier-deadlines/)

![학회 194곳](https://img.shields.io/badge/%ED%95%99%ED%9A%8C-194%EA%B3%B3-F4B833?style=flat-square)
![6시간마다 갱신](https://img.shields.io/badge/%EA%B0%B1%EC%8B%A0-6%EC%8B%9C%EA%B0%84%EB%A7%88%EB%8B%A4-1d6a3a?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
[![Collect deadlines](https://github.com/ssjbo/top-tier-deadlines/actions/workflows/collect.yml/badge.svg)](https://github.com/ssjbo/top-tier-deadlines/actions/workflows/collect.yml)
[![Deploy Pages](https://github.com/ssjbo/top-tier-deadlines/actions/workflows/pages.yml/badge.svg)](https://github.com/ssjbo/top-tier-deadlines/actions/workflows/pages.yml)

</div>

<table>
  <tr>
    <td width="72%"><img src="docs/readme/hero.png" alt="데스크톱 첫 화면" /></td>
    <td width="28%"><img src="docs/readme/phone.png" alt="휴대폰 첫 화면" /></td>
  </tr>
</table>

외부 일정 자료를 6시간마다 수집해 마감이 바뀌면 알려 준다.

---

## ✨ 주요 기능

| | 기능 | 설명 |
| :-: | --- | --- |
| ⏰ | **다음 마감** | 가장 가까운 논문 마감까지 남은 시간을 보여 준다. 양옆 화살표로 7일 이내의 확정 논문 마감을 넘겨 본다. |
| 📊 | **요약 칸** | 전체 학회, 접수 진행·예정, 30일 이내 마감, 7일 이내 마감 수를 세고, 누르면 그 조건으로 거른다. |
| 🕘 | **기준 시각대** | 한국 표준시(KST), 협정 세계시(UTC), 학회 기준(AoE / 원본) 중에서 고른다. 마감 시각, D-day, 달력 날짜가 고른 시각대로 바뀌고, 그 시각대의 현재 시각을 옆에 보여 준다. 학회 기준은 각 마감을 학회가 발표한 시각대 그대로 보여 주며, 발표 시각대가 없는 시각은 AoE(UTC−12)로 읽는다. |
| 📣 | **마감 공지** | 기준 시각대 아래에 최근 2주 동안 새로 공개되거나 연장·변경·철회된 마감을 한 건씩 알린다. 여러 건이면 화살표로 넘겨 보고, 학회명을 누르면 상세 정보가 열린다. |
| 📅 | **달력** | 고른 시각대의 날짜에 초록과 논문 마감을 표시한다. 칸에 자리가 있으면 학회명 옆에 마감 시각도 함께 적는다. 올해 1월부터 마지막으로 알려진 마감이 있는 달까지 이동할 수 있고, 지난 연도는 싣지 않는다. 날짜를 누르면 그날의 마감과 홈페이지가 펼쳐진다. |
| 🗺️ | **개최지** | 목록의 검색·필터와 상관없이 전체 학회의 개최국을 지도에 칠하고, 나라를 누르면 국기와 함께 그 나라의 학회 목록이 열린다. 도시 점에 마우스를 올리면 그 도시에서 열리는 학회가 말풍선으로 뜬다. |
| 📋 | **학회 목록** | 194개 학회를 마감이 가까운 순서로 묶어 줄 보기나 카드 보기로 보여 준다. |
| 🔎 | **필터** | 검색, 티어, 분야, AI 45종, ⭐ 내 학회(즐겨찾기), 개최지 미정. 달력과 목록에 함께 적용되며 주소로 공유할 수 있다. 검색어만은 달력에 적용하지 않는다. 지도는 검색·필터와 무관하게 전체 학회를 보여 준다. 필터 아래의 "AI 45종 학회 목록"을 펼치면 기준 9개 분야와 티어별 45개 학회가 나온다. |
| 📝 | **상세 창** | 학회를 누르면 화면 가운데에 창이 열리고 연구 주제, 회차별 마감 원문 시각, 개최 정보와 근거 자료, 변경 이력이 나온다. 학회 사이트가 공개한 로고를 그 사이트에서 직접 불러와 이름 왼쪽에 보여 주고, 로고가 없는 학회는 이름만 보여 준다. |
| 📆 | **캘린더 내보내기** | 마감과 개최 기간을 캘린더 파일(`.ics`)로 내려받을 수 있다. |
| 🔔 | **변경 알림** | 열어 둔 탭이 5분마다 새 자료를 확인하고, 마감이 추가·연장·조정·철회되면 알린다. |

**마감 색**: 🔴 7일 이내 · 🟡 30일 이내 · 🟢 60일 이내 · ⚪ 그 이후 &nbsp;|&nbsp; 지난 회차 일정으로 추정한 마감은 점선으로 구분한다.

<details>
<summary>📸 화면 더 보기</summary>
<br />

**📅 달력**

<img src="docs/readme/calendar.png" alt="달력" />

**🗺️ 개최지**

<img src="docs/readme/map.png" alt="개최지 지도" />

**📋 학회 목록**

<img src="docs/readme/list.png" alt="학회 목록" />

</details>

---

## 📚 일정 자료

2026년 12월 7일에 각 자료의 형식과 최근 갱신을 확인했다. 수집할 때 원래 시간대, 회차 번호, 원본 링크를 함께 보존한다.

| 자료 | 형식 및 최근 갱신 | 사용 방법 |
| --- | --- | --- |
| ✅ [CCF Deadlines](https://github.com/ccfddl/ccf-deadlines) | MIT, 분야별 YAML, 12월 6일 | 176개 학회 연결. 여러 회차와 초록을 포함한 주 자료 |
| ✅ [Hugging Face AI Deadlines](https://github.com/huggingface/ai-deadlines) | MIT, 학회별 YAML, 일정 파일 9월 1일 | 39개 연결. paper, submission, abstract 사용 |
| ✅ [DS Deadlines](https://github.com/DS-Deadlines/DS-Deadlines.github.io) | MIT, 단일 YAML, 11월 4일 | 35개 연결. DISC 등을 보완 |
| ✅ [CHES 2027](https://ches.iacr.org/2027/papersubmission.php) | 주최자 HTML, 현행표와 취소선으로 구분된 이전 표 | 날짜 사실만 읽는다. 3차 연장과 4차 취소가 커뮤니티 자료에 남아 있어 이 회차는 현행표 우선 |
| ✅ [IEEE NetSoft 2027](https://www.comsoc.org/conferences-events/ieee-international-conference-network-softwarization-2027) | IEEE ComSoc HTML의 기술 논문 마감 및 개최일 | 커뮤니티 자료에 없는 2027년 회차를 수집한다. 날짜만 명시되어 AoE 23:59 가정을 표시한다 |
| ⏸️ [Security and Privacy Deadlines](https://github.com/sec-deadlines/sec-deadlines.github.io) | YAML과 상대연도 패턴, 12월 5일, 저장소 라이선스 미표시 | 채택 보류. 보안 자료가 겹치며 추정 일정이 섞일 수 있다 |
| ⏸️ [Systems Conference CFPs](https://github.com/IsaacKhor/cscfp.org) | CSV, 10월 23일, 저장소 라이선스 미표시 | 시간대와 시각 정보가 제한적이라 채택 보류 |
| ❌ [WikiCFP](https://www.wikicfp.com/cfp/) | 행사별 커뮤니티 웹 페이지 | 대량 수집 형식과 이용 조건을 확인하지 못해 제외 |

CHES와 IEEE NetSoft 웹페이지에서는 별도 개방형 데이터 라이선스를 확인하지 못했다. 두 페이지에서는 일정 날짜와 개최 장소만 추출하고 CFP 본문은 저장하거나 배포하지 않는다.

> [!IMPORTANT]
> **예상 일정**: 다가오는 일정이 없으면 회차별로 지난 마감에 개최 주기만큼 더해 "지난 회차 기준 예상"으로 보여 준다. 대부분은 1년이고, 격년 학회(ECCV, ICCV, ACCV, LREC)는 2년을 더한다. 주기가 일정하지 않은 학회(NAACL, EACL, COLING)는 예상하지 않는다. 주기는 `data/conferences.yml`의 `every`에 적는다. 어디까지나 추정이므로 투고 전 공식 사이트를 확인해야 한다.

<details>
<summary>🔀 병합 규칙</summary>
<br />

- **우선순위**: 사용자 수정 → 주최자 공식 현행표(CHES·NetSoft 2027) → CCF → Hugging Face → DS. 마지막 세 자료는 연도와 회차별로 병합하고, 같은 학회의 다른 연도·회차는 따로 남긴다.
- **학회 식별**: 약칭은 대소문자와 문장부호를 정규화하되 명시된 별칭과 일치해야 한다. 이름이 같은 FSE, SEC, SAC는 정식명으로 구분한다.
- **시각**: 날짜만 있으면 그날 23:59 AoE(UTC−12)로 가정하고 화면에 표시한다. PT는 미국 서부의 해당 날짜 서머타임을 따른다. 화면의 시각은 브라우저 지역과 관계없이 고른 기준 시각대(기본값 한국 표준시)로 계산한다. 미정·미발표 표식은 빈 날짜로 둔다.
- **보조 일정**: CCF의 `decision_deadline`, Hugging Face의 `notification`과 `camera_ready`, CHES의 회차별 일정은 초록 또는 논문 마감 시각이 일치하는 회차에서만 보완한다. 예상 회차에는 지난 회차의 통지·최종본·개최일을 복사하지 않는다.
- **커뮤니티 자료의 `확정`**: 해당 주기 마감이 자료에 있다는 뜻일 뿐이다. 공식 CFP 정정이 먼저 발표될 수 있다.

</details>

<details>
<summary>📍 개최 정보</summary>
<br />

CCF의 `date/place`, Hugging Face의 시작·종료일과 장소, DS와 공식 자료를 병합해 `eventStart`, `eventEnd`, `placeKo`(한글 장소), `hosts`(국가 코드·도시 좌표)로 저장한다. MODELS 2027 개최일은 [공식 일정](https://conf.researchr.org/home/models-2027)으로 보완한다.

마감 자료보다 개최지가 먼저 발표된 회차는 `data/meetings.yml`에 공식 출처와 함께 기록한다. 이 정보는 마감이 아직 지난 회차 기준 예상인 회차에도 표시되고, 다가오는 마감이 없는 학회는 발표된 다음 회차의 개최 정보만 보여 준다. 추정하거나 지난 회차에서 복사한 장소는 넣지 않는다.

지도는 목록의 검색·필터와 무관하게 전체 학회의 표시 중인 회차를 집계한다. "이 달에 마감되는 학회만"을 켜면 선택한 달에 마감이 있는 회차만 센다. 한 학회는 한 나라에서 한 번만 세고, 온라인 개최는 따로 센다.

</details>

---

## 🛠️ 데이터 직접 수정

| 파일 | 내용 |
| --- | --- |
| 📄 `data/conferences.yml` | 194개 학회의 약칭, 정식명, 티어, 분야, 주제, 키워드, 공식 링크, 약칭 별칭 |
| ✏️ `data/overrides.yml` | 마감 수정. `id`, `year`, `slot`(1부터), 공식 근거 `source`가 필요하고 `paper`, `abstract`, `timezone`, `label`, `event`, `place`, `url` 중 바꿀 값만 적는다. 시각은 `YYYY-MM-DD HH:mm:ss`, 날짜는 `YYYY-MM-DD`이며 `null`은 철회를 뜻한다 |
| 📍 `data/meetings.yml` | 먼저 발표된 개최 정보. `id`, `year`, `place`(예: `Seoul, South Korea`), `source`가 필요하고 개최일 `event`(예: `October 3-7, 2027`)는 발표된 경우에만 적는다 |
| 🌏 `scripts/venues.ts`<br>`data/venue-coordinates.json` | 새 개최 도시의 한글 이름과 GeoNames 좌표 |

티어별 학회 수는 37, 44, 54, 59개이고, 18개 연구 분야에 194개가 한 번씩 속한다. AI 지정 목록의 CWS는 ICWS로 읽었다.

---

## 🤖 자동 수집과 배포

```mermaid
flowchart LR
  A["⏰ 6시간마다<br/>0·6·12·18시"] --> B["📥 일정 수집"]
  B -->|바뀐 내용 있음| C["💾 데이터 커밋"]
  B -->|그대로| D["⏭️ 건너뜀"]
  C --> E["🚀 GitHub Pages 배포"]
  E --> F["🔔 열린 탭에 변경 알림"]
```

- ⏰ **수집**: GitHub Actions가 한국 시간 0시, 6시, 12시, 18시(15:00, 21:00, 03:00, 09:00 UTC)에 수집을 예약한다. GitHub 예약은 실행 시각을 보장하지 않아 늦어지거나 건너뛸 수 있다. 필요한 자료 중 하나라도 실패하면 파일을 쓰기 전에 멈추므로 이전 데이터는 그대로 남는다.
- 💾 **결과 파일**: `public/deadlines.json`에 학회별 회차, 예상 회차, 상태가, `public/changes.json`에 마감의 이전·새 시각과 감지 시각, 근거가 쌓인다. 처음부터 있던 마감은 변경으로 세지 않고, 내용이 같으면 커밋하지 않는다.
- 🚀 **배포**: 자료가 바뀌면 같은 워크플로가 그 커밋으로 GitHub Pages를 배포한다. 앱 코드를 `main`에 올려도 자동 배포된다.
- 🧾 **수집 기록 표**: 사이트 하단에 마감이 바뀐 수집의 시각, 변경 종류(추가·연장·조정·철회), 변경된 학회, 이전·새 마감 시각을 표로 보여 준다. 변경 없이 끝난 수집은 싣지 않는다. 수집 시각은 GitHub 실행 기록에서, 변경 내용은 `public/changes.json`에서 읽는다. 한 번에 다섯 줄씩 보여 주고 화살표로 이전 기록을 넘겨 본다.
- 🩺 **수집 상태 표시**: 사이트 하단에 마지막으로 성공한 수집 시각과 실행 링크를 보여 주고, 8시간이 지나도록 성공한 수집이 없으면 지연을 표시한다. GitHub API를 조회하지 못하면 브라우저가 확인한 기록과 배포 때 저장한 기록 중 최신 값을 쓴다.
- 👤 **작성자 검사**: 모든 커밋은 ssjbo 계정으로 기록한다. `Check commit authors` 워크플로가 main의 커밋에 다른 작성자나 Claude·봇 공동 작성자 표기가 없는지 확인한다.

```sh
gh workflow run collect.yml --repo ssjbo/top-tier-deadlines --ref main   # 📥 수집
gh workflow run pages.yml --repo ssjbo/top-tier-deadlines --ref main     # 🚀 재배포
gh workflow enable collect.yml --repo ssjbo/top-tier-deadlines           # 🔁 예약이 멈췄을 때
```

> [!NOTE]
> 공개 저장소는 60일 동안 활동이 없으면 GitHub가 예약 실행을 중지한다([GitHub 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)).

---

## 💻 개발

Vite, TypeScript, Node 22를 쓴다.

```sh
npm ci
npm run dev          # 🧪 개발 서버
npm run collect      # 📥 일정 수집
npm run validate     # ✅ 학회 목록 검증
npm run logos        # 🖼️ 학회 로고 주소 다시 조사 (로컬 Chrome 필요)
npm test             # 🧩 단위 테스트
npm run build        # 📦 빌드
npm run test:browser # 🌐 빌드 결과를 로컬 Chrome으로 검사 (build 먼저 실행)
npm run preview      # 👀 빌드 결과 미리 보기
```

- `npm run validate`에 원본 목록 파일을 첫 인수로 주면 Poppler의 `pdftotext`로 코드, 약칭, 정식명, 티어, AI 표식을 대조한다. 일반 검증과 배포에는 필요 없다.
- `npm run test:browser`는 네트워크를 쓴다. 별도 사본에서 실제 수집기를 돌려 변경 알림, 즐겨찾기, .ics 파일, 320px 폭 화면을 확인하고 사본을 지운다. 공식 CFP 대조와 디자인 검사 결과는 [검증 보고서](docs/verification.md)에 있다.
- 즐겨찾기와 보기 방식은 브라우저에 저장되고, 검색어·필터·정렬은 URL에 저장된다. 기준 시각대는 브라우저에 저장되며 주소의 `tz=utc`, `tz=aoe`로도 공유된다.

---

## 📜 라이선스와 출처

- 📚 **일정 자료**: 위 표의 각 저장소 라이선스를 따른다. 사용한 자료의 라이선스 사본은 `public/licenses`에 있다.
- 🔤 **글꼴**: 한글은 Pretendard Variable을 사용하는 글리프만 남겨 자체 호스팅한다. Pretendard의 예약 이름을 존중해 수정본의 내부 패밀리명은 Deadline Sans로 등록했다. JetBrains Mono도 같은 방식으로 포함한다. 두 글꼴의 OFL 사본은 `public/licenses`에 있다.
- 🗺️ **지도**: 메르카토르 투영을 쓰고 국경과 도시 좌표를 자체 호스팅한다. 국경은 [world-atlas](https://github.com/topojson/world-atlas)의 1:50m 자료(싱가포르·홍콩·마카오 포함), 도시 좌표는 [GeoNames](https://www.geonames.org/export/), 국기는 [flag-icons](https://github.com/lipis/flag-icons)(MIT)를 쓴다.
- 🏫 **학교 로고**: 맨 위의 성균관대학교 로고(시그니처)는 학교가 UI 안내 페이지에서 배포하는 공식 원본을 그대로 쓴 것이다. 로고의 권리는 성균관대학교에 있으며 이 저장소의 라이선스가 적용되지 않는다.
- 🎨 **화면 런타임**: `public/assets`의 tasteskill 런타임 파일은 원본 그대로 제공하고, Vite 빌드는 실제 사용하는 파일만 복사한다.

<div align="center">
<br />

**[🌐 사이트 열기](https://ssjbo.github.io/top-tier-deadlines/)** · **[🐛 문제 알리기](https://github.com/ssjbo/top-tier-deadlines/issues)**

</div>
