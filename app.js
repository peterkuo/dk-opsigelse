'use strict';

const el = id => document.getElementById(id);
const STORAGE_KEY = 'dk-opsigelse.state.v1';
const LANG_KEY = 'dk-opsigelse.language';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoHandler = null;
let isDirtyEditing = false;

function isSafeToReload() {
  return !isDirtyEditing;
}

function showToast(message, options = {}) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (typeof options.onUndo === 'function') {
    undoHandler = options.onUndo;
    toastUndo.hidden = false;
  } else {
    undoHandler = null;
    toastUndo.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  const duration = options.onUndo ? 4500 : (options.durationMs || 1800);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    undoHandler = null;
    toastUndo.hidden = true;
  }, duration);
}

toastUndo.onclick = () => {
  const fn = undoHandler;
  undoHandler = null;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
  toastUndo.hidden = true;
  if (fn) fn();
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

function saveState(st) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

let state = loadState();
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatSeniority(b, t) {
  return t.yearsMonths.replaceAll('{y}', String(b.years)).replaceAll('{m}', String(b.months));
}

function formatDkkInput(ore, lang) {
  if (!ore) return '';
  const kr = Math.floor(ore / 100);
  const rem = ore % 100;
  const gSep = lang === 'da' ? '.' : ',';
  const dSep = lang === 'da' ? ',' : '.';
  const krStr = String(kr).replace(/\B(?=(\d{3})+(?!\d))/g, gSep);
  return rem === 0 ? krStr : `${krStr}${dSep}${String(rem).padStart(2, '0')}`;
}

function setActiveTab(tab) {
  const validTab = ['job', 'rent', 'result'].includes(tab) ? tab : 'job';
  state.activeTab = validTab;
  const isDesktop = typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches;
  const leftTab = (isDesktop && validTab === 'result') ? 'job' : validTab;

  const panels = {
    job: el('panelJob'),
    rent: el('panelRent'),
    result: el('panelResult')
  };
  const buttons = {
    job: el('tabJob'),
    rent: el('tabRent'),
    result: el('tabResult')
  };
  for (const key of ['job', 'rent', 'result']) {
    const active = isDesktop ? (key === leftTab || key === 'result') : (key === validTab);
    panels[key].classList.toggle('is-active', active);
    buttons[key].setAttribute('aria-selected', String(key === (isDesktop ? leftTab : validTab)));
  }
  const miniBtn = el('miniSummaryBtn');
  if (miniBtn) miniBtn.hidden = validTab === 'result';
}

function syncInputsFromState() {
  const lang = currentLang();
  el('partyEmployer').classList.toggle('is-selected', state.party === 'employer');
  el('partyEmployer').setAttribute('aria-pressed', String(state.party === 'employer'));
  el('partyEmployee').classList.toggle('is-selected', state.party === 'employee');
  el('partyEmployee').setAttribute('aria-pressed', String(state.party === 'employee'));

  el('startDate').value = state.startDate;
  el('noticeDate').value = state.noticeDate;
  el('monthlySalary').value = formatDkkInput(state.monthlySalaryOre, lang);
  el('probationCheck').checked = state.probation;
  el('rule120Check').checked = state.rule120;
  el('customEmpMonths').value = String(state.customEmployeeMonths);

  el('employerExceptions').hidden = state.party === 'employee';
  el('employeeExceptions').hidden = state.party === 'employer';

  el('rentNoticeDate').value = state.rentNoticeDate;
  el('rentMonthsSelect').value = String(state.rentMonths);
  el('monthlyRent').value = formatDkkInput(state.monthlyRentOre, lang);
  el('moveOut14Check').checked = state.moveOut14Days;
  el('rent14Hint').hidden = !state.moveOut14Days;
}

function renderResults() {
  const lang = currentLang();
  const t = messages[lang];
  const job = calculateJobNotice(state);
  const rent = calculateRentNotice({
    noticeDate: state.rentNoticeDate,
    rentMonths: state.rentMonths,
    moveOut14Days: state.moveOut14Days,
    monthlyRentOre: state.monthlyRentOre
  });
  const sync = calculateSyncRentDeadline(job.lastWorkingDate, state.rentMonths, state.moveOut14Days);

  // Law review banner (R130)
  const reviewBanner = el('lawReviewBanner');
  if (isLawReviewDue()) {
    el('lawReviewText').textContent = t.lawReviewBanner.replaceAll('{year}', LAW_META.taxYear);
    reviewBanner.hidden = false;
  } else {
    reviewBanner.hidden = true;
  }

  // Inline hints for probation/date adjustment
  const hint = el('jobInputHint');
  if (job.probationExpired) {
    hint.textContent = t.probationExpiredHint.replaceAll('{ceiling}', formatDateHuman(job.probationCeiling, lang));
    hint.hidden = false;
  } else if (job.dateOrderAdjusted) {
    hint.textContent = t.dateAdjustedHint;
    hint.hidden = false;
  } else {
    hint.hidden = true;
  }

  const noticeText = job.probationActive
    ? t.daysUnit.replaceAll('{n}', '14')
    : t.monthsUnit.replaceAll('{n}', String(job.noticeMonths));

  const lastWorkingHuman = formatDateHuman(job.lastWorkingDate, lang);
  el('miniSummaryValue').textContent = `${lastWorkingHuman} (${noticeText})`;
  el('noticeBadge').textContent = noticeText;
  el('outJobExitDate').textContent = lastWorkingHuman;
  el('outJobRule').textContent = t['ruleDesc_' + job.ruleCode] || job.ruleCode;

  el('outRentEndDate').textContent = formatDateHuman(rent.leaseEndDate, lang);
  el('outRentSub').textContent = rent.monthlyRentOre > 0
    ? `${t.monthsUnit.replaceAll('{n}', String(rent.rentMonths))} · ${formatDkkFromOre(rent.totalRentOre, lang)}`
    : t.monthsUnit.replaceAll('{n}', String(rent.rentMonths));

  el('factNoticePeriod').textContent = noticeText;
  el('factSeniorityNotice').textContent = formatSeniority(job.seniorityAtNotice, t);
  el('factSeniorityExit').textContent = formatSeniority(job.seniorityAtExit, t);
  el('factSeverance').textContent = job.severanceMonths > 0
    ? `${t.monthsUnit.replaceAll('{n}', String(job.severanceMonths))} (${formatDkkFromOre(job.severanceOre, lang)})`
    : t.noneValue;
  el('factNoticeSalary').textContent = job.monthlySalaryOre > 0
    ? formatDkkFromOre(job.noticeSalaryOre, lang)
    : '—';
  el('factKeyHandover').textContent = formatDateHuman(rent.keyHandoverDate, lang);

  // Next jump / active clause alert
  if (job.probationActive) {
    el('jumpAlertText').textContent = t.nextJumpProbation
      .replaceAll('{ceiling}', formatDateHuman(job.probationCeiling, lang));
  } else if (job.rule120Active) {
    el('jumpAlertText').textContent = t.nextJumpRule120;
  } else if (job.party === 'employee') {
    el('jumpAlertText').textContent = t.nextJumpEmployee
      .replaceAll('{n}', String(job.noticeMonths));
  } else if (job.nextJump) {
    el('jumpAlertText').textContent = t.nextJumpText
      .replaceAll('{deadline}', formatDateHuman(job.nextJump.lastNoticeDate, lang))
      .replaceAll('{cur}', String(job.noticeMonths))
      .replaceAll('{jump}', formatDateHuman(job.nextJump.jumpEffectiveDate, lang))
      .replaceAll('{next}', String(job.nextJump.nextNoticeMonths));
  } else {
    el('jumpAlertText').textContent = t.nextJumpMax;
  }

  // Job + Apartment coordination box
  if (sync) {
    el('syncMainText').textContent = t.syncText
      .replaceAll('{leaseEnd}', formatDateHuman(sync.targetLeaseEnd, lang))
      .replaceAll('{months}', String(sync.rentMonths))
      .replaceAll('{deadline}', formatDateHuman(sync.latestNoticeDate, lang));
    const syncNotes = [];
    if (parseIsoDateUTC(sync.latestNoticeDate).ms < parseIsoDateUTC(job.noticeDate).ms) {
      const earliest = calculateRentNotice({
        noticeDate: job.noticeDate,
        rentMonths: state.rentMonths,
        moveOut14Days: state.moveOut14Days
      });
      syncNotes.push(
        t.syncPastDeadline
          .replaceAll('{deadline}', formatDateHuman(sync.latestNoticeDate, lang))
          .replaceAll('{notice}', formatDateHuman(job.noticeDate, lang))
          .replaceAll('{earliestEnd}', formatDateHuman(earliest.leaseEndDate, lang))
      );
    }
    if (state.moveOut14Days) {
      syncNotes.push(t.syncHandover.replaceAll('{handover}', formatDateHuman(sync.keyHandoverDate, lang)));
    }
    el('syncSubText').textContent = syncNotes.join(' ');
    el('syncSubText').hidden = syncNotes.length === 0;
  }

  el('rule120NoteBox').hidden = !job.rule120Active;

  const disclaimerStr = t.disclaimer.replaceAll('{year}', LAW_META.taxYear);
  el('jobDisclaimer').textContent = disclaimerStr;
  el('rentDisclaimer').textContent = disclaimerStr;
  el('sheetDisclaimer').textContent = disclaimerStr;
  el('dialogDisclaimer').textContent = disclaimerStr;
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'dk-opsigelse', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  syncInputsFromState();
  renderResults();
}

function commitChange(mutate) {
  isDirtyEditing = true;
  mutate();
  state = normalizeState(state);
  saveState(state);
  renderResults();
  isDirtyEditing = false;
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });
window.addEventListener('resize', () => setActiveTab(state.activeTab));

