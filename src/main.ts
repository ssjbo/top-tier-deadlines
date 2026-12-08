import { chooseZone } from "./zone-choice";
import {
  setupPresentation,
  tileMatches,
  tileNames,
  type Scope,
} from "./dashboard";
import { conferenceCard } from "./conference-card";
import { cardDates, downloadIcs, milestoneCalendar } from "./card-dates";
import type { Entry, Snapshot, Change } from "./model";
import {
  latestCollection,
  collectionDelay,
  collectionRuns,
  type Collection,
} from "./health";
import { logPageSize, updateLog, updateLogLines } from "./update-log";
import { bulletinMarkup, bulletins } from "./bulletin";
import { aiKey } from "./ai-key";
import {
  currentZone,
  deadlineDay,
  displayedOccurrence,
  nextMidnight,
  events,
  group,
  groupNames,
  kindName,
  zoned,
  remaining,
  type Occurrence,
} from "./time";
import { byHost, hostEditions } from "./host-groups";
import { updateAgenda } from "./agenda";
import { monthRange } from "./month";
import { conferenceRow } from "./conference-row";
import { $, html } from "./helpers";
import {
  changeText,
  recent,
  refreshDetails,
  setupDialog,
  showDetails,
} from "./details";
const input = $<HTMLInputElement>("q"),
  field = $<HTMLSelectElement>("field"),
  sort = $<HTMLSelectElement>("sort"),
  zoneSelect = $<HTMLSelectElement>("zone");
const params = new URLSearchParams(location.search);
let snapshot: Snapshot | null = null,
  changes: Change[] = [],
  loading = false,
  nextRender = 0,
  nextDeadlineChange = 0;
let stars = new Set<string>();
try {
  stars = new Set(
    JSON.parse(localStorage.getItem("starred-conferences") ?? "[]"),
  );
} catch {}
const rowsContainer = $("rows");
let previousList = "",
  previousLog = "",
  previousBulletin = "";
// The collection log shows one page of lines at a time; the masthead bulletin one recent change at a time.
let logLines: string[] = [],
  logPage = 0,
  logHeight = 0,
  bulletinAt = 0,
  bulletinCount = 0;
const stamps = new Map<string, Occurrence[]>();
let months: string[] = [],
  lastSync = 0,
  lastCollection = "";
let lastRun: Collection | null = null,
  healthVerified = false;
function setFilter(key: string, value: string) {
  if (value) params.set(key, value);
  else params.delete(key);
  const url = new URL(location.href);
  url.search = params.toString();
  history.replaceState(null, "", url);
  render();
}
const presentation = setupPresentation(params, setFilter);
const folded = new Map<number, boolean>();
rowsContainer.addEventListener(
  "toggle",
  (e) => {
    const el = e.target as HTMLDetailsElement;
    if (el.matches("details[data-group]") && el.isConnected)
      folded.set(Number(el.dataset.group), !el.open);
  },
  true,
);
function toggle(key: string) {
  setFilter(key, params.get(key) === "1" ? "" : "1");
}
function reset() {
  for (const k of [...params.keys()])
    if (!["tab", "view", "tz"].includes(k)) params.delete(k);
  setFilter("q", "");
}
let noteTimer = 0;
function notice(s: string) {
  $("notice").textContent = s;
  $("notice").classList.add("visible");
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(
    () => $("notice").classList.remove("visible"),
    12000,
  );
}
function controls() {
  input.value = params.get("q") ?? "";
  field.value = params.get("field") ?? "";
  sort.value = params.get("sort") ?? "";
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-tier]"))
    btn.setAttribute(
      "aria-pressed",
      String((params.get("tier") ?? "").includes(btn.dataset.tier!)),
    );
  for (const k of ["ai", "stars"])
    $(k).setAttribute("aria-pressed", String(params.get(k) === "1"));
  $("clear").hidden = ![...params.keys()].some(
    (k) => !["tab", "view", "tz"].includes(k),
  );
  presentation.sync();
}
// The strip shows one deadline at a time; the arrows step through the paper deadlines of the next seven days.
let nextItems: Occurrence[] = [],
  nextKey = "";
const occurrenceKey = (o: Occurrence) =>
  [o.c.id, o.r.year, o.r.slot, o.kind].join(":");
