'use strict';

// Denmark Funktionærloven (LBK nr 1002 af 24/08/2017) & Lejeloven (LBK nr 891 af 04/07/2025 / nr 341 af 22/03/2022)
// Pure deterministic calculation engine. Zero DOM dependencies; safe in Browser & Node.
// All date math uses Date.UTC() to avoid DST +-1 day drift; all currency math uses integer øre (1 DKK = 100 øre).

const LAW_META = Object.freeze({
  region: 'DK',
  taxYear: '2025-2026',
  effectiveFrom: '2022-07-01',
  reviewDue: '2027-01-01',
  authority: 'Beskæftigelsesministeriet & Social- og Boligministeriet (Retsinformation)',
  officialUrl: 'https://www.retsinformation.dk/eli/lta/2017/1002'
});

const MS_PER_DAY = 86_400_000;
const MAX_SALARY_ORE = 100_000_000_00; // 100,000,000.00 kr.

function pad2(n) {
  return String(n).padStart(2, '0');
}

function parseIsoDateUTC(iso) {
  if (typeof iso !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return { y, m: mo, d, ms: dt.getTime() };
}

function formatIsoUTC(y, m, d) {
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
}

function msToIsoUTC(ms) {
  const dt = new Date(ms);
  return formatIsoUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function todayIsoUTC(nowMs = Date.now()) {
  const dt = new Date(nowMs);
  return formatIsoUTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function daysInMonthUTC(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function lastDayOfMonthUTC(y, m) {
  return formatIsoUTC(y, m, daysInMonthUTC(y, m));
}

function addDaysUTC(iso, days) {
  const p = parseIsoDateUTC(iso);
  if (!p) return null;
  return msToIsoUTC(p.ms + days * MS_PER_DAY);
}

// Shifts (y, m) by deltaMonths and clamps day to the target month's length.
function addMonthsClampedUTC(iso, deltaMonths) {
  const p = parseIsoDateUTC(iso);
  if (!p) return null;
  const totalMonths = p.y * 12 + (p.m - 1) + deltaMonths;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = ((totalMonths % 12) + 12) % 12 + 1;
  const clampedD = Math.min(p.d, daysInMonthUTC(targetY, targetM));
  return formatIsoUTC(targetY, targetM, clampedD);
}

// End of the month that is `noticeMonths` full months after the month of `noticeIso`
// (Funktionærloven "til fratræden ved en måneds udgang").
function addMonthsEndOfMonthUTC(noticeIso, noticeMonths) {
  const p = parseIsoDateUTC(noticeIso);
  if (!p) return null;
  const totalMonths = p.y * 12 + (p.m - 1) + noticeMonths;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = ((totalMonths % 12) + 12) % 12 + 1;
  return lastDayOfMonthUTC(targetY, targetM);
}

function daysBetweenUTC(startIso, endIso) {
  const a = parseIsoDateUTC(startIso);
  const b = parseIsoDateUTC(endIso);
  if (!a || !b) return 0;
  return Math.round((b.ms - a.ms) / MS_PER_DAY);
}

// Seniority duration (years, months, days) inclusive of endIso when startIso <= endIso.
function seniorityBreakdownUTC(startIso, endIso) {
  const s = parseIsoDateUTC(startIso);
  const e = parseIsoDateUTC(endIso);
  if (!s || !e || e.ms < s.ms) return { years: 0, months: 0, days: 0, totalDays: 0 };
  const totalDays = Math.round((e.ms - s.ms) / MS_PER_DAY) + 1;
  // Measure completed calendar years and months from startIso up to endIso + 1 day (inclusive anniversary).
  const endNext = parseIsoDateUTC(addDaysUTC(endIso, 1));
  let years = endNext.y - s.y;
  let months = endNext.m - s.m;
  let days = endNext.d - s.d;
  if (days < 0) {
    months -= 1;
    const prevM = endNext.m === 1 ? 12 : endNext.m - 1;
    const prevY = endNext.m === 1 ? endNext.y - 1 : endNext.y;
    days += daysInMonthUTC(prevY, prevM);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days, totalDays };
}

function clampOre(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_SALARY_ORE, Math.max(0, Math.round(n)));
}

function parseDkkToOre(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? clampOre(Math.round(raw * 100), 0) : 0;
  }
  const s = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!s) return 0;
  // Support Danish "42.000,50" or standard "42000.50"
  let normalized = s;
  if (s.includes(',') && s.includes('.')) {
    normalized = s.lastIndexOf(',') > s.lastIndexOf('.')
      ? s.replaceAll('.', '').replace(',', '.')
      : s.replaceAll(',', '');
  } else if (s.includes(',')) {
    normalized = s.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    normalized = s.replaceAll('.', '');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return clampOre(Math.round(num * 100), 0);
}

function isLawReviewDue(referenceIso = todayIsoUTC()) {
  const ref = parseIsoDateUTC(referenceIso);
  const due = parseIsoDateUTC(LAW_META.reviewDue);
  if (!ref || !due) return false;
  return ref.ms > due.ms;
}

// Bracket thresholds (cumulative employment including notice period):
// 1 mo if expiry <= 6 mo ceiling; 3 mo if <= 3 yr; 4 mo if <= 6 yr; 5 mo if <= 9 yr; else 6 mo.
const EMPLOYER_BRACKETS = Object.freeze([
  Object.freeze({ noticeMonths: 1, limitMonths: 6, labelKey: 'bracket1' }),
  Object.freeze({ noticeMonths: 3, limitMonths: 36, labelKey: 'bracket3' }),
  Object.freeze({ noticeMonths: 4, limitMonths: 72, labelKey: 'bracket4' }),
  Object.freeze({ noticeMonths: 5, limitMonths: 108, labelKey: 'bracket5' }),
  Object.freeze({ noticeMonths: 6, limitMonths: Infinity, labelKey: 'bracket6' })
]);

function bracketCeilingIso(startIso, limitMonths) {
  if (!Number.isFinite(limitMonths)) return null;
  const anniv = addMonthsClampedUTC(startIso, limitMonths);
  return addDaysUTC(anniv, -1);
}

function findNextJumpDeadline(startIso, noticeIso, currentBracketIndex) {
  const cur = EMPLOYER_BRACKETS[currentBracketIndex];
  const next = EMPLOYER_BRACKETS[currentBracketIndex + 1];
  if (!cur || !next || !Number.isFinite(cur.limitMonths)) return null;
  const ceilingIso = bracketCeilingIso(startIso, cur.limitMonths);
  const ceilingP = parseIsoDateUTC(ceilingIso);
  const noticeP = parseIsoDateUTC(noticeIso);
  if (!ceilingP || !noticeP) return null;

  // Find latest month whose end-of-month expiry is <= ceilingIso
  let y = noticeP.y;
  let m = noticeP.m;
  let lastValidEndOfMonth = null;
  for (let i = 0; i < 140; i++) {
    const candidateNotice = lastDayOfMonthUTC(y, m);
    const candidateExpiry = addMonthsEndOfMonthUTC(candidateNotice, cur.noticeMonths);
    if (parseIsoDateUTC(candidateExpiry).ms <= ceilingP.ms) {
      lastValidEndOfMonth = candidateNotice;
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    } else {
      break;
    }
  }
  if (!lastValidEndOfMonth) return null;
  return {
    lastNoticeDate: lastValidEndOfMonth,
    jumpEffectiveDate: addDaysUTC(lastValidEndOfMonth, 1),
    nextNoticeMonths: next.noticeMonths,
    daysUntilDeadline: daysBetweenUTC(noticeIso, lastValidEndOfMonth)
  };
}

function calculateJobNotice(input = {}) {
  const party = input.party === 'employee' ? 'employee' : 'employer';
  const startDate = parseIsoDateUTC(input.startDate) ? input.startDate : '2024-02-01';
  const rawNoticeDate = parseIsoDateUTC(input.noticeDate) ? input.noticeDate : todayIsoUTC();
  const dateOrderAdjusted = parseIsoDateUTC(rawNoticeDate).ms < parseIsoDateUTC(startDate).ms;
  const noticeDate = dateOrderAdjusted ? startDate : rawNoticeDate;

  const probationRequested = Boolean(input.probation);
  const rule120Requested = Boolean(input.rule120);
  const customEmployeeMonths = [1, 2, 3].includes(Number(input.customEmployeeMonths))
    ? Number(input.customEmployeeMonths)
    : 1;
  const monthlySalaryOre = clampOre(input.monthlySalaryOre, 0);

  let noticeMonths = 1;
  let noticeDays = null;
  let isEndOfMonth = true;
  let ruleCode = 'employee_standard';
  let probationActive = false;
  let probationExpired = false;
  let rule120Active = false;
  let bracketIndex = 0;
  let lastWorkingDate = addMonthsEndOfMonthUTC(noticeDate, 1);
  let nextJump = null;

  const probationCeiling = bracketCeilingIso(startDate, 3);

  if (party === 'employee') {
    noticeMonths = customEmployeeMonths;
    ruleCode = customEmployeeMonths > 1 ? 'employee_extended' : 'employee_standard';
    lastWorkingDate = addMonthsEndOfMonthUTC(noticeDate, noticeMonths);
  } else {
    // Employer terminates
    if (probationRequested) {
      const probationEnd = addDaysUTC(noticeDate, 14);
      if (parseIsoDateUTC(probationEnd).ms <= parseIsoDateUTC(probationCeiling).ms) {
        probationActive = true;
        noticeMonths = 0;
        noticeDays = 14;
        isEndOfMonth = false;
        ruleCode = 'probation_14d';
        lastWorkingDate = probationEnd;
      } else {
        probationExpired = true;
      }
    }

    if (!probationActive && rule120Requested) {
      rule120Active = true;
      noticeMonths = 1;
      ruleCode = 'rule_120';
      lastWorkingDate = addMonthsEndOfMonthUTC(noticeDate, 1);
    } else if (!probationActive) {
      for (let i = 0; i < EMPLOYER_BRACKETS.length; i++) {
        const b = EMPLOYER_BRACKETS[i];
        const candidateExpiry = addMonthsEndOfMonthUTC(noticeDate, b.noticeMonths);
        const ceilingIso = bracketCeilingIso(startDate, b.limitMonths);
        if (!ceilingIso || parseIsoDateUTC(candidateExpiry).ms <= parseIsoDateUTC(ceilingIso).ms) {
          bracketIndex = i;
          noticeMonths = b.noticeMonths;
          lastWorkingDate = candidateExpiry;
          ruleCode = b.labelKey;
          break;
        }
      }
      nextJump = findNextJumpDeadline(startDate, noticeDate, bracketIndex);
    }
  }

  const seniorityAtNotice = seniorityBreakdownUTC(startDate, noticeDate);
  const seniorityAtExit = seniorityBreakdownUTC(startDate, lastWorkingDate);

  // § 2a Severance pay: 12 years -> 1 month, 17 years -> 3 months (employer termination only, measured at exit)
  let severanceMonths = 0;
  if (party === 'employer') {
    const ceiling17 = bracketCeilingIso(startDate, 17 * 12);
    const ceiling12 = bracketCeilingIso(startDate, 12 * 12);
    const exitMs = parseIsoDateUTC(lastWorkingDate).ms;
    if (exitMs > parseIsoDateUTC(ceiling17).ms) severanceMonths = 3;
    else if (exitMs > parseIsoDateUTC(ceiling12).ms) severanceMonths = 1;
  }

  const totalCalendarDays = daysBetweenUTC(noticeDate, lastWorkingDate);
  const noticeSalaryOre = probationActive
    ? Math.round((monthlySalaryOre * 14) / 30)
    : noticeMonths * monthlySalaryOre;
  const severanceOre = severanceMonths * monthlySalaryOre;

  return {
    party,
    startDate,
    noticeDate,
    dateOrderAdjusted,
    lastWorkingDate,
    isEndOfMonth,
    noticeMonths,
    noticeDays,
    ruleCode,
    probationRequested,
    probationActive,
    probationExpired,
    probationCeiling,
    rule120Active,
    customEmployeeMonths,
    nextJump,
    seniorityAtNotice,
    seniorityAtExit,
    severanceMonths,
    monthlySalaryOre,
    noticeSalaryOre,
    severanceOre,
    totalCalendarDays
  };
}

function calculateRentNotice(input = {}) {
  const noticeDate = parseIsoDateUTC(input.noticeDate) ? input.noticeDate : todayIsoUTC();
  const rentMonths = [1, 3, 12].includes(Number(input.rentMonths)) ? Number(input.rentMonths) : 3;
  const moveOut14Days = Boolean(input.moveOut14Days);
  const monthlyRentOre = clampOre(input.monthlyRentOre, 0);

  const leaseEndDate = addMonthsEndOfMonthUTC(noticeDate, rentMonths);
  const officialTerminationFirst = addDaysUTC(leaseEndDate, 1);
  const keyHandoverDate = moveOut14Days ? addDaysUTC(officialTerminationFirst, -14) : leaseEndDate;
  const totalRentOre = rentMonths * monthlyRentOre;
  const totalCalendarDays = daysBetweenUTC(noticeDate, leaseEndDate);

  return {
    noticeDate,
    rentMonths,
    moveOut14Days,
    leaseEndDate,
    officialTerminationFirst,
    keyHandoverDate,
    monthlyRentOre,
    totalRentOre,
    totalCalendarDays
  };
}

// Given target move-out / job exit date, calculate the latest date to submit apartment notice
// so lease ends on or right after that exit month without double rent.
function calculateSyncRentDeadline(jobLastWorkingDate, rentMonths = 3, moveOut14Days = false) {
  const p = parseIsoDateUTC(jobLastWorkingDate);
  if (!p) return null;
  const targetLeaseEnd = lastDayOfMonthUTC(p.y, p.m);
  const totalMonths = p.y * 12 + (p.m - 1) - rentMonths;
  const noticeY = Math.floor(totalMonths / 12);
  const noticeM = ((totalMonths % 12) + 12) % 12 + 1;
  const latestNoticeDate = lastDayOfMonthUTC(noticeY, noticeM);
  const officialTerminationFirst = addDaysUTC(targetLeaseEnd, 1);
  const keyHandoverDate = moveOut14Days ? addDaysUTC(officialTerminationFirst, -14) : targetLeaseEnd;
  return {
    targetLeaseEnd,
    latestNoticeDate,
    officialTerminationFirst,
    keyHandoverDate,
    rentMonths
  };
}

function defaultState() {
  return {
    activeTab: 'job',
    party: 'employer',
    startDate: '2024-02-01',
    noticeDate: todayIsoUTC(),
    monthlySalaryOre: 4200000, // 42.000,00 kr.
    probation: false,
    rule120: false,
    customEmployeeMonths: 1,
    rentNoticeDate: todayIsoUTC(),
    rentMonths: 3,
    moveOut14Days: false,
    monthlyRentOre: 1150000 // 11.500,00 kr.
  };
}

function normalizeState(raw = {}) {
  const base = defaultState();
  return {
    activeTab: ['job', 'rent', 'result'].includes(raw.activeTab) ? raw.activeTab : base.activeTab,
    party: raw.party === 'employee' ? 'employee' : 'employer',
    startDate: parseIsoDateUTC(raw.startDate) ? raw.startDate : base.startDate,
    noticeDate: parseIsoDateUTC(raw.noticeDate) ? raw.noticeDate : base.noticeDate,
    monthlySalaryOre: clampOre(raw.monthlySalaryOre, base.monthlySalaryOre),
    probation: Boolean(raw.probation),
    rule120: Boolean(raw.rule120),
    customEmployeeMonths: [1, 2, 3].includes(Number(raw.customEmployeeMonths)) ? Number(raw.customEmployeeMonths) : 1,
    rentNoticeDate: parseIsoDateUTC(raw.rentNoticeDate) ? raw.rentNoticeDate : base.rentNoticeDate,
    rentMonths: [1, 3, 12].includes(Number(raw.rentMonths)) ? Number(raw.rentMonths) : 3,
    moveOut14Days: Boolean(raw.moveOut14Days),
    monthlyRentOre: clampOre(raw.monthlyRentOre, base.monthlyRentOre)
  };
}

function formatDkkFromOre(ore, lang = 'da') {
  const safeOre = clampOre(ore, 0);
  const kr = Math.floor(safeOre / 100);
  const remOre = safeOre % 100;
  const groupSep = lang === 'da' ? '.' : ',';
  const decSep = lang === 'da' ? ',' : '.';
  const krStr = String(kr).replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  return remOre === 0
    ? `${krStr} kr.`
    : `${krStr}${decSep}${pad2(remOre)} kr.`;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_DA = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'];

function formatDateHuman(iso, lang = 'da') {
  const p = parseIsoDateUTC(iso);
  if (!p) return '—';
  return lang === 'da'
    ? `${p.d}. ${MONTHS_DA[p.m - 1]} ${p.y}`
    : `${p.d} ${MONTHS_EN[p.m - 1]} ${p.y}`;
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    EMPLOYER_BRACKETS,
    parseIsoDateUTC,
    todayIsoUTC,
    addDaysUTC,
    addMonthsClampedUTC,
    addMonthsEndOfMonthUTC,
    daysBetweenUTC,
    seniorityBreakdownUTC,
    isLawReviewDue,
    parseDkkToOre,
    formatDkkFromOre,
    formatDateHuman,
    calculateJobNotice,
    calculateRentNotice,
    calculateSyncRentDeadline,
    defaultState,
    normalizeState
  };
}