el('help').onclick = () => dialog.showModal();
el('tabJob').onclick = () => { setActiveTab('job'); saveState(state); };
el('tabRent').onclick = () => { setActiveTab('rent'); saveState(state); };
el('tabResult').onclick = () => { setActiveTab('result'); saveState(state); };
el('miniSummaryBtn').onclick = () => { setActiveTab('result'); saveState(state); };

el('partyEmployer').onclick = () => commitChange(() => { state.party = 'employer'; syncInputsFromState(); });
el('partyEmployee').onclick = () => commitChange(() => { state.party = 'employee'; syncInputsFromState(); });

el('startDate').oninput = e => commitChange(() => { state.startDate = e.target.value; });
el('noticeDate').oninput = e => commitChange(() => { state.noticeDate = e.target.value; });
el('todayJobBtn').onclick = () => commitChange(() => { state.noticeDate = todayIsoUTC(); el('noticeDate').value = state.noticeDate; });
el('monthlySalary').oninput = e => commitChange(() => { state.monthlySalaryOre = parseDkkToOre(e.target.value); });

el('probationCheck').onchange = e => commitChange(() => {
  state.probation = e.target.checked;
  if (state.probation) state.rule120 = false;
  syncInputsFromState();
});
el('rule120Check').onchange = e => commitChange(() => {
  state.rule120 = e.target.checked;
  if (state.rule120) state.probation = false;
  syncInputsFromState();
});
el('customEmpMonths').onchange = e => commitChange(() => { state.customEmployeeMonths = Number(e.target.value); });