function paintNext(all: Occurrence[], now = Date.now()) {
  const confirmed = all.filter((o) => !o.estimated);
  const week = confirmed.filter(
    (o) => o.kind === "paper" && deadlineDay(o.stamp, now).band === "week",
  );
  const first = confirmed[0] ?? all[0];
  nextItems = week.length ? week : first ? [first] : [];
  const i = Math.max(
    0,
    nextItems.findIndex((o) => occurrenceKey(o) === nextKey),
  );
  const shown = nextItems[i];
  const step = (by: number, label: string, mark: string) =>
    nextItems.length > 1
      ? '<button type="button" class="face-step" data-step="' +
        by +
        '" aria-label="' +
        label +
        '">' +
        mark +
        "</button>"
      : "";
  $("next-face").innerHTML = shown
    ? step(-1, "이전 마감 보기", "‹") +
      '<div class="face-body"><span>' +
      (i === 0 ? "다음 " : "") +
      (shown.estimated ? "예상 " : "") +
      kindName(shown.kind) +
      " 마감</span>" +
      '<button class="face-link" data-open="' +
      shown.c.id +
      '">' +
      html(shown.c.abbr) +
      '</button><strong class="live-clock" data-clock="' +
      shown.t +
      '"></strong>' +
      '<time datetime="' +
      shown.stamp.utc +
      '">' +
      zoned(shown.stamp) +
      "</time>" +
      (nextItems.length > 1
        ? '<small class="face-count">7일 이내 ' +
          (i + 1) +
          " / " +
          nextItems.length +
          "</small>"
        : "") +
      "</div>" +
      step(1, "다음 마감 보기", "›")
    : "<span>선택한 조건에 다가오는 마감이 없습니다.</span>";
}
function stepNext(by: number) {
  if (nextItems.length < 2) return;
  const i = Math.max(
    0,
    nextItems.findIndex((o) => occurrenceKey(o) === nextKey),
  );
  nextKey = occurrenceKey(
    nextItems[(i + by + nextItems.length) % nextItems.length],
  );
  paintNext(nextItems);
  tick();
  document
    .querySelector<HTMLElement>('#next-face [data-step="' + by + '"]')
    ?.focus({ preventScroll: true });
}
function render() {
  controls();
  if (!snapshot) return;
  const now = Date.now();
  const displayed = new Map(
    snapshot.conferences.map((c) => [
      c.id,
      displayedOccurrence(stamps.get(c.id)!, now, !!c.announced),
    ]),
  );
  presentation.count([...displayed.values()], now);
  const scope = (
    Object.hasOwn(tileNames, params.get("scope") ?? "")
      ? params.get("scope")
      : "all"
  ) as Scope;
  const query = (params.get("q") ?? "").trim().toLowerCase(),
    tiers = params.get("tier") ?? "";
  // The search box narrows the list and the next-deadline strip; the calendar keeps every other filter but not the search, and the map always shows every conference.
  const unsearched = snapshot.conferences.filter(
    (c) =>
      tileMatches(displayed.get(c.id), scope, now) &&
      (!tiers || tiers.includes(String(c.tier))) &&
      (!field.value || field.value === c.field) &&
      (!params.has("ai") || c.ai45) &&
      (!params.has("stars") || stars.has(c.id)),
  );
  const entries = query
    ? unsearched.filter((c) =>
        [c.abbr, c.name, c.summary, c.field, ...c.keywords, ...c.aliases]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
    : unsearched;
  const rows: { c: Entry; o: Occurrence | undefined; g: number }[] = [],
    all: Occurrence[] = [];
  for (const c of entries) {
    all.push(...stamps.get(c.id)!);
    const chosen = displayed.get(c.id);
    rows.push({ c, o: chosen, g: group(chosen, now) });
  }
  all.sort((a, b) => a.t - b.t);
  const everything = snapshot.conferences
    .flatMap((c) => stamps.get(c.id)!)
    .sort((a, b) => a.t - b.t);
  const upcoming = all.filter((o) => o.t >= now);
  paintNext(upcoming, now);
  updateAgenda(
    everything,
    months,
    snapshot.conferences,
    query
      ? unsearched
          .flatMap((c) => stamps.get(c.id)!)
          .sort((a, b) => a.t - b.t)
      : all,
  );
  const missing = params.get("missing");
  if (missing) {
    const ids = byHost(
      hostEditions(entries, all, missing === "all" ? "" : missing),
    ).missing;
    for (let i = rows.length - 1; i >= 0; i--)
      if (!ids.has(rows[i].c.id)) rows.splice(i, 1);
  }
  rows.sort(
    (a, b) =>
      a.g - b.g ||
      (sort.value === "tier" ? a.c.tier - b.c.tier : 0) ||
      (sort.value === "name" ? a.c.abbr.localeCompare(b.c.abbr) : 0) ||
      (a.g === 5 ? -1 : 1) * ((a.o?.t ?? Infinity) - (b.o?.t ?? Infinity)) ||
      a.c.abbr.localeCompare(b.c.abbr),
  );
  const changed = new Set(
    changes.filter((ch) => recent(ch, now)).map((ch) => ch.id),
  );
  const total = snapshot.conferences.length;
  const filtered =
    scope !== "all" ||
    missing ||
    query ||
    tiers ||
    field.value ||
    params.has("ai") ||
    params.has("stars");
  const count = filtered ? `${total}개 중 ${rows.length}개` : `학회 ${total}개`;
  $("result-count").textContent = count;
  const listMarkup =
    groupNames
      .map((name, i) => {
        const members = rows.filter((row) => row.g === i);
        if (!members.length) return "";
        return (
          '<details class="schedule-group" ' +
          (folded.get(i) ? "" : "open ") +
          'data-group="' +
          i +
          '"><summary class="group-heading">' +
          name +
          " (" +
          members.length +
          '개)</summary><div class="group-members">' +
          members
            .map(({ c, o, g }) =>
              (presentation.view() === "cards"
                ? conferenceCard
                : conferenceRow)(
                c,
                o,
                g,
                now,
                changed.has(c.id),
                stars.has(c.id),
              ),
            )
            .join("") +
          "</div></details>"
        );
      })
      .join("") ||
    "<p>선택한 조건에 맞는 학회가 없습니다. 필터를 초기화해 전체 일정을 확인하세요.</p>";
  if (listMarkup !== previousList) {
    rowsContainer.innerHTML = listMarkup;
    previousList = listMarkup;
  }
  nextDeadlineChange = Math.min(
    nextMidnight(now),
    ...upcoming.map((o) => o.t + 1),
  );
  nextRender = Math.min(nextDeadlineChange, now + 60000);
  tick();
}
function refreshSchedule() {
  const focused = document.activeElement as HTMLElement | null;
  const row = focused?.closest<HTMLElement>(".conf-row");
  render();
  if (!focused || focused.isConnected) return;
  let restore: HTMLElement | null = null;
  if (row)
    restore =
      document
        .getElementById(row.id)
        ?.querySelector(focused.matches(".star") ? ".star" : ".row-main") ??
      null;
  else if (focused.dataset.step)
    restore = document.querySelector(
      '#next-face [data-step="' + focused.dataset.step + '"]',
    );
  else if (focused.dataset.open)
    restore = document.querySelector("#next-face .face-link");
  restore?.focus({ preventScroll: true });
}
function paintLog() {
  const pages = Math.max(1, Math.ceil(logLines.length / logPageSize));
  logPage = Math.min(Math.max(logPage, 0), pages - 1);
  const log =
    logLines
      .slice(logPage * logPageSize, (logPage + 1) * logPageSize)
      .join("") ||
    '<tr><td colspan="4" class="log-none">기록된 마감 변경이 없습니다.</td></tr>';
  if (log !== previousLog) {
    $("update-log").innerHTML = log;
    previousLog = log;
  }
  // A short last page keeps the height of a full one, so the footer under the table stays put while paging.
  const box = $("update-log").closest<HTMLElement>(".update-log")!;
  const full = logLines.length - logPage * logPageSize >= logPageSize;
  box.style.minHeight = "";
  if (full) logHeight = box.offsetHeight;
  else if (pages > 1 && logHeight) box.style.minHeight = logHeight + "px";
  $("log-pager").hidden = pages < 2;
  $("log-page").textContent = logPage + 1 + " / " + pages;
  for (const btn of document.querySelectorAll<HTMLButtonElement>(
    "[data-log-page]",
  ))
    btn.disabled =
      btn.dataset.logPage === "-1" ? logPage === 0 : logPage === pages - 1;
}
addEventListener("resize", () => {
  logHeight = 0;
  paintLog();
});
function stepLog(by: number) {
  logPage += by;
  paintLog();
  // A button that just reached its end is disabled and drops the focus, so the other arrow takes it.
  if (document.activeElement === document.body)
    document
      .querySelector<HTMLElement>("[data-log-page]:not(:disabled)")
      ?.focus({ preventScroll: true });
}
function paintBulletin() {
  if (!snapshot) return;
  const list = bulletins(changes.filter((ch) => recent(ch, Date.now())));
  bulletinCount = list.length;
  bulletinAt = Math.min(bulletinAt, Math.max(0, list.length - 1));
  const markup = bulletinMarkup(list, bulletinAt, snapshot.conferences);
  if (markup !== previousBulletin) {
    $("bulletin").innerHTML = markup;
    $("bulletin").hidden = false;
    previousBulletin = markup;
  }
}
function stepBulletin(by: number) {
  if (bulletinCount < 2) return;
  bulletinAt = (bulletinAt + by + bulletinCount) % bulletinCount;
  paintBulletin();
  document
    .querySelector<HTMLElement>('#bulletin [data-bulletin="' + by + '"]')
    ?.focus({ preventScroll: true });
}
function paintHealth() {
  if (!snapshot || !lastSync) return;
  const checkedAt = lastRun?.time ?? snapshot.collectedAt;
  const label = lastRun ? "마지막 성공 수집" : "마지막 저장";
  $("checked").innerHTML =
    label +
    '　<time datetime="' +
    html(checkedAt) +
    '">' +
    zoned(checkedAt) +
    "</time>";
  $("browser-checked").textContent = "브라우저 확인　" + zoned(lastSync);
  logLines = updateLogLines(
    updateLog(collectionRuns(), changes),
    snapshot.conferences,
  );
  paintLog();
  paintBulletin();
  const hours = collectionDelay(lastRun?.time ?? snapshot.collectedAt);
  const delay = $("collection-delay");
  const status =
    lastRun && healthVerified
      ? hours
        ? "마지막 확인 " + hours + "시간 전. 자동 수집이 지연되고 있습니다."
        : ""
      : "최근 수집 기록을 확인할 수 없습니다." +
        (hours
          ? " 마지막 확인 " +
            hours +
            "시간 전입니다. 자동 수집이 지연될 수 있습니다."
          : "");
  if (delay.textContent !== status) delay.textContent = status;
  delay.hidden = !status;
}
function tick() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-clock]"))
    el.textContent =
      remaining(Number(el.dataset.clock) - Date.now(), true) + " 남음";
  const clock = zoned(Date.now(), nowFormat, true);
  if ($("zone-now").textContent !== clock) $("zone-now").textContent = clock;
}
const nowFormat: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};
// Changing the reference zone moves dates between days and months, so the calendar's range is rebuilt too.
zoneSelect.value = currentZone();
zoneSelect.onchange = () => {
  const zone = chooseZone(zoneSelect.value);
  months = monthRange([...stamps.values()].flat());
  setFilter("tz", zone === "kst" ? "" : zone);
  paintHealth();
  if (snapshot)
    refreshDetails(
      snapshot.conferences,
      changes,
      snapshot.collectedAt,
      lastCollection,
    );
};
document.addEventListener("click", (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>("button");
  if (!btn) {
    const target = e.target as Element;
    if (!target.closest("a") && !getSelection()?.toString())
      target
        .closest(".conf-row")
        ?.querySelector<HTMLButtonElement>(".row-main")
        ?.click();
    return;
  }
  const { star, open, tier: n } = btn.dataset;
  if (btn.dataset.step) return stepNext(Number(btn.dataset.step));
  if (btn.dataset.logPage) return stepLog(Number(btn.dataset.logPage));
  if (btn.dataset.bulletin) return stepBulletin(Number(btn.dataset.bulletin));
  if (btn.dataset.ics && snapshot) {
    const head = btn
      .closest("article")
      ?.querySelector<HTMLElement>(".row-main");
    const c = snapshot.conferences.find((x) => x.id === head?.dataset.open);
    const est = head?.dataset.estimate === "1";
    const r =
      (est ? c?.estimates : c?.rounds)?.find(
        (x) =>
          x.year === Number(head?.dataset.year) &&
          x.slot === Number(head?.dataset.slot),
      ) ??
      (c?.announced?.year === Number(head?.dataset.year)
        ? c.announced
        : undefined);
    const d = cardDates(r, est).find((x) => x.kind === btn.dataset.ics);
    if (c && r && d)
      downloadIcs(
        c.abbr + "-" + r.year + "-" + d.kind,
        milestoneCalendar(c, r, d, est),
      );
    return;
  }
  if (n) {
    const t = new Set(params.get("tier") ?? "");
    if (t.has(n)) t.delete(n);
    else t.add(n);
    setFilter("tier", [...t].sort().join(""));
  }
  if (star) {
    if (stars.has(star)) stars.delete(star);
    else stars.add(star);
    try {
      localStorage.setItem("starred-conferences", JSON.stringify([...stars]));
    } catch {}
    render();
    document
      .querySelector<HTMLButtonElement>('[data-star="' + star + '"]')
      ?.focus();
  }
  if (open && snapshot) {
    const c = snapshot.conferences.find((c) => c.id === open);
    if (c) {
      showDetails(c, changes, snapshot.collectedAt, lastCollection, {
        year: Number(btn.dataset.year),
        slot: Number(btn.dataset.slot),
        estimated: btn.dataset.estimate === "1",
      });
      tick();
    }
  }
});
input.oninput = () => setFilter("q", input.value);
field.onchange = () => setFilter("field", field.value);
sort.onchange = () => setFilter("sort", sort.value);
$("ai").onclick = () => toggle("ai");
$("stars").onclick = () => toggle("stars");
$("clear").onclick = reset;
$("missing-hosts").onclick = () => {
  setFilter("missing", $("missing-hosts").dataset.mode ?? "all");
};
setupDialog();
async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(new URL(path, document.baseURI), {
    cache: "no-store",
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
async function sync() {
  if (loading) return;
  loading = true;
  try {
    const [data, log] = await Promise.all([
      fetchJson<Snapshot>("deadlines.json"),
      fetchJson<Change[]>("changes.json"),
    ]);
    if (
      data.conferences.length !== 194 ||
      !Array.isArray(log) ||
      !data.collectedAt
    )
      throw Error("Incomplete snapshot");
    const old = snapshot;
    if (
      !old ||
      old.collectedAt !== data.collectedAt ||
      JSON.stringify(log) !== JSON.stringify(changes)
    ) {
      const seen = new Set(changes.map((ch) => JSON.stringify(ch))),
        fresh = log.filter((ch) => !seen.has(JSON.stringify(ch)));
      snapshot = data;
      changes = log;
      for (const c of data.conferences) stamps.set(c.id, events(c));
      months = monthRange([...stamps.values()].flat());
      field.innerHTML =
        '<option value="">전체 분야</option>' +
        [...new Set(data.conferences.map((c) => c.field))]
          .sort()
          .map((f) => "<option>" + html(f) + "</option>")
          .join("");
      const key = aiKey(data.conferences);
      $("ai-key-count").textContent = key.count;
      $("ai-key-list").innerHTML = key.list;
      refreshSchedule();
      paintBulletin();
      tick();
      if (old && fresh.length) {
        const ch = fresh.at(-1)!,
          c = data.conferences.find((c) => c.id === ch.id)!;
        notice(
          changeText(c, ch) +
            (fresh.length > 1 ? " 외 " + (fresh.length - 1) + "건" : ""),
        );
      }
    }
    lastSync = Date.now();
    const checked = await latestCollection();
    lastRun = checked.record;
    healthVerified = checked.verified;
    lastCollection = lastRun?.time ?? "";
    paintHealth();
    refreshDetails(data.conferences, log, data.collectedAt, lastCollection);
    tick();
  } catch {
    const msg =
      "일정을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도하세요.";
    if (snapshot) notice(msg + " 이전 일정을 표시합니다.");
    else {
      $("rows").innerHTML =
        "<p>" +
        msg +
        '</p><button class="btn btn--secondary" id="retry">다시 시도</button>';
      $("next-face").textContent = msg;
      $("retry").onclick = sync;
    }
  } finally {
    loading = false;
  }
}
void sync();
setInterval(sync, 300000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void sync();
});
setInterval(() => {
  if (snapshot && Date.now() >= nextRender) {
    const deadlineChanged = Date.now() >= nextDeadlineChange;
    refreshSchedule();
    if (deadlineChanged)
      refreshDetails(
        snapshot.conferences,
        changes,
        snapshot.collectedAt,
        lastCollection,
      );
    paintHealth();
  } else tick();
}, 1000);
