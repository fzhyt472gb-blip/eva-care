'use strict';

const STORAGE_KEY = 'eva-care-v1';
const PHOTO_DB_NAME = 'eva-care-photos';
const PHOTO_STORE = 'photos';
const DAY_MS = 86400000;
const ROUTES = ['today', 'records', 'trends', 'settings'];

const SKIN_LEVELS = [
  { value: 0, label: '平稳', short: '平稳', desc: '基本没有明显变化' },
  { value: 1, label: '轻微', short: '轻微', desc: '少量泛红或新痘' },
  { value: 2, label: '中度', short: '中度', desc: '变化明显但仍可控' },
  { value: 3, label: '明显', short: '明显', desc: '泛红、痘痘明显加重' },
];

const SEVERITY_LABELS = ['无', '轻', '中', '重'];

const SYMPTOMS = [
  { id: 'dry-lips', label: '嘴唇干' },
  { id: 'dry-eyes', label: '眼干 / 眼涩' },
  { id: 'dry-skin', label: '皮肤干' },
  { id: 'nosebleed', label: '鼻出血' },
  { id: 'joint-pain', label: '关节 / 肌肉痛' },
  { id: 'stomach', label: '胃肠不适' },
  { id: 'mood', label: '情绪波动' },
  { id: 'headache', label: '头痛' },
  { id: 'other', label: '其他不适' },
];

const TOPICALS = [
  { id: 'clindamycin', label: '克林霉素' },
  { id: 'clindamycin-metronidazole', label: '克林霉素甲硝唑擦剂' },
];

const ICON_PATHS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  face: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M9 15c1.6 1.2 4.4 1.2 6 0"/>',
  camera: '<path d="M14.5 4h-5L8 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="13" r="3"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 21h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-7"/>',
  cameraSmall: '<path d="M14.5 4h-5L8 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="13" r="3"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v7c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12v7c0 1.7 4 3 9 3s9-1.3 9-3v-7"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  sparkles: '<path d="m12 3-1.2 3.1L8 7.3l2.8 1.2L12 12l1.2-3.5L16 7.3l-2.8-1.2L12 3Z"/><path d="m5 14-.8 2.2L2 17l2.2.8L5 20l.8-2.2L8 17l-2.2-.8L5 14Z"/><path d="m19 14-.6 1.5L17 16l1.4.5L19 18l.6-1.5L21 16l-1.4-.5L19 14Z"/>',
};

const ui = {
  route: 'today',
  activeDate: todayISO(),
  calendarMonth: todayISO().slice(0, 7),
  range: 30,
};

let state = loadState();
let deferredInstallPrompt = null;
let pendingImport = null;
let pendingPhotoDate = null;
let lastDoctorSummary = '';
let saveTimer = 0;
let toastTimer = 0;
let photoDbPromise = null;
const photoUrlCache = new Map();

function pad(value) {
  return String(value).padStart(2, '0');
}

function dateToISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function todayISO() {
  return dateToISO(new Date());
}

function parseISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const parts = value.split('-').map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  if (
    date.getFullYear() !== parts[0] ||
    date.getMonth() !== parts[1] - 1 ||
    date.getDate() !== parts[2]
  ) {
    return null;
  }
  return date;
}

function isValidISODate(value) {
  return !!parseISODate(value);
}

function addDays(value, amount) {
  const date = parseISODate(value) || new Date();
  date.setDate(date.getDate() + amount);
  return dateToISO(date);
}

function daysBetween(from, to) {
  const start = parseISODate(from);
  const end = parseISODate(to);
  if (!start || !end) return null;
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

function nowISO() {
  return new Date().toISOString();
}

function currentTime() {
  const date = new Date();
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function timeFromISO(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatFullDate(value) {
  const date = parseISODate(value);
  if (!date) return value;
  const datePart = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
  return `${datePart} ${weekdayLabel(value)}`;
}

function formatMonthTitle(monthValue) {
  const date = parseISODate(`${monthValue}-01`);
  if (!date) return monthValue;
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
  }).format(date);
}

function formatMonthDay(value) {
  const date = parseISODate(value);
  if (!date) return value;
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function weekdayLabel(value) {
  const date = parseISODate(value);
  if (!date) return '';
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()];
}

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function icon(name, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
}

function emptyRecord(date) {
  return {
    date,
    medTaken: false,
    medTime: '',
    skinLevel: null,
    newLesions: null,
    redness: null,
    dryness: null,
    symptoms: [],
    topicals: [],
    note: '',
    hasPhoto: false,
    updatedAt: null,
  };
}

function clampInteger(value, min, max) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function normalizeRecord(raw, date) {
  const record = { ...emptyRecord(date), ...(raw || {}) };
  record.date = date;
  record.medTaken = Boolean(record.medTaken);
  record.medTime = /^\d{2}:\d{2}$/.test(String(record.medTime || '')) ? record.medTime : '';
  record.skinLevel = [0, 1, 2, 3].includes(Number(record.skinLevel)) ? Number(record.skinLevel) : null;
  record.newLesions = record.newLesions == null ? null : clampInteger(record.newLesions, 0, 99);
  record.redness = [0, 1, 2, 3].includes(Number(record.redness)) ? Number(record.redness) : null;
  record.dryness = [0, 1, 2, 3].includes(Number(record.dryness)) ? Number(record.dryness) : null;
  record.symptoms = Array.isArray(record.symptoms)
    ? [...new Set(record.symptoms.filter((id) => SYMPTOMS.some((item) => item.id === id)))]
    : [];
  record.topicals = Array.isArray(record.topicals)
    ? [...new Set(record.topicals.filter((id) => TOPICALS.some((item) => item.id === id)))]
    : [];
  record.note = String(record.note || '');
  record.hasPhoto = Boolean(record.hasPhoto);
  record.updatedAt = record.updatedAt || null;
  return record;
}

function defaultState() {
  return {
    version: 1,
    settings: {
      medicationName: 'Eva',
      dose: '每日 1 粒',
      startDate: todayISO(),
      theme: 'system',
      createdAt: nowISO(),
      lastSavedAt: null,
    },
    records: {},
  };
}

function normalizeState(raw) {
  const defaults = defaultState();
  const source = raw && typeof raw === 'object' ? raw : {};
  const settings = source.settings && typeof source.settings === 'object' ? source.settings : {};
  const normalized = {
    ...defaults,
    ...source,
    version: 1,
    settings: {
      ...defaults.settings,
      ...settings,
      medicationName: String(settings.medicationName == null ? defaults.settings.medicationName : settings.medicationName),
      dose: String(settings.dose == null ? defaults.settings.dose : settings.dose),
      startDate: isValidISODate(settings.startDate) ? settings.startDate : defaults.settings.startDate,
      theme: ['system', 'light', 'dark'].includes(settings.theme) ? settings.theme : 'system',
    },
    records: {},
  };

  if (source.records && typeof source.records === 'object') {
    Object.entries(source.records).forEach(([date, record]) => {
      if (isValidISODate(date)) normalized.records[date] = normalizeRecord(record, date);
    });
  }
  return normalized;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : defaultState();
  } catch (error) {
    return defaultState();
  }
}

function getRecord(date) {
  return normalizeRecord(state.records[date], date);
}