el('rentNoticeDate').oninput = e => commitChange(() => { state.rentNoticeDate = e.target.value; });
el('todayRentBtn').onclick = () => commitChange(() => { state.rentNoticeDate = todayIsoUTC(); el('rentNoticeDate').value = state.rentNoticeDate; });
el('rentMonthsSelect').onchange = e => commitChange(() => { state.rentMonths = Number(e.target.value); });
el('monthlyRent').oninput = e => commitChange(() => { state.monthlyRentOre = parseDkkToOre(e.target.value); });
el('moveOut14Check').onchange = e => commitChange(() => {
  state.moveOut14Days = e.target.checked;
  el('rent14Hint').hidden = !state.moveOut14Days;
});

function applySample() {
  const prev = { ...state };
  const t = messages[currentLang()];
  commitChange(() => {
    state.party = 'employer';
    state.startDate = '2023-03-01';
    state.noticeDate = '2026-09-15';
    state.monthlySalaryOre = 4650000; // 46.500 kr.
    state.probation = false;
    state.rule120 = false;
    state.rentNoticeDate = '2026-10-15';
    state.rentMonths = 3;
    state.moveOut14Days = true;
    state.monthlyRentOre = 1280000; // 12.800 kr.
  });
  syncInputsFromState();
  showToast(t.sampleLoaded, {
    onUndo: () => {
      state = normalizeState(prev);
      saveState(state);
      syncInputsFromState();
      renderResults();
    }
  });
}

function applyReset() {
  const prev = { ...state };
  const t = messages[currentLang()];
  state = { ...defaultState(), activeTab: prev.activeTab };
  saveState(state);
  syncInputsFromState();
  renderResults();
  showToast(t.resetDone, {
    onUndo: () => {
      state = normalizeState(prev);
      saveState(state);
      syncInputsFromState();
      renderResults();
    }
  });
}

el('loadSampleBtn').onclick = applySample;
el('loadSampleRentBtn').onclick = applySample;
el('resetBtn').onclick = applyReset;
el('resetRentBtn').onclick = applyReset;

async function copyTextSafe(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

el('copySummaryBtn').onclick = () => {
  const lang = currentLang();
  const t = messages[lang];
  const job = calculateJobNotice(state);
  const rent = calculateRentNotice(state);
  const noticeStr = job.probationActive ? t.daysUnit.replaceAll('{n}', '14') : t.monthsUnit.replaceAll('{n}', String(job.noticeMonths));
  const lines = [
    `${t.appTitle} (DK)`,
    `${t.jobOutcomeLabel}: ${formatDateHuman(job.lastWorkingDate, lang)} (${noticeStr})`,
    `${t.ruleBasisLabel}: ${t['ruleDesc_' + job.ruleCode] || job.ruleCode}`,
    `${t.rentOutcomeLabel}: ${formatDateHuman(rent.leaseEndDate, lang)} (${t.keyHandoverLabel}: ${formatDateHuman(rent.keyHandoverDate, lang)})`
  ];
  if (job.severanceMonths > 0) lines.push(`${t.severanceLabel}: ${formatDkkFromOre(job.severanceOre, lang)}`);
  copyTextSafe(lines.join('\n'), t.summaryCopied, t.summaryCopyFailed);
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyTextSafe(summary, t.shareCopied, t.shareFailed);
  };
}

translate();
setActiveTab(state.activeTab);