function hasRecordData(record) {
  if (!record) return false;
  return Boolean(
    record.medTaken ||
    record.medTime ||
    record.skinLevel != null ||
    record.newLesions != null ||
    record.redness != null ||
    record.dryness != null ||
    record.symptoms.length ||
    record.topicals.length ||
    record.note.trim() ||
    record.hasPhoto
  );
}

function persist() {
  window.clearTimeout(saveTimer);
  saveTimer = 0;
  state.settings.lastSavedAt = nowISO();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    showToast('本机存储空间不足，请先导出备份');
  }
  updateSavedIndicators();
}

function schedulePersist() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(persist, 350);
}

function updateRecord(date, mutate, options = {}) {
  const record = getRecord(date);
  mutate(record);
  record.updatedAt = nowISO();
  state.records[date] = record;
  if (options.defer) {
    schedulePersist();
  } else {
    persist();
  }
  if (options.render) render();
}

function savedLabel() {
  const time = timeFromISO(state.settings.lastSavedAt);
  return time ? `已保存 ${time}` : '自动保存';
}

function updateSavedIndicators() {
  document.querySelectorAll('[data-save-state]').forEach((element) => {
    element.textContent = savedLabel();
  });
}

function showToast(message) {
  const element = document.getElementById('toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove('show'), 2200);
}

function getSkinMeta(value) {
  return SKIN_LEVELS.find((item) => item.value === Number(value)) || null;
}

function getSymptomLabel(id) {
  return SYMPTOMS.find((item) => item.id === id)?.label || id;
}

function getTopicalLabel(id) {
  return TOPICALS.find((item) => item.id === id)?.label || id;
}

function treatmentDayFor(date) {
  const start = state.settings.startDate;
  if (!isValidISODate(start) || !isValidISODate(date)) return null;
  const difference = daysBetween(start, date);
  return difference != null && difference >= 0 ? difference + 1 : null;
}

function medicationName() {
  return state.settings.medicationName.trim() || 'Eva';
}

function medicationDose() {
  return state.settings.dose.trim() || '按医嘱';
}

function activeRecord() {
  return getRecord(ui.activeDate);
}

function render() {
  applyTheme();
  document.querySelectorAll('[data-nav]').forEach((button) => {
    const active = button.dataset.nav === ui.route;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  const view = document.getElementById('view');
  if (!view) return;
  if (ui.route === 'today') view.innerHTML = renderToday();
  else if (ui.route === 'records') view.innerHTML = renderRecords();
  else if (ui.route === 'trends') view.innerHTML = renderTrends();
  else view.innerHTML = renderSettings();

  updateSavedIndicators();
  hydratePhotoSlots();
}

function renderToday() {
  const date = ui.activeDate;
  const isToday = date === todayISO();
  const record = activeRecord();
  const dayNumber = treatmentDayFor(date);
  const statusNote = dayNumber
    ? `治疗第 ${dayNumber} 天 · ${hasRecordData(record) ? (isToday ? '今天已有记录' : '当天已有记录') : '尚未记录'}`
    : '治疗开始日期之前';

  return `
    <div class="page-intro">
      <div class="eyebrow">${isToday ? '每日打卡' : '补记'}</div>
      <h1 class="page-title">${isToday ? '今天怎么样？' : `${formatMonthDay(date)} ${weekdayLabel(date)}`}</h1>
      <p class="page-subtitle">点几下记下用药、皮肤和身体变化。</p>
    </div>

    <section class="date-strip" aria-label="选择记录日期">
      <button class="date-button" type="button" data-action="prev-day" aria-label="前一天">${icon('arrowLeft')}</button>
      <div class="date-copy">
        <div class="date-title">${esc(formatFullDate(date))}</div>
        <div class="date-note">${esc(statusNote)}</div>
      </div>
      <button class="date-button" type="button" data-action="next-day" aria-label="后一天" ${isToday ? 'disabled' : ''}>${icon('arrowRight')}</button>
    </section>
    ${isToday ? '' : '<button class="today-jump" type="button" data-action="go-today">回到今天</button>'}

    ${renderMedicationPanel(record)}
    ${renderSkinPanel(record)}
    ${renderNotePhotoPanel(record)}
    <button class="safety-strip" type="button" data-action="open-safety">
      <span class="safety-icon">${icon('shield', 19)}</span>
      <span class="safety-copy">
        <strong>仅记录，不替代医生建议</strong>
        <small>哪些情况需要及时联系医生</small>
      </span>
      ${icon('arrowRight', 18)}
    </button>
  `;
}

function renderMedicationPanel(record) {
  return `
    <section class="panel" aria-labelledby="medication-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon">${icon('pill')}</span>
          <div>
            <h2 class="panel-title" id="medication-title">口服 ${esc(medicationName())}</h2>
            <div class="panel-hint">${esc(medicationDose())}</div>
          </div>
        </div>
        <span class="save-state" data-save-state>${esc(savedLabel())}</span>
      </div>

      <button class="med-action ${record.medTaken ? 'taken' : ''}" type="button" data-action="toggle-med" aria-pressed="${record.medTaken}">
        <span class="med-check">${icon('check', 24)}</span>
        <span class="med-copy">
          <span class="med-title">${record.medTaken ? '今天已服用' : '标记为已服用'}</span>
          <span class="med-detail">${record.medTaken
            ? (record.medTime ? `服用时间 ${esc(record.medTime)}` : '已记录，可补充服用时间')
            : `按医嘱服用 ${esc(medicationDose())}`}</span>
        </span>
      </button>

      ${record.medTaken ? `
        <div class="med-time-wrap">
          <label for="med-time">服用时间</label>
          <input class="time-input" id="med-time" type="time" value="${esc(record.medTime)}" data-med-time>
        </div>
      ` : ''}

      <div class="subsection">
        <div class="field-label">
          <span>今天用了外用药</span>
          <small>可多选</small>
        </div>
        <div class="chip-group">
          ${TOPICALS.map((topical) => `
            <button class="choice-chip ${record.topicals.includes(topical.id) ? 'selected' : ''}" type="button" data-action="toggle-topical" data-value="${topical.id}" aria-pressed="${record.topicals.includes(topical.id)}">${esc(topical.label)}</button>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderSkinPanel(record) {
  return `
    <section class="panel" aria-labelledby="skin-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon coral">${icon('face')}</span>
          <div>
            <h2 class="panel-title" id="skin-title">皮肤状态</h2>
            <div class="panel-hint">以你自己的日常感受为准</div>
          </div>
        </div>
      </div>

      <div class="subsection">
        <div class="field-label"><span>整体状态</span></div>
        <div class="skin-options">
          ${SKIN_LEVELS.map((level) => `
            <button class="skin-option ${record.skinLevel === level.value ? 'selected' : ''}" type="button" data-action="set-skin" data-value="${level.value}" aria-pressed="${record.skinLevel === level.value}">
              <span class="skin-dot level-${level.value}"></span>
              <span class="skin-option-copy">
                <span class="skin-option-title">${level.label}</span>
                <span class="skin-option-desc">${level.desc}</span>
              </span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="subsection">
        <div class="field-label">
          <span>新增痘痘</span>
          <small>今天新出现的大致数量</small>
        </div>
        <div class="stepper-row">
          <div class="stepper" aria-label="新增痘痘数量">
            <button class="step-button" type="button" data-action="step-lesions" data-step="-1" aria-label="减少一个">${icon('minus')}</button>
            <span class="step-value">${record.newLesions == null ? '—' : record.newLesions}</span>
            <button class="step-button" type="button" data-action="step-lesions" data-step="1" aria-label="增加一个">${icon('plus')}</button>
          </div>
          <span class="panel-hint">${record.newLesions == null ? '未统计' : `${record.newLesions} 颗`}</span>
        </div>
      </div>

      ${renderSeverityRow('redness', '泛红', record.redness)}
      ${renderSeverityRow('dryness', '干燥', record.dryness)}

      <div class="subsection">
        <div class="field-label">
          <span>身体不适</span>
          <small>没有可以留空</small>
        </div>
        <div class="chip-group">
          ${SYMPTOMS.map((symptom) => `
            <button class="choice-chip ${record.symptoms.includes(symptom.id) ? 'selected' : ''}" type="button" data-action="toggle-symptom" data-value="${symptom.id}" aria-pressed="${record.symptoms.includes(symptom.id)}">${esc(symptom.label)}</button>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderSeverityRow(field, label, value) {
  return `
    <div class="subsection severity-row">
      <div class="field-label">
        <span>${label}</span>
        <small>${value == null ? '未记录' : SEVERITY_LABELS[value]}</small>
      </div>
      <div class="severity-control">
        ${SEVERITY_LABELS.map((text, index) => `
          <button class="severity-button ${value === index ? 'selected' : ''}" type="button" data-action="set-severity" data-field="${field}" data-value="${index}" aria-pressed="${value === index}">${text}</button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderNotePhotoPanel(record) {
  return `
    <section class="panel" aria-labelledby="note-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon amber">${icon('list')}</span>
          <div>
            <h2 class="panel-title" id="note-title">今天想补充什么</h2>
            <div class="panel-hint">备注、诱因或想问医生的事</div>
          </div>
        </div>
      </div>

      <textarea class="textarea" data-record-note maxlength="1200" placeholder="例如：昨晚熬夜，今天两颊偏红；嘴唇干得比较明显。">${esc(record.note)}</textarea>

      <div class="subsection">
        <div class="photo-row">
          <button class="photo-frame ${record.hasPhoto ? 'has-photo' : ''}" type="button" data-action="${record.hasPhoto ? 'view-photo' : 'choose-photo'}" aria-label="${record.hasPhoto ? '查看今天的皮肤照片' : '添加今天的皮肤照片'}">
            ${record.hasPhoto
              ? `<img data-photo-slot="${ui.activeDate}" alt="今天的皮肤记录照片">`
              : `${icon('camera', 26)}`}
          </button>
          <div class="photo-copy">
            <div class="photo-title">${record.hasPhoto ? '已保存皮肤照片' : '添加皮肤照片'}</div>
            <div class="photo-note">照片压缩后只存在本机。</div>
            <div class="inline-actions">
              <button class="button small" type="button" data-action="choose-photo">${icon('camera', 16)}${record.hasPhoto ? '替换' : '添加'}</button>
              ${record.hasPhoto ? `<button class="button small danger" type="button" data-action="delete-photo">${icon('trash', 16)}删除</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderRecords() {
  const records = Object.keys(state.records)
    .map((date) => getRecord(date))
    .filter(hasRecordData)
    .sort((a, b) => b.date.localeCompare(a.date));

  return `
    <div class="page-intro">
      <div class="eyebrow">记录回看</div>
      <h1 class="page-title">每天的细小变化</h1>
      <p class="page-subtitle">颜色表示皮肤状态，圆点代表服药和不适记录。</p>
    </div>

    <section class="panel" aria-labelledby="calendar-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon">${icon('calendar')}</span>
          <div>
            <h2 class="panel-title" id="calendar-title">月历</h2>
            <div class="panel-hint">点击日期可补记或修改</div>
          </div>
        </div>
      </div>
      <div class="month-nav">
        <button class="date-button" type="button" data-action="prev-month" aria-label="上个月">${icon('arrowLeft')}</button>
        <div class="month-title">${esc(formatMonthTitle(ui.calendarMonth))}</div>
        <button class="date-button" type="button" data-action="next-month" aria-label="下个月" ${ui.calendarMonth >= todayISO().slice(0, 7) ? 'disabled' : ''}>${icon('arrowRight')}</button>
      </div>
      ${renderCalendar()}
      <div class="legend" aria-label="日历图例">
        <span class="legend-item"><i class="legend-swatch med"></i>服药</span>
        <span class="legend-item"><i class="legend-swatch"></i>皮肤状态</span>
        <span class="legend-item"><i class="legend-swatch photo"></i>照片</span>
      </div>
    </section>

    <div class="section-head">
      <h2 class="section-title">最近记录</h2>
      <span class="section-caption">${records.length ? `共 ${records.length} 天` : ''}</span>
    </div>
    <section class="panel">
      ${records.length ? `<div class="record-list">${records.slice(0, 12).map(renderRecordItem).join('')}</div>` : renderEmptyState('calendar', '还没有完整记录', '从今天开始记一笔，之后这里会自动出现。')}
    </section>
  `;
}

function renderCalendar() {
  const monthDate = parseISODate(`${ui.calendarMonth}-01`) || new Date();
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const today = todayISO();
  const cells = [];

  ['一', '二', '三', '四', '五', '六', '日'].forEach((day) => {
    cells.push(`<div class="weekday">${day}</div>`);
  });

  for (let index = 0; index < mondayOffset; index += 1) {
    cells.push('<div class="calendar-blank" aria-hidden="true"></div>');
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = `${year}-${pad(month + 1)}-${pad(day)}`;
    const record = getRecord(date);
    const hasRecord = hasRecordData(record);
    const future = date > today;
    const skinClass = record.skinLevel != null ? `level-${record.skinLevel}` : '';
    const classes = [
      'calendar-day',
      hasRecord ? 'has-record' : '',
      skinClass,
      date === today ? 'is-today' : '',
      future ? 'is-future' : '',
    ].filter(Boolean).join(' ');
    const labelParts = [formatFullDate(date)];
    if (record.medTaken) labelParts.push('已服药');
    if (record.skinLevel != null) labelParts.push(`皮肤${getSkinMeta(record.skinLevel)?.label || ''}`);
    if (record.newLesions != null) labelParts.push(`新增痘 ${record.newLesions} 颗`);
    if (record.symptoms.length) labelParts.push(`${record.symptoms.length} 项不适`);
    if (record.hasPhoto) labelParts.push('有照片');
    cells.push(`
      <button class="${classes}" type="button" data-action="open-date" data-date="${date}" aria-label="${esc(labelParts.join('，'))}" ${future ? 'disabled' : ''}>
        <span>${day}</span>
        ${hasRecord ? `
          <span class="calendar-markers" aria-hidden="true">
            ${record.medTaken ? '<i class="calendar-dot"></i>' : ''}
            ${record.symptoms.length ? '<i class="calendar-dot symptom"></i>' : ''}
          </span>
          ${record.hasPhoto ? `<span class="calendar-photo">${icon('cameraSmall', 11)}</span>` : ''}
        ` : ''}
      </button>
    `);
  }

  return `
    <div class="calendar-weekdays">${cells.slice(0, 7).join('')}</div>
    <div class="calendar-grid">${cells.slice(7).join('')}</div>
  `;
}

function renderRecordItem(record) {
  const day = parseISODate(record.date);
  const skin = getSkinMeta(record.skinLevel);
  const meta = [];
  if (record.medTaken) meta.push('已服药');
  if (record.newLesions != null) meta.push(`新增痘 ${record.newLesions}`);
  if (record.symptoms.length) meta.push(record.symptoms.slice(0, 2).map(getSymptomLabel).join('、'));
  if (record.hasPhoto) meta.push('有照片');
  const title = skin ? `皮肤${skin.label}` : (record.medTaken ? '已记录服药' : '今日记录');
  const statusClass = skin ? (skin.value === 0 ? 'good' : skin.value === 1 ? 'warn' : 'alert') : '';

  return `
    <button class="record-item" type="button" data-action="open-date" data-date="${record.date}">
      <span class="record-date">${day ? day.getDate() : '--'}日<small>${weekdayLabel(record.date)}</small></span>
      <span class="record-copy">
        <span class="record-title">${esc(title)}</span>
        <span class="record-meta">${meta.length ? meta.map((item) => `<span>${esc(item)}</span>`).join('') : '<span>仅有简单修改</span>'}</span>
      </span>
      <span class="status-pill ${statusClass}">${skin ? esc(skin.short) : '查看'}</span>
    </button>
  `;
}

function renderTrends() {
  const dates = getRangeDates(ui.range);
  const summary = summarize(dates);
  const skinRecords = summary.records.filter((record) => record.skinLevel != null);
  lastDoctorSummary = buildDoctorSummary(dates, summary);

  return `
    <div class="page-intro">
      <div class="eyebrow">趋势与复诊</div>
      <h1 class="page-title">看清最近的变化</h1>
      <p class="page-subtitle">趋势只用于回看，不代替医生的判断。</p>
    </div>

    <section class="panel">
      <div class="range-control" aria-label="趋势时间范围">
        ${[7, 30, 90].map((range) => `
          <button class="range-button ${ui.range === range ? 'selected' : ''}" type="button" data-action="set-range" data-value="${range}" aria-pressed="${ui.range === range}">近 ${range} 天</button>
        `).join('')}
      </div>
      <div class="stat-grid">
        <div class="stat">
          <div class="stat-value">${summary.adherence == null ? '—' : summary.adherence}<small>${summary.adherence == null ? '' : '%'}</small></div>
          <div class="stat-label">服药记录率</div>
        </div>
        <div class="stat">
          <div class="stat-value">${summary.averageSkin == null ? '—' : summary.averageSkin.toFixed(1)}<small>${summary.averageSkin == null ? '' : '/3'}</small></div>
          <div class="stat-label">平均皮肤状态</div>
        </div>
        <div class="stat">
          <div class="stat-value">${summary.totalLesions == null ? '—' : summary.totalLesions}<small>${summary.totalLesions == null ? '' : '颗'}</small></div>
          <div class="stat-label">新增痘合计</div>
        </div>
      </div>
    </section>

    <section class="panel" aria-labelledby="trend-chart-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon">${icon('chart')}</span>
          <div>
            <h2 class="panel-title" id="trend-chart-title">皮肤状态趋势</h2>
            <div class="panel-hint">0 为平稳，3 为明显</div>
          </div>
        </div>
      </div>
      ${renderChart(skinRecords, dates)}
    </section>

    <section class="panel" aria-labelledby="symptom-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon coral">${icon('list')}</span>
          <div>
            <h2 class="panel-title" id="symptom-title">不适出现频率</h2>
            <div class="panel-hint">按记录中出现的天数统计</div>
          </div>
        </div>
      </div>
      ${renderSymptomStats(summary.symptomCounts, summary.records.length)}
    </section>

    <section class="panel" aria-labelledby="summary-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon amber">${icon('sparkles')}</span>
          <div>
            <h2 class="panel-title" id="summary-title">复诊摘要</h2>
            <div class="panel-hint">可以直接复制给医生看</div>
          </div>
        </div>
      </div>
      <div class="doctor-summary">${esc(lastDoctorSummary)}</div>
      <div class="inline-actions">
        <button class="button primary" type="button" data-action="copy-summary">${icon('copy', 17)}复制摘要</button>
        <button class="button" type="button" data-action="share-summary">${icon('share', 17)}分享</button>
      </div>
    </section>
  `;
}

function getRangeDates(days) {
  const today = todayISO();
  const dates = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) dates.push(addDays(today, -offset));
  return dates;
}

function summarize(dates) {
  const startDate = state.settings.startDate;
  const eligibleDates = dates.filter((date) => !isValidISODate(startDate) || date >= startDate);
  const records = eligibleDates.map(getRecord).filter(hasRecordData);
  const medTaken = records.filter((record) => record.medTaken).length;
  const adherence = eligibleDates.length ? Math.round((medTaken / eligibleDates.length) * 100) : null;
  const skinValues = records.filter((record) => record.skinLevel != null).map((record) => record.skinLevel);
  const averageSkin = skinValues.length ? skinValues.reduce((total, value) => total + value, 0) / skinValues.length : null;
  const lesionRecords = records.filter((record) => record.newLesions != null);
  const totalLesions = lesionRecords.length
    ? lesionRecords.reduce((total, record) => total + record.newLesions, 0)
    : null;
  const symptomCounts = {};
  records.forEach((record) => {
    record.symptoms.forEach((id) => {
      symptomCounts[id] = (symptomCounts[id] || 0) + 1;
    });
  });

  return {
    eligibleDates,
    records,
    medTaken,
    adherence,
    averageSkin,
    totalLesions,
    lesionDays: lesionRecords.length,
    symptomCounts,
    skinRecords: records.filter((record) => record.skinLevel != null),
  };
}

function renderChart(records, dates) {
  if (!records.length) {
    return renderEmptyState('chart', '还没有皮肤趋势', '至少记录一次皮肤状态后，这里会出现趋势图。');
  }

  const width = 640;
  const height = 220;
  const left = 58;
  const right = 16;
  const top = 18;
  const bottom = 34;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const xFor = (date) => {
    const index = dates.indexOf(date);
    const safeIndex = index < 0 ? 0 : index;
    return left + (dates.length <= 1 ? chartWidth / 2 : (safeIndex / (dates.length - 1)) * chartWidth);
  };
  const yFor = (value) => top + ((3 - value) / 3) * chartHeight;
  const labels = ['明显', '中度', '轻微', '平稳'];
  const grid = labels.map((label, index) => {
    const y = top + (index / 3) * chartHeight;
    return `<line class="chart-grid" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"/><text class="chart-label" x="4" y="${y + 4}">${label}</text>`;
  }).join('');
  const points = records.map((record) => ({
    x: xFor(record.date),
    y: yFor(record.skinLevel),
    date: record.date,
    level: record.skinLevel,
  }));
  const polyline = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const dots = points.map((point) => `
    <circle class="chart-dot" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4">
      <title>${esc(`${formatMonthDay(point.date)}：${getSkinMeta(point.level)?.label || ''}`)}</title>
    </circle>
  `).join('');
  const labelIndexes = dates.length <= 7
    ? dates.map((_, index) => index)
    : [0, Math.floor((dates.length - 1) / 2), dates.length - 1];
  const xLabels = [...new Set(labelIndexes)].map((index) => {
    const date = dates[index];
    const x = left + (dates.length <= 1 ? chartWidth / 2 : (index / (dates.length - 1)) * chartWidth);
    const anchor = index === 0 ? 'start' : index === dates.length - 1 ? 'end' : 'middle';
    return `<text class="chart-label" x="${x}" y="${height - 8}" text-anchor="${anchor}">${formatMonthDay(date)}</text>`;
  }).join('');

  return `
    <div class="chart-wrap">
      <svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="皮肤状态趋势折线图">
        ${grid}
        ${points.length > 1 ? `<polyline class="chart-line" points="${polyline}"/>` : ''}
        ${dots}
        ${xLabels}
      </svg>
    </div>
  `;
}

function renderSymptomStats(counts, recordCount) {
  const rows = SYMPTOMS
    .map((symptom) => ({ ...symptom, count: counts[symptom.id] || 0 }))
    .filter((symptom) => symptom.count > 0)
    .sort((a, b) => b.count - a.count);

  if (!rows.length) {
    return renderEmptyState('list', '没有记录到不适', recordCount ? '这段时间的身体不适都留空了。' : '开始记录后，这里会汇总出现频率。');
  }

  const max = Math.max(...rows.map((row) => row.count), 1);
  return `
    <div class="symptom-list">
      ${rows.map((row) => `
        <div class="symptom-row">
          <span class="symptom-name" title="${esc(row.label)}">${esc(row.label)}</span>
          <span class="bar-track"><span class="bar-fill" style="width:${Math.max(5, (row.count / max) * 100)}%"></span></span>
          <span class="symptom-count">${row.count} 天</span>
        </div>
      `).join('')}
    </div>
  `;
}

function buildDoctorSummary(dates, summary) {
  const start = dates[0];
  const end = dates[dates.length - 1];
  const lines = [
    `复诊记录摘要（${formatMonthDay(start)} - ${formatMonthDay(end)}）`,
    `用药：${medicationName()}，${medicationDose()}`,
  ];
  const dayNumber = treatmentDayFor(end);
  if (dayNumber) lines.push(`截至今天为治疗第 ${dayNumber} 天。`);

  if (!summary.records.length) {
    lines.push('本时间段暂无有效打卡记录。');
    lines.push('说明：这是个人记录摘要，不是诊断或治疗建议。');
    return lines.join('\n');
  }

  lines.push(`有效记录：${summary.records.length} 天。`);
  if (summary.adherence == null) {
    lines.push('服药记录率：暂无可统计日期。');
  } else {
    lines.push(`服药记录：${summary.medTaken}/${summary.eligibleDates.length} 天，记录率 ${summary.adherence}%。`);
  }

  if (summary.averageSkin == null) {
    lines.push('皮肤状态：暂无评分。');
  } else {
    const level = summary.averageSkin;
    const text = level < 0.5 ? '整体接近平稳' : level < 1.5 ? '整体以轻微变化为主' : level < 2.5 ? '整体为中度变化' : '整体变化较明显';
    lines.push(`皮肤状态：平均 ${level.toFixed(1)}/3，${text}。`);
  }

  if (summary.totalLesions != null && summary.lesionDays) {
    lines.push(`新增痘：有记录的 ${summary.lesionDays} 天合计 ${summary.totalLesions} 颗。`);
  }

  const symptoms = Object.entries(summary.symptomCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id, count]) => `${getSymptomLabel(id)} ${count} 天`);
  lines.push(`最常见不适：${symptoms.length ? symptoms.join('、') : '无记录'}。`);

  const latestNote = [...summary.records].reverse().find((record) => record.note.trim());
  if (latestNote) {
    const shortNote = latestNote.note.trim().replace(/\s+/g, ' ').slice(0, 120);
    lines.push(`最近备注（${formatMonthDay(latestNote.date)}）：${shortNote}${latestNote.note.trim().length > 120 ? '…' : ''}`);
  } else {
    lines.push('最近备注：无。');
  }
  lines.push('说明：这是个人记录摘要，不是诊断或治疗建议。');
  return lines.join('\n');
}

function renderSettings() {
  const recordCount = Object.keys(state.records).filter((date) => hasRecordData(getRecord(date))).length;
  const photoCount = Object.values(state.records).filter((record) => record.hasPhoto).length;
  const standalone = isStandalone();
  const theme = state.settings.theme;

  return `
    <div class="page-intro">
      <div class="eyebrow">设置与数据</div>
      <h1 class="page-title">把记录掌握在自己手里</h1>
      <p class="page-subtitle">药物名称、备份和隐私设置都在这里。</p>
    </div>

    <section class="panel" aria-labelledby="medication-settings-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon">${icon('pill')}</span>
          <div>
            <h2 class="panel-title" id="medication-settings-title">用药信息</h2>
            <div class="panel-hint">以医生处方为准</div>
          </div>
        </div>
      </div>

      <label class="field">
        <span class="field-label-text">药物名称</span>
        <input class="text-input" type="text" maxlength="40" value="${esc(state.settings.medicationName)}" data-setting="medicationName" autocomplete="off">
      </label>
      <label class="field">
        <span class="field-label-text">剂量 / 频次</span>
        <input class="text-input" type="text" maxlength="50" value="${esc(state.settings.dose)}" data-setting="dose" autocomplete="off">
      </label>
      <label class="field">
        <span class="field-label-text">开始日期</span>
        <input class="date-input" type="date" value="${esc(state.settings.startDate)}" max="${todayISO()}" data-setting="startDate">
        <span class="field-help">用于计算治疗天数和趋势范围。</span>
      </label>
    </section>

    <section class="panel" aria-labelledby="appearance-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon amber">${icon('sparkles')}</span>
          <div>
            <h2 class="panel-title" id="appearance-title">显示</h2>
            <div class="panel-hint">跟随系统或手动选择</div>
          </div>
        </div>
      </div>
      <div class="theme-control">
        ${[
          ['system', '跟随系统'],
          ['light', '浅色'],
          ['dark', '深色'],
        ].map(([value, label]) => `
          <button class="theme-button ${theme === value ? 'selected' : ''}" type="button" data-action="set-theme" data-value="${value}" aria-pressed="${theme === value}">${label}</button>
        `).join('')}
      </div>
    </section>

    <section class="panel" aria-labelledby="data-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon">${icon('database')}</span>
          <div>
            <h2 class="panel-title" id="data-title">本机数据</h2>
            <div class="panel-hint">没有账号，也不会自动上传</div>
          </div>
        </div>
      </div>
      <div class="settings-row">
        <div class="settings-copy">
          <div class="settings-title">打卡记录</div>
          <div class="settings-note">含照片标记的日期也会一起备份。</div>
        </div>
        <span class="settings-value">${recordCount} 天 · ${photoCount} 张照片</span>
      </div>
      <div class="inline-actions">
        <button class="button primary" type="button" data-action="export-data">${icon('download', 17)}导出备份</button>
        <button class="button" type="button" data-action="share-data">${icon('share', 17)}分享备份</button>
        <button class="button" type="button" data-action="import-data">${icon('upload', 17)}导入备份</button>
      </div>
      <div class="field-help" style="margin-top:10px">iPhone 的 Safari 和桌面图标可能分开保存记录。请固定使用一个入口，并定期导出或分享备份到“文件”/ iCloud。</div>
    </section>

    <section class="panel" aria-labelledby="install-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon amber">${icon('smartphone')}</span>
          <div>
            <h2 class="panel-title" id="install-title">添加到手机桌面</h2>
            <div class="panel-hint">${standalone ? '当前已从桌面应用打开' : '像普通 App 一样打开'}</div>
          </div>
        </div>
      </div>
      <button class="button" type="button" data-action="install-app" ${standalone ? 'disabled' : ''}>${icon('download', 17)}${standalone ? '已安装' : (deferredInstallPrompt ? '立即安装' : '查看安装方法')}</button>
    </section>

    <section class="panel" aria-labelledby="privacy-title">
      <div class="panel-heading">
        <div class="panel-title-wrap">
          <span class="panel-icon coral">${icon('shield')}</span>
          <div>
            <h2 class="panel-title" id="privacy-title">隐私与使用说明</h2>
            <div class="panel-hint">请先读一遍</div>
          </div>
        </div>
      </div>
      <div class="notice">
        <strong>仅作记录，不替代医生建议。</strong>
        如果出现严重腹痛、持续呕吐、剧烈头痛、视力变化、情绪显著低落、过敏或其它明显异常，请及时联系医生或就医。
      </div>
      <div class="settings-row">
        <div class="settings-copy">
          <div class="settings-title">数据存放在哪里</div>
          <div class="settings-note">文字记录在浏览器 localStorage，照片在 IndexedDB。只有导出后的文件由你决定交给谁。</div>
        </div>
      </div>
      <div class="about-links">
        <a href="https://github.com/aycibatuhan/skincare" target="_blank" rel="noreferrer">基于 aycibatuhan/skincare 修改</a>
        <a href="LICENSE" target="_blank">MIT License</a>
      </div>
    </section>

    <section class="panel">
      <div class="settings-row">
        <div class="settings-copy">
          <div class="settings-title">清除全部本机数据</div>
          <div class="settings-note">包括所有文字记录和照片，操作后无法撤销。</div>
        </div>
        <button class="button danger small" type="button" data-action="clear-all">清除</button>
      </div>
    </section>
  `;
}

function renderEmptyState(iconName, title, copy) {
  return `
    <div class="empty-state">
      ${icon(iconName === 'calendar' ? 'calendar' : iconName === 'chart' ? 'chart' : 'list', 30)}
      <div class="empty-title">${esc(title)}</div>
      <div class="empty-copy">${esc(copy)}</div>
    </div>
  `;
}

function normalizeMonthValue(value) {
  if (!/^\d{4}-\d{2}$/.test(String(value || ''))) return todayISO().slice(0, 7);
  const date = parseISODate(`${value}-01`);
  return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}` : todayISO().slice(0, 7);
}

function shiftMonth(value, amount) {
  const date = parseISODate(`${normalizeMonthValue(value)}-01`) || new Date();
  date.setMonth(date.getMonth() + amount, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function applyTheme() {
  const theme = ['system', 'light', 'dark'].includes(state.settings.theme) ? state.settings.theme : 'system';
  document.documentElement.setAttribute('data-theme', theme);
  const effectiveDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', effectiveDark ? '#111a18' : '#f2f6f4');
}

function routeTo(route, options = {}) {
  if (!ROUTES.includes(route)) route = 'today';
  if (saveTimer) persist();
  ui.route = route;
  if (route === 'records' && options.resetMonth) ui.calendarMonth = ui.activeDate.slice(0, 7);
  if (route === 'records' && !isValidISODate(`${ui.calendarMonth}-01`)) ui.calendarMonth = todayISO().slice(0, 7);
  if (window.location.hash !== `#${route}`) history.replaceState(null, '', `#${route}`);
  render();
  if (options.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
}

function openDate(date) {
  if (!isValidISODate(date) || date > todayISO()) return;
  ui.activeDate = date;
  routeTo('today');
}

function openModal({ title, copy = '', body = '', actions = '' }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-head">
          <div>
            <h2 class="modal-title" id="modal-title">${esc(title)}</h2>
            ${copy ? `<div class="modal-copy">${esc(copy)}</div>` : ''}
          </div>
          <button class="icon-button" type="button" data-action="close-modal" aria-label="关闭">${icon('x', 20)}</button>
        </div>
        ${body}
        ${actions ? `<div class="modal-actions">${actions}</div>` : ''}
      </section>
    </div>
  `;
  const closeButton = root.querySelector('[data-action="close-modal"]');
  if (closeButton) closeButton.focus({ preventScroll: true });
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

function showConfirm({ title, copy, confirmLabel, action, danger = false }) {
  openModal({
    title,
    copy,
    actions: `
      <button class="button" type="button" data-action="close-modal">取消</button>
      <button class="button ${danger ? 'danger' : 'primary'}" type="button" data-action="${action}">${esc(confirmLabel)}</button>
    `,
  });
}

function openInstallHelp() {
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const body = `
    <div class="notice">
      <strong>${isIOS ? 'iPhone / iPad' : 'Android 手机'}</strong><br>
      ${isIOS
        ? '用 Safari 打开本页，点底部分享按钮，再选择“添加到主屏幕”。'
        : '用 Chrome 打开本页，点右上角菜单，再选择“添加到主屏幕”或“安装应用”。'}
    </div>
    <div class="modal-copy" style="margin-top:12px">${isIOS
      ? '添加后请长期固定使用桌面图标。Safari 与桌面图标可能各自保存一份记录，不要交替打卡；定期在“设置”中导出或分享备份。'
      : '添加后可从桌面直接打开，离线时也能查看和记录。'}</div>
  `;
  openModal({
    title: '添加到手机桌面',
    body,
    actions: '<button class="button primary" type="button" data-action="close-modal">知道了</button>',
  });
}

function openSafetyHelp() {
  openModal({
    title: '什么时候联系医生',
    body: `
      <div class="notice">
        <strong>本应用只帮助记录，不能判断病情，也不替代医生建议。</strong>
        出现严重腹痛、持续呕吐、剧烈头痛、视力变化、明显情绪低落或异常、过敏，或其它让你担心的明显变化时，请及时联系医生或就医。
      </div>
      <p class="modal-copy" style="margin-top:12px">紧急情况下请直接联系当地急救服务，不要等待应用中的记录或建议。</p>
    `,
    actions: '<button class="button primary" type="button" data-action="close-modal">知道了</button>',
  });
}

function setSetting(name, value) {
  if (!['medicationName', 'dose', 'startDate', 'theme'].includes(name)) return;
  if (name === 'startDate' && !isValidISODate(value)) return;
  if (name === 'theme' && !['system', 'light', 'dark'].includes(value)) return;
  state.settings[name] = value;
  persist();
  applyTheme();
}

function currentPhotoDate() {
  return ui.activeDate;
}

function openPhotoDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB unavailable'));
  if (photoDbPromise) return photoDbPromise;
  photoDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PHOTO_STORE)) {
        database.createObjectStore(PHOTO_STORE, { keyPath: 'date' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return photoDbPromise;
}

async function putPhoto(date, blob) {
  const database = await openPhotoDb();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(PHOTO_STORE, 'readwrite');
    transaction.objectStore(PHOTO_STORE).put({ date, blob, createdAt: nowISO() });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  invalidatePhotoUrl(date);
}

async function getPhotoRecord(date) {
  const database = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(PHOTO_STORE, 'readonly');
    const request = transaction.objectStore(PHOTO_STORE).get(date);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function deletePhoto(date) {
  const database = await openPhotoDb();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(PHOTO_STORE, 'readwrite');
    transaction.objectStore(PHOTO_STORE).delete(date);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  invalidatePhotoUrl(date);
}

async function clearPhotoStore() {
  const database = await openPhotoDb();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(PHOTO_STORE, 'readwrite');
    transaction.objectStore(PHOTO_STORE).clear();
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  clearPhotoUrlCache();
}

function invalidatePhotoUrl(date) {
  const url = photoUrlCache.get(date);
  if (url) URL.revokeObjectURL(url);
  photoUrlCache.delete(date);
}

function clearPhotoUrlCache() {
  photoUrlCache.forEach((url) => URL.revokeObjectURL(url));
  photoUrlCache.clear();
}

async function getPhotoUrl(date) {
  if (photoUrlCache.has(date)) return photoUrlCache.get(date);
  const record = await getPhotoRecord(date);
  if (!record || !record.blob) return null;
  const url = URL.createObjectURL(record.blob);
  photoUrlCache.set(date, url);
  return url;
}

async function hydratePhotoSlots() {
  const slots = [...document.querySelectorAll('img[data-photo-slot]')];
  await Promise.all(slots.map(async (image) => {
    try {
      const url = await getPhotoUrl(image.dataset.photoSlot);
      if (url && image.isConnected) image.src = url;
    } catch (error) {
      // The record can remain intact even if the browser withholds photo storage.
    }
  }));
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    image.src = url;
  });
}

async function compressPhoto(file) {
  let source;
  let width;
  let height;
  let closeSource = false;

  if ('createImageBitmap' in window) {
    try {
      source = await createImageBitmap(file);
      width = source.width;
      height = source.height;
      closeSource = true;
    } catch (error) {
      source = null;
    }
  }

  if (!source) {
    source = await loadImageElement(file);
    width = source.naturalWidth;
    height = source.naturalHeight;
  }

  if (!width || !height) throw new Error('Invalid image');
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (closeSource && source.close) source.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Compression failed'));
    }, 'image/jpeg', 0.82);
  });
}

async function handlePhotoSelected(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('请选择图片文件');
    return;
  }
  const date = document.getElementById('photo-input')?.dataset.date || currentPhotoDate();
  showToast('正在处理照片…');
  try {
    const blob = await compressPhoto(file);
    await putPhoto(date, blob);
    updateRecord(date, (record) => {
      record.hasPhoto = true;
    });
    if (ui.activeDate === date && ui.route === 'today') render();
    showToast('照片已保存到本机');
  } catch (error) {
    showToast('照片保存失败，请换一张再试');
  }
}

async function openPhoto(date) {
  openModal({
    title: '皮肤照片',
    copy: formatFullDate(date),
    body: '<div class="empty-state" data-photo-loading>正在读取照片…</div>',
    actions: `<button class="button" type="button" data-action="delete-photo" data-date="${date}">${icon('trash', 16)}删除照片</button><button class="button primary" type="button" data-action="close-modal">关闭</button>`,
  });
  try {
    const url = await getPhotoUrl(date);
    const loading = document.querySelector('[data-photo-loading]');
    if (!url || !loading) return;
    loading.outerHTML = `<img class="modal-photo" src="${url}" alt="${esc(formatFullDate(date))}的皮肤记录照片">`;
  } catch (error) {
    const loading = document.querySelector('[data-photo-loading]');
    if (loading) loading.textContent = '照片读取失败';
  }
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('Copy failed');
    }
    showToast('已复制复诊摘要');
    return true;
  } catch (error) {
    showToast('复制失败，请长按摘要手动复制');
    return false;
  }
}

async function shareSummary() {
  if (!lastDoctorSummary) return;
  if (navigator.share) {
    try {
      await navigator.share({ title: '复诊记录摘要', text: lastDoctorSummary });
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return;
    }
  }
  copyText(lastDoctorSummary);
}

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl) {
  const response = await fetch(dataUrl);
  return response.blob();
}

async function createBackupFile() {
  showToast('正在准备备份…');
  const photos = {};
  for (const date of Object.keys(state.records)) {
    if (!state.records[date]?.hasPhoto) continue;
    try {
      const photo = await getPhotoRecord(date);
      if (photo?.blob) {
        photos[date] = await blobToDataURL(photo.blob);
      }
    } catch (error) {
      // Records still export if one photo cannot be read.
    }
  }

  const payload = {
    app: 'eva-care',
    version: 1,
    exportedAt: nowISO(),
    data: state,
    photos,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  return {
    blob,
    filename: `eva-care-backup-${todayISO()}.json`,
  };
}

async function exportBackup() {
  const { blob, filename } = await createBackupFile();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  showToast('备份已保存');
}

async function shareBackup() {
  const { blob, filename } = await createBackupFile();
  const file = new File([blob], filename, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'Eva 安心记备份',
        text: '请保存到“文件”或 iCloud',
        files: [file],
      });
      showToast('备份已分享');
      return;
    } catch (error) {
      if (error && error.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  showToast('当前浏览器不支持分享，已改为导出备份');
}

async function prepareImport(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    if (!payload || payload.app !== 'eva-care' || !payload.data || typeof payload.data !== 'object') {
      throw new Error('Invalid backup');
    }
    const normalized = normalizeState(payload.data);
    const recordCount = Object.keys(normalized.records).filter((date) => hasRecordData(normalized.records[date])).length;
    pendingImport = {
      data: normalized,
      photos: payload.photos && typeof payload.photos === 'object' ? payload.photos : {},
      recordCount,
    };
    showConfirm({
      title: '导入这份备份？',
      copy: `将替换当前全部记录，备份中包含 ${recordCount} 天有效记录。`,
      confirmLabel: '替换并导入',
      action: 'confirm-import',
    });
  } catch (error) {
    pendingImport = null;
    showToast('无法识别这个备份文件');
  }
}

async function confirmImport() {
  if (!pendingImport) return;
  const imported = pendingImport;
  pendingImport = null;
  closeModal();
  showToast('正在导入备份…');
  try {
    state = normalizeState(imported.data);
    clearPhotoUrlCache();
    await clearPhotoStore();
    for (const [date, dataUrl] of Object.entries(imported.photos)) {
      if (!isValidISODate(date) || typeof dataUrl !== 'string') continue;
      try {
        const blob = await dataUrlToBlob(dataUrl);
        await putPhoto(date, blob);
      } catch (error) {
        // A broken photo should not block the rest of the backup.
      }
    }
    persist();
    applyTheme();
    ui.activeDate = todayISO();
    ui.calendarMonth = todayISO().slice(0, 7);
    routeTo('today');
    showToast('备份已导入');
  } catch (error) {
    persist();
    routeTo('settings');
    showToast('记录已导入，但部分照片可能未恢复');
  }
}

async function clearAllData() {
  closeModal();
  try {
    localStorage.removeItem(STORAGE_KEY);
    clearPhotoUrlCache();
    await clearPhotoStore();
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
  }
  state = defaultState();
  persist();
  applyTheme();
  ui.activeDate = todayISO();
  ui.calendarMonth = todayISO().slice(0, 7);
  ui.range = 30;
  routeTo('today');
  showToast('本机数据已清除');
}

async function installApp() {
  if (isStandalone()) return;
  if (!deferredInstallPrompt) {
    openInstallHelp();
    return;
  }
  deferredInstallPrompt.prompt();
  try {
    await deferredInstallPrompt.userChoice;
  } catch (error) {
    // Ignore an interrupted install prompt.
  }
  deferredInstallPrompt = null;
  render();
}

function moveActiveDate(amount) {
  const target = addDays(ui.activeDate, amount);
  if (target > todayISO()) return;
  ui.activeDate = target;
  render();
}

function handleAction(actionElement) {
  const action = actionElement.dataset.action;
  if (!action) return;

  if (action === 'prev-day') return moveActiveDate(-1);
  if (action === 'next-day') return moveActiveDate(1);
  if (action === 'go-today') {
    ui.activeDate = todayISO();
    return render();
  }
  if (action === 'toggle-med') {
    return updateRecord(ui.activeDate, (record) => {
      record.medTaken = !record.medTaken;
      if (record.medTaken) record.medTime = ui.activeDate === todayISO() ? currentTime() : '';
      else record.medTime = '';
    }, { render: true });
  }
  if (action === 'toggle-topical') {
    const value = actionElement.dataset.value;
    return updateRecord(ui.activeDate, (record) => {
      record.topicals = record.topicals.includes(value)
        ? record.topicals.filter((id) => id !== value)
        : [...record.topicals, value];
    }, { render: true });
  }
  if (action === 'set-skin') {
    const value = Number(actionElement.dataset.value);
    return updateRecord(ui.activeDate, (record) => {
      record.skinLevel = record.skinLevel === value ? null : value;
    }, { render: true });
  }
  if (action === 'step-lesions') {
    const step = Number(actionElement.dataset.step);
    return updateRecord(ui.activeDate, (record) => {
      const current = record.newLesions == null ? (step > 0 ? 0 : 1) : record.newLesions;
      record.newLesions = clampInteger(current + step, 0, 99);
    }, { render: true });
  }
  if (action === 'set-severity') {
    const field = actionElement.dataset.field;
    const value = Number(actionElement.dataset.value);
    if (!['redness', 'dryness'].includes(field)) return;
    return updateRecord(ui.activeDate, (record) => {
      record[field] = record[field] === value ? null : value;
    }, { render: true });
  }
  if (action === 'toggle-symptom') {
    const value = actionElement.dataset.value;
    return updateRecord(ui.activeDate, (record) => {
      record.symptoms = record.symptoms.includes(value)
        ? record.symptoms.filter((id) => id !== value)
        : [...record.symptoms, value];
    }, { render: true });
  }
  if (action === 'choose-photo') {
    const input = document.getElementById('photo-input');
    if (!input) return;
    input.dataset.date = currentPhotoDate();
    input.value = '';
    input.click();
    return;
  }
  if (action === 'view-photo') {
    return openPhoto(actionElement.dataset.date || currentPhotoDate());
  }
  if (action === 'delete-photo') {
    pendingPhotoDate = actionElement.dataset.date || currentPhotoDate();
    return showConfirm({
      title: '删除这张照片？',
      copy: '删除后无法恢复，当天的其他记录会保留。',
      confirmLabel: '删除照片',
      action: 'confirm-delete-photo',
      danger: true,
    });
  }
  if (action === 'confirm-delete-photo') {
    const date = pendingPhotoDate;
    pendingPhotoDate = null;
    if (!date) return;
    deletePhoto(date).then(() => {
      updateRecord(date, (record) => {
        record.hasPhoto = false;
      });
      closeModal();
      render();
      showToast('照片已删除');
    }).catch(() => showToast('照片删除失败'));
    return;
  }
  if (action === 'open-date') {
    return openDate(actionElement.dataset.date);
  }
  if (action === 'prev-month') {
    ui.calendarMonth = shiftMonth(ui.calendarMonth, -1);
    return render();
  }
  if (action === 'next-month') {
    const next = shiftMonth(ui.calendarMonth, 1);
    const currentMonth = todayISO().slice(0, 7);
    if (next <= currentMonth) ui.calendarMonth = next;
    return render();
  }
  if (action === 'set-range') {
    const range = Number(actionElement.dataset.value);
    if ([7, 30, 90].includes(range)) {
      ui.range = range;
      render();
    }
    return;
  }
  if (action === 'copy-summary') return copyText(lastDoctorSummary);
  if (action === 'share-summary') return shareSummary();
  if (action === 'set-theme') {
    setSetting('theme', actionElement.dataset.value);
    return render();
  }
  if (action === 'export-data') return exportBackup();
  if (action === 'share-data') return shareBackup();
  if (action === 'import-data') {
    const input = document.getElementById('import-input');
    if (!input) return;
    input.value = '';
    input.click();
    return;
  }
  if (action === 'install-app') return installApp();
  if (action === 'open-safety') return openSafetyHelp();
  if (action === 'clear-all') {
    return showConfirm({
      title: '清除全部本机数据？',
      copy: '所有服药、皮肤、副作用记录和照片都会被删除，无法撤销。',
      confirmLabel: '全部清除',
      action: 'confirm-clear-all',
      danger: true,
    });
  }
  if (action === 'confirm-clear-all') return clearAllData();
  if (action === 'confirm-import') return confirmImport();
  if (action === 'close-modal') return closeModal();
  if (action === 'backdrop-close') return closeModal();
}

document.addEventListener('click', (event) => {
  const routeElement = event.target.closest('[data-route]');
  if (routeElement) {
    event.preventDefault();
    routeTo(routeElement.dataset.route);
    return;
  }
  if (event.target.classList.contains('modal-backdrop')) {
    closeModal();
    return;
  }
  const actionElement = event.target.closest('[data-action]');
  if (actionElement) {
    event.preventDefault();
    handleAction(actionElement);
  }
});

document.addEventListener('input', (event) => {
  if (event.target.matches('[data-record-note]')) {
    updateRecord(ui.activeDate, (record) => {
      record.note = event.target.value;
    }, { defer: true });
  }
});

document.addEventListener('change', (event) => {
  if (event.target.matches('[data-setting]')) {
    setSetting(event.target.dataset.setting, event.target.value);
    showToast('设置已保存');
  }
  if (event.target.matches('[data-med-time]')) {
    updateRecord(ui.activeDate, (record) => {
      record.medTime = event.target.value;
    }, { render: true });
  }
});

document.getElementById('photo-input')?.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) handlePhotoSelected(file);
});

document.getElementById('import-input')?.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) prepareImport(file);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (ui.route === 'settings') render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  showToast('已添加到手机桌面');
  if (ui.route === 'settings') render();
});

window.addEventListener('hashchange', () => {
  const route = window.location.hash.replace('#', '');
  if (ROUTES.includes(route) && route !== ui.route) routeTo(route, { scroll: false });
});

window.addEventListener('beforeunload', () => {
  if (saveTimer) persist();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && saveTimer) persist();
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (state.settings.theme === 'system') applyTheme();
});

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!['http:', 'https:'].includes(window.location.protocol)) return;
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    registration.update().catch(() => {});
  } catch (error) {
    // The app still runs without offline caching.
  }
}

async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return;
  try {
    await navigator.storage.persist();
  } catch (error) {
    // Persistence is a best-effort browser hint.
  }
}

function init() {
  const hashRoute = window.location.hash.replace('#', '');
  ui.route = ROUTES.includes(hashRoute) ? hashRoute : 'today';
  ui.activeDate = todayISO();
  ui.calendarMonth = ui.activeDate.slice(0, 7);
  applyTheme();
  render();
  requestPersistentStorage();
  registerServiceWorker();
}

init();
