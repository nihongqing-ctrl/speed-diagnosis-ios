const MODULES = [
  { id: "ai_medical_record", label: "AI智能写病历", icon: "✎", group: "临床工作台", test: true },
  { id: "clinical_orders", label: "临床医嘱", icon: "☷", group: "临床工作台", countKey: "orders" },
  { id: "common_orders", label: "常用医嘱", icon: "☰", group: "临床工作台" },
  { id: "symptom_differential", label: "症状鉴别", icon: "⌁", group: "临床工作台", countKey: "symptom_differential" },
  { id: "guidelines", label: "临床指南", icon: "▤", group: "临床工作台", countKey: "guidelines" },
  { id: "drugs", label: "用药助手", icon: "✚", group: "临床工作台", countKey: "drugs" },
  { id: "outpatient", label: "门诊病历", icon: "▣", group: "病历与操作", countKey: "outpatient_templates" },
  { id: "inpatient", label: "住院病历", icon: "▥", group: "病历与操作", countKey: "inpatient_templates" },
  { id: "procedures", label: "临床操作", icon: "◈", group: "病历与操作", countKey: "procedures" },
  { id: "emergency", label: "急诊抢救", icon: "⚕", group: "病历与操作", countKey: "emergency" },
  { id: "labs", label: "检验检查", icon: "⌬", group: "资源中心", countKey: "exams" },
  { id: "medical_docs", label: "医疗文书", icon: "▱", group: "资源中心", countKey: "medical_documents" },
  { id: "public_health", label: "公共卫生", icon: "♧", group: "资源中心", countKey: "public_health" },
  { id: "medical_calc", label: "医学计算", icon: "∑", group: "资源中心" },
  { id: "tool_library", label: "速查工具", icon: "⌘", group: "资源中心" },
  { id: "health_education", label: "健康宣教", icon: "☀", group: "资源中心" },
];

const DATA = {};
const DATA_REVISION = "20260925-717";
const CONTENT_FILES = {
  orders: "content_orders",
  common_orders: "content_common_orders",
  radiology: "content_radiology",
  orders_assistant: "content_clinical_assistant_orders",
  orders_ysc: "content_ysc_orders",
  orders_lzb9613: "content_lzb9613_orders",
  symptom_differential: "content_symptom_differential",
  symptoms_assistant: "content_symptom_assistant",
  symptoms_ysc: "content_symptom_ysc",
  outpatient: "content_outpatient",
  outpatient_lzb9613: "content_outpatient_lzb9613",
  inpatient: "content_inpatient",
  ai: "content_ai",
  documents: "content_documents",
  labs: "content_labs",
  guidelines_ysc: "content_guidelines_ysc",
  guidelines_v343: "content_guidelines_v343",
  procedures_ysc: "content_procedures_ysc",
  emergency_ysc: "content_emergency_ysc",
  emergency_v330: "content_emergency_v330",
  emergency_lzb9613: "content_emergency_lzb9613",
  documents_v330: "content_documents_v330",
  documents_ysc: "content_documents_ysc",
  documents_lzb9613: "content_documents_lzb9613",
  drugs_dedup: "drugs_dedup",
  calculators_v330: "calculators_v330",
};
const HIDDEN_ORDER_PATHS = new Set(["长期医嘱", "短期医嘱", "临时医嘱", "常用药物"]);
function isHiddenOrderRecord(item) {
  return [item?.path, item?.department, item?.order_group, item?.category]
    .some((value) => HIDDEN_ORDER_PATHS.has(String(value || "").trim()));
}
function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

const THEME_STORAGE = "speed-diagnosis-theme";
const THEME_OPTIONS = [
  { id: "teal", label: "墨青", color: "#0f6b6a", nav: "#102a2d" },
  { id: "blue", label: "夜蓝", color: "#315e91", nav: "#111e33" },
  { id: "coral", label: "酒红", color: "#824852", nav: "#2b1e23" },
];
function themeById(id) {
  return THEME_OPTIONS.find((theme) => theme.id === id) || THEME_OPTIONS[0];
}

const state = {
  currentModule: "ai_diagnosis",
  currentTool: "points",
  currentCalcTab: "iv",
  orderDepartment: "all",
  orderDisease: "all",
  selected: {},
  query: {},
  loadedDrugs: false,
  fontScale: Number(readStorage("speed-diagnosis-font-scale", 1)) || 1,
  page: {},
  listLimit: {},
  renderToken: 0,
  searchFocus: null,
  searchTimer: null,
  renderedModule: null,
  listScroll: {},
  pendingListScroll: null,
  drugGroup: "all",
  drugsShown: 200,
  drugsListSig: "",
  radiologyTab: 0,
  radiologyPage: 0,
  radiologyQuery: "",
  radiologyZoom: 1,
  labMode: (() => { const saved = readStorage("speed-diagnosis-lab-mode", "lab"); return ["lab", "check"].includes(saved) ? saved : "lab"; })(),
  labCategory: "all",
  ordersFavOnly: false,
  ordersRecords: null,
  orderGroups: [],
  orderGroupByIndex: new Map(),
  orderRecordIndex: new Map(),
  orderMergedRecords: null,
  orderFilterOptions: null,
  orderPreparedSource: null,
  orderSecondaryScheduled: false,
  orderDefaultContentIndex: null,
  orderDefaultContentRecords: null,
  orderDefaultContentRecordsByKey: null,
  orderVariantGroups: {},
  orderSource: (() => { const saved = readStorage("speed-diagnosis-order-source", "default"); return ["assistant", "ysc", "lzb9613"].includes(saved) ? saved : "default"; })(),
  orderVersion: "",
  symptomSource: (() => { const saved = readStorage("speed-diagnosis-symptom-source-v2", "default"); return ["default", "assistant", "ysc"].includes(saved) ? saved : "default"; })(),
  symptomsRecords: null,
  symptomCategory: "all",
  guidelineCategory: "all",
  guidelineRecords: null,
  procedureCategory: "all",
  procedureRecords: null,
  emergencySource: (() => { const saved = readStorage("speed-diagnosis-emergency-source", "v330"); return ["ysc", "lzb9613"].includes(saved) ? saved : "v330"; })(),
  emergencyCategory: "all",
  emergencyRecords: null,
  docsSource: (() => { const saved = readStorage("speed-diagnosis-docs-source", "v330"); return ["ysc", "lzb9613"].includes(saved) ? saved : "v330"; })(),
  docsCategory: "all",
  docsRecords: null,
  docsEditing: false,
  outpatientSource: (() => { const saved = readStorage("speed-diagnosis-outpatient-source", "default"); return ["lzb9613"].includes(saved) ? saved : "default"; })(),
  outpatientOffice: "all",
  outpatientEditing: false,
  outpatientRecords: null,
  inpatientOffice: "all",
  inpatientEditing: false,
  inpatientGroups: null,
  calcIndex: 0,
  calcQuery: "",
  calcCategory: "all",
  composing: false,
  medicalRecord: {
    type: "outpatient",
    inputMode: "manual",
    apiMode: "offline",
    patient: { name: "", sex: "", age: "", visitNo: "", department: "", physician: "", visitTime: "" },
    manualMode: "free",
    structured: {
      chief_complaint: "",
      present_illness: "",
      past_history: "",
      physical_exam: "",
      exams: "",
      diagnosis: "",
      treatment_plan: "",
    },
    notes: "",
    transcript: "",
    images: [],
    examResults: "",
    templateName: "",
    templateText: "",
    templateInstruction: "",
    qualityDraft: "",
    qualityCheck: null,
    qualityChecking: false,
    draft: "",
    reviewed: false,
    extracted: null,
    quality: null,
    localRule: null,
    generatedAt: "",
    audioFile: null,
    audioName: "",
    bridgeStatus: "未检测",
    bridgeConnected: false,
    bridgeDevice: "",
    bridgeLastAt: "",
    bridgeCapabilities: [],
    recording: false,
    recorder: null,
    chunks: [],
    error: "",
  },
  theme: (() => {
    const saved = readStorage(THEME_STORAGE, "teal");
    return THEME_OPTIONS.some((theme) => theme.id === saved) ? saved : "teal";
  })(),
};

const app = document.querySelector("#app");
const toastEl = document.querySelector("#toast");

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatText(value) {
  return esc(value)
    .replace(/\[h1\](.*?)\[\/h1\]/g, "<h1>$1</h1>")
    .replace(/\[h2\](.*?)\[\/h2\]/g, "<h2>$1</h2>")
    .replace(/\[b\](.*?)\[\/b\]/g, "<strong>$1</strong>")
    .replace(/\[center\](.*?)\[\/center\]/g, '<div style="text-align:center">$1</div>')
    .replace(/\[img\]([^\[\]]+)\[\/img\]/g, (_match, src) => detailImg(src))
    .replace(/\n/g, "<br>");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

async function copyText(value, message = "内容已复制") {
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      ok = true;
    }
  } catch { ok = false; }
  if (!ok) {
    try {
      const helper = document.createElement("textarea");
      helper.value = value;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-1000px";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      helper.setSelectionRange(0, value.length);
      ok = document.execCommand("copy");
      helper.remove();
    } catch { ok = false; }
  }
  showToast(ok ? message : "复制失败，请手动选择内容");
}

function applyFontScale() {
  state.fontScale = Math.min(1.15, Math.max(0.9, state.fontScale));
  document.documentElement.style.setProperty("--font-scale", state.fontScale);
  try { localStorage.setItem("speed-diagnosis-font-scale", JSON.stringify(state.fontScale)); } catch { /* local storage may be disabled */ }
}

function applyTheme(id, persist = true) {
  const theme = themeById(id);
  state.theme = theme.id;
  document.documentElement.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.nav);
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.classList.toggle("active", button.dataset.themeChoice === theme.id);
  });
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE, JSON.stringify(theme.id)); } catch { /* local storage may be disabled */ }
  }
}

function changeFontScale(delta) {
  state.fontScale += delta;
  applyFontScale();
  showToast(`字号 ${Math.round(state.fontScale * 100)}%`);
}

function closeModal() {
  document.querySelector(".modal-backdrop")?.remove();
}

function showModal(title, body) {
  closeModal();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div class="modal-title" id="modal-title">${esc(title)}</div><button class="icon-btn" data-action="close-modal" title="关闭">×</button></div><div class="modal-body">${body}</div></div>`;
  document.body.appendChild(backdrop);
  backdrop.addEventListener("click", (event) => { if (event.target === backdrop) closeModal(); });
  backdrop.querySelector("[data-action='close-modal']")?.addEventListener("click", closeModal);
  backdrop.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
  backdrop.querySelector("input, textarea, button")?.focus();
  return backdrop;
}

function showAbout() {
  const meta = DATA.meta || {};
  showModal("关于速诊引擎", `<div class="about-block"><div class="about-mark">诊</div><div><h2 class="detail-title">速诊引擎</h2><div class="detail-text">临床知识工作台 · 本地离线版</div></div></div><div class="detail-section"><h3>数据快照</h3><div class="detail-text">源版本：${esc(meta.source_version)}<br>指南 ${meta.guidelines || 0} 条 · 药品 ${meta.drugs_display || meta.drugs || 0} 项 · 检查 ${labTotalCount()} 项<br>临床操作 ${meta.procedures || 0} 项 · DRG ${meta.drg || 0} 组</div></div><div class="detail-section"><h3>当前状态</h3><div class="detail-text">本版本采用本地静态数据与浏览器本地存储，激活模块暂未接入。</div></div>`);
}


// ── 数据本地缓存（IndexedDB）：避免重复下载与解析大 JSON ──────────
const DSH_CACHE_DB = "dsh_data_cache";
function idbOpen() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no idb"));
    const req = indexedDB.open(DSH_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  try {
    const db = await idbOpen();
    return await new Promise((resolve) => {
      const tx = db.transaction("kv", "readonly");
      const g = tx.objectStore("kv").get(key);
      g.onsuccess = () => resolve(g.result === undefined ? null : g.result);
      g.onerror = () => resolve(null);
    });
  } catch { return null; }
}
async function idbSet(key, value) {
  try {
    const db = await idbOpen();
    await new Promise((resolve) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
  } catch { /* 缓存失败不影响主流程 */ }
}


async function fetchDataJson(file) {
  const cacheKey = file + "@" + DATA_REVISION;
  const hit = await idbGet(cacheKey);
  if (hit) return hit;
  const data = await fetchDataJsonNetwork(file);
  idbSet(cacheKey, data);
  return data;
}

let __dw = null, __dwSeq = 0;
function dataWorkerFetch(url) {
  if (typeof Worker === "undefined") return Promise.reject(new Error("no worker"));
  if (!__dw) {
    try { __dw = new Worker("data-worker.js"); } catch (e) { return Promise.reject(e); }
  }
  const worker = __dw;
  return new Promise((resolve, reject) => {
    const id = ++__dwSeq;
    const onMsg = (ev) => {
      if (!ev.data || ev.data.id !== id) return;
      worker.removeEventListener("message", onMsg);
      ev.data.ok ? resolve(ev.data.data) : reject(new Error(ev.data.err || "worker failed"));
    };
    worker.addEventListener("message", onMsg);
    worker.postMessage({ id, url });
  });
}

async function fetchDataJsonNetwork(file) {
  const jsonUrl = `data/${file}.json?v=${DATA_REVISION}`;
  if (typeof DecompressionStream === "function") {
    const gzipResponse = await fetch(`data/${file}.json.gz?v=${DATA_REVISION}`);
    if (gzipResponse.ok) {
      try {
        const buffer = await gzipResponse.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
          const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
          return await new Response(stream).json();
        }
        return JSON.parse(new TextDecoder().decode(bytes));
      } catch {
        // 某些静态服务器会自动解开 Content-Encoding；失败时回退到普通 JSON。
      }
    }
  }
  const response = await fetch(jsonUrl);
  if (!response.ok) throw new Error(`${file} ${response.status}`);
  return response.json();
}

async function loadData(file) {
  if (DATA[file]) return DATA[file];
  DATA[file] = await fetchDataJson(file);
  return DATA[file];
}

async function loadContent(key) {
  const file = CONTENT_FILES[key];
  if (!file) throw new Error(`未知数据块：${key}`);
  const slot = `content_${key}`;
  if (DATA[slot]) return DATA[slot];
  DATA[slot] = await fetchDataJson(file);
  return DATA[slot];
}

async function loadCore() {
  const files = ["meta", "guidelines", "procedures", "tools", "exams", "calculators", "public_health", "tcm", "pinyin_initials"];
  await Promise.all(files.map(loadData));
  await loadContent("guidelines_v343");
}

// ── 拼音首字母：数据里出现的每个汉字都有首字母，中文拼音不按回车也能搜 ──────
let PINYIN_MAP = null;
function pinyinMap() {
  if (!PINYIN_MAP) PINYIN_MAP = DATA.pinyin_initials || {};
  return PINYIN_MAP;
}
const PINYIN_INITIALS_CACHE = new Map();
function pinyinInitialsOf(text) {
  const source = String(text ?? "");
  const cached = PINYIN_INITIALS_CACHE.get(source);
  if (cached !== undefined) return cached;
  const table = pinyinMap();
  let out = "";
  for (const ch of source) {
    const hit = table[ch];
    if (hit) out += hit;
    else if (/[a-z0-9]/i.test(ch)) out += ch.toLowerCase();
  }
  if (PINYIN_INITIALS_CACHE.size < 6000) PINYIN_INITIALS_CACHE.set(source, out);
  return out;
}
// 只用名称类短字段做拼音匹配，避免把整篇内容都转一遍拖慢搜索
function pinyinSourceText(item) {
  const parts = [];
  for (const value of Object.values(item)) {
    if (typeof value === "string") {
      if (value.length <= 60) parts.push(value);
    } else if (Array.isArray(value)) {
      for (const entry of value) if (typeof entry === "string" && entry.length <= 30) parts.push(entry);
    }
  }
  return parts.join(" ");
}

function moduleById(id) { return MODULES.find((item) => item.id === id) || MODULES[0]; }
function currentLabel() { return moduleById(state.currentModule).label; }
function queryFor(key) { return state.query[key] || ""; }
function setQuery(key, value) {
  state.query[key] = value;
  state.listLimit[key] = LIST_PAGE_SIZE;
}
function scheduleSearchRender(key, input) {
  if (!input) return;
  const length = String(input.value ?? "").length;
  state.searchFocus = {
    key,
    start: Number.isInteger(input.selectionStart) ? input.selectionStart : length,
    end: Number.isInteger(input.selectionEnd) ? input.selectionEnd : length,
  };
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(() => {
    state.searchTimer = null;
    // 组词中途重绘会把输入框整个换掉，正在打的字会被吞，等上屏后再画
    if (state.composing) return;
    renderModule();
  }, 120);
}
function rerenderSearch(key, event) {
  setQuery(key, event.currentTarget.value);
  state.page[key] = 0;
  // 输入法组词期间不重绘：输入框一旦被替换，中文就没法继续打
  if (event.isComposing) return;
  scheduleSearchRender(key, event.currentTarget);
}
// 中文输入法上屏时专用入口：必须传真正的 input 元素，
// 之前传的是事件对象（currentTarget 指向 #content），取值取到 undefined 直接抛错，
// 于是中文上屏后不会重绘，看起来就像「必须按回车才出结果」。
function finishSearchComposition(key, input) {
  if (!input || typeof input.value !== "string") return;
  setQuery(key, input.value);
  state.page[key] = 0;
  scheduleSearchRender(key, input);
}
function submitLocalSearch(key, event) {
  if (event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();
  setQuery(key, event.currentTarget.value);
  state.page[key] = 0;
  clearTimeout(state.searchTimer);
  state.searchTimer = null;
  scheduleSearchRender(key, event.currentTarget);
}
function restoreSearchFocus(key) {
  const focus = state.searchFocus;
  if (!focus || focus.key !== key) return;
  const input = document.querySelector(`#${key}-search`);
  if (!input) return;
  input.focus();
  input.setSelectionRange(Math.min(focus.start, input.value.length), Math.min(focus.end, input.value.length));
  state.searchFocus = null;
}

function captureListScroll() {
  const moduleId = state.renderedModule || state.currentModule;
  const list = document.querySelector("#content .list-scroll, #content .tool-items");
  if (list && moduleId) state.listScroll[moduleId] = list.scrollTop;
}

function restoreListScroll(moduleId) {
  const top = state.listScroll[moduleId];
  if (!Number.isFinite(top) || state.currentModule !== moduleId) return;
  const list = document.querySelector("#content .list-scroll, #content .tool-items");
  if (list) list.scrollTop = top;
}

let globalSuggestToken = 0;

function renderShell() {
  const groups = [...new Set(MODULES.map((item) => item.group))];
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">诊</div>
        <div><div class="brand-name">速诊引擎</div><div class="brand-sub">临床知识工作台</div></div>
      </div>
      <div class="nav-list">
        ${groups.map((group) => `<div class="nav-caption">${esc(group)}</div>${MODULES.filter((item) => item.group === group).map(navItem).join("")}`).join("")}
      </div>
      <div class="sidebar-footer">
        <div class="system-status"><span class="status-dot"></span><span>本地知识库已就绪</span></div>
        <div class="footer-version">数据快照 · 2026.09 · 离线可用</div>
      </div>
    </aside>
    <section class="workspace">
      <header class="topbar">
        <button class="icon-btn menu-toggle" data-action="toggle-nav" title="打开导航">☰</button>
        <div class="crumb"><div class="crumb-overline">临床知识工作台</div><div class="crumb-title">${esc(currentLabel())}</div></div>
        <form class="global-search" id="global-search-form"><span class="search-icon">⌕</span><input id="global-search" placeholder="搜索疾病、药品、指南、检查…" aria-label="全局搜索" autocomplete="off"><span class="search-hint">即输即搜</span><div class="global-suggest" id="global-suggest" hidden></div></form>
        <div class="header-actions">
          <div class="theme-picker" role="group" aria-label="主题颜色">
            ${THEME_OPTIONS.map((theme) => `<button class="theme-swatch ${state.theme === theme.id ? "active" : ""}" type="button" data-theme-choice="${theme.id}" style="--swatch:${theme.color}" title="主题：${theme.label}" aria-label="主题：${theme.label}"></button>`).join("")}
          </div>
          <button class="quiet-btn" data-action="ball-toggle" id="ball-toggle" title="显示/隐藏桌面悬浮球">◐ 悬浮球</button>
          <button class="quiet-btn" data-action="font-smaller">A−</button>
          <button class="quiet-btn" data-action="font-larger">A+</button>
          <button class="icon-btn" data-action="show-about" title="关于速诊引擎">i</button>
          <div class="user-chip"><div class="avatar">医</div><div><div class="user-name">本地用户</div><div class="user-role">工作站模式</div></div></div>
        </div>
      </header>
      <main class="content" id="content"></main>
    </section>`;
  document.querySelectorAll("[data-module]").forEach((button) => button.addEventListener("click", () => switchModule(button.dataset.module)));
  const globalSearchForm = document.querySelector("#global-search-form");
  const globalSearchInput = document.querySelector("#global-search");
  globalSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    runGlobalSearch(globalSearchInput.value.trim());
  });
  globalSearchInput.addEventListener("keydown", (event) => {
    const key = String(event.key || "").toLowerCase();
    if (key === "enter" || key === "return") {
      event.preventDefault();
      globalSearchForm.requestSubmit();
    } else if (key === "escape") {
      const panel = document.querySelector("#global-suggest");
      if (panel) panel.hidden = true;
    }
  });
  let globalSuggestTimer = null;
  globalSearchInput.addEventListener("input", () => {
    clearTimeout(globalSuggestTimer);
    const value = globalSearchInput.value;
    const token = ++globalSuggestToken;
    globalSuggestTimer = setTimeout(() => renderGlobalSuggest(value, token), 220);
  });
  globalSearchInput.addEventListener("focus", () => {
    if (!globalSearchInput.value.trim()) return;
    const token = ++globalSuggestToken;
    renderGlobalSuggest(globalSearchInput.value, token);
  });
  globalSearchInput.addEventListener("blur", () => {
    globalSuggestToken += 1;
    setTimeout(() => { const panel = document.querySelector("#global-suggest"); if (panel) panel.hidden = true; }, 160);
  });
  document.querySelector("[data-action='toggle-nav']").addEventListener("click", () => app.classList.toggle("nav-open"));
  document.querySelector("[data-action='show-about']").addEventListener("click", showAbout);
  const ballBtn = document.querySelector("#ball-toggle");
  const syncBallBtn = async () => {
    if (!ballBtn) return;
    try {
      const r = await fetch("/api/ball?action=status", { cache: "no-store" });
      const j = await r.json();
      ballBtn.classList.toggle("on", Boolean(j && j.on));
      ballBtn.textContent = j && j.on ? "◐ 悬浮球 开" : "◐ 悬浮球 关";
    } catch (e) { /* 非桌面版没有该接口 */ }
  };
  ballBtn?.addEventListener("click", async () => {
    const onNow = ballBtn.classList.contains("on");
    try {
      await fetch("/api/ball?action=" + (onNow ? "off" : "on"), { cache: "no-store" });
    } catch (e) { showToast("仅桌面版支持悬浮球开关"); return; }
    await syncBallBtn();
  });
  syncBallBtn();
  document.querySelectorAll("[data-theme-choice]").forEach((button) => button.addEventListener("click", () => {
    applyTheme(button.dataset.themeChoice);
    showToast(`已切换${themeById(button.dataset.themeChoice).label}主题`);
  }));
  document.querySelector("[data-action='font-smaller']").addEventListener("click", () => changeFontScale(-0.05));
  document.querySelector("[data-action='font-larger']").addEventListener("click", () => changeFontScale(0.05));
  document.querySelector("#content").addEventListener("click", (event) => {
    const clearAi = event.target.closest?.("[data-action='clear-ai']");
    if (clearAi) {
      const input = document.querySelector("#ai-input");
      if (input) input.value = "";
      renderAI();
      return;
    }
    const more = event.target.closest?.("[data-action='list-more']");
    if (more) {
      const key = more.dataset.listMore;
      state.listLimit[key] = (Number(state.listLimit[key]) || LIST_PAGE_SIZE) + LIST_PAGE_SIZE;
      renderModule();
      return;
    }
    const badge = event.target.closest?.("[data-ref-badge]");
    if (badge) openOrderRefModal(badge.dataset.refBadge);
  });
  document.querySelector("#content").addEventListener("compositionstart", (event) => {
    if (!event.target?.id?.endsWith("-search")) return;
    state.composing = true;
  });
  document.querySelector("#content").addEventListener("compositionend", (event) => {
    const input = event.target;
    if (!input?.id?.endsWith("-search")) return;
    state.composing = false;
    finishSearchComposition(input.id.slice(0, -7), input);
  });
  applyTheme(state.theme, false);
  applyFontScale();
  renderModule();
}

function navItem(item) {
  const count = item.id === "labs" && DATA.meta
    ? Number(DATA.meta.exams || 0) + Number(DATA.meta.lab_exam_items || 0) + Number(DATA.meta.lab_result_interpretation || 0)
    : item.id === "drugs" && DATA.meta
      ? Number(DATA.meta.drugs_display || 0)
    : item.id === "drugs" && DATA.meta
      ? Number(DATA.meta.drugs_display || 0)
      : item.countKey && DATA.meta ? DATA.meta[item.countKey] : "";
  const badge = item.test ? "测试" : count;
  return `<button class="nav-item ${state.currentModule === item.id ? "active" : ""}" data-module="${item.id}" data-title="${esc(item.label)}"><span class="nav-icon">${item.icon}</span><span class="nav-label">${item.label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ""}</button>`;
}

function switchModule(id) {
  state.currentModule = id;
  app.classList.remove("nav-open");
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.module === id));
  const crumb = document.querySelector(".crumb-title");
  if (crumb) crumb.textContent = currentLabel();
  renderModule();
}

function pageHead(title, subtitle, actions = "", leading = "") {
  return `<div class="page-head"><div class="page-head-leading"><div><div class="page-kicker">SPEED DIAGNOSIS / LOCAL</div><h1 class="page-title">${esc(title)}</h1><div class="page-subtitle-row"><p class="page-subtitle">${esc(subtitle)}</p>${leading}</div></div></div><div class="page-actions">${actions}</div></div>`;
}

function renderModule() {
  const content = document.querySelector("#content");
  if (!content) return;
  if (!state.pendingListScroll || state.pendingListScroll.moduleId !== state.currentModule) captureListScroll();
  content.dataset.module = state.currentModule;
  const renderToken = ++state.renderToken;
  const keepLayout = state.renderedModule === state.currentModule;
  if (!keepLayout) {
    content.innerHTML = `<div class="loading"><div><div class="spinner"></div>正在打开 ${esc(currentLabel())}</div></div>`;
  }
  requestAnimationFrame(() => {
    if (renderToken !== state.renderToken) return;
    try {
      const views = {
        ai_diagnosis: renderAI,
        ai_medical_record: renderMedicalRecordAI,
        medical_calc: () => loadContent("calculators_v330").then(() => renderCalculators()),
        clinical_orders: () => renderOrders(renderToken),
    common_orders: renderCommonOrders,
        symptom_differential: () => renderSymptoms(renderToken),
        guidelines: renderGuidelines,
        radiology: renderRadiology,
        drugs: renderDrugs,
        outpatient: () => renderTemplateModule("门诊病历", "常用门诊病历结构与主诉记录模板", "outpatient"),
        inpatient: () => renderTemplateModule("住院病历", "入院、病程与出院记录模板", "inpatient"),
        procedures: renderProcedures,
        emergency: renderEmergency,
        labs: renderLabs,
        medical_docs: () => renderTemplateModule("医疗文书", "常用临床文书与公共卫生表单", "docs"),
        public_health: renderPublicHealth,
        tool_library: renderToolLibrary,
        health_education: renderHealthEducation,
      };
      const view = views[state.currentModule] || renderAI;
      Promise.resolve(view()).then(() => {
        if (renderToken !== state.renderToken) return;
        state.renderedModule = state.currentModule;
        restoreListScroll(state.currentModule);
        if (state.pendingListScroll?.moduleId === state.currentModule) state.pendingListScroll = null;
      }).catch((error) => {
        if (renderToken !== state.renderToken) return;
        content.innerHTML = `<div class="panel" style="padding:30px;color:#a34b36">模块载入失败：${esc(error.message)}</div>`;
      });
    } catch (error) {
      if (renderToken !== state.renderToken) return;
      content.innerHTML = `<div class="panel" style="padding:30px;color:#a34b36">模块载入失败：${esc(error.message)}</div>`;
    }
  });
}

function aiResultHead(caption, badge) {
  return `<div class="panel-head"><div><div class="panel-title">分析结果</div><div class="panel-caption">${esc(caption)}</div></div><div class="ai-result-head-actions"><span class="detail-pill">${esc(badge)}</span><button class="outline-btn ai-result-clear" type="button" data-action="clear-ai">清空</button></div></div>`;
}

function renderAI() {
  const meta = DATA.meta;
  document.querySelector("#content").innerHTML = `
    ${pageHead("AI辅助诊疗", "输入主诉与症状，快速定位本地知识库中的鉴别方向、检查建议和健康提醒", "")}
    <div class="stat-grid">
      ${statCard("药品知识", drugTotal(), "种药品资料", "✚")}
      ${statCard("临床检查", labTotalCount(), "项检查意义", "⌬")}
      ${statCard("临床操作", meta.procedures, "项操作规范", "◈")}
      ${statCard("指南条目", meta.guidelines, "条诊疗要点", "▤")}
    </div>
    <div class="ai-layout">
      <section class="panel ai-input-panel">
        <div class="panel-head"><div><div class="panel-title">病例信息</div><div class="panel-caption">本地处理 · 内容不会离开当前设备</div></div><span class="detail-pill">离线工作</span></div>
        <div class="panel-body">
          <div class="field-label"><span>主诉与现病史</span><span class="field-hint">可输入症状、体征、检查结果</span></div>
          <textarea id="ai-input" placeholder="例如：咳嗽咳痰 5 天，发热 38.5℃，胸部 CT 示右下肺片状实变影..."></textarea>
          <div class="chip-row"><button class="chip" data-ai-sample="发热、咳嗽咳痰5天，胸部CT示右下肺片状实变影">呼吸道感染</button><button class="chip" data-ai-sample="胸痛伴出汗2小时，心电图ST段抬高">胸痛急症</button><button class="chip" data-ai-sample="口渴多饮、多尿，空腹血糖9.8mmol/L">血糖异常</button><button class="chip" data-ai-sample="右上腹痛、发热、黄疸">腹痛黄疸</button></div>
          <div class="form-actions"><button class="primary-btn" data-action="run-ai">✦ 开始分析</button><button class="quiet-btn" data-action="insert-sample">填入示例</button><span class="tiny-note">建议结合查体与检验结果综合判断</span></div>
        </div>
      </section>
      <section class="panel ai-result-panel" id="ai-result">
        ${aiResultHead("辅助决策视图", "待输入")}
        <div class="panel-body"><div class="empty-result"><div><div class="empty-mark">✦</div><div>输入病例信息后生成结构化分析</div><div style="font-size:11px;margin-top:5px">将匹配疾病、指南和辅助检查内容</div></div></div></div>
      </section>
    </div>
    <div class="quick-grid">
      ${quickCard("临床指南", `按科室查阅本地 ${meta.guidelines} 条指南`, "▤", "guidelines")}
      ${quickCard("用药助手", "覆盖药品适应证、用法、不良反应和相互作用", "✚", "drugs")}
      ${quickCard("检验检查", `${labTotalCount()} 项检查与结果解读`, "⌬", "labs")}
    </div>`;
  bindLocalActions();
}

function statCard(label, value, note, icon) {
  return `<div class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${Number(value).toLocaleString("zh-CN")}</div><div class="stat-note">${esc(note)}</div></div>`;
}

function drugTotal() {
  if (DATA.drugs_v330) return drugV330RecordCount();
  return 0;
}

function labTotalCount() {
  const meta = DATA.meta || {};
  return Number(meta.exams || 0) + Number(meta.lab_exam_items || 0) + Number(meta.lab_result_interpretation || 0);
}

function quickCard(name, text, icon, module) {
  return `<button class="quick-card" style="text-align:left" data-module-shortcut="${module}"><div class="quick-top"><span class="quick-icon">${icon}</span><span class="quick-name">${esc(name)}</span></div><p>${esc(text)}</p></button>`;
}

function bindLocalActions() {
  document.querySelectorAll("[data-module-shortcut]").forEach((item) => item.addEventListener("click", () => switchModule(item.dataset.moduleShortcut)));
  document.querySelectorAll("[data-ai-sample]").forEach((item) => item.addEventListener("click", () => { document.querySelector("#ai-input").value = item.dataset.aiSample; }));
  document.querySelectorAll("[data-action='run-ai']").forEach((item) => item.addEventListener("click", runAI));
  document.querySelector("[data-action='insert-sample']")?.addEventListener("click", () => { document.querySelector("#ai-input").value = "发热、咳嗽咳痰5天，胸部CT示右下肺片状实变影，伴活动后气促。"; });
}

// ── AI 辅助诊疗：从 content_ai.json 的 1383 条规则里做关键词倒排匹配 ──────
// 每条规则自带：keywords / disease / present_illness / past_history /
// physical_exam / exams / oral_meds / iv_meds，命中后整段结构化输出。
let AI_INDEX = null;
function aiIndex() {
  const data = DATA.content_ai || {};
  const sourceRules = Array.isArray(data.rules) ? data.rules : [];
  if (AI_INDEX && AI_INDEX.source === sourceRules) return AI_INDEX;
  const groups = new Map();
  sourceRules.filter((item) => item && item.disease && Array.isArray(item.keywords) && item.keywords.length).forEach((rule, order) => {
    const key = String(rule.disease).normalize("NFKC").replace(/\s+/g, "").trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ rule, order });
  });
  const quality = (rule) => {
    let score = 0;
    ["present_illness", "past_history", "physical_exam", "exams", "iv_meds", "oral_meds", "management"].forEach((field) => {
      const value = String(rule[field] || "").trim();
      if (!value) { score -= 8; return; }
      if (/资料待补|待补充|占位|暂无相关|原始来源未提供/.test(value)) { score -= 35; return; }
      score += 8 + Math.min(4, Math.floor(value.length / 300));
    });
    const medicineLines = (rule.iv_meds || "") + "\n" + (rule.oral_meds || "");
    const listed = String(medicineLines).split(/\n+/).filter((line) => /^\s*(?:\d+[.、]|[-*])\s*/.test(line)).length;
    if (listed > 8) score -= Math.min(30, (listed - 8) * 2);
    return score;
  };
  const rules = [...groups.values()].map((group) => {
    const best = [...group].sort((a, b) => quality(b.rule) - quality(a.rule) || a.order - b.order)[0].rule;
    const keywords = [...new Set(group.flatMap(({ rule }) => rule.keywords || []).map((value) => String(value || "").trim()).filter((value) => value && Array.from(value).length >= 2))];
    return { ...best, keywords };
  });
  const postings = new Map(); // 关键词 -> 规则下标数组
  rules.forEach((rule, index) => {
    rule.keywords.forEach((raw) => {
      const key = String(raw || "").trim().toLowerCase();
      if (!key) return;
      if (!postings.has(key)) postings.set(key, []);
      postings.get(key).push(index);
    });
  });
  // 关键词按长度倒序，保证先匹配「慢性支气管炎急性加重」再匹配「咳嗽」
  const keywords = [...postings.keys()].sort((a, b) => b.length - a.length);
  AI_INDEX = { rules, postings, keywords, source: sourceRules };
  return AI_INDEX;
}

// 主诉里挑出所有命中的关键词，按特异性（长度）加权
// 纯英文/数字关键词（PD、DKA、SLE 这类医学缩写）必须整词命中，
// 否则 "MM" 会在 "mmol/L" 里误命中、"CT" 会在 "CTX" 里误命中。
function aiKeywordHit(hay, keyword, isAscii) {
  if (!isAscii) return hay.includes(keyword);
  let from = 0;
  for (;;) {
    const at = hay.indexOf(keyword, from);
    if (at < 0) return false;
    const before = at === 0 ? "" : hay[at - 1];
    const after = hay[at + keyword.length] || "";
    const isWord = (ch) => /[a-z0-9]/.test(ch);
    if (!isWord(before) && !isWord(after)) return true;
    from = at + 1;
  }
}

const AI_COMPOSITE_TERMS = [
  "血压下降", "血压低", "低血压", "四肢湿冷", "脉搏细弱", "意识淡漠", "意识障碍", "呼吸困难",
  "眼前发黑", "黑矇", "黑朦", "面色苍白", "出冷汗", "大汗", "休克", "晕厥", "昏迷",
  "皮疹", "风团", "荨麻疹", "瘙痒", "潮红", "血管性水肿", "口唇肿", "眼睑肿", "喉头水肿",
  "胸闷", "胸痛", "气促", "心悸", "哮鸣", "喘息", "发绀", "咯血", "呕血", "黑便", "便血",
  "发热", "高热", "寒战", "感染", "腹痛", "呕吐", "腹泻", "抽搐", "偏瘫", "肢体无力",
  "言语不清", "口角歪斜", "视物模糊", "少尿", "无尿", "外伤", "出血", "妊娠", "产后",
].sort((a, b) => b.length - a.length);

const AI_NEGATABLE_SIGNALS = [
  "剧烈头痛", "呼吸困难", "意识障碍", "意识淡漠", "肢体无力", "言语不清", "口角歪斜", "阴道出血",
  "胎动减少", "血压下降", "低血压", "视物模糊", "视力下降", "咯血", "呕血", "黑便", "便血", "胸痛",
  "胸闷", "气促", "晕厥", "发绀", "冷汗", "大汗", "出汗", "皮疹", "瘙痒", "风团", "腹痛", "昏迷",
  "抽搐", "偏瘫", "休克", "发热", "寒战", "少尿", "无尿", "口唇肿", "眼睑肿", "喉头水肿", "低氧血症",
  "呼吸停止", "头痛", "心悸", "恶心", "呕吐",
].sort((a, b) => b.length - a.length);
const AI_NEGATABLE_SIGNAL_PATTERN = AI_NEGATABLE_SIGNALS.join("|");
const AI_NEGATED_TRIAGE_PATTERN = new RegExp(
  `(?:(?:否认|未见|未出现|不伴(?:有)?|未诉|未闻及|没有|无明显)[^，,。；;！!？?\\n]{0,3}|无(?:任何|明显)?)(?:${AI_NEGATABLE_SIGNAL_PATTERN})(?:(?:、|和|及|以及|或|/)?(?:${AI_NEGATABLE_SIGNAL_PATTERN}))*`,
  "g",
);
const AI_NEGATED_SHORT_PATTERN = new RegExp(`不(?:再)?(?:${AI_NEGATABLE_SIGNAL_PATTERN})`, "g");

function aiStripNegatedTriageSignals(text) {
  return String(text || "")
    .replace(AI_NEGATED_TRIAGE_PATTERN, " ")
    .replace(AI_NEGATED_SHORT_PATTERN, " ");
}

function aiVitalTriageHints(text) {
  const raw = String(text || "").toLowerCase();
  const hints = [];
  const add = (...values) => values.forEach((value) => {
    if (!hints.includes(value)) hints.push(value);
  });

  const bp = raw.match(/(?:血压|bp)[^\d]{0,8}(\d{2,3})\s*\/\s*(\d{2,3})/i);
  if (bp) {
    const systolic = Number(bp[1]);
    const diastolic = Number(bp[2]);
    if (systolic < 90 || diastolic < 60) add("血压下降");
    else if (systolic >= 180 || diastolic >= 120) add("血压很高", "血压高");
    else if (systolic >= 140 || diastolic >= 90) add("血压高");
  }

  const glucose = raw.match(/(?:血糖|glu|glucose)[^\d]{0,8}(\d+(?:\.\d+)?)/i);
  if (glucose && Number(glucose[1]) < 3.9) add("低血糖");

  const spo2 = raw.match(/(?:spo2|sp02|血氧饱和度|血氧)[^\d]{0,8}(\d{2,3})\s*%?/i);
  if (spo2 && Number(spo2[1]) < 90) add("低氧血症", "呼吸困难");

  const heartRate = raw.match(/(?:心率|脉搏|hr)[^\d]{0,8}(\d{2,3})/i);
  if (heartRate && Number(heartRate[1]) > 120) add("心动过速");
  if (heartRate && Number(heartRate[1]) < 50) add("心动过缓");

  const respiratoryRate = raw.match(/(?:呼吸|rr)[^\d]{0,5}(\d{1,2})(?:\s*次)?/i);
  if (respiratoryRate && Number(respiratoryRate[1]) >= 30) add("呼吸急促", "呼吸困难");

  const temperature = raw.match(/(?:体温|temperature|temp|(?:^|[\s，,；;])t)[^\d]{0,5}(3[5-9](?:\.\d)?|4[0-2](?:\.\d)?)/i);
  if (temperature && Number(temperature[1]) >= 39) add("高热", "发热");
  else if (temperature && Number(temperature[1]) >= 37.3) add("发热");

  const gcs = raw.match(/(?:gcs|格拉斯哥)[^\d]{0,8}(\d{1,2})/i);
  if (gcs && Number(gcs[1]) <= 8) add("意识障碍");

  return hints.join(" ");
}

function aiMatchHay(text) {
  const clean = aiStripNegatedTriageSignals(String(text || "").toLowerCase());
  const hints = aiVitalTriageHints(clean);
  return [clean, hints].filter(Boolean).join(" ");
}

function aiKeywordMatch(hay, keyword, isAscii) {
  if (aiKeywordHit(hay, keyword, isAscii)) {
    let weight = keyword.length >= 5 ? 6 : keyword.length >= 3 ? 4 : 2;
    if (isAscii && keyword.length <= 3) weight = 1;
    return { weight, parts: [keyword] };
  }
  if (isAscii) return null;
  const keywordParts = AI_COMPOSITE_TERMS.filter((term) => keyword.includes(term));
  const parts = keywordParts.filter((term) => hay.includes(term));
  if (!parts.length) return null;
  if (keywordParts.length >= 2 && parts.length < Math.min(2, keywordParts.length)) return null;
  const coverage = parts.length / Math.max(1, keywordParts.length);
  let weight = Math.min(6, Math.max(2, parts.reduce((sum, term) => sum + (term.length >= 4 ? 4 : 2), 0)));
  if (coverage < 0.5) weight = Math.min(weight, 2);
  return { weight, parts: parts.slice(0, 3) };
}

function aiMatch(text) {
  const index = aiIndex();
  const hay = aiMatchHay(text);
  const scores = new Map();
  const hits = new Map();
  index.keywords.forEach((keyword) => {
    const isAscii = /^[a-z0-9\s\-]+$/.test(keyword);
    const match = aiKeywordMatch(hay, keyword, isAscii);
    if (!match) return;
    index.postings.get(keyword).forEach((ruleIndex) => {
      scores.set(ruleIndex, (scores.get(ruleIndex) || 0) + match.weight);
      if (!hits.has(ruleIndex)) hits.set(ruleIndex, []);
      const list = hits.get(ruleIndex);
      match.parts.forEach((part) => { if (!list.includes(part)) list.push(part); });
    });
  });
  const matched = [...scores.entries()]
    .map(([ruleIndex, score]) => ({ rule: index.rules[ruleIndex], score, hits: hits.get(ruleIndex) || [] }))
    .sort((a, b) => b.score - a.score || (b.hits.length - a.hits.length));
  return aiApplyTriagePriority(matched, hay);
}

// 口语 → 库内规范词。AI 匹配是「输入 ⊇ 关键词」，口语词大多不在规则关键词/医嘱症状里，
// 先归一化再匹配，避免「打嗝/脚踝扭伤」这类常见说法直接落空。长词在前，避免被短词抢先替换。
const AI_SYNONYMS = [
  ["半边身子不能动", "偏瘫"], ["一侧身子不能动", "偏瘫"], ["半身不遂", "偏瘫"],
  ["说话含糊", "言语不清"], ["说话不清", "言语不清"], ["吐字不清", "言语不清"],
  ["口眼歪斜", "口角歪斜"], ["嘴歪", "口角歪斜"], ["喘不过气", "呼吸困难"], ["上不来气", "呼吸困难"],
  ["呼吸费力", "呼吸困难"], ["呼吸很费力", "呼吸困难"], ["不能完整说话", "呼吸困难"],
  ["喉咙发紧", "喉头水肿"], ["喉头发紧", "喉头水肿"], ["喉咙堵", "喉头水肿"], ["嗓子发紧", "喉头水肿"],
  ["晕倒", "晕厥"], ["昏倒", "晕厥"], ["意识模糊", "意识障碍"], ["神志不清", "意识障碍"], ["人事不省", "意识障碍"],
  ["全身发痒", "瘙痒"], ["风疹块", "风团"], ["心口痛", "胸痛"], ["左胸痛", "胸痛"], ["胸口痛", "胸痛"],
  ["血压测不出", "血压下降"], ["测不到血压", "血压下降"], ["蜂蛰", "蜂蜇伤"], ["蛰伤", "蜇伤"],
  ["蚂蚁咬伤", "毒虫咬伤"], ["蚂蚁蜇伤", "毒虫咬伤"], ["蚂蚁叮咬", "毒虫咬伤"], ["蚊虫叮咬", "毒虫咬伤"], ["昆虫叮咬", "毒虫咬伤"],
  ["眼前黑朦", "眼前发黑"], ["眼前黑矇", "眼前发黑"], ["眼前一黑", "眼前发黑"], ["黑朦", "眼前发黑"], ["黑矇", "眼前发黑"],
  ["血压偏低", "血压下降"], ["血压低", "血压下降"],
  ["小腿抽筋", "肌肉痉挛"], ["脚踝扭伤", "踝关节扭伤"], ["崴脚", "踝关节扭伤"], ["抽筋", "肌肉痉挛"],
  ["浑身无力", "乏力"], ["没力气", "乏力"], ["没劲", "乏力"], ["肚子痛", "腹痛"], ["肚子疼", "腹痛"],
  ["睡不着", "失眠"], ["睡不好", "失眠"], ["想吐", "恶心"], ["喘不上气", "呼吸困难"], ["憋气", "呼吸困难"],
  ["手脚发麻", "麻木"], ["耳朵嗡嗡", "耳鸣"], ["嗓子疼", "咽痛"], ["嗓子痛", "咽痛"], ["胸口闷", "胸闷"],
  ["吃不下饭", "食欲不振"], ["憋不住尿", "尿失禁"], ["大便带血", "便血"], ["拉血", "便血"],
  ["尿不出", "尿潴留"], ["说胡话", "谵妄"], ["吐血", "呕血"], ["咳血", "咯血"], ["眼花", "视物模糊"],
  ["手抖", "震颤"], ["抽风", "抽搐"], ["瘦了", "消瘦"], ["怕冷", "畏寒"],
  ["打嗝", "呃逆"], ["拉肚子", "腹泻"], ["腰疼", "腰痛"], ["腰疼", "腰部酸痛"], ["腰酸", "腰部酸痛"], ["头疼", "头痛"],
  ["皮肤痒", "瘙痒"], ["身上痒", "瘙痒"], ["掉头发", "脱发"], ["打呼噜", "打鼾"],
  ["大便发黑", "黑便"], ["心跳快", "心动过速"], ["睡觉憋醒", "憋醒"], ["反酸水", "反酸"]
  ,["脚肿", "下肢水肿"], ["腿肿", "下肢水肿"], ["下肢浮肿", "下肢水肿"], ["腿脚浮肿", "下肢水肿"]
  ,["气短", "呼吸困难"], ["尿少", "少尿"], ["没尿", "无尿"]
  ,["血压偏高", "血压高"], ["血压升高", "血压高"]
  ,["白天犯困", "嗜睡"], ["不能平卧", "端坐呼吸"], ["体重下降", "消瘦"], ["吃不下", "食欲不振"]
];

const AI_TRIAGE_RULES = [
  {
    id: "anaphylaxis",
    label: "过敏性休克",
    score: 180,
    require: [/(?:过敏|药物|用药|输液|造影|疫苗|血清|血浆|青霉素|头孢|阿莫西林|抗生素|食物|海鲜|花生|坚果|芒果|乳胶|蜂|胡蜂|马蜂|蚂蚁|虫|叮咬|蜇|咬伤|皮疹|风团|荨麻疹|口唇肿|眼睑肿|全身痒)/],
    any: [
      /(?:呼吸困难|喘|气促|喉头|喉水肿|声嘶|声音嘶哑|胸闷|哮鸣|呼吸停止|发绀)/,
      /(?:血压下降|血压低|低血压|休克|四肢湿冷|脉搏细弱|晕厥|眼前发黑|黑矇|黑朦|意识障碍|昏迷|测不出)/,
      /(?:皮疹|风团|荨麻疹|瘙痒|潮红|血管性水肿|口唇肿|眼睑肿|全身痒)/,
    ],
    minAny: 2,
    targets: /过敏性休克/,
    prefer: /过敏性休克/,
    reason: "存在过敏/虫咬暴露，并伴呼吸、循环或皮肤黏膜表现，优先排除过敏性休克或喉头水肿。",
  },
  {
    id: "anaphylaxis_shock",
    label: "严重过敏反应伴循环障碍",
    score: 200,
    require: [/(?:过敏|药物|用药|输液|造影|疫苗|血清|血浆|青霉素|头孢|阿莫西林|抗生素|食物|海鲜|花生|坚果|芒果|乳胶|蜂|胡蜂|马蜂|蚂蚁|虫|叮咬|蜇|咬伤)/],
    any: [/(?:血压下降|血压低|低血压|测不出|休克|四肢湿冷|脉搏细弱|晕厥|眼前发黑|黑矇|黑朦|意识障碍|昏迷)/],
    minAny: 1,
    targets: /过敏性休克|严重过敏反应|过敏性反应/,
    prefer: /过敏性休克|严重过敏反应/,
    reason: "存在过敏暴露并出现低血压、晕厥或灌注不足，应按严重过敏反应立即评估气道、呼吸和循环。",
  },
  {
    id: "aortic_dissection",
    label: "主动脉夹层",
    score: 175,
    require: [/(?:撕裂样|撕裂痛|撕扯样|刀割样|胸背部剧痛|背部剧痛|腰背部剧痛|胸背痛)/],
    any: [/(?:胸痛|背痛|腹痛|双侧血压|双上肢血压|血压差|脉搏|晕厥|主动脉|高血压)/],
    minAny: 1,
    targets: /主动脉夹层|主动脉瘤破裂/,
    prefer: /主动脉夹层/,
    reason: "突发撕裂样胸背痛，或伴双侧血压/脉搏不对称，优先排除主动脉夹层。",
  },
  {
    id: "shock",
    label: "休克/循环衰竭",
    score: 140,
    require: [/(?:血压下降|血压低|低血压|测不出|休克|四肢湿冷|脉搏细弱|皮肤花斑|意识淡漠|晕厥|少尿)/],
    any: [/(?:心率快|心动过速|出冷汗|大汗|面色苍白|意识|昏迷|呼吸困难|发绀|感染|发热|出血|外伤|腹泻|呕吐)/],
    minAny: 1,
    targets: /休克|低血容量性休克|感染性休克|心源性休克|脓毒症|失血性休克/,
    prefer: /^(?:休克|低血容量性休克|感染性休克.*|心源性休克|失血性休克)$/,
    reason: "出现低血压、灌注不足或休克表现，优先判断休克类型和病因。",
  },
      {
    id: "acs",
    label: "急性冠脉综合征",
    score: 135,
    require: [/(?:胸痛|胸闷|心前区|胸骨后|压榨样疼痛|ST段抬高|ST抬高|肌钙蛋白升高|肌钙蛋白阳性)/],
    any: [/(?:出冷汗|大汗|呼吸困难|放射|左肩|左上肢|下颌|濒死|压榨|恶心|心悸|ST段抬高|ST抬高|肌钙蛋白升高|肌钙蛋白阳性|新发左束支)/],
    minAny: 1,
    targets: /急性ST段抬高型心肌梗死|心肌梗死|心绞痛|冠心病|急性冠脉综合征/,
    prefer: /急性ST段抬高型心肌梗死|急性心肌梗死|心绞痛/,
    reason: "胸痛伴出汗、放射痛、呼吸困难或恶心等危险特征，优先排除急性冠脉综合征。",
  },
  {
    id: "stroke",
    label: "急性脑血管事件",
    score: 125,
    require: [/(?:突发|突然|急性起病|醒来发现|\d+\s*(?:分钟|小时|天)(?:前|内|以来)?|小时前|小时内|分钟前|分钟内)/],
    any: [
      /(?:偏瘫|一侧无力|肢体无力|肢体麻木|口角歪斜|言语不清|不能说话|行走不稳|平衡障碍)/,
      /(?:意识障碍|昏迷|抽搐|视物模糊|复视|视物重影|视野缺损|剧烈头痛)/,
    ],
    minAny: 1,
    targets: /脑梗死|脑出血|卒中|短暂性脑缺血|脑血管意外/,
    prefer: /脑梗死|脑出血/,
    reason: "突发神经功能缺损或意识/视觉障碍，优先排除脑卒中。",
  },
  {
    id: "posterior_stroke",
    label: "后循环卒中",
    score: 130,
    require: [/(?:突发|突然|急性起病|\d+\s*(?:分钟|小时|天)(?:前|内|以来)?)/],
    any: [
      /(?:眩晕|头晕|行走不稳|共济失调|平衡障碍|吞咽困难|饮水呛咳|复视|视物重影|视野缺损|构音障碍|言语不清|交叉性感觉)/,
      /(?:恶心|呕吐|眼震|面部麻木|肢体麻木|肢体无力|意识障碍|枕部头痛)/,
    ],
    minAny: 2,
    targets: /脑梗死|脑出血|卒中|短暂性脑缺血|椎动脉|基底动脉/,
    prefer: /脑梗死|脑出血|卒中/,
    reason: "突发眩晕或平衡/吞咽/视觉症状并伴另一神经系统表现，需优先排除后循环卒中，不能仅按眩晕对症处理。",
  },
  {
    id: "pulmonary_embolism",
    label: "肺栓塞",
    score: 125,
    require: [/(?:久坐|制动|术后|骨折|妊娠|产后|下肢肿|腿肿|单侧腿肿|DVT|血栓|肺栓塞)/],
    any: [/(?:呼吸困难|气促|胸痛|咯血|晕厥|发绀)/],
    minAny: 1,
    targets: /肺栓塞|肺血栓栓塞/,
    prefer: /肺栓塞|肺血栓栓塞/,
    reason: "呼吸困难/胸痛伴制动、术后、妊娠或下肢肿等血栓风险，需优先排除肺栓塞。",
  },
  {
    id: "sepsis",
    label: "脓毒症/感染性休克",
    score: 190,
    require: [/(?:发热|高热|寒战|感染|肺炎|尿路感染|胆道感染|腹腔感染|皮肤感染|压疮|留置管)/],
    any: [/(?:血压下降|血压低|低血压|休克|四肢湿冷|意识淡漠|意识障碍|昏迷|心率快|心动过速|呼吸急促|少尿|皮肤花斑)/],
    minAny: 1,
    targets: /^败血症\/脓毒症$|^感染性休克（脓毒症休克）$/,
    prefer: /^败血症\/脓毒症$/,
    reason: "感染表现伴低血压、意识、呼吸或灌注异常，优先排除脓毒症/感染性休克。",
  },
  {
    id: "occult_sepsis",
    label: "隐匿性感染/脓毒症",
    score: 175,
    require: [/(?:老年|高龄|免疫抑制|化疗|糖尿病|留置管|压疮|肺炎|尿路感染|胆道感染|腹腔感染|皮肤感染|术后)/],
    any: [/(?:血压下降|血压低|低血压|休克|意识障碍|意识淡漠|呼吸急促|呼吸困难|心动过速|心率快|少尿|皮肤花斑|四肢湿冷|寒战)/],
    minAny: 2,
    targets: /^败血症\/脓毒症$|^感染性休克（脓毒症休克）$|脓毒症|感染性休克/,
    prefer: /^败血症\/脓毒症$|^感染性休克（脓毒症休克）$/,
    reason: "高龄、免疫抑制或可疑感染患者即使无发热，出现低血压、意识改变、呼吸急促或灌注异常也应优先排除脓毒症。",
  },
  {
    id: "meningitis",
    label: "中枢神经系统感染",
    score: 165,
    require: [/(?:发热|高热|寒战|头痛|呕吐)/],
    requireAll: [/(?:颈项强直|颈部僵硬|脑膜刺激征|皮肤瘀点|皮肤瘀斑|意识障碍|昏迷|抽搐|畏光)/],
    any: [],
    minAny: 0,
    targets: /中枢神经系统感染|脑膜炎|脑炎/,
    prefer: /脑膜炎|脑炎/,
    reason: "发热或头痛伴颈项强直、意识改变、抽搐或皮肤瘀点瘀斑，需立即评估中枢神经系统感染。",
  },
  {
    id: "poisoning",
    label: "急性中毒",
    score: 120,
    require: [/(?:中毒|农药|有机磷|敌敌畏|煤气|一氧化碳|药物过量|误服)/],
    any: [/(?:瞳孔|流涎|呕吐|意识|昏迷|呼吸困难|抽搐|头晕|腹泻|心跳|心率)/],
    minAny: 1,
    targets: /中毒|一氧化碳|有机磷/,
    prefer: /中毒|一氧化碳|有机磷/,
    reason: "有明确毒物/药物暴露并伴器官功能异常，优先按急性中毒处理。",
  },
  {
    id: "hypoglycemia",
    label: "低血糖危急",
    score: 140,
    require: [/(?:糖尿病|降糖药|胰岛素|空腹|进食少|低血糖)/],
    any: [/(?:出冷汗|冷汗|心悸|心动过速|手抖|震颤|意识障碍|昏迷|抽搐|饥饿|乏力|行为异常|低血糖)/],
    minAny: 1,
    targets: /低血糖症|低血糖/,
    prefer: /低血糖症/,
    reason: "糖尿病或降糖治疗背景下出现冷汗、震颤、意识障碍等，优先排除低血糖。",
  },
  {
    id: "status_epilepticus",
    label: "癫痫持续状态",
    score: 145,
    require: [/(?:癫痫|抽搐|惊厥)/],
    any: [/(?:持续|正在|不止|反复|频繁|超过\s*[5-9]\s*分钟|\d{1,3}\s*分钟|意识障碍|昏迷|发热|呼吸)/],
    minAny: 1,
    targets: /癫痫持续状态/,
    prefer: /癫痫持续状态/,
    reason: "抽搐反复或持续并伴意识异常，优先按癫痫持续状态处理。",
  },
  {
    id: "respiratory_failure",
    label: "急性呼吸衰竭/呼吸窘迫",
    score: 160,
    require: [/(?:低氧血症|血氧|呼吸衰竭|呼吸窘迫|端坐呼吸|不能平卧|不能完整说话|三凹征)/],
    any: [/(?:呼吸困难|气促|发绀|意识障碍|喘鸣|哮鸣|低氧血症|呼吸停止)/],
    minAny: 1,
    targets: /呼吸衰竭|支气管哮喘|慢性阻塞性肺疾病|急性呼吸窘迫综合征|重症肺炎/,
    prefer: /^(?:急性)?呼吸衰竭$/,
    reason: "出现低氧、端坐呼吸或严重呼吸困难，优先评估急性呼吸衰竭并处理气道和氧合。",
  },
  {
    id: "obstetric",
    label: "产科急症",
    score: 140,
    require: [/(?:妊娠|怀孕|孕妇|产后|分娩|停经)/],
    any: [/(?:阴道出血|阴道流血|产后出血|大出血|出血|腹痛|抽搐|昏迷|呼吸困难|休克|血压下降|剧烈头痛|视物模糊)/],
    minAny: 1,
    targets: /异位妊娠|宫外孕|子痫|羊水栓塞|胎盘早剥|前置胎盘|妊娠高血压/,
    prefer: /异位妊娠|宫外孕|羊水栓塞|胎盘早剥/,
    reason: "妊娠/产后伴出血、腹痛、抽搐或循环呼吸异常，优先排除产科急症。",
  },
  {
    id: "airway",
    label: "气道急症",
    score: 115,
    require: [/(?:喉头|喉水肿|喉鸣|吸气性|喘鸣|声嘶|声音嘶哑|异物|呛|吞咽困难|颈部肿|不能说话)/],
    any: [/(?:呼吸困难|喘|气促|发绀|窒息|呼吸停止|不能说话)/],
    minAny: 1,
    targets: /急性喉炎|喉头水肿|气管.*异物|食管异物/,
    prefer: /急性喉炎|喉头水肿/,
    reason: "存在喉头/气道症状并伴呼吸困难，优先保障气道。",
  },
  {
    id: "trauma_bleeding",
    label: "创伤/活动性出血",
    score: 135,
    require: [/(?:外伤|车祸|摔伤|高处坠落|坠落|撞击|刀刺|脾破裂|骨盆骨折|呕血|黑便|便血|血便|大出血)/],
    any: [/(?:血压下降|血压低|低血压|休克|四肢湿冷|面色苍白|冷汗|意识|昏迷|腹痛|进行性腹胀|晕厥|呕血|黑便|便血|血便|大出血)/],
    minAny: 1,
    targets: /脾破裂|肝破裂|骨盆骨折|失血性休克|腹腔内出血|上消化道出血|下消化道出血/,
    prefer: /失血性休克|脾破裂|肝破裂|骨盆骨折/,
    reason: "创伤或活动性出血伴循环不稳定，优先排除内出血/失血性休克。",
  },
  {
    id: "hyperglycemic_emergency",
    label: "高血糖危象",
    score: 155,
    require: [/(?:糖尿病|血糖|胰岛素|SGLT2|达格列净|恩格列净|胰高血糖素样肽)/],
    any: [/(?:酮症|酮体|烂苹果|深大呼吸|严重脱水|意识障碍|昏迷|持续呕吐|腹痛|血糖\s*(?:>|≥)?\s*(?:13\.9|16\.7|20|30|33))/],
    minAny: 1,
    targets: /糖尿病酮症酸中毒|高渗高血糖|糖尿病.*急性并发症|酮症/,
    prefer: /糖尿病酮症酸中毒|高渗高血糖/,
    reason: "糖尿病或降糖治疗背景下出现酮症、深大呼吸、严重脱水、持续呕吐或意识改变，需优先排除酮症酸中毒或高渗高血糖状态。",
  },
  {
    id: "testicular_torsion",
    label: "睾丸扭转",
    score: 120,
    require: [/(?:睾丸|阴囊|急性阴囊)/],
    any: [/(?:突发|突然|剧烈|剧痛|肿痛|上提|抬高|恶心|呕吐|下腹痛|腹股沟痛)/],
    minAny: 1,
    targets: /睾丸扭转|阴囊急症/,
    prefer: /睾丸扭转/,
    reason: "突发睾丸或阴囊剧痛需按睾丸扭转处理，尽快行泌尿外科评估和阴囊超声，不能仅按附睾炎对症。",
  },
  {
    id: "acute_glaucoma",
    label: "急性闭角型青光眼",
    score: 115,
    require: [/(?:眼痛|眼胀|视力骤降|视物模糊|虹视|看灯有光圈)/],
    any: [/(?:头痛|恶心|呕吐|眼红|角膜混浊|瞳孔散大|眼压高|同侧头痛)/],
    minAny: 2,
    targets: /青光眼|急性闭角型青光眼/,
    prefer: /青光眼/,
    reason: "眼痛或视力异常伴头痛、恶心、眼红或瞳孔改变，需尽快测眼压并排除急性闭角型青光眼。",
  },
  {
    id: "hypertensive_emergency",
    label: "高血压急症",
    score: 120,
    require: [/(?:血压很高|血压明显升高|高血压危象|恶性高血压|高血压急症)/],
    any: [/(?:剧烈头痛|视物模糊|胸痛|呼吸困难|意识|抽搐|少尿|血尿|呕吐|心悸)/],
    minAny: 1,
    targets: /高血压急症|高血压危象/,
    prefer: /高血压急症|高血压危象/,
    reason: "血压显著升高并伴靶器官损害表现，优先排除高血压急症。",
  },
];

const AI_TRIAGE_CONTRADICTIONS = [
  { when: /(?:血压下降|血压低|低血压|测不出|休克|四肢湿冷|脉搏细弱)/, penalize: /高血压|血压高|头晕待查/, reason: "输入提示低血压/休克，高血压相关方向降权。" },
  { when: /(?:心率慢|心动过缓|脉搏慢)/, penalize: /心动过速|室性心动过速/, reason: "输入提示心动过缓，心动过速方向降权。" },
];

function aiTriageRuleActive(rule, hay) {
  const requireHit = !Array.isArray(rule.require) || !rule.require.length || rule.require.some((pattern) => pattern.test(hay));
  const requireAllHit = !Array.isArray(rule.requireAll) || !rule.requireAll.length || rule.requireAll.every((pattern) => pattern.test(hay));
  if (!requireHit || !requireAllHit) return false;
  const hitCount = (rule.any || []).reduce((count, pattern) => count + (pattern.test(hay) ? 1 : 0), 0);
  const minimum = Number.isFinite(Number(rule.minAny)) ? Number(rule.minAny) : 1;
  return hitCount >= minimum;
}

function aiApplyTriagePriority(matched, hay) {
  const activeRules = AI_TRIAGE_RULES.filter((rule) => aiTriageRuleActive(rule, hay));
  matched.triageRules = activeRules;
  if (!activeRules.length) return matched;

  const entries = matched.map((entry) => ({
    ...entry,
    hits: [...entry.hits],
    priority: entry.priority || null,
  }));

  const applyPriority = (entry, rule, bonus = 0) => {
    entry.score += rule.score + bonus;
    if (!entry.priority || rule.score > entry.priority.score) {
      entry.priority = { id: rule.id, label: rule.label, reason: rule.reason, score: rule.score };
    }
    if (!entry.hits.includes(rule.label)) entry.hits.unshift(rule.label);
  };

  activeRules.forEach((rule) => {
    const findCandidate = () => {
      const candidates = aiIndex().rules.filter((item) => rule.targets.test(item.disease || ""));
      return candidates.find((item) => rule.prefer?.test(item.disease || "")) || candidates[0];
    };
    const targetEntries = entries.filter((entry) => rule.targets.test(entry.rule.disease || ""));
    targetEntries.forEach((entry) => applyPriority(entry, rule));
    const topScore = targetEntries.length ? Math.max(...targetEntries.map((entry) => entry.score)) : 0;
    const preferredEntry = targetEntries.find((entry) => rule.prefer?.test(entry.rule.disease || ""));
    if (preferredEntry) {
      preferredEntry.score += Math.max(10, topScore - preferredEntry.score + 10);
      return;
    }
    if (!rule.prefer || targetEntries.length) return;

    // 危急组合命中但规则库没有直接命中首选病名时，补入该方向最贴近的一条结构化规则。
    const candidate = findCandidate();
    if (!candidate) return;
    const synthetic = { rule: candidate, score: topScore, hits: [], priority: null };
    applyPriority(synthetic, rule, 10);
    entries.push(synthetic);
  });

  AI_TRIAGE_CONTRADICTIONS.forEach((rule) => {
    if (!rule.when.test(hay)) return;
    entries.forEach((entry) => {
      if (!rule.penalize.test(entry.rule.disease || "")) return;
      entry.score -= 240;
    });
  });

  entries.sort((a, b) => b.score - a.score || b.hits.length - a.hits.length);
  const hasPositive = entries.some((entry) => entry.score > 0);
  const result = hasPositive ? entries.filter((entry) => entry.score > 0) : entries;
  result.triageRules = activeRules;
  return result;
}

function aiNormalize(text) {
  let out = String(text || "");
  AI_SYNONYMS.forEach((pair) => { out = out.split(pair[0]).join(pair[1]); });
  return out;
}
// 同义词是「替换」语义，一个口语词只映射到一个目标；兜底检索时把原词与所有变体一并送入，
// 避免「腰疼」被换成「腰痛」后再也匹配不到「腰部酸痛」（腰肌劳损的症状用词）。
function aiVariants(text) {
  const base = String(text || "");
  const out = [base];
  AI_SYNONYMS.forEach((pair) => {
    if (base.indexOf(pair[0]) >= 0) out.push(base.split(pair[0]).join(pair[1]));
    if (base.indexOf(pair[1]) < 0 && base.indexOf(pair[0]) >= 0) out.push(base.split(pair[0]).join(pair[1] + " " + pair[0]));
  });
  return [...new Set(out)].join(" ");
}
// 规则库未收录的主诉词（如补词前的「下肢水肿」）不能直接判死路：
// 退一步用临床医嘱库 6790 条的 symptoms 做片段匹配，给出相近疾病方向。
function aiSymptomFallback(text, limit = 8) {
  const clean = String(text || "").toLowerCase();
  const segs = [];
  let cur = "";
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    const isCJK = code >= 0x4e00 && code <= 0x9fa5;
    const isAlnum = (code >= 48 && code <= 57) || (code >= 97 && code <= 122);
    if (isCJK || isAlnum) cur += clean.charAt(i);
    else if (cur) { segs.push(cur); cur = ""; }
  }
  if (cur) segs.push(cur);
  const words = new Set();
  segs.forEach((seg) => {
    for (let n = Math.min(4, seg.length); n >= 2; n--) {
      for (let i = 0; i + n <= seg.length; i++) words.add(seg.slice(i, i + n));
    }
  });
  if (!words.size) return [];
  const probes = [...words].sort((a, b) => b.length - a.length).slice(0, 60);
  // 症状字段的长度下限：中医方剂/穴位等条目只是「条文提到该词」，不是症状本身
  const MIN_SYM_LEN = 4;
  // 中医方剂/针灸穴位的「症状」其实是主治条文，作为西医鉴别方向会误导（如「打嗝」命中「都气丸」）
  const isNonDisease = (c) => /中医|方剂|针灸|穴位|康复管理/.test(String(c || ""));
  const pool = aiOrderPool();
  const scored = [];
  pool.forEach((item) => {
    if (isNonDisease(item.category)) return;
    if (item.symptoms.length < MIN_SYM_LEN) return;
    const matched = probes.filter((w) => item.symptoms.includes(w));
    if (!matched.length) return;
    // 聚焦度：症状描述越短、命中词越多，越可能是该症状的核心疾病（避免「腰疼」首选「肾癌」这类噪音）
    const focus = Math.max(2, Math.min(Math.round(item.symptoms.length / 12), 20));
    const coverage = Math.round((matched.length / focus) * 100);
    // 命中词越靠前，越可能是该病的主要表现（「腰痛」开头的「多囊肾」优于夹在中间的条目）
    const posBonus = item.symptoms.indexOf(matched[0]) === 0 ? 60 : 0;
    scored.push({ name: item.name, category: item.category, matched: matched.slice(0, 3), score: matched[0].length * 1000 + Math.min(matched.length, 10) * 10 + coverage + posBonus });
  });
  scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length);
  return scored.slice(0, limit);
}
// 规则库只覆盖 1383 条，主诉词的组合远不止这些。
// 这里再拿临床医嘱库（6400+ 条疾病）补一层「相关疾病」，
// 按症状字段命中数排序，给医生更全的鉴别方向。
let AI_ORDER_POOL = null;
function aiOrderPool() {
  const records = (DATA.content_orders && (DATA.content_orders.records || DATA.content_orders.diseases)) || [];
  if (AI_ORDER_POOL && AI_ORDER_POOL.records === records) return AI_ORDER_POOL.items;
  const items = records.map((item) => {
    const symptoms = Array.isArray(item.symptoms) ? item.symptoms.join(" ") : String(item.symptoms || "");
    return { name: String(item.name || ""), category: String(item.category || item.path || ""), symptoms: symptoms.toLowerCase() };
  }).filter((item) => item.name && item.symptoms);
  AI_ORDER_POOL = { records, items };
  return items;
}

// 找「相关疾病」分两路，优先名称命中，其次症状高度重合：
//   ① 规则给出的病名本身，去医嘱库里按名称片段匹配（医生最想点进去的就是这个）
//   ② 症状覆盖率 ≥50% 且至少命中 3 个词，才认为是相关
// 只用症状子串会带出「有机磷中毒」这类噪音，必须靠覆盖率卡住。
function aiRelatedDiseases(diseaseName, hits, excludeName, limit = 6) {
  const pool = aiOrderPool();
  const out = [];
  const seen = new Set([excludeName]);

  // ① 病名片段：把「急性上呼吸道感染/急性支气管炎」拆成几段分别匹配
  const fragments = String(diseaseName || "")
    .split(/[\/／、,，]/)
    .map((part) => part.replace(/[（(].*?[)）]/g, "").trim())
    .filter((part) => part.length >= 3);
  if (fragments.length) {
    pool.forEach((item) => {
      if (seen.has(item.name)) return;
      const name = item.name;
      const hit = fragments.find((frag) => name.includes(frag) || frag.includes(name));
      if (!hit) return;
      seen.add(item.name);
      out.push({ name: item.name, category: item.category, matched: ["病名匹配"], rank: 0 });
    });
  }

  // ② 症状覆盖率
  const keywords = [...new Set(hits.map((h) => String(h || "").toLowerCase().trim()).filter((h) => h.length >= 2))];
  if (keywords.length) {
    const scored = [];
    pool.forEach((item) => {
      if (seen.has(item.name)) return;
      const matched = keywords.filter((keyword) => item.symptoms.includes(keyword));
      if (matched.length < 3) return;
      // 覆盖率：命中词 / 该病症状条目数（用「|」分段估算）
      const total = Math.max(1, item.symptoms.split(/[|｜·、，,。;；]/).filter((seg) => seg.trim().length >= 2).length);
      const coverage = matched.length / Math.min(total, 12);
      if (coverage < 0.5) return;
      scored.push({ name: item.name, category: item.category, matched, rank: 1, score: coverage });
    });
    scored.sort((a, b) => b.score - a.score || a.name.length - b.name.length);
    scored.forEach((item) => { if (out.length < limit) out.push(item); });
  }

  return out.slice(0, limit).map((item) => ({ name: item.name, category: item.category, matched: item.matched }));
}

const AI_PLACEHOLDER_RE = /资料待补|待补充|占位|暂无相关|原始来源未提供|参见详细说明/i;
const AI_FIELDS = [
  ["present_illness", "现病史", "▤"],
  ["past_history", "既往史", "▤"],
  ["physical_exam", "体格检查", "◎"],
  ["exams", "检查建议", "⌬"],
  ["iv_meds", "静脉用药参考", "✚"],
  ["oral_meds", "口服用药参考", "✚"],
  ["management", "诊疗处置", "✚"],
];

function aiFieldValue(value) {
  if (Array.isArray(value)) value = value.join("\n");
  const text = String(value || "").trim();
  return text && !AI_PLACEHOLDER_RE.test(text) ? text : "";
}

function aiFieldHtml(rule) {
  const parts = [];
  AI_FIELDS.forEach(([key, label, icon]) => {
    const value = aiFieldValue(rule[key]);
    if (!value) return;
    parts.push(`<div class="detail-section"><h3>${icon} ${label}</h3><div class="detail-text">${formatText(value)}</div>`);
  });
  return parts.join("") || '<div class="detail-text">当前规则缺少可安全展示的详细内容，请参考下方其他匹配方向。</div>';
}

// 一键复制成病历文本（现病史/既往史/查体），可直接粘进病历系统
function aiNarrative(rule) {
  const chunks = [];
  const present = aiFieldValue(rule.present_illness);
  const past = aiFieldValue(rule.past_history);
  const physical = aiFieldValue(rule.physical_exam);
  if (present) chunks.push("【现病史】" + present);
  if (past) chunks.push("【既往史】" + past);
  if (physical) chunks.push("【体格检查】" + physical);
  return chunks.join("\n\n");
}

function aiPlanText(rule) {
  const chunks = ["【安全提示】本模板仅用于辅助整理，不构成诊断或处方；须由医师核对适应证、禁忌证、相互作用、肝肾功能及妊娠状态。"];
  const exams = aiFieldValue(rule.exams);
  const ivMeds = aiFieldValue(rule.iv_meds);
  const oralMeds = aiFieldValue(rule.oral_meds);
  const management = aiFieldValue(rule.management);
  if (exams) chunks.push("【检查建议】\n" + exams);
  if (ivMeds) chunks.push("【静脉用药参考】\n" + ivMeds);
  if (oralMeds) chunks.push("【口服用药参考】\n" + oralMeds);
  if (management) chunks.push("【诊疗处置】\n" + management);
  return chunks.join("\n\n");
}

function aiSafetyAlertHtml(compact = false) {
  return `<div class="ai-safety-alert${compact ? " compact" : ""}" role="alert"><strong>先评估气道、呼吸和循环（ABC）</strong><span>本工具只提供鉴别与模板，不构成诊断或处方。危急红旗必须独立处置，不能因候选病名不同而降级。</span></div>`;
}

function aiTriageListHtml(rules) {
  if (!rules || !rules.length) return "";
  return `<div class="detail-section ai-triage-section"><h3>危急红旗（独立于候选病名）</h3><div class="ai-triage-list">${rules.map((rule) => `<div class="ai-triage-item"><div class="ai-triage-name">${esc(rule.label)}</div><div class="ai-triage-reason">${esc(rule.reason)}</div></div>`).join("")}</div></div>`;
}

// 统一渲染：主匹配的完整内容 + 其他规则方向 + 医嘱库相关疾病
function renderAIResult(matched, related) {
  const result = document.querySelector("#ai-result");
  if (!result || !matched.length) return;
  const top = matched[0];
  const rule = top.rule;
  const priority = top.priority;
  const triageRules = matched.triageRules || [];
  const others = matched.slice(1, 5);
  const relatedList = related || [];
  const summary = triageRules.length
    ? `${triageRules.map((item) => item.label).join("；")}。首要待排：${rule.disease}。先按危急重症评估生命体征并处置，再完善鉴别。`
    : "以下为本地规则库生成的鉴别与模板，须结合查体、生命体征和检验结果核对后使用。";
  result.innerHTML = `
    ${aiResultHead(triageRules.length ? `危急红旗：${triageRules[0].label}` : "已匹配本地知识库规则", `${matched.length} 个方向`)}
    <div class="panel-body">
      ${aiSafetyAlertHtml(true)}
      ${aiTriageListHtml(triageRules)}
      <div class="ai-lead">
        <div class="ai-lead-name">${triageRules.length ? "首要待排" : "鉴别方向"}：${esc(rule.disease)}</div>
        <div class="ai-lead-hits">命中关键词：${top.hits.map((h) => `<span class="ai-hit">${esc(h)}</span>`).join("")}</div>
      </div>
      <div class="result-summary"><span class="risk-label">${triageRules.length ? "危急评估" : "辅助提示"}</span><span>${esc(summary)}</span></div>
      <div class="ai-section-bar">
        <button class="outline-btn" data-ai-copy="narrative">复制病历文本</button>
        <button class="outline-btn" data-ai-copy="plan">复制模板</button>
        <button class="quiet-btn" data-ai-copy="all">复制全部</button>
      </div>
      ${aiFieldHtml(rule)}
      ${relatedList.length ? `<div class="detail-section"><h3>⌕ 相关疾病（来自临床医嘱库）</h3><div class="ai-others">${relatedList.map((item) => `<button class="ai-other" data-ai-related="${esc(item.name)}"><span class="ai-other-name">${esc(item.name)}</span><span class="ai-other-hits">${esc(item.category)} · 命中 ${item.matched.join("、")}</span></button>`).join("")}</div></div>` : ""}
      ${others.length ? `<div class="detail-section"><h3>⌁ 其他规则方向</h3><div class="ai-others">${others.map((entry) => `<button class="ai-other" data-ai-pick="${esc(entry.rule.disease)}"><span class="ai-other-name">${esc(entry.rule.disease)}</span><span class="ai-other-hits">${entry.hits.slice(0, 4).map((h) => esc(h)).join("、")}</span></button>`).join("")}</div></div>` : ""}
      <div class="detail-actions"><button class="quiet-btn" data-module-shortcut="clinical_orders">去临床医嘱查完整方案</button><button class="quiet-btn" data-module-shortcut="drugs">去用药助手核对药品</button></div>
    </div>`;

  const copyBody = (kind) => kind === "narrative" ? aiNarrative(rule) : kind === "plan" ? aiPlanText(rule) : [aiNarrative(rule), aiPlanText(rule)].filter(Boolean).join("\n\n");
  result.querySelectorAll("[data-ai-copy]").forEach((button) => button.addEventListener("click", () => {
    const kind = button.dataset.aiCopy;
    copyText(copyBody(kind) || rule.disease, kind === "narrative" ? "病历文本已复制" : kind === "plan" ? "诊疗模板已复制，请逐项核对" : "全部内容已复制，请逐项核对");
  }));
  result.querySelectorAll("[data-ai-pick]").forEach((button) => button.addEventListener("click", () => {
    const picked = matched.find((entry) => entry.rule.disease === button.dataset.aiPick);
    if (!picked) return;
    const next = [picked, ...matched.filter((entry) => entry !== picked)];
    next.triageRules = triageRules;
    renderAIResult(next, relatedList);
  }));
  result.querySelectorAll("[data-ai-related]").forEach((button) => button.addEventListener("click", () => {
    state.query.orders = button.dataset.aiRelated;
    switchModule("clinical_orders");
  }));
  result.querySelectorAll("[data-module-shortcut]").forEach((button) => button.addEventListener("click", () => {
    const target = button.dataset.moduleShortcut;
    state.query[target === "clinical_orders" ? "orders" : "drugs"] = rule.disease.replace(/\/.*$/, "").replace(/（.*?）/g, "").trim();
    switchModule(target);
  }));
}

function renderAITriageOnly(text, rules) {
  const result = document.querySelector("#ai-result");
  if (!result || !rules.length) return;
  result.innerHTML = `${aiResultHead(`危急红旗：${rules[0].label}`, `${rules.length} 项`)}<div class="panel-body">${aiSafetyAlertHtml(true)}<div class="ai-lead"><div class="ai-lead-name">${esc(text)}</div><div class="ai-lead-hits"><span class="ai-hit">规则库无匹配病名，但存在危急征象</span></div></div>${aiTriageListHtml(rules)}<div class="result-summary"><span class="risk-label">立即评估</span><span>当前应优先按危急重症流程评估和处理；不要因为未匹配到候选病名而延迟急诊处置。</span></div></div>`;
}

function renderAIFallback(text, list) {
  const result = document.querySelector("#ai-result");
  if (!result || !list.length) return;
  result.innerHTML = `
    ${aiResultHead("未命中结构化规则，按症状相近度检索临床医嘱库", `${list.length} 个方向`)}
    <div class="panel-body">
      <div class="ai-lead"><div class="ai-lead-name">${esc(text)}</div><div class="ai-lead-hits"><span class="ai-hit">未命中规则库关键词</span></div></div>
      ${aiSafetyAlertHtml(true)}
      <div class="result-summary"><span class="risk-label">辅助提示</span><span>以下疾病按症状相似度检索自本地临床医嘱库，仅作鉴别参考，须结合查体、生命体征与检验核对。</span></div>
      <div class="detail-section"><h3>⌕ 相关疾病（来自临床医嘱库）</h3><div class="ai-others">${list.map((item) => `<button class="ai-other" data-ai-related="${esc(item.name)}"><span class="ai-other-name">${esc(item.name)}</span><span class="ai-other-hits">${esc(item.category)} · 命中 ${item.matched.map((h) => esc(h)).join("、")}</span></button>`).join("")}</div></div>
      <div class="detail-actions"><button class="quiet-btn" data-module-shortcut="clinical_orders">去临床医嘱查完整方案</button></div>
    </div>`;
  result.querySelectorAll("[data-ai-related]").forEach((button) => button.addEventListener("click", () => {
    state.query.orders = button.dataset.aiRelated;
    switchModule("clinical_orders");
  }));
  result.querySelectorAll("[data-module-shortcut]").forEach((button) => button.addEventListener("click", () => {
    state.query.orders = text;
    switchModule("clinical_orders");
  }));
}
async function runAI() {
  const text = document.querySelector("#ai-input")?.value.trim();
  const result = document.querySelector("#ai-result");
  if (!text) { showToast("请先输入主诉或症状"); return; }
  if (result) result.innerHTML = `${aiResultHead("正在匹配本地知识库", "分析中")}<div class="panel-body"><div class="loading-inline"><div class="spinner"></div>正在匹配本地知识库</div></div>`;
  await Promise.all([loadContent("ai"), loadContent("orders")]);
  const query = aiNormalize(text);
  const matched = aiMatch(query);
  const triageRules = matched.triageRules || [];
  if (!matched.length) {
    if (triageRules.length) { renderAITriageOnly(text, triageRules); return; }
    const fallback = aiSymptomFallback(aiVariants(aiStripNegatedTriageSignals(text)));
    if (fallback.length) { renderAIFallback(text, fallback); return; }
    result.innerHTML = `${aiResultHead("未匹配到规则", "0 个方向")}<div class="panel-body"><div class="empty-result" style="height:200px"><div><div class="empty-mark">⌕</div><div>没有匹配到已知的疾病规则</div><div style="font-size:11px;margin-top:5px">试试更具体的症状词，例如「咳嗽咳痰」「胸痛」「头晕」</div></div></div></div>`;
    return;
  }
  const related = aiRelatedDiseases(matched[0].rule.disease, matched.flatMap((entry) => entry.hits), matched[0].rule.disease);
  renderAIResult(matched, related);
}

// ── AI 智能写病历：AI API 驱动的信息提取、语音转写和病历生成 ─────────────
const MEDICAL_RECORD_AI_CONFIG_KEY = "speed-diagnosis-medical-ai-config-v1";
const MEDICAL_RECORD_AI_KEY_PREFIX = "speed-diagnosis-medical-ai-key-";
const MEDICAL_RECORD_AI_DEFAULTS = {
  offline: {
    provider: "ollama",
    endpoint: "http://127.0.0.1:11434/v1",
    chatModel: "qwen2.5:7b",
    audioModel: "",
    visionModel: "qwen2.5vl:7b",
  },
  online: {
    provider: "openai",
    endpoint: "https://api.openai.com/v1",
    chatModel: "gpt-4.1-mini",
    audioModel: "gpt-4o-mini-transcribe",
    visionModel: "gpt-4.1-mini",
  },
};
const MEDICAL_RECORD_AI_PROVIDERS = {
  ollama: { label: "Ollama 本地", mode: "offline", endpoint: "http://127.0.0.1:11434/v1", chatModel: "qwen2.5:7b", audioModel: "", visionModel: "qwen2.5vl:7b" },
  openai: { label: "OpenAI", mode: "online", endpoint: "https://api.openai.com/v1", chatModel: "gpt-4.1-mini", audioModel: "gpt-4o-mini-transcribe", visionModel: "gpt-4.1-mini" },
  deepseek: { label: "DeepSeek", mode: "online", endpoint: "https://api.deepseek.com/v1", chatModel: "deepseek-chat", audioModel: "", visionModel: "" },
  qwen: { label: "通义千问兼容接口", mode: "online", endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1", chatModel: "qwen-plus", audioModel: "", visionModel: "qwen-vl-max" },
  moonshot: { label: "Moonshot / Kimi", mode: "online", endpoint: "https://api.moonshot.cn/v1", chatModel: "moonshot-v1-8k", audioModel: "", visionModel: "moonshot-v1-8k-vision-preview" },
  zhipu: { label: "智谱 GLM", mode: "online", endpoint: "https://open.bigmodel.cn/api/paas/v4", chatModel: "glm-4-flash", audioModel: "", visionModel: "glm-4v-flash" },
  siliconflow: { label: "硅基流动", mode: "online", endpoint: "https://api.siliconflow.cn/v1", chatModel: "Qwen/Qwen2.5-7B-Instruct", audioModel: "", visionModel: "Qwen/Qwen2.5-VL-72B-Instruct" },
  custom: { label: "自定义 OpenAI 兼容接口", mode: "any", endpoint: "", chatModel: "", audioModel: "", visionModel: "" },
};
const MEDICAL_RECORD_MANUAL_SAMPLE = "姓名：李明，男，56岁。因反复胸闷3天来诊。3天前活动后出现胸骨后压榨样疼痛，每次约5分钟，休息后缓解，伴出汗，无放射痛。既往高血压5年，最高160/95mmHg，服药不规律，无药物过敏史。查体：T 36.7℃，P 92次/分，R 18次/分，BP 150/92mmHg。心肺听诊未闻及明显异常。院外心电图提示ST段压低。";
const MEDICAL_RECORD_VOICE_SAMPLE = "患者张华，女，48岁，消化内科。上腹隐痛伴反酸1周，餐后明显，无呕血黑便，无发热。既往慢性胃炎3年，无药物过敏。查体上腹轻压痛，无反跳痛，生命体征平稳。建议完善血常规、胃镜和幽门螺杆菌检测。";
const MEDICAL_RECORD_EXAM_SAMPLE = "血常规：WBC 9.8×10^9/L，N 78.2%，RBC 4.35×10^12/L，Hb 132g/L，PLT 226×10^9/L。\nC反应蛋白：18.6mg/L。\n胸部CT：双肺下叶少许条索影，未见明确实变及胸腔积液。";
let medicalRecordBridgeUnsubscribe = null;
let medicalRecordBridgeSubscribed = false;

function medicalRecordConfig(mode = state.medicalRecord.apiMode) {
  const saved = readStorage(MEDICAL_RECORD_AI_CONFIG_KEY, {});
  const defaults = MEDICAL_RECORD_AI_DEFAULTS[mode] || MEDICAL_RECORD_AI_DEFAULTS.offline;
  return { ...defaults, ...(saved[mode] || {}) };
}

function saveMedicalRecordConfig(mode, patch) {
  try {
    const saved = readStorage(MEDICAL_RECORD_AI_CONFIG_KEY, {});
    saved[mode] = { ...(saved[mode] || {}), ...patch };
    localStorage.setItem(MEDICAL_RECORD_AI_CONFIG_KEY, JSON.stringify(saved));
  } catch { /* local storage may be disabled */ }
}

function medicalRecordApiKey(mode = state.medicalRecord.apiMode) {
  try { return sessionStorage.getItem(MEDICAL_RECORD_AI_KEY_PREFIX + mode) || ""; }
  catch { return ""; }
}

function setMedicalRecordApiKey(value, mode = state.medicalRecord.apiMode) {
  try {
    if (value) sessionStorage.setItem(MEDICAL_RECORD_AI_KEY_PREFIX + mode, value);
    else sessionStorage.removeItem(MEDICAL_RECORD_AI_KEY_PREFIX + mode);
  } catch { /* session storage may be disabled */ }
}

function medicalRecordApiModeMeta(mode = state.medicalRecord.apiMode) {
  return mode === "online"
    ? { label: "在线 AI API", short: "在线", tone: "online", note: "请求会发送到远程 API；请确认数据合规与隐私授权。" }
    : { label: "本地规则", short: "离线", tone: "offline", note: "优先使用内置临床规则库匹配主诉和症状；语音、图片识别仍需本地/私有服务或在线 API。" };
}

function medicalRecordProviderOptions(mode = state.medicalRecord.apiMode) {
  return Object.entries(MEDICAL_RECORD_AI_PROVIDERS)
    .filter(([, item]) => item.mode === "any" || item.mode === mode)
    .map(([id, item]) => ({ id, ...item }));
}

function medicalRecordIsPrivateEndpoint(value) {
  const text = String(value || "").trim();
  if (!text || text.startsWith("/") || text.startsWith("./")) return true;
  try {
    const host = new URL(text, location.href).hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local")) return true;
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
    return false;
  } catch {
    return false;
  }
}

function medicalRecordApiUrl(base, path) {
  const root = String(base || "").trim().replace(/\/+$/, "");
  if (!root) return "";
  const suffix = String(path || "");
  return root.endsWith(suffix) ? root : root + (suffix.startsWith("/") ? suffix : "/" + suffix);
}

function medicalRecordApiHeaders(json = false, mode = state.medicalRecord.apiMode) {
  const headers = {};
  if (json) headers["Content-Type"] = "application/json";
  const key = medicalRecordApiKey(mode);
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

function medicalRecordImageKindLabel(kind) {
  if (kind === "exam") return "检验检查";
  if (kind === "template") return "病历模板";
  if (kind === "quality") return "待质控病历";
  return "截图 / 病历图片";
}

function medicalRecordImageCardsHtml(kind) {
  const items = state.medicalRecord.images.filter((item) => item.kind === kind);
  if (!items.length) return `<div class="record-ai-image-empty">尚未添加${esc(medicalRecordImageKindLabel(kind))}图片</div>`;
  return `<div class="record-ai-image-grid">${items.map((item) => {
    const status = item.status === "recognizing" ? "识别中" : item.status === "error" ? "识别失败" : item.text ? "已读取" : "等待读取";
    return `
      <article class="record-ai-image-card">
        <img src="${esc(item.dataUrl)}" alt="${esc(item.name || medicalRecordImageKindLabel(kind))}">
        <div class="record-ai-image-meta">
          <strong title="${esc(item.name || "图片")}">${esc(item.name || "图片")}</strong>
          <span class="${item.status === "error" ? "is-error" : item.text ? "is-ok" : ""}">${status}</span>
        </div>
        ${item.error ? `<div class="record-ai-image-error">${esc(item.error)}</div>` : ""}
        ${item.text ? `<div class="record-ai-image-result">${esc(item.text).slice(0, 360)}</div>` : ""}
        <button class="quiet-btn record-ai-image-remove" type="button" data-record-image-remove="${esc(item.id)}">移除</button>
      </article>`;
  }).join("")}</div>`;
}

function medicalRecordInputPanelHtml() {
  const mr = state.medicalRecord;
  const localRules = mr.apiMode === "offline";
  const patient = mr.patient;
  const patientFields = [
    { key: "name", label: "姓名", placeholder: "如：李明", required: true },
    { key: "sex", label: "性别", placeholder: "男 / 女" },
    { key: "age", label: "年龄", placeholder: "如：56岁" },
    { key: "visitNo", label: "门诊号 / 住院号", placeholder: "可留空，支持后续补录" },
    { key: "department", label: "就诊科室", placeholder: "如：心内科" },
    { key: "physician", label: "接诊医师", placeholder: "如：张医生" },
    { key: "visitTime", label: "就诊时间", type: "datetime-local", full: true },
  ].map((field) => `<label class="record-ai-field ${field.full ? "full" : ""}"><span>${esc(field.label)}${field.required ? '<em>必填</em>' : ""}</span><input class="field-input" type="${esc(field.type || "text")}" data-record-patient="${field.key}" value="${esc(patient[field.key] || "")}" placeholder="${esc(field.placeholder || "")}"></label>`).join("");
  const structuredFields = [
    ["chief_complaint", "主诉", "主要症状 + 持续时间，如：反复胸闷3天", "input"],
    ["present_illness", "现病史", "起病时间、诱因、演变、伴随症状、诊疗经过", "textarea"],
    ["past_history", "既往史 / 过敏史", "慢性病、手术史、长期用药及药物过敏史", "textarea"],
    ["physical_exam", "体格检查", "生命体征、阳性体征和重要阴性体征", "textarea"],
    ["exams", "检验检查", "已完成的化验、影像、心电图、病理等结果", "textarea"],
    ["diagnosis", "初步诊断", "诊断名称；未明确时可填写待排诊断", "textarea"],
    ["treatment_plan", "处理意见", "检查计划、治疗方向、复诊与风险交代", "textarea"],
  ].map(([key, label, placeholder, control]) => `<label class="record-ai-field-block record-ai-structured-field ${control === "input" ? "compact" : ""}"><span>${esc(label)}</span>${control === "input" ? `<input class="field-input" data-record-structured="${key}" value="${esc(mr.structured[key] || "")}" placeholder="${esc(placeholder)}">` : `<textarea data-record-structured="${key}" placeholder="${esc(placeholder)}">${esc(mr.structured[key] || "")}</textarea>`}</label>`).join("");
  const manual = `
    <div class="record-ai-patient-grid">${patientFields}</div>
    ${localRules ? `<div class="record-ai-source-block"><div class="record-ai-source-head"><div><div class="panel-title">本地规则匹配</div><div class="panel-caption">同步 AI 辅助诊疗的内置规则，输入主诉、症状或零散诊疗点后直接匹配疾病方向</div></div><span class="record-ai-runtime-pill">离线可用</span></div><div class="record-ai-inline-actions"><span>不配置 API 也可生成；语音、图片识别仍需接入服务</span></div></div>` : ""}
    <div class="record-ai-entry-switch">
      <button type="button" class="${mr.manualMode === "free" ? "active" : ""}" data-record-manual-mode="free">自由粘贴</button>
      <button type="button" class="${mr.manualMode === "structured" ? "active" : ""}" data-record-manual-mode="structured">分字段快速录入</button>
    </div>
    ${mr.manualMode === "structured" ? `<div class="record-ai-structured-grid">${structuredFields}</div><div class="record-ai-inline-actions"><button class="quiet-btn" type="button" data-record-action="sample-structured">填入示例</button><span>${localRules ? "只填主诉即可用本地规则匹配，其他缺失段落给示例" : "只填主诉也可以生成，其他缺失段落会给出可修改示例"}</span></div>` : `<label class="record-ai-field-block"><span>零散诊疗信息</span><textarea id="record-ai-notes" data-record-notes placeholder="${localRules ? "可只填主诉，例如：反复胸闷3天。本地规则会匹配疾病方向，其余缺失段落给示例供修改。" : "可只填一个关键诊疗点，例如主诉。其余缺失内容会给出示例，医生直接修改即可。"}">${esc(mr.notes)}</textarea></label><div class="record-ai-inline-actions"><button class="quiet-btn" type="button" data-record-action="sample-manual">填入示例</button><span>${localRules ? "本地规则离线匹配，不配置 API 也可使用" : "支持自由文本，不必按字段整理"}</span></div>`}`;
  const voice = `
    <div class="record-ai-voice-box">
      <div class="record-ai-voice-head"><div><div class="panel-title">语音转写入口</div><div class="panel-caption">${localRules ? "先转成文本，再由本地规则匹配；转写需手机桥或转写 API" : "电脑麦克风或手机录音均通过所配置 AI API 的音频转写接口识别"}</div></div><span class="record-ai-runtime-pill ${mr.recording ? "online" : ""}">${mr.recording ? "录音中" : "待录入"}</span></div>
      <div class="record-ai-voice-actions">
        <button class="primary-btn" type="button" data-record-action="record-start" ${mr.recording ? "disabled" : ""}>● 开始录音</button>
        <button class="outline-btn" type="button" data-record-action="record-stop" ${mr.recording ? "" : "disabled"}>■ 停止并转写</button>
      </div>
      <div class="record-ai-import-grid">
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-audio-file">导入手机录音</label>
          <input id="record-ai-audio-file" class="record-ai-file-input" type="file" accept="audio/*">
          <div class="record-ai-file-name" id="record-ai-audio-name">${esc(mr.audioName || "支持 m4a、mp3、wav、webm 等")}</div>
        </div>
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-transcript-file">导入转写文本</label>
          <input id="record-ai-transcript-file" class="record-ai-file-input" type="file" accept=".txt,.md,.json,text/plain,application/json">
          <div class="record-ai-file-name">手机离线转写后的 txt / md / json</div>
        </div>
      </div>
      <div class="record-ai-inline-actions">
        <button class="primary-btn" type="button" data-record-action="transcribe-audio">识别导入录音</button>
        <button class="quiet-btn" type="button" data-record-action="sample-voice">载入演示转写</button>
      </div>
    </div>
    <label class="record-ai-field-block"><span>转写文本</span><textarea id="record-ai-transcript" data-record-transcript placeholder="API 转写结果会显示在这里，可在生成前手动校对。">${esc(mr.transcript)}</textarea></label>`;
  const image = `
    ${localRules ? `<div class="record-ai-source-block"><div class="record-ai-source-head"><div><div class="panel-title">本地规则匹配</div><div class="panel-caption">图片读取需要视觉模型；识别出的文本会继续用内置规则匹配，和 AI 辅助诊疗口径一致</div></div><span class="record-ai-runtime-pill">离线生成</span></div></div>` : ""}
    <div class="record-ai-source-block">
      <div class="record-ai-source-head">
        <div><div class="panel-title">截图 / 病历图片</div><div class="panel-caption">上传聊天截图、纸质病历、处方或检查资料，由视觉模型读取为可校对文本</div></div>
        <span class="record-ai-runtime-pill">视觉模型</span>
      </div>
      <div class="record-ai-import-grid">
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-image-file">选择截图 / 图片</label>
          <input id="record-ai-image-file" class="record-ai-file-input" type="file" accept="image/*" multiple data-record-image-input="scene">
          <div class="record-ai-file-name">支持 JPG、PNG、WEBP，可一次选择多张</div>
        </div>
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-image-camera">拍照上传</label>
          <input id="record-ai-image-camera" class="record-ai-file-input" type="file" accept="image/*" capture="environment" multiple data-record-image-input="scene">
          <div class="record-ai-file-name">手机端可调用后置摄像头拍摄</div>
        </div>
      </div>
      ${medicalRecordImageCardsHtml("scene")}
      <div class="record-ai-inline-actions"><button class="primary-btn" type="button" data-record-action="recognize-scene">AI 读取所选图片</button><span>图片只发送到当前配置的 AI API</span></div>
    </div>
    <div class="record-ai-source-block">
      <div class="record-ai-source-head">
        <div><div class="panel-title">拍照 / 上传检验检查单</div><div class="panel-caption">专门识别化验单、影像报告和检查结论，结果自动并入病历生成上下文</div></div>
        <span class="record-ai-runtime-pill">报告读取</span>
      </div>
      <div class="record-ai-import-grid">
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-exam-file">选择检验检查图片</label>
          <input id="record-ai-exam-file" class="record-ai-file-input" type="file" accept="image/*" multiple data-record-image-input="exam">
          <div class="record-ai-file-name">可上传化验单、超声、CT、MRI、病理报告等</div>
        </div>
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-exam-camera">拍照检验检查单</label>
          <input id="record-ai-exam-camera" class="record-ai-file-input" type="file" accept="image/*" capture="environment" multiple data-record-image-input="exam">
          <div class="record-ai-file-name">手机端优先调用后置摄像头</div>
        </div>
      </div>
      ${medicalRecordImageCardsHtml("exam")}
      <div class="record-ai-inline-actions"><button class="primary-btn" type="button" data-record-action="recognize-exam">AI 读取检验检查</button><button class="quiet-btn" type="button" data-record-action="sample-exam">填入示例</button></div>
    </div>
    <label class="record-ai-field-block"><span>检验检查汇总（可校对）</span><textarea id="record-ai-exam-results" data-record-exam-results placeholder="AI 识别结果和手工补充的检验检查会显示在这里。">${esc(mr.examResults)}</textarea></label>`;
  const template = `
    <div class="record-ai-source-block">
      <div class="record-ai-source-head">
        <div><div class="panel-title">导入现有病历模板</div><div class="panel-caption">保留原模板事实和诊断，按你的要求补全、精简、规范化或改写</div></div>
        <span class="record-ai-runtime-pill">模板改写</span>
      </div>
      <div class="record-ai-import-grid">
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-template-file">导入文字模板</label>
          <input id="record-ai-template-file" class="record-ai-file-input" type="file" accept=".txt,.md,.json,text/plain,application/json">
          <div class="record-ai-file-name" id="record-ai-template-name">${esc(mr.templateName || "txt / md / json，不覆盖原文件")}</div>
        </div>
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-template-image">拍照 / 截图导入</label>
          <input id="record-ai-template-image" class="record-ai-file-input" type="file" accept="image/*" capture="environment" multiple>
          <div class="record-ai-file-name">图片模板先由视觉模型转成文字</div>
        </div>
      </div>
      ${medicalRecordImageCardsHtml("template")}
      <div class="record-ai-inline-actions"><button class="outline-btn" type="button" data-record-action="recognize-template">AI 识别模板图片</button><span>识别结果只写入当前草稿区</span></div>
    </div>
    <label class="record-ai-field-block"><span>原始病历模板</span><textarea id="record-ai-template-text" data-record-template-text placeholder="粘贴现有完整病历，或从上方导入文字 / 图片模板。">${esc(mr.templateText)}</textarea></label>
    <label class="record-ai-field-block"><span>模板改写要求</span><textarea class="record-ai-short-textarea" id="record-ai-template-instruction" data-record-template-instruction placeholder="例如：保留诊断，补全现病史和查体；按门诊病历格式规范化；去掉与本患者无关的内容。">${esc(mr.templateInstruction)}</textarea></label>`;
  const quality = `
    <div class="record-ai-source-block">
      <div class="record-ai-source-head">
        <div><div class="panel-title">导入已写好的病历</div><div class="panel-caption">AI 逐项检查矛盾、遗漏、逻辑问题、格式问题和潜在风险，不自动覆盖原文</div></div>
        <span class="record-ai-runtime-pill">质控查错</span>
      </div>
      <div class="record-ai-import-grid">
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-quality-file">导入文字病历</label>
          <input id="record-ai-quality-file" class="record-ai-file-input" type="file" accept=".txt,.md,.json,text/plain,application/json">
          <div class="record-ai-file-name">支持 txt / md / json</div>
        </div>
        <div>
          <label class="outline-btn record-ai-file-btn" for="record-ai-quality-image">截图 / 拍照病历</label>
          <input id="record-ai-quality-image" class="record-ai-file-input" type="file" accept="image/*" capture="environment" multiple>
          <div class="record-ai-file-name">图片会先由视觉模型读取后进入质控</div>
        </div>
      </div>
      ${medicalRecordImageCardsHtml("quality")}
      <div class="record-ai-inline-actions"><button class="outline-btn" type="button" data-record-action="recognize-quality">AI 识别图片病历</button><span>识别文本会填入下方待质控区</span></div>
    </div>
    <label class="record-ai-field-block"><span>待质控病历</span><textarea id="record-ai-quality-draft" data-record-quality-draft placeholder="粘贴完整病历，或导入已经生成/写好的病历。">${esc(mr.qualityDraft)}</textarea></label>
    <div class="record-ai-inline-actions"><button class="primary-btn" type="button" data-record-action="quality-check" ${mr.qualityChecking ? "disabled" : ""}>${mr.qualityChecking ? "AI 质控中…" : "AI 质控查错"}</button><span>输出问题清单和建议修正稿，由医师决定是否采用</span></div>`;
  return `
    <div class="record-ai-input-tabs">
      <button type="button" class="${mr.inputMode === "manual" ? "active" : ""}" data-record-input-mode="manual">手填零星信息</button>
      <button type="button" class="${mr.inputMode === "voice" ? "active" : ""}" data-record-input-mode="voice">语音 / 手机录音</button>
      <button type="button" class="${mr.inputMode === "image" ? "active" : ""}" data-record-input-mode="image">截图 / 拍照检查</button>
      <button type="button" class="${mr.inputMode === "template" ? "active" : ""}" data-record-input-mode="template">模板改写</button>
      <button type="button" class="${mr.inputMode === "quality" ? "active" : ""}" data-record-input-mode="quality">病历质控</button>
    </div>
    ${mr.inputMode === "voice" ? voice : mr.inputMode === "image" ? image : mr.inputMode === "template" ? template : mr.inputMode === "quality" ? quality : manual}`;
}

function medicalRecordApiSettingsHtml() {
  const mode = state.medicalRecord.apiMode;
  const meta = medicalRecordApiModeMeta(mode);
  const config = medicalRecordConfig(mode);
  const apiKey = medicalRecordApiKey(mode);
  const providers = medicalRecordProviderOptions(mode);
  const provider = providers.some((item) => item.id === config.provider) ? config.provider : "custom";
  const providerOptions = providers.map((item) => `<option value="${esc(item.id)}" ${provider === item.id ? "selected" : ""}>${esc(item.label)}</option>`).join("");
  return `
    <details class="record-ai-settings" id="record-ai-settings-panel">
      <summary>AI 接入设置 <span>${esc(meta.label)}</span></summary>
      <div class="record-ai-settings-body">
        <div class="record-ai-settings-mode">
          <span>运行方式</span>
          <div class="record-ai-segment">
            <button type="button" class="${state.medicalRecord.apiMode === "offline" ? "active" : ""}" data-record-api-mode="offline">本地规则</button>
            <button type="button" class="${state.medicalRecord.apiMode === "online" ? "active" : ""}" data-record-api-mode="online">在线 API</button>
          </div>
        </div>
        <label class="record-ai-field-block"><span>API 供应商</span><select class="field-select" id="record-ai-provider">${providerOptions}</select></label>
        <label class="record-ai-field-block"><span>API Base URL</span><input class="field-input" id="record-ai-endpoint" value="${esc(config.endpoint)}" placeholder="例如：http://127.0.0.1:11434/v1"></label>
        <div class="record-ai-settings-grid">
          <label class="record-ai-field-block"><span>病历生成模型</span><input class="field-input" id="record-ai-chat-model" value="${esc(config.chatModel)}" placeholder="例如：qwen2.5:7b"></label>
          <label class="record-ai-field-block"><span>语音转写模型</span><input class="field-input" id="record-ai-audio-model" value="${esc(config.audioModel)}" placeholder="例如：whisper-1"></label>
          <label class="record-ai-field-block"><span>视觉 / 图片识别模型</span><input class="field-input" id="record-ai-vision-model" value="${esc(config.visionModel || "")}" placeholder="例如：qwen2.5vl:7b"></label>
        </div>
        <label class="record-ai-field-block"><span>API Key（仅保存在当前浏览器会话）</span><input class="field-input" id="record-ai-api-key" type="password" value="${esc(apiKey)}" placeholder="本地服务通常可留空"></label>
        <div class="record-ai-inline-actions"><button class="outline-btn" type="button" data-record-action="save-api">保存 API 设置</button><button class="quiet-btn" type="button" data-record-action="test-api">测试连接</button></div>
        <div class="record-ai-privacy ${meta.tone}"><strong>${esc(meta.short)}模式</strong><span>${esc(meta.note)}</span></div>
        <div class="record-ai-bridge">
          <div>
            <strong>手机蓝牙 / 局域网离线桥</strong>
            <span id="record-ai-bridge-status">${esc(state.medicalRecord.bridgeStatus || "未检测")}</span>
            <span>${esc(state.medicalRecord.bridgeDevice ? `设备：${state.medicalRecord.bridgeDevice}` : "等待手机端实现约定桥接口")}</span>
            <span>${esc(state.medicalRecord.bridgeLastAt ? `最近连接：${state.medicalRecord.bridgeLastAt}` : "可回传音频、文本、图片和生成病历")}</span>
          </div>
          <div class="record-ai-bridge-actions">
            <button class="quiet-btn" type="button" data-record-action="test-bridge">检测手机桥</button>
            <button class="outline-btn" type="button" data-record-action="connect-bridge">连接手机桥</button>
            <button class="quiet-btn" type="button" data-record-action="sync-bridge">同步手机内容</button>
          </div>
        </div>
      </div>
    </details>`;
}

function medicalRecordExtractPanelHtml() {
  const mr = state.medicalRecord;
  const extracted = mr.extracted;
  const quality = mr.quality;
  if (mr.error) {
    return `<section class="panel record-ai-extract-panel" id="record-ai-extract-panel"><div class="panel-head"><div><div class="panel-title">3 · AI 解析与质控</div><div class="panel-caption">请求未完成</div></div><span class="detail-pill danger">错误</span></div><div class="panel-body"><div class="record-ai-error">${esc(mr.error)}</div></div></section>`;
  }
  if (!extracted) {
    return `<section class="panel record-ai-extract-panel" id="record-ai-extract-panel"><div class="panel-head"><div><div class="panel-title">3 · AI 解析与质控</div><div class="panel-caption">生成后用于快速核对提取字段和缺失项</div></div><span class="detail-pill">待生成</span></div><div class="panel-body"><div class="record-ai-empty">AI 会提取主诉、现病史、既往史、查体、检查、诊断和处理要点，并列出缺失信息。</div></div></section>`;
  }
  const facts = [
    ["主诉", extracted.chief_complaint],
    ["现病史", extracted.present_illness],
    ["既往史", extracted.past_history],
    ["体格检查", extracted.physical_exam],
    ["辅助检查", extracted.exams],
    ["初步诊断", extracted.diagnosis],
    ["处理方案", extracted.treatment_plan],
  ].filter(([, value]) => value);
  const localRule = mr.localRule && typeof mr.localRule === "object" ? mr.localRule : null;
  const score = Math.max(0, Math.min(100, Number(quality?.score || 0)));
  const missing = Array.isArray(quality?.missing) ? quality.missing : [];
  return `
    <section class="panel record-ai-extract-panel" id="record-ai-extract-panel">
      <div class="panel-head"><div><div class="panel-title">3 · AI 解析与质控</div><div class="panel-caption">由 ${esc(medicalRecordApiModeMeta().label)} 返回</div></div><span class="detail-pill">${score}%</span></div>
      <div class="panel-body">
        <div class="record-ai-score"><div style="width:${score}%"></div></div>
        ${localRule?.disease ? `<div class="result-summary"><span class="risk-label">本地规则</span><span>匹配：${esc(localRule.disease)}${localRule.hits?.length ? `；命中：${localRule.hits.map((item) => esc(item)).join("、")}` : ""}</span></div>` : ""}
        <div class="record-ai-fact-list">${facts.map(([label, value]) => `<div class="record-ai-fact"><strong>${esc(label)}</strong><span>${esc(value)}</span></div>`).join("")}</div>
        ${missing.length ? `<div class="record-ai-missing"><strong>待补充</strong><ul>${missing.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></div>` : `<div class="record-ai-ok">AI 未标记明显缺失项，仍须医师逐项核对。</div>`}
      </div>
    </section>`;
}

function medicalRecordQualityPanelHtml() {
  const mr = state.medicalRecord;
  if (mr.inputMode !== "quality" && !mr.qualityCheck && !mr.qualityChecking) return "";
  if (mr.qualityChecking) {
    return `<section class="panel record-ai-quality-panel" id="record-ai-quality-panel"><div class="panel-head"><div><div class="panel-title">3 · AI 病历质控结果</div><div class="panel-caption">正在检查完整性、前后矛盾、诊疗逻辑和风险遗漏</div></div><span class="detail-pill">检查中</span></div><div class="panel-body"><div class="record-ai-empty"><div class="loading-inline"><div class="spinner"></div>正在调用 AI 检查病历</div></div></div></section>`;
  }
  const check = mr.qualityCheck;
  if (!check) {
    return `<section class="panel record-ai-quality-panel" id="record-ai-quality-panel"><div class="panel-head"><div><div class="panel-title">3 · AI 病历质控结果</div><div class="panel-caption">导入或粘贴病历后开始检查</div></div><span class="detail-pill">待检查</span></div><div class="panel-body"><div class="record-ai-empty">AI 会返回问题严重级别、原文位置、问题说明、修改建议、缺失项和一份建议修正稿。</div></div></section>`;
  }
  const issues = Array.isArray(check.issues) ? check.issues : [];
  const missing = Array.isArray(check.missing) ? check.missing : [];
  const score = Math.max(0, Math.min(100, Number(check.score || 0)));
  return `
    <section class="panel record-ai-quality-panel" id="record-ai-quality-panel">
      <div class="panel-head">
        <div><div class="panel-title">3 · AI 病历质控结果</div><div class="panel-caption">${esc(check.checkedAt || "")}</div></div>
        <span class="detail-pill">${score}%</span>
      </div>
      <div class="panel-body">
        <div class="record-ai-score"><div style="width:${score}%"></div></div>
        <div class="record-ai-quality-summary">发现 ${issues.length} 个问题${missing.length ? `，另有 ${missing.length} 项信息缺失` : ""}。</div>
        <div class="record-ai-quality-list">
          ${issues.length ? issues.map((issue) => {
            const severity = String(issue.severity || "提示");
            const tone = /高|严重|critical/i.test(severity) ? "high" : /中|warning/i.test(severity) ? "medium" : "low";
            return `<article class="record-ai-quality-issue ${tone}">
              <div class="record-ai-quality-issue-head"><strong>${esc(issue.location || "全文")}</strong><span>${esc(severity)}</span></div>
              ${issue.original ? `<div class="record-ai-quality-original">原文：${esc(issue.original)}</div>` : ""}
              <div>${esc(issue.problem || "未说明问题")}</div>
              ${issue.suggestion ? `<div class="record-ai-quality-suggestion">建议：${esc(issue.suggestion)}</div>` : ""}
            </article>`;
          }).join("") : `<div class="record-ai-ok">AI 未发现明显结构性问题，仍须由医师完成最终临床审核。</div>`}
        </div>
        ${missing.length ? `<div class="record-ai-missing"><strong>缺失项</strong><ul>${missing.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></div>` : ""}
        ${check.correctedDraft ? `<details class="record-ai-corrected"><summary>查看 AI 建议修正稿</summary><pre>${esc(check.correctedDraft)}</pre><div class="record-ai-inline-actions"><button class="outline-btn" type="button" data-record-action="copy-corrected">复制修正稿</button><button class="primary-btn" type="button" data-record-action="apply-corrected">应用到病历草稿</button></div></details>` : ""}
      </div>
    </section>`;
}

function medicalRecordOutputPanelHtml() {
  const mr = state.medicalRecord;
  const hasDraft = Boolean(mr.draft);
  const reviewLabel = hasDraft ? (mr.reviewed ? "医师已核对" : "待医师核对") : "等待 AI 生成";
  const reviewTone = mr.reviewed ? "reviewed" : hasDraft ? "pending" : "";
  return `
    <section class="panel record-ai-output-panel" id="record-ai-output-panel">
      <div class="panel-head">
        <div><div class="panel-title">4 · ${mr.type === "inpatient" ? "住院病历草稿" : "门诊病历草稿"}</div><div class="panel-caption">${esc(mr.generatedAt || "等待 AI 生成")} · ${reviewLabel}</div></div>
        <div class="record-ai-output-actions">
          <button class="quiet-btn ${reviewTone}" type="button" data-record-action="toggle-reviewed" ${hasDraft ? "" : "disabled"}>${mr.reviewed ? "取消核对" : "标记已核对"}</button>
          <button class="quiet-btn" type="button" data-record-action="quality-draft" ${hasDraft ? "" : "disabled"}>质控查错</button>
          <button class="outline-btn" type="button" data-record-action="copy-draft" ${hasDraft ? "" : "disabled"}>复制</button>
          <button class="outline-btn" type="button" data-record-action="print-draft" ${hasDraft ? "" : "disabled"}>打印</button>
          <button class="quiet-btn" type="button" data-record-action="download-draft" ${hasDraft ? "" : "disabled"}>下载 txt</button>
          <button class="quiet-btn" type="button" data-record-action="send-phone" ${hasDraft ? "" : "disabled"}>发送到手机</button>
        </div>
      </div>
      <div class="record-ai-output-body">
        ${hasDraft ? `<textarea class="record-ai-draft-editor" data-record-draft-editor spellcheck="false" aria-label="${mr.type === "inpatient" ? "住院病历草稿" : "门诊病历草稿"}">${esc(mr.draft)}</textarea>` : `<div class="record-ai-output-empty"><div class="empty-mark">✎</div><div>至少填写一个诊疗点即可生成病历草稿</div><div>缺失内容会给出可修改示例，医师可直接在右侧替换。</div></div>`}
      </div>
    </section>`;
}

function medicalRecordInputModeLabel() {
  const labels = {
    manual: "手填",
    voice: "语音",
    image: "图片",
    template: "模板",
    quality: "质控",
  };
  return labels[state.medicalRecord.inputMode] || "手填";
}

function medicalRecordReadinessHtml() {
  const mr = state.medicalRecord;
  const config = medicalRecordConfig();
  const localRules = mr.apiMode === "offline";
  const sourceReady = Boolean(medicalRecordSourceText() || mr.templateText.trim());
  const identityReady = Boolean(mr.patient.name && mr.patient.sex && mr.patient.age);
  const apiReady = localRules || Boolean(config.endpoint && config.chatModel);
  const items = [
    { label: "患者信息", ok: identityReady, note: identityReady ? "姓名、性别、年龄已录入" : "建议补齐姓名、性别、年龄" },
    { label: "诊疗资料", ok: sourceReady, note: sourceReady ? "已具备可生成诊疗点" : "至少填主诉等一个诊疗点" },
    { label: localRules ? "本地规则" : "AI 接口", ok: apiReady, note: localRules ? "主诉和症状可离线匹配内置规则" : apiReady ? "在线 API 已配置" : "尚未配置模型或地址" },
  ];
  return `<div class="record-ai-readiness">${items.map((item) => `<span class="${item.ok ? "ok" : "warn"}" title="${esc(item.note)}"><i></i>${esc(item.label)}</span>`).join("")}<button class="quiet-btn" type="button" data-record-action="open-api">${localRules ? "接入设置" : "配置接口"}</button></div>`;
}

function toggleMedicalRecordReviewed() {
  const mr = state.medicalRecord;
  if (!mr.draft) return;
  mr.reviewed = !mr.reviewed;
  updateMedicalRecordAiPanels();
  showToast(mr.reviewed ? "已将草稿标记为医师已核对" : "已取消核对标记");
}

function openMedicalRecordApiSettings() {
  const mr = state.medicalRecord;
  const mode = mr.apiMode;
  const meta = medicalRecordApiModeMeta(mode);
  const config = medicalRecordConfig(mode);
  const apiKey = medicalRecordApiKey(mode);
  const providers = medicalRecordProviderOptions(mode);
  const provider = providers.some((item) => item.id === config.provider) ? config.provider : "custom";
  const providerOptions = providers.map((item) => `<option value="${esc(item.id)}" ${provider === item.id ? "selected" : ""}>${esc(item.label)}</option>`).join("");
  const modal = showModal("AI 接入设置", `
    <div class="record-ai-settings-dialog">
      <div class="record-ai-settings-mode">
        <span>运行方式</span>
        <div class="record-ai-segment">
          <button type="button" class="${mode === "offline" ? "active" : ""}" data-record-dialog-api-mode="offline">本地规则</button>
          <button type="button" class="${mode === "online" ? "active" : ""}" data-record-dialog-api-mode="online">在线 API</button>
        </div>
      </div>
      <label class="record-ai-field-block"><span>API 供应商</span><select class="field-select" id="record-ai-dialog-provider">${providerOptions}</select></label>
      <label class="record-ai-field-block"><span>API Base URL</span><input class="field-input" id="record-ai-dialog-endpoint" value="${esc(config.endpoint)}" placeholder="例如：http://127.0.0.1:11434/v1"></label>
      <div class="record-ai-settings-grid">
        <label class="record-ai-field-block"><span>病历生成模型</span><input class="field-input" id="record-ai-dialog-chat-model" value="${esc(config.chatModel)}" placeholder="例如：qwen2.5:7b"></label>
        <label class="record-ai-field-block"><span>语音转写模型</span><input class="field-input" id="record-ai-dialog-audio-model" value="${esc(config.audioModel)}" placeholder="例如：whisper-1"></label>
        <label class="record-ai-field-block"><span>视觉 / 图片识别模型</span><input class="field-input" id="record-ai-dialog-vision-model" value="${esc(config.visionModel || "")}" placeholder="例如：qwen2.5vl:7b"></label>
      </div>
      <label class="record-ai-field-block"><span>API Key（仅保存在当前浏览器会话）</span><input class="field-input" id="record-ai-dialog-api-key" type="password" value="${esc(apiKey)}" placeholder="本地服务通常可留空"></label>
      <div class="record-ai-privacy ${meta.tone}"><strong>${esc(meta.short)}模式</strong><span>${esc(meta.note)}</span></div>
    </div>
  `);
  const dialogActions = document.createElement("div");
  dialogActions.className = "record-ai-dialog-actions";
  dialogActions.innerHTML = '<button class="quiet-btn" type="button" data-action="close-modal">取消</button><button class="primary-btn" type="button" data-record-dialog-action="save-api">保存设置</button>';
  modal.querySelector(".modal-body")?.appendChild(dialogActions);
  const closeAndRender = () => {
    closeModal();
    renderMedicalRecordAI();
  };
  modal.querySelectorAll("[data-record-dialog-api-mode]").forEach((button) => button.addEventListener("click", () => {
    saveMedicalRecordDialogApiForm(true);
    state.medicalRecord.apiMode = button.dataset.recordDialogApiMode;
    closeAndRender();
    openMedicalRecordApiSettings();
  }));
  modal.querySelector("#record-ai-dialog-provider")?.addEventListener("change", (event) => {
    const selected = MEDICAL_RECORD_AI_PROVIDERS[event.currentTarget.value];
    if (!selected) return;
    modal.querySelector("#record-ai-dialog-endpoint").value = selected.endpoint || "";
    modal.querySelector("#record-ai-dialog-chat-model").value = selected.chatModel || "";
    modal.querySelector("#record-ai-dialog-audio-model").value = selected.audioModel || "";
    modal.querySelector("#record-ai-dialog-vision-model").value = selected.visionModel || "";
  });
  modal.querySelector("[data-record-dialog-action='save-api']")?.addEventListener("click", () => {
    saveMedicalRecordDialogApiForm(false);
    closeAndRender();
  });
}

function saveMedicalRecordDialogApiForm(silent = false) {
  const mode = state.medicalRecord.apiMode;
  const endpoint = document.querySelector("#record-ai-dialog-endpoint");
  const chatModel = document.querySelector("#record-ai-dialog-chat-model");
  const audioModel = document.querySelector("#record-ai-dialog-audio-model");
  const visionModel = document.querySelector("#record-ai-dialog-vision-model");
  const apiKey = document.querySelector("#record-ai-dialog-api-key");
  const provider = document.querySelector("#record-ai-dialog-provider");
  if (!endpoint && !chatModel && !audioModel && !visionModel && !apiKey && !provider) return medicalRecordConfig(mode);
  const config = {
    provider: provider?.value || medicalRecordConfig(mode).provider || "custom",
    endpoint: endpoint?.value.trim() || "",
    chatModel: chatModel?.value.trim() || "",
    audioModel: audioModel?.value.trim() || "",
    visionModel: visionModel?.value.trim() || "",
  };
  saveMedicalRecordConfig(mode, config);
  setMedicalRecordApiKey(apiKey?.value.trim() || "", mode);
  if (!silent) showToast("AI API 设置已保存");
  return config;
}

function renderMedicalRecordAI() {
  const mr = state.medicalRecord;
  const modeMeta = medicalRecordApiModeMeta();
  const apiReady = mr.apiMode === "offline" || Boolean(medicalRecordConfig().endpoint && medicalRecordConfig().chatModel);
  document.querySelector("#content").innerHTML = `
    ${pageHead("AI智能写病历", "按接诊、采集、生成、质控、核对流程整理门诊或住院病历草稿", "")}
    <div class="record-ai-controlbar">
      <div class="record-ai-control-group"><span>文书类型</span><div class="record-ai-segment"><button type="button" class="${mr.type === "outpatient" ? "active" : ""}" data-record-type="outpatient">门诊病历</button><button type="button" class="${mr.type === "inpatient" ? "active" : ""}" data-record-type="inpatient">住院病历</button></div></div>
        <button class="record-ai-api-state record-ai-api-setting ${apiReady ? "ok" : "warn"}" type="button" data-record-action="open-api" aria-label="打开 AI 接入设置"><strong>AI接入设置</strong><i></i><span>${esc(modeMeta.short)}</span></button>
      <div class="record-ai-mode-note ${modeMeta.tone}"><strong>医师最终审核</strong><span>只填主诉等少数诊疗点也可生成；缺失段落给示例，医师直接修改后定稿。</span></div>
    </div>
    <div class="record-ai-layout">
      <div class="record-ai-left">
        <section class="panel record-ai-input-panel">
          <div class="panel-head"><div><div class="panel-title">1 · 接诊与采集</div><div class="panel-caption">填写主诉等关键诊疗点即可生成，其余内容由 AI 给示例供修改</div></div><span class="detail-pill">${medicalRecordInputModeLabel()}</span></div>
          <div class="panel-body">
            ${medicalRecordInputPanelHtml()}
            ${medicalRecordReadinessHtml()}
            <div class="record-ai-generate-row"><button class="primary-btn" type="button" data-record-action="generate" title="快捷键 Ctrl + Enter">${mr.apiMode === "offline" ? "本地规则生成病历" : "✦ AI 生成完整病历"}</button><button class="quiet-btn" type="button" data-record-action="reset">清空</button><span>${mr.apiMode === "offline" ? "本地规则离线匹配主诉/症状；缺失段落给示例，需医师修改确认" : "至少填一个诊疗点即可生成；缺失段落给示例，需医师修改确认"}</span></div>
          </div>
        </section>
        ${medicalRecordQualityPanelHtml()}
        ${medicalRecordExtractPanelHtml()}
      </div>
      ${medicalRecordOutputPanelHtml()}
    </div>`;
  bindMedicalRecordAI();
}

function updateMedicalRecordAiPanels() {
  captureMedicalRecordForm();
  const quality = document.querySelector("#record-ai-quality-panel");
  if (quality) quality.outerHTML = medicalRecordQualityPanelHtml();
  const extract = document.querySelector("#record-ai-extract-panel");
  if (extract) extract.outerHTML = medicalRecordExtractPanelHtml();
  const output = document.querySelector("#record-ai-output-panel");
  if (output) output.outerHTML = medicalRecordOutputPanelHtml();
  bindMedicalRecordResultActions();
}

function captureMedicalRecordForm() {
  const mr = state.medicalRecord;
  document.querySelectorAll("[data-record-patient]").forEach((input) => {
    mr.patient[input.dataset.recordPatient] = input.value.trim();
  });
  document.querySelectorAll("[data-record-structured]").forEach((input) => {
    mr.structured[input.dataset.recordStructured] = input.value.trim();
  });
  const notes = document.querySelector("[data-record-notes]");
  const transcript = document.querySelector("[data-record-transcript]");
  const examResults = document.querySelector("[data-record-exam-results]");
  const templateText = document.querySelector("[data-record-template-text]");
  const templateInstruction = document.querySelector("[data-record-template-instruction]");
  const qualityDraft = document.querySelector("[data-record-quality-draft]");
  const draftEditor = document.querySelector("[data-record-draft-editor]");
  if (notes) mr.notes = notes.value;
  if (transcript) mr.transcript = transcript.value;
  if (examResults) mr.examResults = examResults.value;
  if (templateText) mr.templateText = templateText.value;
  if (templateInstruction) mr.templateInstruction = templateInstruction.value;
  if (qualityDraft) mr.qualityDraft = qualityDraft.value;
  if (draftEditor) mr.draft = draftEditor.value;
}

function resizeMedicalRecordDraftEditor(editor = document.querySelector("[data-record-draft-editor]")) {
  if (!editor) return;
  editor.style.height = "auto";
  const minHeight = editor.parentElement?.clientHeight || 0;
  editor.style.height = `${Math.max(editor.scrollHeight, minHeight, 320)}px`;
}

function medicalRecordStructuredText() {
  const fields = [
    ["chief_complaint", "主诉"],
    ["present_illness", "现病史"],
    ["past_history", "既往史 / 过敏史"],
    ["physical_exam", "体格检查"],
    ["exams", "检验检查"],
    ["diagnosis", "初步诊断"],
    ["treatment_plan", "处理意见"],
  ];
  return fields
    .map(([key, label]) => {
      const value = String(state.medicalRecord.structured[key] || "").trim();
      return value ? `${label}：${value}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

function saveMedicalRecordApiForm(silent = false) {
  const mode = state.medicalRecord.apiMode;
  const endpoint = document.querySelector("#record-ai-endpoint");
  const chatModel = document.querySelector("#record-ai-chat-model");
  const audioModel = document.querySelector("#record-ai-audio-model");
  const visionModel = document.querySelector("#record-ai-vision-model");
  const apiKey = document.querySelector("#record-ai-api-key");
  const provider = document.querySelector("#record-ai-provider");
  if (!endpoint && !chatModel && !audioModel && !visionModel && !apiKey && !provider) return medicalRecordConfig(mode);
  const config = {
    provider: provider?.value || medicalRecordConfig(mode).provider || "custom",
    endpoint: endpoint?.value.trim() || medicalRecordConfig(mode).endpoint,
    chatModel: chatModel?.value.trim() || "",
    audioModel: audioModel?.value.trim() || "",
    visionModel: visionModel?.value.trim() || "",
  };
  saveMedicalRecordConfig(mode, config);
  setMedicalRecordApiKey(apiKey?.value.trim() || "", mode);
  if (!silent) showToast("AI API 设置已保存");
  return config;
}

function medicalRecordSourceText() {
  const mr = state.medicalRecord;
  const imageText = mr.images
    .filter((item) => item.kind === "scene" && item.text)
    .map((item) => `【${medicalRecordImageKindLabel(item.kind)}：${item.name || "未命名图片"}】\n${item.text}`)
    .join("\n\n");
  return [medicalRecordStructuredText(), mr.notes, mr.transcript, mr.examResults, imageText]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join("\n\n");
}

function medicalRecordSystemPrompt() {
  return [
    "你是资深临床医师和病历质控助手。",
    "任务：把用户提供的零散诊疗信息整理成一份规范、可直接编辑的中文病历草稿，不能只做摘录或逐条回显。",
    "只整理用户明确提供的事实，并把同一事实在相关段落中连贯展开；主诉、现病史、既往史、过敏史、体格检查、辅助检查、初步诊断、处理意见和随诊建议等结构要保留固定位置。",
    "用户可以只提供主诉等少数关键诊疗点；即使信息很少，也要输出完整病历结构，不能因为资料不足而拒绝生成或只回复提示。",
    "用户没有提供的信息不得推测、不得代写医学事实，也不要使用“未诉”“未见明确记录”“本次未查/待查”“建议完善”“【据现有信息拟】”等中性表达来填补。缺失字段必须原样写成模板占位符，格式为“【请补充：需要补充的具体内容】”。",
    "例如未提供既往史时写“既往史：【请补充：既往疾病、手术史、长期用药】”；未提供过敏史时写“过敏史：【请补充：药物或食物过敏史；如无请填写“否认”】；不得把占位符改写成正常病历结论。",
    "不得虚构关键阳性体征、具体检查数值、病理结果、疾病诊断或具体处方。已提供的信息要原样保留，缺失信息只放模板占位符和 missing_items。",
    "处理意见只能基于用户已提供的症状、病程、查体和检查整理；没有提供治疗信息时保留“处理意见：【请补充：检查计划、治疗方向、用药与风险交代】”。",
    "即使现有信息很少，也要输出完整的病历结构，让医师可以直接在草稿中逐项修改，而不是只回复一句提示。",
    "只输出一个 JSON 对象，不要输出 Markdown 代码围栏。",
    'JSON 格式：{"patient":{"name":"","sex":"","age":"","visitNo":"","department":"","physician":"","visitTime":""},"facts":{"chief_complaint":"","present_illness":"","past_history":"","physical_exam":"","exams":"","diagnosis":"","treatment_plan":""},"quality_score":0,"missing_items":[""],"draft":"完整病历文本"}',
  ].join("\n");
}

function medicalRecordUserPrompt() {
  const mr = state.medicalRecord;
  const typeLabel = mr.type === "inpatient" ? "住院病历（入院记录）" : "门诊病历";
  const target = mr.type === "inpatient"
    ? "生成完整入院记录草稿，至少包含一般项目、主诉、现病史、既往史、个人史、婚育史、家族史、体格检查、专科情况、辅助检查、初步诊断、诊疗计划、首次病程记录要点。"
    : "生成完整门诊病历草稿，至少包含就诊信息、主诉、现病史、既往史、过敏史、体格检查、辅助检查、初步诊断、处理意见和随诊建议。";
  return [
    `文书类型：${typeLabel}`,
    `患者已知资料：${JSON.stringify(mr.patient)}`,
    `零散诊疗信息：\n${medicalRecordSourceText()}`,
    mr.templateText.trim() ? `现有病历模板：\n${mr.templateText.trim()}\n\n模板改写要求：${mr.templateInstruction.trim() || "在保留原有事实和诊断的前提下，补全结构并规范化表达。"}` : "",
    target,
    "请把零散信息整合成一份完整病历草稿，不要只复述零散条目。不得推测或代写用户没有提供的医学事实，也不要用“未诉”“未见明确记录”“本次未查/待查”“建议完善”“据现有信息拟”等表达填补空缺。",
    "所有未提供的信息都必须使用“【请补充：需要补充的具体内容】”模板占位符，并在 missing_items 中列出；已提供的内容要完整保留。门诊病历必须保留就诊信息、主诉、现病史、既往史、过敏史、体格检查、辅助检查、初步诊断、处理意见、随诊建议的固定标题，即使某个标题下只有占位符。",
    "draft 必须是可直接编辑的中文纯文本，段落清晰；随诊建议必须保留“随诊建议：【请补充：复诊时间、复诊条件、需要监测的风险信号】”这类模板位置。",
    "如果用户只给了主诉或少数诊疗点，也要直接生成完整草稿；系统会把未提供段落替换成可修改示例，不需要在回复中解释资料不足。",
    "请直接返回约定 JSON。",
  ].filter(Boolean).join("\n\n");
}

function medicalRecordResponseText(payload) {
  const content = payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.text ?? payload?.output_text ?? "";
  if (Array.isArray(content)) return content.map((item) => item?.text || item?.content || "").join("");
  return String(content || "");
}

async function medicalRecordChatCompletion(messages = null, options = {}) {
  const mode = state.medicalRecord.apiMode;
  const config = medicalRecordConfig(mode);
  const model = String(options.model || config.chatModel || "").trim();
  if (!config.endpoint || !model) throw new Error("请先配置 API Base URL 和对应的 AI 模型。");
  const url = medicalRecordApiUrl(config.endpoint, "/chat/completions");
  const requestMessages = Array.isArray(messages)
    ? messages
    : [{ role: "system", content: medicalRecordSystemPrompt() }, { role: "user", content: medicalRecordUserPrompt() }];
  const request = async (withJsonMode) => {
    const body = { model, messages: requestMessages, temperature: Number.isFinite(options.temperature) ? options.temperature : 0.15, stream: false };
    if (withJsonMode && options.json !== false) body.response_format = { type: "json_object" };
    return fetch(url, { method: "POST", headers: medicalRecordApiHeaders(true, mode), body: JSON.stringify(body) });
  };
  let response = await request(options.json !== false);
  if (!response.ok && response.status === 400) {
    const errorText = await response.text();
    if (options.json !== false && /response_format|json_object/i.test(errorText)) response = await request(false);
    else throw new Error(`AI API 返回 ${response.status}：${errorText.slice(0, 240)}`);
  }
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 返回 ${response.status}：${errorText.slice(0, 240)}`);
  }
  const content = medicalRecordResponseText(await response.json());
  if (!content.trim()) throw new Error("AI API 未返回可用文本。");
  return content;
}

function medicalRecordVisionPrompt(kind) {
  if (kind === "exam") {
    return [
      "你是检验检查报告结构化助手。",
      "识别图片内全部可见的化验、影像、病理、超声、心电图等检查结果。",
      "严格依据图片，不补充图片中没有的数值或结论；模糊内容写入 uncertain。",
      "只返回 JSON，不要 Markdown。",
      '格式：{"exam_text":"适合写入病历的完整检查汇总","items":[{"name":"项目","result":"结果","unit":"单位","reference":"参考范围","flag":"异常标记","note":"补充说明"}],"summary":"临床摘要","uncertain":["无法确认的内容"]}',
    ].join("\n");
  }
  return [
    "你是临床病历图片识别助手。",
    "识别截图中与患者有关的症状、病程、既往史、查体、检查、诊断和用药信息。",
    "忽略聊天问候、界面按钮和无医学价值的文字；不确定内容写入 uncertain。",
    "只返回 JSON，不要 Markdown。",
    '格式：{"source_text":"可供生成病历的规范化文本","facts":{"chief_complaint":"","present_illness":"","past_history":"","physical_exam":"","exams":"","diagnosis":"","treatment_plan":""},"uncertain":["无法确认的内容"]}',
  ].join("\n");
}

async function medicalRecordVisionCompletion(dataUrls, kind) {
  const mode = state.medicalRecord.apiMode;
  const config = medicalRecordConfig(mode);
  const model = String(config.visionModel || "").trim();
  if (!config.endpoint || !model) throw new Error("请先配置 API 地址和视觉 / 图片识别模型。");
  const content = [{ type: "text", text: medicalRecordVisionPrompt(kind) }];
  dataUrls.forEach((url) => content.push({ type: "image_url", image_url: { url } }));
  const messages = [
    { role: "system", content: "你只输出符合要求的 JSON 对象。" },
    { role: "user", content },
  ];
  return medicalRecordChatCompletion(messages, { model, json: true, temperature: 0.05 });
}

function medicalRecordReadImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(file);
  });
}

async function medicalRecordCompressImage(file, kind) {
  const source = await medicalRecordReadImageAsDataUrl(file);
  const image = await new Promise((resolve, reject) => {
    const node = new Image();
    node.onload = () => resolve(node);
    node.onerror = () => reject(new Error("图片格式无法识别"));
    node.src = source;
  });
  const maxSide = kind === "exam" ? 2400 : 1900;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
  const width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return source;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", kind === "exam" ? 0.9 : 0.86);
}

async function addMedicalRecordImages(files, kind) {
  captureMedicalRecordForm();
  const selected = [...(files || [])].filter((file) => file && /^image\//i.test(file.type || ""));
  if (!selected.length) {
    showToast("请选择 JPG、PNG 或 WEBP 图片");
    return;
  }
  let added = 0;
  for (const file of selected) {
    try {
      const dataUrl = await medicalRecordCompressImage(file, kind);
      state.medicalRecord.images.push({
        id: `record-image-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        name: file.name || `${medicalRecordImageKindLabel(kind)}-${added + 1}.jpg`,
        dataUrl,
        text: "",
        status: "ready",
        error: "",
      });
      added += 1;
    } catch (error) {
      showToast(`图片处理失败：${error?.message || error}`);
    }
  }
  if (added) renderMedicalRecordAI();
}

function removeMedicalRecordImage(id) {
  captureMedicalRecordForm();
  state.medicalRecord.images = state.medicalRecord.images.filter((item) => item.id !== id);
  renderMedicalRecordAI();
}

function medicalRecordVisionResultText(raw, kind) {
  const parsed = medicalRecordParseJson(raw);
  if (kind === "exam") {
    const parts = [];
    if (parsed.exam_text) parts.push(String(parsed.exam_text).trim());
    if (Array.isArray(parsed.items) && parsed.items.length) {
      const lines = parsed.items.map((item) => {
        const result = [item.name, item.result, item.unit, item.reference ? `参考：${item.reference}` : "", item.flag, item.note]
          .map((value) => String(value || "").trim())
          .filter(Boolean)
          .join("，");
        return result ? `- ${result}` : "";
      }).filter(Boolean);
      if (lines.length) parts.push(lines.join("\n"));
    }
    if (parsed.summary) parts.push(`检查结论：${String(parsed.summary).trim()}`);
    if (Array.isArray(parsed.uncertain) && parsed.uncertain.length) {
      parts.push(`待核实：${parsed.uncertain.map((item) => String(item || "").trim()).filter(Boolean).join("；")}`);
    }
    return parts.filter(Boolean).join("\n") || String(raw || "").trim();
  }
  const facts = parsed.facts && typeof parsed.facts === "object" ? parsed.facts : {};
  const parts = [parsed.source_text, facts.chief_complaint, facts.present_illness, facts.past_history, facts.physical_exam, facts.exams, facts.diagnosis, facts.treatment_plan]
    .map((value) => String(value || "").trim())
    .filter(Boolean);
  if (Array.isArray(parsed.uncertain) && parsed.uncertain.length) {
    parts.push(`待核实：${parsed.uncertain.map((item) => String(item || "").trim()).filter(Boolean).join("；")}`);
  }
  return parts.join("\n") || String(raw || "").trim();
}

function appendMedicalRecordExamResults(text) {
  const value = String(text || "").trim();
  if (!value) return;
  state.medicalRecord.examResults = [state.medicalRecord.examResults.trim(), value].filter(Boolean).join("\n\n");
}

async function recognizeMedicalRecordImages(kind) {
  captureMedicalRecordForm();
  const targets = state.medicalRecord.images.filter((item) => item.kind === kind);
  if (!targets.length) {
    showToast(`请先添加${medicalRecordImageKindLabel(kind)}图片`);
    return;
  }
  saveMedicalRecordApiForm(true);
  const config = medicalRecordConfig();
  if (!config.endpoint || !config.visionModel) {
    openMedicalRecordApiSettings();
    showToast("请先配置视觉 / 图片识别模型");
    return;
  }
  targets.forEach((item) => {
    item.status = "recognizing";
    item.error = "";
  });
  renderMedicalRecordAI();
  showToast(`正在读取${medicalRecordImageKindLabel(kind)}图片`);
  let success = 0;
  for (const item of targets) {
    try {
      const raw = await medicalRecordVisionCompletion([item.dataUrl], kind);
      item.text = medicalRecordVisionResultText(raw, kind);
      item.status = "done";
      if (kind === "exam" && item.text) appendMedicalRecordExamResults(item.text);
      if (kind === "template" && item.text) {
        state.medicalRecord.templateText = [state.medicalRecord.templateText.trim(), item.text].filter(Boolean).join("\n\n");
        state.medicalRecord.templateName = state.medicalRecord.templateName || "图片模板";
      }
      if (kind === "quality" && item.text) {
        state.medicalRecord.qualityDraft = [state.medicalRecord.qualityDraft.trim(), item.text].filter(Boolean).join("\n\n");
      }
      success += 1;
    } catch (error) {
      item.status = "error";
      item.error = error?.message || String(error);
    }
    renderMedicalRecordAI();
  }
  showToast(success ? `${success} 张图片已读取，请逐项核对` : "图片读取失败，请检查视觉模型配置");
}

function medicalRecordParseJson(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  try { return JSON.parse(candidate); } catch { /* try object slice below */ }
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try { return JSON.parse(candidate.slice(start, end + 1)); } catch { /* expose raw text as draft */ }
  }
  return { draft: raw };
}

function medicalRecordNormalizeResult(data) {
  const mr = state.medicalRecord;
  const source = data && typeof data === "object" ? data : {};
  const patient = source.patient && typeof source.patient === "object" ? source.patient : {};
  const facts = source.facts && typeof source.facts === "object" ? source.facts : {};
  const missing = source.missing_items || source.missingItems || source.missing || [];
  const score = Number(source.quality_score ?? source.qualityScore ?? source.score ?? 0);
  mr.patient = {
    name: String(patient.name || mr.patient.name || "").trim(),
    sex: String(patient.sex || mr.patient.sex || "").trim(),
    age: String(patient.age || mr.patient.age || "").trim(),
    visitNo: String(patient.visitNo || patient.visit_no || mr.patient.visitNo || "").trim(),
    department: String(patient.department || mr.patient.department || "").trim(),
    physician: String(patient.physician || patient.doctor || mr.patient.physician || "").trim(),
    visitTime: String(patient.visitTime || patient.visit_time || mr.patient.visitTime || "").trim(),
  };
  mr.extracted = {
    chief_complaint: String(facts.chief_complaint || facts.chiefComplaint || "").trim(),
    present_illness: String(facts.present_illness || facts.presentIllness || "").trim(),
    past_history: String(facts.past_history || facts.pastHistory || "").trim(),
    physical_exam: String(facts.physical_exam || facts.physicalExam || "").trim(),
    exams: String(facts.exams || facts.examinations || "").trim(),
    diagnosis: String(facts.diagnosis || "").trim(),
    treatment_plan: String(facts.treatment_plan || facts.treatmentPlan || "").trim(),
  };
  mr.localRule = source.local_rule && typeof source.local_rule === "object"
    ? {
        disease: String(source.local_rule.disease || "").trim(),
        hits: Array.isArray(source.local_rule.hits) ? source.local_rule.hits.map((item) => String(item || "").trim()).filter(Boolean) : [],
        directions: Array.isArray(source.local_rule.directions) ? source.local_rule.directions : [],
      }
    : null;
  mr.quality = {
    score: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0,
    missing: Array.isArray(missing) ? missing.map((item) => String(item || "").trim()).filter(Boolean) : [],
  };
  mr.draft = String(source.draft || source.medical_record || source.record || "").trim();
  if (!mr.draft && medicalRecordResponseText(source)) mr.draft = medicalRecordResponseText(source);
  if (!mr.draft) throw new Error("AI 已返回结构化内容，但未包含完整病历 draft。");
}

function medicalRecordDraftSectionDefinitions() {
  return state.medicalRecord.type === "inpatient"
    ? [
        { label: "一般项目", pattern: /^\s*(?:一般项目|患者信息|入院信息)\s*[:：]?/m, aliases: ["一般项目", "患者信息", "入院信息", "入院时间"], placeholder: "【请补充：姓名、性别、年龄、住院号、科室、病区、床号、入院时间】" },
        { label: "主诉", pattern: /^\s*主诉\s*[:：]?/m, aliases: ["主诉"], placeholder: "【请补充：主要症状及持续时间】" },
        { label: "现病史", pattern: /^\s*现病史\s*[:：]?/m, aliases: ["现病史"], placeholder: "【请补充：起病时间、诱因、主要症状演变、伴随症状、诊疗经过】" },
        { label: "既往史", pattern: /^\s*既往史(?!\s*[\/、]\s*过敏史)\s*[:：]?/m, aliases: ["既往史"], placeholder: "【请补充：既往疾病、手术史、长期用药】" },
        { label: "个人史", pattern: /^\s*个人史\s*[:：]?/m, aliases: ["个人史"], placeholder: "【请补充：吸烟、饮酒、职业及疫区接触史】" },
        { label: "婚育史", pattern: /^\s*婚育史\s*[:：]?/m, aliases: ["婚育史"], placeholder: "【请补充：婚姻与生育情况】" },
        { label: "家族史", pattern: /^\s*家族史\s*[:：]?/m, aliases: ["家族史"], placeholder: "【请补充：家族遗传病及类似疾病史】" },
        { label: "体格检查", pattern: /^\s*(?:体格检查|查体)\s*[:：]?/m, aliases: ["体格检查", "查体"], placeholder: "【请补充：生命体征、阳性体征和重要阴性体征】" },
        { label: "专科情况", pattern: /^\s*(?:专科情况|专科查体)\s*[:：]?/m, aliases: ["专科情况", "专科查体"], placeholder: "【请补充：专科阳性体征和重要阴性体征】" },
        { label: "辅助检查", pattern: /^\s*(?:辅助检查|检查结果|检验检查)\s*[:：]?/m, aliases: ["辅助检查", "检查结果", "检验检查"], placeholder: "【请补充：化验、影像、心电图、病理等结果】" },
        { label: "初步诊断", pattern: /^\s*(?:初步诊断|入院诊断|诊断)\s*[:：]?/m, aliases: ["初步诊断", "入院诊断", "诊断"], placeholder: "【请补充：初步诊断或待排诊断】" },
        { label: "诊疗计划", pattern: /^\s*(?:诊疗计划|处理意见|治疗方案|治疗计划)\s*[:：]?/m, aliases: ["诊疗计划", "处理意见", "治疗方案", "治疗计划"], placeholder: "【请补充：检查计划、治疗方向、用药与风险交代】" },
        { label: "首次病程记录", pattern: /^\s*(?:首次病程记录|首次病程|病程记录)\s*[:：]?/m, aliases: ["首次病程记录", "首次病程", "病程记录"], placeholder: "【请补充：病例特点、拟诊讨论、诊疗计划】" },
      ]
    : [
        { label: "就诊信息", pattern: /^\s*(?:就诊信息|门诊信息|一般项目|患者信息)\s*[:：]?/m, aliases: ["就诊信息", "门诊信息", "一般项目", "患者信息"], placeholder: "【请补充：姓名、性别、年龄、门诊号、就诊科室、接诊医师、就诊时间】" },
        { label: "主诉", pattern: /^\s*主诉\s*[:：]?/m, aliases: ["主诉"], placeholder: "【请补充：主要症状及持续时间】" },
        { label: "现病史", pattern: /^\s*现病史\s*[:：]?/m, aliases: ["现病史"], placeholder: "【请补充：起病时间、诱因、主要症状演变、伴随症状、诊疗经过】" },
        { label: "既往史", pattern: /^\s*既往史(?!\s*[\/、]\s*过敏史)\s*[:：]?/m, aliases: ["既往史"], placeholder: "【请补充：既往疾病、手术史、长期用药】" },
        { label: "过敏史", pattern: /^\s*过敏史\s*[:：]?/m, aliases: ["过敏史"], placeholder: "【请补充：药物或食物过敏史；如无请填写“否认”】" },
        { label: "体格检查", pattern: /^\s*(?:体格检查|查体)\s*[:：]?/m, aliases: ["体格检查", "查体"], placeholder: "【请补充：生命体征、阳性体征和重要阴性体征】" },
        { label: "辅助检查", pattern: /^\s*(?:辅助检查|检查结果|检验检查)\s*[:：]?/m, aliases: ["辅助检查", "检查结果", "检验检查"], placeholder: "【请补充：化验、影像、心电图、病理等结果】" },
        { label: "初步诊断", pattern: /^\s*(?:初步诊断|诊断)\s*[:：]?/m, aliases: ["初步诊断", "诊断"], placeholder: "【请补充：初步诊断或待排诊断】" },
        { label: "处理意见", pattern: /^\s*(?:处理意见|治疗方案|治疗计划)\s*[:：]?/m, aliases: ["处理意见", "治疗方案", "治疗计划"], placeholder: "【请补充：检查计划、治疗方向、用药与风险交代】" },
        { label: "随诊建议", pattern: /^\s*(?:随诊建议|复诊计划|随访计划|随诊|复诊|随访)\s*[:：]?/m, aliases: ["随诊建议", "复诊计划", "随访计划", "随诊", "复诊", "随访"], placeholder: "【请补充：复诊时间、复诊条件、需要监测的风险信号】" },
      ];
}

function medicalRecordDraftSectionKeys() {
  return medicalRecordDraftSectionDefinitions().map((item) => item.label);
}

function medicalRecordDraftMissingSections(draft = state.medicalRecord.draft) {
  const text = String(draft || "").trim();
  if (!text) return medicalRecordDraftSectionKeys();
  return medicalRecordDraftSectionDefinitions()
    .filter((item) => !item.pattern.test(text))
    .map((item) => item.label);
}

function medicalRecordIsGenericSectionText(value) {
  const compact = String(value || "").trim().replace(/\s+/g, "").replace(/[。；;，,]/g, "");
  return compact.length <= 64 && /(?:待补充|未见明确记录|未见明确异常记录|未诉|本次未查|据现有信息拟|建议完善|建议补充|暂无特殊|无特殊|无异常)/.test(compact);
}

function medicalRecordDraftSectionNeedsTemplate(section, content) {
  const value = String(content || "").trim();
  if (!value) return true;
  if (/^[【\[]?(?:请补充|待补充|据现有信息拟|示例)/.test(value)) return true;
  return medicalRecordIsGenericSectionText(value);
}

function medicalRecordPatientKnownText() {
  const patient = state.medicalRecord.patient || {};
  const fields = [
    ["name", "姓名"],
    ["sex", "性别"],
    ["age", "年龄"],
    ["visitNo", "门诊号/住院号"],
    ["department", "就诊科室"],
    ["physician", "接诊医师"],
    ["visitTime", "就诊时间"],
  ];
  return fields
    .map(([key, label]) => {
      const value = String(patient[key] || "").trim();
      return value ? `${label}：${value}` : "";
    })
    .filter(Boolean)
    .join("；");
}

function medicalRecordDraftExampleForSection(section) {
  const examples = {
    "一般项目": "【示例：姓名：张某某；性别：男；年龄：50岁；住院号：ZY000001；科室：心内科；病区：心内科一病区；床号：01床；入院时间：2026-10-02 09:00】",
    "就诊信息": "【示例：姓名：张某某；性别：男；年龄：50岁；门诊号：MZ000001；就诊科室：全科门诊；接诊医师：李医生；就诊时间：2026-10-02 09:00】",
    "主诉": "【示例：反复咳嗽3天。】",
    "现病史": "【示例：患者3天前受凉后出现咳嗽，伴少量白痰，无明显发热、胸痛及呼吸困难；自行口服止咳药后症状缓解不明显。发病以来精神、食欲一般，睡眠可，二便正常。】",
    "既往史": "【示例：既往高血压5年，规律服药；否认重大手术史；长期用药请按实际填写。】",
    "过敏史": "【示例：否认药物及食物过敏史；如有过敏，请写明过敏原、发生时间和表现。】",
    "个人史": "【示例：吸烟10年，每日约10支；偶尔饮酒；职业及疫区接触史请按实际填写。】",
    "婚育史": "【示例：已婚，育有1子；配偶及子女体健。】",
    "家族史": "【示例：父母无高血压、糖尿病及遗传性疾病史；家族史请按实际填写。】",
    "体格检查": "【示例：T 36.8℃，P 82次/分，R 18次/分，BP 120/76mmHg；咽部轻度充血，双肺呼吸音清，未闻及明显干湿性啰音；心律齐，腹软无压痛。】",
    "专科情况": "【示例：专科阳性体征和重要阴性体征，如心肺听诊、腹部查体或神经系统查体结果。】",
    "辅助检查": "【示例：血常规、C反应蛋白、胸部影像等结果：如未检查请写“暂未检查”；已有检查请填写具体结果。】",
    "初步诊断": "【示例：急性上呼吸道感染；如诊断未明确，请写“××待查”。】",
    "诊疗计划": "【示例：完善血常规、生化、心电图和影像学检查；监测生命体征；根据检查结果调整治疗。】",
    "处理意见": "【示例：完善血常规、C反应蛋白等检查；对症治疗；如发热、呼吸困难或症状加重及时复诊。】",
    "随诊建议": "【示例：3天后复诊；如持续发热超过3天、呼吸困难或精神差，立即就诊。】",
    "首次病程记录": "【示例：病例特点：……；拟诊讨论：……；诊疗计划：完善检查、对症治疗、动态评估。】",
  };
  return examples[section.label] || section.placeholder;
}

function medicalRecordDraftFallbackContent(section, data = {}) {
  const facts = data.facts && typeof data.facts === "object" ? data.facts : {};
  const factValue = (key, alt = "") => facts[key] || facts[alt] || "";
  const values = {
    "就诊信息": medicalRecordPatientKnownText(),
    "一般项目": medicalRecordPatientKnownText(),
    "主诉": factValue("chief_complaint", "chiefComplaint"),
    "现病史": factValue("present_illness", "presentIllness"),
    "既往史": factValue("past_history", "pastHistory"),
    "体格检查": factValue("physical_exam", "physicalExam"),
    "辅助检查": factValue("exams", "examinations") || state.medicalRecord.examResults,
    "初步诊断": factValue("diagnosis"),
    "处理意见": factValue("treatment_plan", "treatmentPlan"),
  };
  const value = String(values[section.label] || "").trim();
  return value && !medicalRecordIsGenericSectionText(value) ? value : "";
}

function medicalRecordTemplateizeDraft(draft, data = {}) {
  const definitions = medicalRecordDraftSectionDefinitions();
  const lines = String(draft || "").replace(/\r\n?/g, "\n").trim().split("\n");
  if (!lines.length) return "";
  const leading = [];
  const sections = new Map();
  let currentSection = null;
  lines.forEach((line) => {
    const section = definitions.find((item) => item.pattern.test(line));
    if (!section) {
      if (currentSection) sections.get(currentSection.label).content.push(line);
      else leading.push(line);
      return;
    }
    const headingMatch = line.match(section.pattern);
    const inlineContent = headingMatch ? line.slice(headingMatch.index + headingMatch[0].length).trim() : "";
    currentSection = section;
    sections.set(section.label, {
      heading: headingMatch ? headingMatch[0].trim() : section.label,
      content: inlineContent ? [inlineContent] : [],
    });
  });
  const output = [...leading];
  definitions.forEach((section) => {
    const rendered = sections.get(section.label);
    const fallback = medicalRecordDraftFallbackContent(section, data);
    const example = medicalRecordDraftExampleForSection(section);
    if (!rendered) {
      output.push(`${section.label}：${fallback || example}`);
      return;
    }
    const content = rendered.content.join("\n").trim();
    output.push(rendered.heading);
    output.push(medicalRecordDraftSectionNeedsTemplate(section, content) ? fallback || example : content);
  });
  return output.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function medicalRecordLocalRuleText(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item ?? "").trim()).filter(Boolean).join("\n");
  }
  return String(value ?? "").trim();
}

function medicalRecordLocalRuleJoin(...values) {
  return values.map(medicalRecordLocalRuleText).filter(Boolean).join("\n");
}

function medicalRecordLocalRuleChiefComplaint(source) {
  const explicit = String(state.medicalRecord.structured.chief_complaint || "").trim();
  if (explicit) return explicit;
  const text = String(source || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  const visit = text.match(/([^。；;\n]{2,48}(?:来诊|就诊|入院|来院))/);
  if (visit) return visit[1].replace(/^[，,。；;\s]+/, "").trim().replace(/[。；;，,]$/, "") + "。";
  const first = text.split(/[。！？!?\n]/).map((item) => item.trim()).find((item) => item.length >= 2 && !/(姓名|性别|年龄|患者)/.test(item));
  return first ? first.replace(/[。；;，,]$/, "") + "。" : text.slice(0, 80);
}

function medicalRecordLocalRulePlan(rule) {
  const parts = [];
  const management = medicalRecordLocalRuleText(rule.management);
  const oral = medicalRecordLocalRuleText(rule.oral_meds);
  const iv = medicalRecordLocalRuleText(rule.iv_meds);
  if (management) parts.push(`诊疗处置：${management}`);
  if (oral) parts.push(`口服用药参考（需结合禁忌证和患者实际情况）：${oral}`);
  if (iv) parts.push(`静脉用药参考（需结合禁忌证和患者实际情况）：${iv}`);
  return parts.join("\n");
}

function medicalRecordLocalRuleResult(rule, matched, source) {
  const mr = state.medicalRecord;
  const typeLabel = mr.type === "inpatient" ? "住院病历" : "门诊病历";
  const patientText = medicalRecordPatientKnownText();
  const chiefComplaint = medicalRecordLocalRuleChiefComplaint(source);
  const presentIllness = medicalRecordLocalRuleText(rule.present_illness);
  const pastHistory = medicalRecordLocalRuleText(rule.past_history);
  const physicalExam = medicalRecordLocalRuleText(rule.physical_exam);
  const exams = medicalRecordLocalRuleJoin(rule.exams, mr.structured.exams, mr.examResults);
  const diagnosis = medicalRecordLocalRuleJoin(mr.structured.diagnosis, rule.disease);
  const treatmentPlan = medicalRecordLocalRuleJoin(mr.structured.treatment_plan, medicalRecordLocalRulePlan(rule));
  const sections = mr.type === "inpatient"
    ? [
        ["一般项目", patientText],
        ["主诉", chiefComplaint],
        ["现病史", presentIllness],
        ["既往史", pastHistory],
        ["个人史", ""],
        ["婚育史", ""],
        ["家族史", ""],
        ["体格检查", physicalExam],
        ["专科情况", ""],
        ["辅助检查", exams],
        ["初步诊断", diagnosis],
        ["诊疗计划", treatmentPlan],
        ["首次病程记录", ""],
      ]
    : [
        ["就诊信息", patientText],
        ["主诉", chiefComplaint],
        ["现病史", presentIllness],
        ["既往史", pastHistory],
        ["过敏史", ""],
        ["体格检查", physicalExam],
        ["辅助检查", exams],
        ["初步诊断", diagnosis],
        ["处理意见", treatmentPlan],
        ["随诊建议", ""],
      ];
  const missingBefore = sections.filter(([, value]) => !String(value || "").trim()).map(([label]) => label);
  const initialDraft = [typeLabel, ...sections.map(([label, value]) => `${label}：${value || ""}`)].join("\n");
  const facts = {
    chief_complaint: chiefComplaint,
    present_illness: presentIllness,
    past_history: pastHistory,
    physical_exam: physicalExam,
    exams,
    diagnosis,
    treatment_plan: treatmentPlan,
  };
  return {
    draft: initialDraft,
    facts,
    missing_items: missingBefore,
    quality_score: Math.max(55, 94 - missingBefore.length * 6),
    local_rule: {
      disease: String(rule.disease || "").trim(),
      hits: [...new Set(matched.flatMap((entry) => entry.hits || []))].slice(0, 12),
      directions: matched.slice(0, 5).map((entry) => ({ disease: entry.rule?.disease || "", score: entry.score || 0 })),
    },
  };
}

function setMedicalRecordGenerating() {
  const extractBody = document.querySelector("#record-ai-extract-panel .panel-body");
  const outputBody = document.querySelector("#record-ai-output-panel .record-ai-output-body");
  if (extractBody) extractBody.innerHTML = '<div class="record-ai-empty"><div class="loading-inline"><div class="spinner"></div>正在提取诊疗信息并质控</div></div>';
  if (outputBody) outputBody.innerHTML = '<div class="record-ai-output-empty"><div class="loading-inline"><div class="spinner"></div>正在生成完整病历草稿</div></div>';
  const button = document.querySelector("[data-record-action='generate']");
  if (button) {
    button.disabled = true;
    button.dataset.recordAction = "generate-busy";
    button.textContent = state.medicalRecord.apiMode === "offline" ? "本地规则生成中…" : "AI 生成中…";
  }
}

function resetMedicalRecordGeneratingButton() {
  const button = document.querySelector("[data-record-action='generate'], [data-record-action='generate-busy']");
  if (!button) return;
  const localRules = state.medicalRecord.apiMode === "offline";
  button.dataset.recordAction = "generate";
  button.disabled = false;
  button.textContent = localRules ? "本地规则生成病历" : "✦ AI 生成完整病历";
}

function updateMedicalRecordGenerationPanels() {
  const extract = document.querySelector("#record-ai-extract-panel");
  const output = document.querySelector("#record-ai-output-panel");
  if (extract) extract.outerHTML = medicalRecordExtractPanelHtml();
  if (output) output.outerHTML = medicalRecordOutputPanelHtml();
  resetMedicalRecordGeneratingButton();
  bindMedicalRecordResultActions();
}

async function runMedicalRecordGeneration() {
  captureMedicalRecordForm();
  const mr = state.medicalRecord;
  const source = medicalRecordSourceText();
  if (!source && !Object.values(mr.patient).some(Boolean) && !mr.templateText.trim()) {
    showToast("请先填写或导入零散诊疗信息");
    return;
  }
  try {
    const useLocalRules = mr.apiMode === "offline" && ["manual", "voice", "image"].includes(mr.inputMode);
    mr.error = "";
    setMedicalRecordGenerating();
    if (useLocalRules) {
      await Promise.all([loadContent("ai"), loadContent("orders")]);
      let matched = aiMatch(aiNormalize(source));
      if (!matched.length) {
        const fallback = aiSymptomFallback(aiVariants(source));
        if (!fallback.length) throw new Error("本地规则未匹配到疾病方向，请补充主诉或症状关键词，或切换在线 API。");
        const rule = {
          disease: fallback[0].name,
          keywords: fallback[0].matched || [],
          present_illness: "",
          past_history: "",
          physical_exam: "",
          exams: "",
          oral_meds: "",
          iv_meds: "",
          management: "",
        };
        matched = [{ rule, hits: fallback[0].matched || [], score: 0 }];
      }
      const parsed = medicalRecordLocalRuleResult(matched[0].rule, matched, source);
      const missingBefore = parsed.missing_items;
      parsed.draft = medicalRecordTemplateizeDraft(parsed.draft, parsed);
      medicalRecordNormalizeResult(parsed);
      mr.quality.missing = [...new Set([...mr.quality.missing, ...missingBefore])];
      mr.completion = { attempted: false, templateized: true, missingBefore, missingAfter: medicalRecordDraftMissingSections(parsed.draft), localRules: true };
      mr.generatedAt = `本地规则 · ${new Date().toLocaleString("zh-CN", { hour12: false })}`;
      mr.reviewed = false;
      updateMedicalRecordGenerationPanels();
      showToast(`本地规则已匹配：${matched[0].rule.disease}，请医师核对`);
      return;
    }
    saveMedicalRecordApiForm(true);
    const config = medicalRecordConfig();
    if (!config.endpoint || !config.chatModel) {
      openMedicalRecordApiSettings();
      throw new Error("请先展开“AI API 设置”，填写 API 地址和病历生成模型。");
    }
    const content = await medicalRecordChatCompletion();
    const parsed = medicalRecordParseJson(content);
    const initialDraft = String(parsed?.draft || parsed?.medical_record || parsed?.record || "").trim();
    const missingBefore = medicalRecordDraftMissingSections(initialDraft);
    parsed.draft = medicalRecordTemplateizeDraft(initialDraft, parsed);
    medicalRecordNormalizeResult(parsed);
    mr.quality.missing = [...new Set([...mr.quality.missing, ...missingBefore])];
    mr.completion = { attempted: false, templateized: true, missingBefore, missingAfter: medicalRecordDraftMissingSections(parsed.draft) };
    mr.generatedAt = new Date().toLocaleString("zh-CN", { hour12: false });
    mr.reviewed = false;
    updateMedicalRecordGenerationPanels();
    showToast("AI 病历草稿已生成，请医师逐项审核");
  } catch (error) {
    mr.error = error?.message || String(error);
    updateMedicalRecordGenerationPanels();
    showToast(mr.apiMode === "offline" ? "本地规则生成失败，请补充主诉或症状" : "AI 生成失败，请检查 API 设置");
  }
}

function medicalRecordQualitySystemPrompt() {
  return [
    "你是资深临床病历质控专家。",
    "逐项检查用户提供的完整病历，重点发现：前后矛盾、时间线错误、主诉与现病史不一致、诊断依据不足、检查结果与诊断不符、治疗与诊断冲突、过敏史或用药安全遗漏、必填项目缺失、术语和格式问题。",
    "只依据病历原文质控，不臆造未提供的临床事实；不确定时说明需要核对。",
    "只返回一个 JSON 对象，不要输出 Markdown 代码围栏。",
    'JSON 格式：{"quality_score":0,"issues":[{"severity":"高/中/低","location":"字段或段落","original":"原文摘录","problem":"问题说明","suggestion":"修改建议"}],"missing_items":["缺失项"],"corrected_draft":"修正后的完整病历文本"}',
  ].join("\n");
}

function medicalRecordQualityUserPrompt() {
  const mr = state.medicalRecord;
  return [
    `文书类型：${mr.type === "inpatient" ? "住院病历" : "门诊病历"}`,
    `待质控病历：\n${mr.qualityDraft.trim()}`,
    "请尽可能保留原文事实和医师表达，只修正明确问题。corrected_draft 必须包含完整可审阅病历。",
  ].join("\n\n");
}

function normalizeMedicalRecordQualityCheck(data) {
  const source = data && typeof data === "object" ? data : {};
  const issues = Array.isArray(source.issues) ? source.issues : [];
  const missing = source.missing_items || source.missingItems || source.missing || [];
  const score = Number(source.quality_score ?? source.qualityScore ?? source.score ?? 0);
  return {
    score: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0,
    issues: issues.map((item) => ({
      severity: String(item?.severity || item?.level || "提示").trim(),
      location: String(item?.location || item?.field || "全文").trim(),
      original: String(item?.original || item?.source || "").trim(),
      problem: String(item?.problem || item?.description || item?.message || "").trim(),
      suggestion: String(item?.suggestion || item?.recommendation || item?.fix || "").trim(),
    })).filter((item) => item.problem || item.suggestion),
    missing: Array.isArray(missing) ? missing.map((item) => String(item || "").trim()).filter(Boolean) : [],
    correctedDraft: String(source.corrected_draft || source.correctedDraft || source.draft || "").trim(),
    checkedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
  };
}

async function runMedicalRecordQualityCheck() {
  captureMedicalRecordForm();
  const mr = state.medicalRecord;
  if (!mr.qualityDraft.trim()) {
    showToast("请先导入或粘贴待质控病历");
    return;
  }
  try {
    saveMedicalRecordApiForm(true);
    const config = medicalRecordConfig();
    if (!config.endpoint || !config.chatModel) {
      openMedicalRecordApiSettings();
      throw new Error("请先配置 API 地址和病历生成模型。");
    }
    mr.qualityChecking = true;
    mr.error = "";
    renderMedicalRecordAI();
    const messages = [{ role: "system", content: medicalRecordQualitySystemPrompt() }, { role: "user", content: medicalRecordQualityUserPrompt() }];
    const content = await medicalRecordChatCompletion(messages, { json: true, temperature: 0.1 });
    mr.qualityCheck = normalizeMedicalRecordQualityCheck(medicalRecordParseJson(content));
    mr.qualityChecking = false;
    renderMedicalRecordAI();
    showToast("AI 病历质控已完成，请逐项核对");
  } catch (error) {
    mr.qualityChecking = false;
    mr.error = error?.message || String(error);
    renderMedicalRecordAI();
    showToast("AI 质控失败，请检查 API 设置");
  }
}

function copyMedicalRecordCorrectedDraft() {
  const value = state.medicalRecord.qualityCheck?.correctedDraft || "";
  if (value) copyText(value, "质控修正稿已复制");
}

function applyMedicalRecordCorrectedDraft() {
  const value = state.medicalRecord.qualityCheck?.correctedDraft || "";
  if (!value) return;
  state.medicalRecord.draft = value;
  state.medicalRecord.generatedAt = `质控修正稿 · ${state.medicalRecord.qualityCheck.checkedAt || ""}`;
  state.medicalRecord.reviewed = false;
  updateMedicalRecordAiPanels();
  showToast("修正稿已应用到病历草稿");
}

function sendMedicalRecordDraftToQuality() {
  if (!state.medicalRecord.draft) return;
  captureMedicalRecordForm();
  state.medicalRecord.qualityDraft = state.medicalRecord.draft;
  state.medicalRecord.qualityCheck = null;
  state.medicalRecord.inputMode = "quality";
  renderMedicalRecordAI();
  showToast("病历草稿已放入质控入口");
}

async function testMedicalRecordApi() {
  saveMedicalRecordApiForm(true);
  const mode = state.medicalRecord.apiMode;
  const config = medicalRecordConfig(mode);
  if (!config.endpoint) { showToast("请先填写 API 地址"); return; }
  try {
    const url = medicalRecordApiUrl(config.endpoint, "/models");
    let response = await fetch(url, { headers: medicalRecordApiHeaders(false, mode) });
    if (!response.ok) {
      const chat = await fetch(medicalRecordApiUrl(config.endpoint, "/chat/completions"), {
        method: "POST",
        headers: medicalRecordApiHeaders(true, mode),
        body: JSON.stringify({ model: config.chatModel || "", messages: [{ role: "user", content: "只回复 OK" }], stream: false }),
      });
      if (!chat.ok) throw new Error(`连接失败：${chat.status}`);
    }
    showToast(`${medicalRecordApiModeMeta(mode).label}连接正常`);
  } catch (error) {
    showToast(`API 连接失败：${error?.message || error}`);
  }
}

async function transcribeMedicalRecordAudioFile(file) {
  if (!file) throw new Error("请先选择或录制音频。");
  const bridge = window.speedDiagnosisPhoneBridge;
  if (bridge && typeof bridge.transcribeAudio === "function") {
    const result = await bridge.transcribeAudio(file, { language: "zh-CN", endpoint: medicalRecordConfig().endpoint });
    return typeof result === "string" ? result : String(result?.text || result?.transcript || "");
  }
  const mode = state.medicalRecord.apiMode;
  const config = medicalRecordConfig(mode);
  if (!config.endpoint || !config.audioModel) throw new Error("请先配置 API 地址和语音转写模型，或接入手机蓝牙桥。");
  const form = new FormData();
  form.append("file", file, file.name || "recording.webm");
  form.append("model", config.audioModel);
  form.append("language", "zh");
  const response = await fetch(medicalRecordApiUrl(config.endpoint, "/audio/transcriptions"), {
    method: "POST",
    headers: medicalRecordApiHeaders(false, mode),
    body: form,
  });
  if (!response.ok) throw new Error(`语音转写失败：${response.status} ${(await response.text()).slice(0, 200)}`);
  const data = await response.json();
  const text = String(data.text || data.transcript || data.result || "").trim();
  if (!text) throw new Error("语音 API 未返回转写文本。");
  return text;
}

function appendMedicalRecordTranscript(text) {
  const value = String(text || "").trim();
  if (!value) return;
  state.medicalRecord.transcript = [state.medicalRecord.transcript.trim(), value].filter(Boolean).join("\n");
  const box = document.querySelector("#record-ai-transcript");
  if (box) box.value = state.medicalRecord.transcript;
}

async function transcribeSelectedMedicalRecordAudio() {
  const file = state.medicalRecord.audioFile;
  if (!file) { showToast("请先选择手机录音文件"); return; }
  showToast("正在通过 AI API 识别录音");
  try {
    const text = await transcribeMedicalRecordAudioFile(file);
    appendMedicalRecordTranscript(text);
    showToast("录音已转写，可继续校对或直接生成");
  } catch (error) {
    showToast(error?.message || String(error));
  }
}

async function startMedicalRecordRecording() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    showToast("当前浏览器不支持电脑录音，请改用导入手机录音");
    return;
  }
  try {
    saveMedicalRecordApiForm(true);
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    state.medicalRecord.recorder = recorder;
    state.medicalRecord.chunks = chunks;
    state.medicalRecord.recording = true;
    recorder.ondataavailable = (event) => { if (event.data?.size) chunks.push(event.data); };
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      state.medicalRecord.recording = false;
      state.medicalRecord.recorder = null;
      renderMedicalRecordAI();
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      const file = new File([blob], `门诊录音-${Date.now()}.webm`, { type: blob.type });
      try {
        showToast("录音结束，正在通过 AI API 转写");
        appendMedicalRecordTranscript(await transcribeMedicalRecordAudioFile(file));
        renderMedicalRecordAI();
        showToast("录音已转写");
      } catch (error) {
        showToast(error?.message || String(error));
      }
    };
    recorder.start();
    renderMedicalRecordAI();
    showToast("正在录音，完成后点“停止并转写”");
  } catch (error) {
    state.medicalRecord.recording = false;
    state.medicalRecord.recorder = null;
    renderMedicalRecordAI();
    showToast(`无法开始录音：${error?.message || error}`);
  }
}

function stopMedicalRecordRecording() {
  const recorder = state.medicalRecord.recorder;
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

function medicalRecordPhoneBridge() {
  return window.speedDiagnosisPhoneBridge || null;
}

function medicalRecordBridgeStatus() {
  const bridge = medicalRecordPhoneBridge();
  const mr = state.medicalRecord;
  if (!bridge) {
    return navigator.bluetooth
      ? "浏览器支持蓝牙；等待手机端提供桥接口"
      : "未检测到手机桥；可先使用局域网私有 API";
  }
  if (mr.bridgeConnected) return `手机桥已连接${mr.bridgeDevice ? `：${mr.bridgeDevice}` : ""}`;
  return "已检测到手机桥协议，等待连接";
}

function medicalRecordBridgeCapabilities(bridge, status = {}) {
  const declared = Array.isArray(status.capabilities) ? status.capabilities : [];
  if (declared.length) return declared.map((item) => String(item || "").trim()).filter(Boolean);
  const capabilities = [];
  if (typeof bridge?.connect === "function") capabilities.push("连接");
  if (typeof bridge?.transcribeAudio === "function") capabilities.push("离线转写");
  if (typeof bridge?.requestRecordText === "function") capabilities.push("文本回传");
  if (typeof bridge?.requestImage === "function" || typeof bridge?.receiveImage === "function") capabilities.push("图片回传");
  if (typeof bridge?.sendRecord === "function") capabilities.push("病历回传手机");
  return capabilities;
}

async function refreshMedicalRecordPhoneBridge(options = {}) {
  const mr = state.medicalRecord;
  const bridge = medicalRecordPhoneBridge();
  if (!bridge) {
    mr.bridgeConnected = false;
    mr.bridgeDevice = "";
    mr.bridgeCapabilities = [];
  } else {
    let status = {};
    if (typeof bridge.getStatus === "function") {
      try { status = (await bridge.getStatus()) || {}; } catch { status = {}; }
    }
    mr.bridgeConnected = Boolean(status.connected ?? status.online ?? false);
    mr.bridgeDevice = String(status.deviceName || status.device || status.name || "");
    mr.bridgeCapabilities = medicalRecordBridgeCapabilities(bridge, status);
    if (status.lastConnectedAt) mr.bridgeLastAt = new Date(status.lastConnectedAt).toLocaleString("zh-CN", { hour12: false });
  }
  mr.bridgeStatus = medicalRecordBridgeStatus();
  if (options.render !== false) renderMedicalRecordAI();
  return mr.bridgeStatus;
}

async function testMedicalRecordPhoneBridge() {
  const status = await refreshMedicalRecordPhoneBridge({ render: true });
  showToast(status);
}

async function connectMedicalRecordPhoneBridge() {
  const bridge = medicalRecordPhoneBridge();
  if (!bridge) {
    showToast("未检测到手机桥；请先在手机端实现 speedDiagnosisPhoneBridge 接口");
    return;
  }
  try {
    if (typeof bridge.connect === "function") await bridge.connect();
    state.medicalRecord.bridgeLastAt = new Date().toLocaleString("zh-CN", { hour12: false });
    await refreshMedicalRecordPhoneBridge({ render: true });
    showToast(state.medicalRecord.bridgeConnected ? "手机桥连接成功" : "手机桥已响应，连接状态待确认");
  } catch (error) {
    showToast(`手机桥连接失败：${error?.message || error}`);
  }
}

function handleMedicalRecordBridgePayload(payload) {
  if (!payload || typeof payload !== "object") return;
  const mr = state.medicalRecord;
  let changed = false;
  if (payload.audio instanceof Blob) {
    mr.audioFile = payload.audio;
    mr.audioName = payload.audio.name || "手机录音";
    changed = true;
  }
  const text = String(payload.text || payload.transcript || "").trim();
  if (text) {
    mr.transcript = [mr.transcript.trim(), text].filter(Boolean).join("\n");
    changed = true;
  }
  const examText = String(payload.examText || payload.exam_text || "").trim();
  if (examText) {
    appendMedicalRecordExamResults(examText);
    changed = true;
  }
  const recordText = String(payload.recordText || payload.record || payload.draft || "").trim();
  if (recordText && !text) {
    mr.draft = recordText;
    mr.generatedAt = "来自手机桥";
    changed = true;
  }
  const imageUrl = typeof payload.image === "string" ? payload.image : String(payload.image?.dataUrl || "");
  if (imageUrl) {
    mr.images.push({
      id: `record-image-bridge-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind: payload.imageKind === "exam" ? "exam" : "scene",
      name: String(payload.image?.name || payload.imageName || "手机桥图片"),
      dataUrl: imageUrl,
      text: "",
      status: "ready",
      error: "",
    });
    changed = true;
  }
  if (!changed) return;
  mr.bridgeLastAt = new Date().toLocaleString("zh-CN", { hour12: false });
  renderMedicalRecordAI();
  showToast("已接收手机桥内容");
}

function subscribeMedicalRecordPhoneBridge() {
  if (medicalRecordBridgeSubscribed) return;
  const bridge = medicalRecordPhoneBridge();
  if (!bridge || typeof bridge.subscribe !== "function") return;
  try {
    const unsubscribe = bridge.subscribe(handleMedicalRecordBridgePayload);
    if (typeof unsubscribe === "function") medicalRecordBridgeUnsubscribe = unsubscribe;
    medicalRecordBridgeSubscribed = true;
  } catch { /* bridge is optional */ }
}

async function syncMedicalRecordPhoneBridgeContent() {
  const bridge = medicalRecordPhoneBridge();
  if (!bridge) {
    showToast("未检测到手机桥");
    return;
  }
  try {
    captureMedicalRecordForm();
    let received = 0;
    if (typeof bridge.requestRecordText === "function") {
      const recordText = await bridge.requestRecordText();
      const text = typeof recordText === "string" ? recordText : String(recordText?.text || recordText?.record || recordText?.draft || "");
      if (text.trim()) { state.medicalRecord.draft = text.trim(); state.medicalRecord.generatedAt = "来自手机桥"; received += 1; }
    }
    if (typeof bridge.requestExamText === "function") {
      const exam = await bridge.requestExamText();
      const text = typeof exam === "string" ? exam : String(exam?.text || exam?.examText || "");
      if (text.trim()) { appendMedicalRecordExamResults(text.trim()); received += 1; }
    }
    await refreshMedicalRecordPhoneBridge({ render: false });
    renderMedicalRecordAI();
    showToast(received ? `已同步 ${received} 项手机内容` : "手机桥暂无新内容");
  } catch (error) {
    showToast(`同步手机内容失败：${error?.message || error}`);
  }
}

async function sendMedicalRecordToPhoneBridge() {
  captureMedicalRecordForm();
  const bridge = medicalRecordPhoneBridge();
  const draft = state.medicalRecord.draft;
  if (!bridge || typeof bridge.sendRecord !== "function") {
    showToast("手机桥未提供病历回传能力");
    return;
  }
  if (!draft) {
    showToast("当前没有可发送的病历草稿");
    return;
  }
  try {
    await bridge.sendRecord({ type: state.medicalRecord.type, text: draft, updatedAt: new Date().toISOString() });
    showToast("病历已发送到手机桥");
  } catch (error) {
    showToast(`发送失败：${error?.message || error}`);
  }
}

function resetMedicalRecordAi() {
  if (state.medicalRecord.recorder?.state === "recording") state.medicalRecord.recorder.stop();
  state.medicalRecord.patient = { name: "", sex: "", age: "", visitNo: "", department: "", physician: "", visitTime: "" };
  state.medicalRecord.manualMode = "free";
  state.medicalRecord.structured = {
    chief_complaint: "",
    present_illness: "",
    past_history: "",
    physical_exam: "",
    exams: "",
    diagnosis: "",
    treatment_plan: "",
  };
  state.medicalRecord.notes = "";
  state.medicalRecord.transcript = "";
  state.medicalRecord.images = [];
  state.medicalRecord.examResults = "";
  state.medicalRecord.templateName = "";
  state.medicalRecord.templateText = "";
  state.medicalRecord.templateInstruction = "";
  state.medicalRecord.qualityDraft = "";
  state.medicalRecord.qualityCheck = null;
  state.medicalRecord.qualityChecking = false;
  state.medicalRecord.draft = "";
  state.medicalRecord.reviewed = false;
  state.medicalRecord.extracted = null;
  state.medicalRecord.quality = null;
  state.medicalRecord.localRule = null;
  state.medicalRecord.generatedAt = "";
  state.medicalRecord.audioFile = null;
  state.medicalRecord.audioName = "";
  state.medicalRecord.error = "";
  renderMedicalRecordAI();
  showToast("已清空当前病历草稿");
}

function copyMedicalRecordDraft() {
  captureMedicalRecordForm();
  if (!state.medicalRecord.draft) return;
  copyText(state.medicalRecord.draft, "病历草稿已复制");
}

function downloadMedicalRecordDraft() {
  captureMedicalRecordForm();
  const draft = state.medicalRecord.draft;
  if (!draft) return;
  const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${state.medicalRecord.type === "inpatient" ? "住院病历" : "门诊病历"}-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function printMedicalRecordDraft() {
  captureMedicalRecordForm();
  const draft = state.medicalRecord.draft;
  const box = document.getElementById("doc-preview");
  if (!draft || !box) return;
  box.querySelector(".doc-title").textContent = state.medicalRecord.type === "inpatient" ? "住院病历草稿" : "门诊病历草稿";
  box.querySelector(".doc-content").innerHTML = docPrintTextHtml(draft);
  box.style.setProperty("--pv-zoom", "1.35");
  box.hidden = false;
  document.body.classList.add("doc-preview-open");
  bindDocPrintPreview();
  const stage = box.querySelector(".doc-preview-stage");
  if (stage) stage.scrollTop = 0;
}

async function medicalRecordReadTextFile(file) {
  if (!file) return "";
  const raw = await file.text();
  if (!/\.json$/i.test(file.name)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return String(parsed.record || parsed.medical_record || parsed.draft || parsed.text || parsed.content || parsed.transcript || raw);
  } catch {
    return raw;
  }
}

function bindMedicalRecordResultActions() {
  const draftEditor = document.querySelector("[data-record-draft-editor]");
  draftEditor?.addEventListener("input", (event) => {
    state.medicalRecord.draft = event.currentTarget.value;
    resizeMedicalRecordDraftEditor(event.currentTarget);
  });
  if (draftEditor) requestAnimationFrame(() => resizeMedicalRecordDraftEditor(draftEditor));
  document.querySelector("[data-record-action='toggle-reviewed']")?.addEventListener("click", toggleMedicalRecordReviewed);
  document.querySelector("[data-record-action='quality-draft']")?.addEventListener("click", sendMedicalRecordDraftToQuality);
  document.querySelector("[data-record-action='copy-draft']")?.addEventListener("click", copyMedicalRecordDraft);
  document.querySelector("[data-record-action='print-draft']")?.addEventListener("click", printMedicalRecordDraft);
  document.querySelector("[data-record-action='download-draft']")?.addEventListener("click", downloadMedicalRecordDraft);
  document.querySelector("[data-record-action='send-phone']")?.addEventListener("click", sendMedicalRecordToPhoneBridge);
  document.querySelector("[data-record-action='copy-corrected']")?.addEventListener("click", copyMedicalRecordCorrectedDraft);
  document.querySelector("[data-record-action='apply-corrected']")?.addEventListener("click", applyMedicalRecordCorrectedDraft);
}

function bindMedicalRecordAI() {
  const rerender = (change) => {
    captureMedicalRecordForm();
    change();
    renderMedicalRecordAI();
  };
  document.querySelectorAll("[data-record-type]").forEach((button) => button.addEventListener("click", () => rerender(() => { state.medicalRecord.type = button.dataset.recordType; })));
  document.querySelectorAll("[data-record-api-mode]").forEach((button) => button.addEventListener("click", () => {
    saveMedicalRecordApiForm(true);
    rerender(() => { state.medicalRecord.apiMode = button.dataset.recordApiMode; });
  }));
  document.querySelectorAll("[data-record-input-mode]").forEach((button) => button.addEventListener("click", () => rerender(() => { state.medicalRecord.inputMode = button.dataset.recordInputMode; })));
  document.querySelectorAll("[data-record-manual-mode]").forEach((button) => button.addEventListener("click", () => rerender(() => { state.medicalRecord.manualMode = button.dataset.recordManualMode; })));
  document.querySelectorAll("[data-record-patient]").forEach((input) => input.addEventListener("input", () => { state.medicalRecord.patient[input.dataset.recordPatient] = input.value; }));
  document.querySelectorAll("[data-record-structured]").forEach((input) => input.addEventListener("input", () => { state.medicalRecord.structured[input.dataset.recordStructured] = input.value; }));
  document.querySelector("[data-record-notes]")?.addEventListener("input", (event) => { state.medicalRecord.notes = event.currentTarget.value; });
  document.querySelector("[data-record-transcript]")?.addEventListener("input", (event) => { state.medicalRecord.transcript = event.currentTarget.value; });
  document.querySelector("[data-record-exam-results]")?.addEventListener("input", (event) => { state.medicalRecord.examResults = event.currentTarget.value; });
  document.querySelector("[data-record-template-text]")?.addEventListener("input", (event) => { state.medicalRecord.templateText = event.currentTarget.value; });
  document.querySelector("[data-record-template-instruction]")?.addEventListener("input", (event) => { state.medicalRecord.templateInstruction = event.currentTarget.value; });
  document.querySelector("[data-record-quality-draft]")?.addEventListener("input", (event) => { state.medicalRecord.qualityDraft = event.currentTarget.value; });
  document.querySelector("[data-record-action='sample-manual']")?.addEventListener("click", () => {
    state.medicalRecord.notes = MEDICAL_RECORD_MANUAL_SAMPLE;
    renderMedicalRecordAI();
  });
  document.querySelector("[data-record-action='sample-structured']")?.addEventListener("click", () => {
    state.medicalRecord.patient = { name: "李明", sex: "男", age: "56岁", visitNo: "MZ20261001001", department: "心内科", physician: "张医生", visitTime: state.medicalRecord.patient.visitTime || new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) };
    state.medicalRecord.structured = {
      chief_complaint: "反复胸闷3天。",
      present_illness: "3天前活动后出现胸骨后压榨样疼痛，每次约5分钟，休息后缓解，伴出汗，无放射痛。",
      past_history: "高血压5年，最高160/95mmHg，服药不规律。否认药物过敏史。",
      physical_exam: "T 36.7℃，P 92次/分，R 18次/分，BP 150/92mmHg。心肺听诊未闻及明显异常。",
      exams: "院外心电图提示ST段压低。",
      diagnosis: "冠状动脉粥样硬化性心脏病待排；高血压病。",
      treatment_plan: "完善心肌损伤标志物、动态心电图及冠状动脉相关检查；监测血压；胸痛持续立即急诊。",
    };
    renderMedicalRecordAI();
  });
  document.querySelector("[data-record-action='sample-voice']")?.addEventListener("click", () => {
    state.medicalRecord.transcript = MEDICAL_RECORD_VOICE_SAMPLE;
    renderMedicalRecordAI();
  });
  document.querySelector("[data-record-action='sample-exam']")?.addEventListener("click", () => {
    state.medicalRecord.examResults = MEDICAL_RECORD_EXAM_SAMPLE;
    renderMedicalRecordAI();
  });
  document.querySelector("[data-record-action='save-api']")?.addEventListener("click", () => saveMedicalRecordApiForm(false));
  document.querySelector("[data-record-action='test-api']")?.addEventListener("click", testMedicalRecordApi);
  document.querySelector("#record-ai-provider")?.addEventListener("change", (event) => {
    const provider = MEDICAL_RECORD_AI_PROVIDERS[event.currentTarget.value];
    if (!provider) return;
    if (provider.endpoint) document.querySelector("#record-ai-endpoint").value = provider.endpoint;
    document.querySelector("#record-ai-chat-model").value = provider.chatModel || "";
    document.querySelector("#record-ai-audio-model").value = provider.audioModel || "";
    document.querySelector("#record-ai-vision-model").value = provider.visionModel || "";
    saveMedicalRecordApiForm(true);
    showToast(`已载入${provider.label}配置，可直接修改`);
  });
  document.querySelector("[data-record-action='test-bridge']")?.addEventListener("click", testMedicalRecordPhoneBridge);
  document.querySelectorAll("[data-record-action='open-api']").forEach((button) => button.addEventListener("click", openMedicalRecordApiSettings));
  document.querySelector("[data-record-action='connect-bridge']")?.addEventListener("click", connectMedicalRecordPhoneBridge);
  document.querySelector("[data-record-action='sync-bridge']")?.addEventListener("click", syncMedicalRecordPhoneBridgeContent);
  document.querySelector("[data-record-action='generate']")?.addEventListener("click", runMedicalRecordGeneration);
  document.querySelector("[data-record-action='reset']")?.addEventListener("click", resetMedicalRecordAi);
  document.querySelector("[data-record-action='quality-check']")?.addEventListener("click", runMedicalRecordQualityCheck);
  document.querySelector("[data-record-action='recognize-scene']")?.addEventListener("click", () => recognizeMedicalRecordImages("scene"));
  document.querySelector("[data-record-action='recognize-exam']")?.addEventListener("click", () => recognizeMedicalRecordImages("exam"));
  document.querySelector("[data-record-action='recognize-template']")?.addEventListener("click", () => recognizeMedicalRecordImages("template"));
  document.querySelector("[data-record-action='recognize-quality']")?.addEventListener("click", () => recognizeMedicalRecordImages("quality"));
  document.querySelector("[data-record-action='record-start']")?.addEventListener("click", startMedicalRecordRecording);
  document.querySelector("[data-record-action='record-stop']")?.addEventListener("click", stopMedicalRecordRecording);
  document.querySelector("[data-record-action='transcribe-audio']")?.addEventListener("click", transcribeSelectedMedicalRecordAudio);
  document.querySelector("#record-ai-audio-file")?.addEventListener("change", (event) => {
    const file = event.currentTarget.files?.[0] || null;
    state.medicalRecord.audioFile = file;
    state.medicalRecord.audioName = file?.name || "";
    const name = document.querySelector("#record-ai-audio-name");
    if (name) name.textContent = file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB` : "支持 m4a、mp3、wav、webm 等";
  });
  document.querySelector("#record-ai-transcript-file")?.addEventListener("change", async (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      let text = raw;
      if (/\.json$/i.test(file.name)) {
        const parsed = JSON.parse(raw);
        text = parsed.transcript || parsed.text || parsed.content || raw;
      }
      appendMedicalRecordTranscript(text);
      showToast("转写文本已导入");
    } catch (error) {
      showToast(`转写文本读取失败：${error?.message || error}`);
    }
  });
  document.querySelectorAll("[data-record-image-input]").forEach((input) => input.addEventListener("change", (event) => {
    const kind = event.currentTarget.dataset.recordImageInput || "scene";
    void addMedicalRecordImages(event.currentTarget.files, kind);
    event.currentTarget.value = "";
  }));
  document.querySelector("#record-ai-template-image")?.addEventListener("change", (event) => {
    void addMedicalRecordImages(event.currentTarget.files, "template");
    event.currentTarget.value = "";
  });
  document.querySelector("#record-ai-quality-image")?.addEventListener("change", (event) => {
    void addMedicalRecordImages(event.currentTarget.files, "quality");
    event.currentTarget.value = "";
  });
  document.querySelector("#record-ai-template-file")?.addEventListener("change", async (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      captureMedicalRecordForm();
      const text = await medicalRecordReadTextFile(file);
      state.medicalRecord.templateName = file.name;
      state.medicalRecord.templateText = String(text || "").trim();
      renderMedicalRecordAI();
      showToast("病历模板已导入，原文件未被修改");
    } catch (error) {
      showToast(`模板读取失败：${error?.message || error}`);
    }
  });
  document.querySelector("#record-ai-quality-file")?.addEventListener("change", async (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      captureMedicalRecordForm();
      const text = await medicalRecordReadTextFile(file);
      state.medicalRecord.qualityDraft = String(text || "").trim();
      state.medicalRecord.qualityCheck = null;
      renderMedicalRecordAI();
      showToast("待质控病历已导入");
    } catch (error) {
      showToast(`病历读取失败：${error?.message || error}`);
    }
  });
  document.querySelectorAll("[data-record-image-remove]").forEach((button) => button.addEventListener("click", () => removeMedicalRecordImage(button.dataset.recordImageRemove)));
  document.querySelector("#content")?.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      runMedicalRecordGeneration();
    }
  });
  subscribeMedicalRecordPhoneBridge();
  refreshMedicalRecordPhoneBridge({ render: false });
  bindMedicalRecordResultActions();
}

// ══ 医学计算：临床工具整合版 v3.30 计算器（78 项）════════════════════════════
// 数据取 data/calculators_v330.json（icon / name / func / fields）。
// 界面：左侧菜单（搜索 + ⭐置顶）+ 右侧输入区 / 结果区，
// 配色与布局对齐 v3.30 计算器：标题 #8e44ad，输入区 #f8f9fa，
// 结果 result #27ae60 / warn #e74c3c / info #2980b9。
const CALC_PIN_KEY = "speed-diagnosis-calc-pinned";
const CALC_UNIT_INNER = /次\/分|次\/日|\/次$|滴\/ml/i;

function calcRecords() {
  const source = DATA.content_calculators_v330;
  const items = (source && source.items) || [];
  if (items.length) return items;
  const legacy = DATA.calculators || {};
  return [...(legacy.SCORE_CALCULATORS || []), ...(legacy.OTHER_CALCULATORS || [])].map((entry) => ({
    icon: "🧮",
    name: entry.name,
    func: entry.name,
    fields: (entry.inputs || []).map((input) => ({ label: input.label || input.key || "", key: input.key || input.label || "" })),
  }));
}

// 少数条目的选项在原文里用「/」表示并列（如 0无/2心衰/缺血性心脏病），单独写死
const CALC_FIELD_OVERRIDES = {
  "calc_rockall|comorbidity": [{ value: 0, label: "0无" }, { value: 2, label: "2心衰或缺血性心脏病" }, { value: 3, label: "3肾衰/肝衰/癌转移" }],
  "calc_rockall|stigmata": [{ value: 0, label: "0无" }, { value: 2, label: "2血凝块/血管裸露/活动性出血" }],
  "calc_nyha|i1": [{ value: 1, label: "是" }, { value: 0, label: "否" }],
  "calc_nyha|i2": [{ value: 1, label: "是" }, { value: 0, label: "否" }],
  "calc_nyha|i3": [{ value: 1, label: "是" }, { value: 0, label: "否" }],
  "calc_nyha|i4": [{ value: 1, label: "是" }, { value: 0, label: "否" }],
  "calc_audit|i9": [{ value: 0, label: "0 无" }, { value: 2, label: "2 有，但非最近一年" }, { value: 4, label: "4 最近一年有" }],
  "calc_audit|i10": [{ value: 0, label: "0 无" }, { value: 2, label: "2 有，但非最近一年" }, { value: 4, label: "4 最近一年有" }],
};

const CALC_FIELD_ADD = {
  "calc_osm": [{ label: "血钠(mmol/L)", key: "na", type: "number" }],
  "calc_cacorr": [{ label: "白蛋白(g/L)", key: "alb", type: "number" }],
  "calc_ideal_weight": [{ label: "身高(cm)", key: "height", type: "number" }],
  "calc_abw": [{ label: "身高(cm)", key: "height", type: "number" }, { label: "性别(男/女)", key: "gender" }],
};

function calcOptionValue(text, index) {
  const inner = String(text).trim();
  const num = /^(\d+(?:\.\d+)?)/.exec(inner);
  if (num) return Number(num[1]);
  const letter = /^([A-Za-z])\s*[\u4e00-\u9fa5]/.exec(inner);
  if (letter) return letter[1].toUpperCase();
  return index + 1;
}

function calcSelectOptions(inner) {
  const parts = inner.split(/[/／]/).map((part) => part.trim()).filter(Boolean);
  const seen = new Set();
  const options = [];
  parts.forEach((part, index) => {
    const value = calcOptionValue(part, index);
    const key = String(value);
    if (seen.has(key)) return;
    seen.add(key);
    options.push({ value, label: part });
  });
  return options.length >= 2 ? options : null;
}

function calcInputMeta(label) {
  const hit = /\(([^()]*)\)\s*$/.exec(String(label));
  const inner = hit ? hit[1].replace(/[，,](可选|默认[^，,]*)$/, "").trim() : "";
  if (/是\/否/.test(inner)) return { type: "select", options: [{ value: 1, label: "是" }, { value: 0, label: "否" }] };
  const range = /^(\d+)\s*-\s*(\d+)(?:分)?$/.exec(inner);
  if (range) {
    const from = Number(range[1]);
    const to = Number(range[2]);
    const options = [];
    for (let step = from; step <= to; step += 1) options.push({ value: step, label: String(step) });
    return { type: "select", options };
  }
  if (inner && /[/／]/.test(inner)) {
    if (/^[\d.]+(\/[\d.]+)+$/.test(inner)) return { type: "select", options: calcSelectOptions(inner) };
    if (/^如/.test(inner)) return { type: "number" };
    if (CALC_UNIT_INNER.test(inner)) return { type: "number" };
    const spellable = /[\u4e00-\u9fa5]/.test(inner) || /[×÷≥≤<>]/.test(inner) || /^\d+(?:\.\d+)?\s*[^\d\s/]/.test(inner);
    if (spellable) {
      const options = calcSelectOptions(inner);
      if (options) return { type: "select", options };
    }
    return { type: "number" };
  }
  if (/YYYY-MM-DD/i.test(label)) return { type: "date" };
  if (/项目名称|检验值|单位|名称或缩写/.test(label)) return { type: "text" };
  return { type: "number" };
}

function calcFieldSpecs(item) {
  const added = CALC_FIELD_ADD[item.func] || [];
  return [...added, ...(item.fields || [])].map((field, index) => {
    const spec = Array.isArray(field)
      ? { label: String(field[0] ?? ""), key: String(field[1] ?? `f${index}`) }
      : { label: String(field.label ?? ""), key: String(field.key ?? `f${index}`) };
    if (field && !Array.isArray(field) && field.type) return { ...spec, type: field.type };
    const override = CALC_FIELD_OVERRIDES[`${item.func}|${spec.key}`];
    const meta = override ? { type: "select", options: override } : calcInputMeta(spec.label);
    return { ...spec, ...meta };
  });
}

function calcPinned() {
  const stored = readStorage(CALC_PIN_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

function saveCalcPinned(list) {
  try { localStorage.setItem(CALC_PIN_KEY, JSON.stringify(list)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
}

function toggleCalcPin(func) {
  const list = calcPinned();
  const next = list.includes(func) ? list.filter((item) => item !== func) : [...list, func];
  saveCalcPinned(next);
  return next.includes(func);
}

function calcValues(func) {
  if (!state.calcValues) state.calcValues = {};
  if (!state.calcValues[func]) state.calcValues[func] = {};
  return state.calcValues[func];
}

function calcHelpers(func) {
  const values = calcValues(func);
  const num = (key) => {
    const raw = values[key];
    const value = raw && typeof raw === "object" ? Number(raw.value) : Number(raw);
    return Number.isFinite(value) ? value : 0;
  };
  const str = (key) => {
    const raw = values[key];
    return raw && typeof raw === "object" ? String(raw.label) : String(raw ?? "");
  };
  const bool = (key) => {
    const raw = values[key];
    if (raw && typeof raw === "object") return Number(raw.value) === 1 || raw.label === "是";
    return ["1", "是", "有"].includes(String(raw ?? "").trim());
  };
  const has = (key) => String(values[key] ?? "").trim() !== "";
  const keys = (...list) => list.reduce((sum, key) => sum + num(key), 0);
  return { values, num, str, bool, has, keys, raw: (key) => values[key] };
}

function calcFieldHtml(spec, func) {
  const values = calcValues(func);
  const id = `calc-${func}-${spec.key}`;
  const current = values[spec.key];
  let control = "";
  if (spec.type === "select") {
    const selected = current && typeof current === "object" ? current.value : undefined;
    control = `<select class="field-input calc-select" id="${esc(id)}" data-calc-key="${esc(spec.key)}"><option value="" ${selected === undefined ? "selected" : ""}>请选择</option>${spec.options.map((option) => `<option value="${esc(option.value)}" ${selected !== undefined && String(selected) === String(option.value) ? "selected" : ""}>${esc(option.label)}</option>`).join("")}</select>`;
  } else {
    const value = current && typeof current === "object" ? "" : String(current ?? "");
    const type = spec.type === "date" ? "date" : spec.type === "text" ? "text" : "number";
    control = `<input class="field-input" id="${esc(id)}" type="${type}" step="any" value="${esc(value)}" data-calc-key="${esc(spec.key)}" data-calc-type="${spec.type}">`;
  }
  return `<div class="calc-field"><label for="${esc(id)}">${esc(spec.label)}</label>${control}</div>`;
}

function calcPaneHtml(item, pinned) {
  const specs = calcFieldSpecs(item);
  const isPinned = pinned.includes(item.func);
  return `<div class="calc-pane" data-calc-pane="${esc(item.func)}">
    <div class="calc-pane-head">
      <div class="calc-title">${esc(`${item.icon || "🧮"} ${item.name}`)}</div>
      <div class="calc-head-actions"><button class="quiet-btn calc-pin-btn ${isPinned ? "pinned" : ""}" data-calc-pin="${esc(item.func)}">${isPinned ? "★ 已置顶" : "☆ 置顶"}</button></div>
    </div>
    <div class="calc-input-frame">${specs.length ? `<div class="calc-form">${specs.map((spec) => calcFieldHtml(spec, item.func)).join("")}</div>` : '<div class="calc-empty-hint">本计算器无需输入参数</div>'}</div>
    <div class="calc-actions"><button class="primary-btn" data-calc-run="${esc(item.func)}">🔢 开始计算</button><button class="quiet-btn" data-calc-copy="${esc(item.func)}">复制结果</button><button class="quiet-btn" data-calc-reset="${esc(item.func)}">清空</button></div>
    <div class="calc-result-frame" id="calc-result"><div class="calc-result-label">结果</div><div class="calc-result-value calc330-result">👈 填写参数后点击「开始计算」</div></div>
  </div>`;
}

function calcPlaceholderHtml() {
  return `<div class="calc-pane calc-pane-empty"><div class="calc-placeholder">👈 请从左侧选择计算器</div></div>`;
}

function renderCalculatorPane() {
  const pane = document.querySelector("#content .calc-main");
  if (!pane) return;
  const records = calcRecords();
  const pinned = calcPinned();
  const item = records[state.calcIndex];
  pane.innerHTML = item ? calcPaneHtml(item, pinned) : calcPlaceholderHtml();
  pane.querySelectorAll("#content .calc-menu-item").forEach(() => {});
  document.querySelectorAll("#content .calc-menu-item").forEach((button) => button.classList.toggle("active", Number(button.dataset.calcIndex) === state.calcIndex));
  bindCalcPane(pane, item);
}

function bindCalcPane(pane, item) {
  if (!item) return;
  const values = calcValues(item.func);
  pane.querySelectorAll("[data-calc-key]").forEach((control) => {
    const key = control.dataset.calcKey;
    const spec = calcFieldSpecs(item).find((entry) => entry.key === key);
    const handler = () => {
      if (spec && spec.type === "select") {
        const option = spec.options.find((entry) => String(entry.value) === String(control.value));
        values[key] = option ? { value: option.value, label: option.label } : undefined;
      } else {
        values[key] = control.value;
      }
    };
    control.addEventListener("input", handler);
    control.addEventListener("change", handler);
  });
  pane.querySelector("[data-calc-run]")?.addEventListener("click", () => runCalculator(item));
  pane.querySelector("[data-calc-copy]")?.addEventListener("click", () => {
    const box = pane.querySelector("#calc-result");
    if (box) copyText(box.innerText, "计算结果已复制");
  });
  pane.querySelector("[data-calc-reset]")?.addEventListener("click", () => {
    state.calcValues[item.func] = {};
    renderCalculatorPane();
  });
  pane.querySelector("[data-calc-pin]")?.addEventListener("click", (event) => {
    const on = toggleCalcPin(item.func);
    event.currentTarget.textContent = on ? "★ 已置顶" : "☆ 置顶";
    event.currentTarget.classList.toggle("pinned", on);
    renderCalcMenu();
  });
}

function renderCalcMenu() {
  const menu = document.querySelector("#content .calc-menu");
  if (!menu) return;
  const records = calcRecords();
  const query = state.calcQuery || "";
  const pinned = calcPinned();
  const match = (item) => !query || String(item.name).toLowerCase().includes(query.toLowerCase());
  const rowsHtml = (item) => `<button class="calc-menu-item ${records.indexOf(item) === state.calcIndex ? "active" : ""}" data-calc-index="${records.indexOf(item)}" title="${esc(item.name)}">${esc(`${item.icon || "🧮"} ${item.name}`)}</button>`;
  const pinnedItems = records.filter((item) => pinned.includes(item.func));
  const filtered = records.filter(match);
  menu.innerHTML = `<div class="calc-menu-head">🧮 计算器功能</div>
    <label class="list-search calc-search"><span>⌕</span><input class="field-input" id="calc-search" value="${esc(query)}" placeholder="搜索计算器名称"></label>
    <div class="calc-menu-scroll">
      ${pinnedItems.length ? `<div class="calc-menu-group">⭐ 置顶</div>${pinnedItems.map(rowsHtml).join("")}` : ""}
      <div class="calc-menu-group">全部计算器 · ${filtered.length}</div>
      ${filtered.length ? filtered.map(rowsHtml).join("") : '<div class="empty-list">没有匹配条目</div>'}
    </div>`;
  menu.querySelectorAll("[data-calc-index]").forEach((button) => button.addEventListener("click", () => {
    state.calcIndex = Number(button.dataset.calcIndex);
    menu.querySelectorAll(".calc-menu-item").forEach((item) => item.classList.toggle("active", item === button));
    renderCalculatorPane();
  }));
  const search = menu.querySelector("#calc-search");
  let calcComposing = false;
  const applyCalcQuery = () => {
    state.calcQuery = search.value;
    const caret = search.selectionStart;
    renderCalcMenu();
    const next = document.querySelector("#calc-search");
    if (next) { next.focus(); next.setSelectionRange(caret, caret); }
  };
  search?.addEventListener("compositionstart", () => { calcComposing = true; });
  search?.addEventListener("compositionend", () => { calcComposing = false; state.calcQuery = search.value; applyCalcQuery(); });
  search?.addEventListener("input", (event) => {
    state.calcQuery = search.value;
    // 中文输入法组词期间不重绘：输入框被替换会把正在打的字吞掉
    if (event.isComposing || calcComposing) return;
    applyCalcQuery();
  });
  search?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const first = document.querySelector("#content .calc-menu-item");
    if (first) first.click();
  });
}

function renderCalculators() {
  const records = calcRecords();
  const pinned = calcPinned();
  if (!Number.isInteger(state.calcIndex) || state.calcIndex < 0 || state.calcIndex >= records.length) {
    const pinnedIndex = records.findIndex((item) => pinned.includes(item.func));
    state.calcIndex = pinnedIndex >= 0 ? pinnedIndex : 0;
  }
  document.querySelector("#content").innerHTML = `${pageHead("医学计算", "内容取自临床工具整合版 v3.30 计算器 · 共 " + records.length + " 项", '<button class="outline-btn" data-action="copy-detail">复制当前</button>')}
    <div class="calc-layout calc330"><div class="panel calc-menu"></div><div class="panel calc-main"></div></div>`;
  renderCalcMenu();
  renderCalculatorPane();
  const current = records[state.calcIndex];
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => {
    const box = document.querySelector("#content #calc-result");
    if (current && box) copyText(`${current.name}\n\n${box.innerText}`, "当前内容已复制");
  });
}

function calcResultHtml(result) {
  if (!result) return `<div class="calc-result-label">结果</div><div class="calc-result-value calc330-warn">计算错误</div>`;
  if (result.error) return `<div class="calc-result-label">结果</div><div class="calc-result-value calc330-warn">计算错误</div><div class="calc-result-note calc330-warn">请检查输入：${esc(result.error)}</div>`;
  const parts = [`<div class="calc-result-label">结果</div>`, `<div class="calc-result-value calc330-result">${esc(result.value || "")}</div>`];
  if (result.warn) parts.push(`<div class="calc-result-note calc330-warn">${esc(result.warn)}</div>`);
  if (result.note) parts.push(`<div class="calc-result-note calc330-info">${esc(result.note)}</div>`);
  return parts.join("");
}

function runCalculator(item) {
  const box = document.querySelector("#content #calc-result");
  if (!box) return;
  const helpers = calcHelpers(item.func);
  const formula = CALC_FORMULAS[item.func];
  let result;
  try {
    result = formula ? formula(helpers) : { error: "该计算器未实现" };
  } catch (error) {
    result = { error: String(error && error.message ? error.message : error) };
  }
  box.innerHTML = calcResultHtml(result);
}
// ══ 计算实现：78 项公式（对齐临床工具整合版 v3.30 计算结果文案）══════════════
const CALC_NUM = (value, digits = 1) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const fixed = n.toFixed(digits);
  return fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
};
const CALC_RAW = (value) => {
  const n = parseFloat(String(value ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const CALC_GIRL = (h) => /女/.test(h.str("gender"));
const CALC_BMI_OF = (weight, height) => (weight > 0 && height > 0 ? weight / (height / 100) ** 2 : 0);

const CALC_FORMULAS = {
  calc_bmi(h) {
    const weight = h.num("weight");
    const height = h.num("height");
    if (!(weight > 0) || !(height > 0)) return { error: "体重和身高必须>0" };
    const bmi = CALC_BMI_OF(weight, height);
    const grade = bmi < 18.5 ? "偏瘦" : bmi < 24 ? "正常" : bmi < 28 ? "超重" : "肥胖";
    return {
      value: `BMI = ${CALC_NUM(bmi, 1)} kg/m²\n体重分类：${grade}`,
      note: "参考标准：\n  偏瘦：<18.5\n  正常：18.5-23.9\n  超重：24.0-27.9\n  肥胖：≥28.0",
    };
  },
  calc_prostate_volume(h) {
  const l = h.num("l");
  const w = h.num("w");
  const hh = h.num("h");
  if (!(l > 0) || !(w > 0) || !(hh > 0)) return { error: "长径、宽径、厚径都必须>0 cm" };
  const pv = 0.52 * l * w * hh;
  const grade = pv < 20 ? "偏小" : pv <= 30 ? "正常范围" : pv <= 40 ? "轻度增大" : "明显增大";
  return {
    value: `前列腺体积 PV = ${CALC_NUM(pv, 1)} mL
体积分级：${grade}`,
    note: `公式（椭球体）：PV = 0.52 × 长径 × 宽径 × 厚径（cm）
  0.52 = π/6
参考：
  正常成人：15-25 mL（多数学者取 ≤30 mL）
  30-40 mL：轻度增大
  >40 mL：明显增大，可考虑外科干预
补充：PSA 密度 = 血清 PSA（ng/mL）÷ 前列腺体积（mL）
  PSA 密度 >0.15 提示前列腺癌风险升高
注：经直肠超声测量最准确，CT/MRI 亦可`,
  };
},
calc_bsa(h) {
    const weight = h.num("weight");
    const height = h.num("height");
    if (!(weight > 0) || !(height > 0)) return { error: "体重和身高必须>0" };
    const bsa = Math.sqrt((height * weight) / 3600);
    return {
      value: `体表面积 BSA = ${CALC_NUM(bsa, 2)} m²\n常用参考：1.6-1.9 m²`,
      note: "公式（Mosteller）：BSA = √(身高cm × 体重kg / 3600)\n用途：药物剂量计算、化疗方案、心指数等",
    };
  },
  calc_map(h) {
    const sbp = h.num("sbp");
    const dbp = h.num("dbp");
    if (!(sbp > 0) || !(dbp > 0)) return { error: "收缩压和舒张压必须>0" };
    const map = dbp + (sbp - dbp) / 3;
    const self = map < 65;
    return {
      value: `平均动脉压 MAP = ${CALC_NUM(map, 1)} mmHg`,
      warn: self ? "MAP < 65 mmHg：器官灌注不足，需紧急处理" : "",
      note: "公式：MAP = 舒张压 + (收缩压 - 舒张压) / 3\n参考：正常 70-105 mmHg\n  器官灌注最低要求 ≥65 mmHg",
    };
  },
  calc_creatinine_clearance(h) {
    const age = h.num("age");
    const weight = h.num("weight");
    const scr = h.num("scr");
    if (!(scr > 0)) return { error: "血肌酐必须>0 μmol/L" };
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    if (!(age > 0)) return { error: "年龄应在 0-140 岁之间" };
    const mgdl = scr / 88.4;
    let crcl = ((140 - age) * weight) / (72 * mgdl);
    if (CALC_GIRL(h)) crcl *= 0.85;
    const grade = crcl >= 90 ? "正常或轻度下降" : crcl >= 60 ? "轻度下降" : crcl >= 30 ? "中度下降" : crcl >= 15 ? "重度下降" : "肾衰竭";
    return {
      value: `肌酐清除率 CrCl = ${CALC_NUM(crcl, 1)} mL/min\n肾功能分级：${grade}`,
      warn: crcl < 30 ? "CrCl < 30 mL/min，用药需按肾功能调整剂量" : "",
      note: "公式（Cockcroft-Gault）：\n  CrCl = (140 - 年龄) × 体重 / (72 × 血肌酐mg/dL)  女性 ×0.85\n注意：\n  1. 适用于肌肉量正常的成人\n  2. 肥胖者用理想体重或调整体重\n  3. 孕妇、截肢者不适用\n  4. 药物剂量调整需参考此值",
    };
  },
  calc_egfr(h) {
    const age = h.num("age");
    const scr = h.num("scr");
    if (!(age > 0)) return { error: "年龄应在 0-120 岁之间" };
    if (!(scr > 0)) return { error: "血肌酐必须>0 μmol/L" };
    const female = CALC_GIRL(h);
    const s = scr / 88.4;
    const k = female ? 0.7 : 0.9;
    const a = female ? -0.241 : -0.302;
    let egfr = 142 * Math.min(s / k, 1) ** a * Math.max(s / k, 1) ** -1.2 * 0.9938 ** age;
    if (female) egfr *= 1.012;
    const stage = egfr >= 90 ? "G1 正常或增高" : egfr >= 60 ? "G2 轻度下降" : egfr >= 45 ? "G3a 轻中度下降" : egfr >= 30 ? "G3b 中重度下降" : egfr >= 15 ? "G4 重度下降" : "G5 肾衰竭";
    return {
      value: `eGFR = ${CALC_NUM(egfr, 1)} mL/min/1.73m²\nCKD分期：${stage}`,
      warn: egfr < 60 ? "eGFR < 60 持续3个月以上可诊断CKD" : "",
      note: "公式：2021 CKD-EPI 去种族肌酐公式\n  eGFR = 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^-1.200 × 0.9938^年龄 × (女×1.012)\n  男性 κ=0.9 α=-0.302　女性 κ=0.7 α=-0.241\n分期：G1 ≥90 / G2 60-89 / G3a 45-59 / G3b 30-44 / G4 15-29 / G5 <15",
    };
  },
  calc_chadsvasc(h) {
    const rows = [
      ["充血性心衰", h.bool("chf"), 1],
      ["高血压", h.bool("htn"), 1],
      ["年龄≥75 岁", h.bool("age75"), 2],
      ["糖尿病", h.bool("dm"), 1],
      ["卒中/TIA/血栓栓塞", h.bool("stroke"), 2],
      ["血管病（心梗/外周动脉）", h.bool("vd"), 1],
      ["年龄 65-74 岁", h.bool("age65"), 1],
      ["女性", h.bool("female"), 1],
    ];
    let score = 0;
    const detail = [];
    rows.forEach(([label, on, point]) => {
      if (on) { score += point; detail.push(`  ✓ ${label}  +${point}`); }
    });
    const rate = score === 0 ? "约 1%" : score === 1 ? "约 1.3%" : score === 2 ? "约 2.2%" : "> 3%";
    return {
      value: `CHA₂DS₂-VASc 评分 = ${score} 分\n年卒中风险：${rate}`,
      warn: score >= 2 ? "评分 ≥2 分（女性≥3分）建议口服抗凝治疗" : "",
      note: `计分明细：\n${detail.length ? detail.join("\n") : "  （无危险因素）"}\n\n评分说明：\n  充血性心衰 1 / 高血压 1 / 年龄≥75 2 / 糖尿病 1\n  卒中或TIA 2 / 血管病 1 / 年龄65-74 1 / 女性 1\n注意：年龄≥75 与 65-74 不重复计分（≥75 只记 2 分）\n  0 分低危　1 分中危　≥2 分高危`,
    };
  },
  calc_hasbled(h) {
    const rows = [
      ["高血压（收缩压>160mmHg）", "htn"],
      ["肾功能异常", "renal"],
      ["肝功能异常", "liver"],
      ["卒中史", "stroke"],
      ["出血史或出血倾向", "bleed"],
      ["INR 不稳定", "inr"],
      ["年龄>65 岁", "age"],
      ["药物（抗血小板/NSAIDs）", "drugs"],
      ["酗酒", "alcohol"],
    ];
    const detail = [];
    let score = 0;
    rows.forEach(([label, key]) => { if (h.bool(key)) { score += 1; detail.push(`  ✓ ${label}  +1`); } });
    const grade = score >= 3 ? "高危（≥3 分）" : score === 2 ? "中危（2 分）" : "低危（0-1 分）";
    return {
      value: `HAS-BLED 评分 = ${score} 分\n出血风险：${grade}`,
      warn: score >= 3 ? "出血风险高，需加强监测并纠正可控危险因素" : "",
      note: `计分明细：\n${detail.length ? detail.join("\n") : "  （无危险因素）"}\n\n评分说明（每项 1 分，满分 9 分）：\n  H 高血压（SBP>160）　A 肾功能/肝功能异常　S 卒中史\n  B 出血史　L INR 不稳定　E 年龄>65　D 药物/酗酒\n注意：≥3 分提示出血风险高，但并非抗凝禁忌，应纠正可控因素后继续抗凝`,
    };
  },
  calc_gcs(h) {
    const eye = h.num("eye");
    const verbal = h.num("verbal");
    const motor = h.num("motor");
    if (!(eye >= 1) || !(verbal >= 1) || !(motor >= 1)) return { error: "请选择睁眼、语言、运动反应" };
    const total = eye + verbal + motor;
    const grade = total >= 13 ? "轻度意识障碍" : total >= 9 ? "中度意识障碍" : "重度意识障碍（昏迷）";
    return {
      value: `GCS 评分 = ${total} 分（E${eye} V${verbal} M${motor}）\n意识状态：${grade}`,
      warn: total <= 8 ? "GCS ≤8 分：提示昏迷，需评估气道保护与气管插管" : "",
      note: "睁眼反应 E（1-4）：1 无　2 疼痛刺激　3 呼唤　4 自动\n语言反应 V（1-5）：1 无　2 声音　3 词不达意　4 混乱　5 正常\n运动反应 M（1-6）：1 无　2 过伸　3 屈曲　4 躲避　5 定位　6 遵嘱\n分度：13-15 轻度　9-12 中度　3-8 重度",
    };
  },
  calc_qsofa(h) {
    const rows = [["呼吸频率 ≥22 次/分", "rr"], ["意识状态改变", "ms"], ["收缩压 ≤100 mmHg", "sbp"]];
    const detail = [];
    let score = 0;
    rows.forEach(([label, key]) => { if (h.bool(key)) { score += 1; detail.push(`  ✓ ${label}  +1`); } });
    return {
      value: `qSOFA 评分 = ${score} 分`,
      warn: score >= 2 ? "qSOFA ≥2 分：脓毒症高危，需立即评估器官功能并启动救治" : "",
      note: `阳性项目：\n${detail.length ? detail.join("\n") : "  （无）"}\n\n评分说明（每项 1 分）：\n  呼吸频率 ≥22 次/分\n  意识状态改变（GCS<15）\n  收缩压 ≤100 mmHg\nqSOFA ≥2 分提示脓毒症预后不良，需按脓毒症集束化治疗`,
    };
  },
  calc_edd(h) {
    const raw = String(h.raw("lmp") ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return { error: "请按 YYYY-MM-DD 填写末次月经日期" };
    const lmp = new Date(`${raw.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(lmp.getTime())) return { error: "末次月经日期无效" };
    const day = 24 * 3600 * 1000;
    const due = new Date(lmp.getTime() + 280 * day);
    const now = new Date();
    const days = Math.floor((now - lmp) / day);
    const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const gest = days >= 0 && days < 320 ? `当前孕周：${Math.floor(days / 7)} 周 + ${days % 7} 天` : "";
    return {
      value: `预产期（EDD）：${fmt(due)}\n${gest}`,
      note: "公式：预产期 = 末次月经首日 + 280 天（内格勒法则）\n  也可按「月份-3（或+9），日期+7」推算\n孕周计算：从末次月经首日算起，满 37 周为足月，≥42 周为过期妊娠",
    };
  },
  calc_pedweight(h) {
    const age = h.num("age");
    if (!(age >= 0)) return { error: "年龄必须 ≥0 岁" };
    const m = age * 12;
    let weight;
    let formula;
    if (m <= 6) { weight = 3 + m * 0.7; formula = "0-6月：体重=出生体重3kg+月龄×0.7"; }
    else if (m <= 12) { weight = 6 + m * 0.25; formula = "7-12月：体重=6+月龄×0.25"; }
    else if (age <= 12) { weight = age * 2 + 8; formula = "1-12岁：体重=年龄×2+8"; }
    else { weight = (age * 7 - 5) / 2; formula = "12岁以上：体重=(年龄×7-5)/2"; }
    return {
      value: `估算体重：${CALC_NUM(weight, 1)} kg（年龄 ${CALC_NUM(age, 1)} 岁）`,
      warn: "此为粗略估算，实际用药应尽量实测体重",
      note: `公式：${formula}\n注意：\n  1. 肥胖儿童需用理想体重或调整体重计算药量\n  2. 新生儿/早产儿需用专门公式\n  3. 剂量相关计算请结合体表面积或药品说明书`,
    };
  },
  calc_infusion(h) {
    const volume = h.num("volume");
    const hours = h.num("hours");
    const factor = h.num("factor");
    if (!(volume > 0)) return { error: "液体总量必须>0 ml" };
    if (!(hours > 0)) return { error: "输注时间必须>0 小时" };
    if (!(factor > 0)) return { error: "滴系数必须>0 滴/ml" };
    const mlh = volume / hours;
    const mlmin = mlh / 60;
    const drops = (volume * factor) / (hours * 60);
    return {
      value: `流速：${CALC_NUM(mlh, 1)} ml/h = ${CALC_NUM(mlmin, 2)} ml/min\n滴速：${CALC_NUM(drops, 0)} 滴/分`,
      note: `输入：液体总量 ${CALC_NUM(volume, 0)} ml　输注时间 ${CALC_NUM(hours, 1)} 小时　滴系数 ${CALC_NUM(factor, 0)} 滴/ml\n常用滴系数：\n  普通输液器：15-20 滴/ml\n  精密输液器：60 滴/ml\n  小儿输液器：60 滴/ml`,
    };
  },
  calc_anion_gap(h) {
    const na = h.num("na");
    const cl = h.num("cl");
    const hco3 = h.num("hco3");
    if (!(na > 0)) return { error: "钠必须>0 mmol/L" };
    if (!h.has("cl") || !(cl > 0)) return { error: "请填写氯，且必须>0 mmol/L" };
    if (!h.has("hco3") || !(hco3 > 0)) return { error: "请填写碳酸氢根，且必须>0 mmol/L" };
    const ag = na - cl - hco3;
    const self = ag > 16;
    return {
      value: `阴离子间隙 AG = ${CALC_NUM(ag, 1)} mmol/L`,
      warn: self ? "AG 升高！提示高 AG 型代谢性酸中毒" : ag < 8 ? "AG 降低，可见于低蛋白血症、多发性骨髓瘤、锂中毒等" : "",
      note: `公式：AG = Na⁺ - Cl⁻ - HCO₃⁻ = ${CALC_NUM(na, 1)} - ${CALC_NUM(cl, 1)} - ${CALC_NUM(hco3, 1)}\n参考范围：8-16 mmol/L（白蛋白正常时）\n临床意义：\n  AG 升高型代酸：MUDPILES（甲醇、尿毒症、糖尿病酮症、副醛、异烟肼、乳酸、乙二醇、水杨酸）\n  正常 AG 型代酸：腹泻、肾小管酸中毒、胰瘘等\n  低白蛋白血症时 AG 需校正：校正 AG = AG + 2.5 × (40 - 白蛋白g/L)/10`,
    };
  },
  calc_osm(h) {
    const na = h.num("na");
    const glu = h.num("glu");
    const bun = h.num("bun");
    if (!(na > 0)) return { error: "血钠必须>0 mmol/L" };
    if (!h.has("glu") || !(glu >= 0)) return { error: "请填写血糖，且必须≥0 mmol/L" };
    if (!h.has("bun") || !(bun >= 0)) return { error: "请填写尿素氮，且必须≥0 mmol/L" };
    const posm = 2 * na + glu + bun;
    const self = posm > 310;
    return {
      value: `血浆渗透压 = ${CALC_NUM(posm, 1)} mOsm/L`,
      warn: self ? "渗透压 > 310 mOsm/L，提示高渗状态（高钠、高血糖或肾衰）" : posm < 280 ? "渗透压 < 280 mOsm/L，提示低渗状态" : "",
      note: `公式：Posm = 2×Na + 血糖 + BUN = 2×${CALC_NUM(na, 1)} + ${CALC_NUM(glu, 1)} + ${CALC_NUM(bun, 1)}\n参考范围：280-310 mOsm/L\n注意：\n  1. 此为估算值，实测渗透压需用渗透压计\n  2. 渗透压间隙 = 实测 - 计算，>10 提示存在外源性渗透物质（酒精、甘露醇等）\n  3. 高钠血症、高血糖、肾衰时渗透压升高`,
    };
  },
  calc_cacorr(h) {
    const ca = h.num("ca");
    const alb = h.num("alb");
    if (!(ca > 0)) return { error: "实测血钙必须>0 mmol/L" };
    if (!h.has("alb") || !(alb > 0)) return { error: "请填写白蛋白，且必须>0 g/L" };
    const corrected = ca + 0.02 * (40 - alb);
    return {
      value: `实测血钙：${CALC_NUM(ca, 2)} mmol/L　白蛋白：${CALC_NUM(alb, 1)} g/L\n校正血钙：${CALC_NUM(corrected, 2)} mmol/L`,
      warn: corrected > 2.75 ? "校正钙 > 2.75 mmol/L，提示高钙血症" : corrected < 2.25 ? "校正钙 < 2.25 mmol/L，提示低钙血症" : "",
      note: "公式：校正钙 = 实测钙 + 0.02×(40 - 白蛋白g/L)\n参考范围：2.25-2.75 mmol/L\n注意：\n  1. 低蛋白血症时实测钙偏低，需用校正钙判断\n  2. 白蛋白单位为 g/L（若为 g/dL 需 ×10）\n  3. 校正钙 >2.75 提示高钙血症，<2.25 提示低钙血症",
    };
  },
  calc_wells_dvt(h) {
    const rows = [
      ["肿瘤活动期（6个月内有治疗或姑息）", "cancer"],
      ["瘫痪、轻瘫或近期下肢石膏固定", "paralysis"],
      ["近期卧床>3天或4周内大手术", "immobile"],
      ["沿深静脉走行局限性压痛", "tenderness"],
      ["整条下肢肿胀", "swelling"],
      ["小腿周径差>3cm", "calf"],
      ["凹陷性水肿（症状侧）", "edema"],
      ["侧支浅静脉（非静脉曲张）", "collateral"],
      ["既往 DVT 病史", "prior_dvt"],
      ["其他诊断可能性≥DVT", "likely"],
    ];
    let score = 0;
    const detail = [];
    rows.forEach(([label, key]) => {
      if (h.bool(key)) {
        const point = key === "likely" ? -2 : 1;
        score += point;
        detail.push(`  ✓ ${label}  ${point > 0 ? "+1" : "-2"}`);
      }
    });
    const grade = score >= 3 ? "DVT 可能性大" : score >= 1 ? "DVT 可能" : "DVT 可能性小";
    return {
      value: `Wells-DVT 评分 = ${score} 分\n临床判定：${grade}`,
      warn: score >= 2 ? "建议行下肢静脉超声检查" : "",
      note: `阳性项目：\n${detail.length ? detail.join("\n") : "  （无）"}\n\n评分说明：\n  上文 9 项各 +1 分；「其他诊断可能性≥DVT」-2 分\n分层处理：\n  ≥2 分 高度可能：直接行超声检查\n  1 分 中度可能：D-二聚体 + 超声\n  ≤0 分 低度可能：先查 D-二聚体，阴性可排除`,
    };
  },
  calc_apache2(h) {
    const pts = (value, table) => {
      for (const row of table) if (value <= row[0]) return row[1];
      return table[table.length - 1][1];
    };
    const temp = h.num("temp");
    const map = h.num("map");
    const hr = h.num("hr");
    const rr = h.num("rr");
    const pao2 = h.num("pao2");
    const ph = h.num("ph");
    const na = h.num("na");
    const k = h.num("k");
    const cr = h.num("cr");
    const hct = h.num("hct");
    const wbc = h.num("wbc");
    const gcs = h.num("gcs");
    const age = h.num("age");
    const required = [
      ["temp", "体温"], ["map", "平均动脉压"], ["hr", "心率"], ["rr", "呼吸频率"],
      ["pao2", "动脉氧分压"], ["ph", "动脉血 pH"], ["na", "血钠"], ["k", "血钾"],
      ["cr", "肌酐"], ["hct", "血细胞比容"], ["wbc", "白细胞"], ["gcs", "GCS 评分"], ["age", "年龄"],
    ];
    const missing = required.filter(([key]) => !h.has(key)).map(([, label]) => label);
    if (missing.length) return { error: `APACHE II 不允许缺项按 0 计分，请填写：${missing.join("、")}` };
    if (!(temp > 0) || !(map > 0) || !(hr > 0) || !(rr > 0) || !(pao2 > 0) || !(ph > 0) || !(na > 0) || !(k > 0) || !(cr > 0) || !(hct > 0) || !(wbc > 0) || !(gcs >= 3) || !(age >= 0)) {
      return { error: "APACHE II 参数超出有效范围，请核对后重新输入" };
    }
    const rows = [];
    const push = (label, point) => rows.push(`  ${label}　+${point}`);
    const t = temp >= 41 ? 4 : temp >= 39 ? 3 : temp >= 38.5 ? 1 : temp >= 36 ? 0 : temp >= 34 ? 1 : temp >= 32 ? 2 : temp >= 30 ? 3 : 4;
    push(`体温 ${CALC_NUM(temp, 1)}℃`, t);
    const m = map >= 160 ? 4 : map >= 130 ? 3 : map >= 110 ? 2 : map >= 70 ? 0 : map >= 50 ? 2 : 4;
    push(`平均动脉压 ${CALC_NUM(map, 0)}mmHg`, m);
    const hh = hr >= 180 ? 4 : hr >= 140 ? 3 : hr >= 110 ? 2 : hr >= 70 ? 0 : hr >= 55 ? 2 : hr >= 40 ? 3 : 4;
    push(`心率 ${CALC_NUM(hr, 0)}次/分`, hh);
    const r = rr >= 50 ? 4 : rr >= 35 ? 3 : rr >= 25 ? 1 : rr >= 12 ? 0 : rr >= 10 ? 1 : rr >= 6 ? 2 : 4;
    push(`呼吸 ${CALC_NUM(rr, 0)}次/分`, r);
    const o = pao2 >= 70 ? 0 : pao2 >= 61 ? 1 : pao2 >= 55 ? 3 : 4;
    push(`氧分压 ${CALC_NUM(pao2, 0)}mmHg`, o);
    const p = ph >= 7.7 ? 4 : ph >= 7.6 ? 3 : ph >= 7.5 ? 1 : ph >= 7.33 ? 0 : ph >= 7.25 ? 2 : ph >= 7.15 ? 3 : 4;
    push(`动脉血 pH ${CALC_NUM(ph, 2)}`, p);
    const n = na >= 180 ? 4 : na >= 160 ? 3 : na >= 155 ? 2 : na >= 150 ? 1 : na >= 130 ? 0 : na >= 120 ? 2 : na >= 111 ? 3 : 4;
    push(`血钠 ${CALC_NUM(na, 0)}mmol/L`, n);
    const kk = k >= 7 ? 4 : k >= 6 ? 3 : k >= 5.5 ? 1 : k >= 3.5 ? 0 : k >= 3 ? 1 : k >= 2.5 ? 2 : 4;
    push(`血钾 ${CALC_NUM(k, 1)}mmol/L`, kk);
    const c = cr >= 3.5 ? 4 : cr >= 2 ? 3 : cr >= 1.5 ? 2 : cr >= 0.6 ? 0 : 2;
    push(`肌酐 ${CALC_NUM(cr, 2)}mg/dL`, c);
    const ht = hct >= 60 ? 4 : hct >= 50 ? 2 : hct >= 46 ? 1 : hct >= 30 ? 0 : hct >= 20 ? 2 : 4;
    push(`血细胞比容 ${CALC_NUM(hct, 1)}%`, ht);
    const w = wbc >= 40 ? 4 : (wbc >= 15 && wbc < 20) ? 1 : wbc >= 3 ? 0 : wbc >= 1 ? 2 : 4;
    push(`白细胞 ${CALC_NUM(wbc, 1)}×10⁹/L`, w);
    const acute = rows.reduce((sum, line) => sum + Number(/\+(\d+)$/.exec(line)[1]), 0);
    const gcsPoint = 15 - gcs;
    const agePoint = age >= 75 ? 6 : age >= 65 ? 5 : age >= 55 ? 3 : age >= 45 ? 2 : 0;
    const chronicPoint = h.bool("chronic") ? (h.bool("elective_postop") ? 2 : 5) : 0;
    const total = acute + gcsPoint + agePoint + chronicPoint;
    const mortality = total <= 4 ? "<5%" : total <= 9 ? "5-10%" : total <= 14 ? "10-20%" : total <= 19 ? "20-40%" : total <= 24 ? "40-60%" : total <= 29 ? "60-80%" : ">80%";
    return {
      value: `APACHE II 评分 = ${total} 分\n预计病死率约 ${mortality}`,
      warn: total >= 20 ? "APACHE II ≥20 分，病情危重，需加强监护治疗" : "",
      note: `计分明细：\n  急性生理评分 ${acute} 分\n${rows.join("\n")}\n  GCS 扣分（15-GCS）　+${gcsPoint}\n  年龄 ${CALC_NUM(age, 0)} 岁　+${agePoint}\n  慢性健康问题　+${chronicPoint}\n\n评分范围：0-71 分，≥15 分提示重症，≥25 分提示极高危\n注意：所有急性生理参数必须完整录入；本工具不允许将缺项按正常值计分`,
    };
  },
  calc_sofa(h) {
    const required = [
      ["pfr", "PaO2/FiO2"], ["plt", "血小板"], ["bili", "胆红素"], ["map", "平均动脉压"], ["gcs", "GCS 评分"],
    ];
    const missing = required.filter(([key]) => !h.has(key)).map(([, label]) => label);
    if (!h.has("cr") && !h.has("urine")) missing.push("肌酐或24小时尿量");
    if (h.bool("vaso") && !(h.num("vaso_dose") > 0)) missing.push("血管活性药剂量");
    if (missing.length) return { error: `SOFA 不允许缺项按 0 计分，请填写：${missing.join("、")}` };
    const rows = [];
    let total = 0;
    const add = (label, point) => { total += point; rows.push(`  ${label}　${point}`); };
    const pfr = h.num("pfr");
    add(`氧合指数 ${CALC_NUM(pfr, 0)}mmHg`, pfr >= 400 ? 0 : pfr >= 300 ? 1 : pfr >= 200 ? 2 : pfr >= 100 ? 3 : 4);
    const plt = h.num("plt");
    add(`血小板 ${CALC_NUM(plt, 0)}×10⁹/L`, plt >= 150 ? 0 : plt >= 100 ? 1 : plt >= 50 ? 2 : plt >= 20 ? 3 : 4);
    const bili = h.num("bili");
    add(`胆红素 ${CALC_NUM(bili, 1)}μmol/L`, bili < 20 ? 0 : bili < 33 ? 1 : bili < 102 ? 2 : bili < 204 ? 3 : 4);
    const map = h.num("map");
    const vaso = h.bool("vaso");
    const dose = h.num("vaso_dose");
    if (vaso) add(`血管活性药 ${dose > 0 ? `${CALC_NUM(dose, 2)} μg/kg/min` : ""}`, dose > 0.1 ? 4 : 3);
    else add(`平均动脉压 ${CALC_NUM(map, 0)}mmHg`, map >= 70 ? 0 : 1);
    const gcs = h.num("gcs");
    const cr = h.num("cr");
    const urine = h.num("urine");
    if (!(pfr > 0) || !(plt > 0) || !(bili >= 0) || !(map > 0) || !(gcs >= 3) || (!(cr > 0) && !(urine > 0))) {
      return { error: "SOFA 参数超出有效范围，请核对后重新输入" };
    }
    add(`GCS ${CALC_NUM(gcs, 0)}`, gcs >= 15 ? 0 : gcs >= 13 ? 1 : gcs >= 10 ? 2 : gcs >= 6 ? 3 : 4);
    const renal = cr >= 440 ? 4 : cr >= 300 ? 3 : cr >= 171 ? 2 : cr >= 106 ? 1 : 0;
    const u = urine > 0 ? (urine < 200 ? 4 : urine < 500 ? 3 : 0) : 0;
    add(`肌酐 ${CALC_NUM(cr, 0)}μmol/L${urine > 0 ? `，尿量 ${CALC_NUM(urine, 0)}ml/24h` : ""}`, Math.max(renal, u));
    const mortality = total <= 1 ? "<5%" : total <= 3 ? "5-10%" : total <= 5 ? "15-20%" : total <= 7 ? "20-30%" : total <= 9 ? "40-50%" : total <= 11 ? "50-60%" : ">80%";
    return {
      value: `SOFA 评分 = ${total} 分\n院内死亡风险约 ${mortality}`,
      warn: total >= 2 && h.num("pfr") <= 300 ? "SOFA 较基线上升 ≥2 分提示脓毒症相关器官功能障碍" : "",
      note: `计分明细：\n${rows.join("\n")}\n\n评分说明（每项 0-4 分，共 6 项）：\n  呼吸 PaO₂/FiO₂　凝血 血小板　肝 胆红素\n  循环 MAP / 血管活性药　神经 GCS　肾 肌酐或尿量\nSOFA 越高预后越差；感染 + SOFA 上升 ≥2 分可诊断脓毒症`,
    };
  },

  calc_nihss(h) {
    const items = [
      ["意识水平", "loc"], ["意识提问", "locq"], ["意识指令", "locc"], ["最佳凝视", "gaze"],
      ["视野", "visual"], ["面瘫", "facial"], ["左上肢运动", "la"], ["右上肢运动", "ra"],
      ["左下肢运动", "ll"], ["右下肢运动", "rl"], ["共济失调", "ataxia"], ["感觉", "sensory"],
      ["语言", "language"], ["构音障碍", "dysarthria"], ["忽视", "neglect"],
    ];
    const detail = [];
    let total = 0;
    items.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}（${key}）　${v}`); });
    const grade = total <= 4 ? "轻型卒中" : total <= 15 ? "中型卒中" : total <= 20 ? "中重型卒中" : "重型卒中";
    return {
      value: `NIHSS 评分 = ${total} 分\n卒中分型：${grade}`,
      warn: total >= 21 ? "NIHSS ≥21 分提示大面积梗死或大血管闭塞，需评估取栓治疗" : "",
      note: `各项目得分：\n${detail.join("\n")}\n\n评分说明（总分 0-42 分）：\n  0-4 轻型　5-15 中型　16-20 中重型　≥21 重型\n注意：\n  1. 意识水平≥2 分时，意识提问与指令记 2 分\n  2. 昏迷或双侧瘫痪不计共济失调\n  3. 评分升高 ≥4 分提示病情进展`,
    };
  },
  calc_vas(h) {
    const score = h.num("score");
    const grade = score === 0 ? "无痛" : score <= 3 ? "轻度疼痛" : score <= 6 ? "中度疼痛" : "重度疼痛";
    return {
      value: `疼痛评分 = ${score} 分\n疼痛程度：${grade}`,
      warn: score >= 7 ? "重度疼痛，建议按三阶梯原则给予阿片类镇痛药" : "",
      note: `疼痛程度分级：\n  0 分：无痛\n  1-3 分：轻度疼痛，不影响睡眠\n  4-6 分：中度疼痛，影响睡眠\n  7-10 分：重度疼痛，严重影响睡眠与活动\n注意：\n  1. 无法言语者可用面部表情量表（Wong-Baker）\n  2. 建议每 4-8 小时动态评估并记录\n  3. 疼痛评分 ≥4 分应干预`,
    };
  },
  calc_nyha(h) {
    const levels = [["I级", "i1"], ["II级", "i2"], ["III级", "i3"], ["IV级", "i4"]];
    let current = "Ⅰ级（已选）";
    let chosen = "i1";
    levels.forEach(([label, key]) => { if (h.bool(key)) { current = `${label}（已选）`; chosen = key; } });
    const text = {
      i1: "I级：日常活动不受限，仅剧烈活动有症状",
      i2: "II级：一般体力活动受限，休息时无症状",
      i3: "III级：低于平时一般活动即受限，休息时无症状",
      i4: "IV级：休息时也有症状，任何活动均加重",
    }[chosen];
    return {
      value: `NYHA 心功能分级：${text}`,
      note: "分级标准（NYHA 1928）：\n  I级：日常活动不受限，仅剧烈活动有症状\n  II级：一般体力活动受限，休息时无症状\n  III级：低于平时一般活动即受限，休息时无症状\n  IV级：休息时也有症状，任何活动均加重\n处理提示：III-IV 级需限制活动、利尿并评估再同步化治疗",
    };
  },
  calc_childpugh(h) {
    const bili = h.num("bili");
    const alb = h.num("alb");
    const inr = h.num("inr");
    const ascites = h.str("ascites");
    const enceph = h.str("enceph");
    const missing = [["bili", "胆红素"], ["alb", "白蛋白"], ["inr", "INR"], ["ascites", "腹水"], ["enceph", "肝性脑病"]]
      .filter(([key]) => !h.has(key)).map(([, label]) => label);
    if (missing.length) return { error: `Child-Pugh 不允许缺项按 0 分，请填写：${missing.join("、")}` };
    if (!(bili > 0) || !(alb > 0) || !(inr > 0)) return { error: "胆红素、白蛋白和 INR 必须>0" };
    const biliPoint = bili < 34 ? 1 : bili <= 51 ? 2 : 3;
    const albPoint = alb > 35 ? 1 : alb >= 28 ? 2 : 3;
    const inrPoint = inr < 1.7 ? 1 : inr <= 2.3 ? 2 : 3;
    const ascPoint = /无/.test(ascites) ? 1 : /中重|中|重/.test(ascites) ? 3 : 2;
    const encPoint = /无/.test(enceph) ? 1 : /3-4/.test(enceph) ? 3 : 2;
    const total = biliPoint + albPoint + inrPoint + ascPoint + encPoint;
    const grade = total <= 6 ? "A 级（代偿期，预后好）" : total <= 9 ? "B 级（失代偿期，中危）" : "C 级（终末期，高危）";
    const pointText = (label, value, point) => `  ${label}：${value}　${point} 分`;
    return {
      value: `Child-Pugh 评分 = ${total} 分\n分级：${grade}`,
      warn: total >= 10 ? "Child-Pugh C 级：1 年生存率约 45%，应评估肝移植" : "",
      note: `计分明细：\n${pointText("胆红素", `${CALC_NUM(bili, 1)} μmol/L`, biliPoint)}\n${pointText("白蛋白", `${CALC_NUM(alb, 1)} g/L`, albPoint)}\n${pointText("INR", CALC_NUM(inr, 2), inrPoint)}\n${pointText("腹水", ascites, ascPoint)}\n${pointText("肝性脑病", enceph, encPoint)}\n\n评分标准（每项 1/2/3 分）：\n  胆红素 <34 / 34-51 / >51 μmol/L\n  白蛋白 ≥35 / 28-34 / <28 g/L\n  INR <1.7 / 1.7-2.3 / >2.3\n  腹水 无 / 轻 / 中重　肝性脑病 无 / 1-2级 / 3-4级\n分级：A 5-6 分　B 7-9 分　C 10-15 分`,
    };
  },
  calc_ckd(h) {
    const egfr = h.num("egfr");
    const acr = h.num("acr");
    if (!(egfr > 0)) return { error: "eGFR 必须>0 ml/min/1.73m²" };
    if (!h.has("acr")) return { error: "请填写尿白蛋白/肌酐比值（ACR），未填时不能判为低危" };
    if (!(acr > 0)) return { error: "ACR 必须>0 mg/g" };
    const g = egfr >= 90 ? "G1 正常或增高" : egfr >= 60 ? "G2 轻度下降" : egfr >= 45 ? "G3a 轻中度下降" : egfr >= 30 ? "G3b 中重度下降" : egfr >= 15 ? "G4 重度下降" : "G5 肾衰竭";
    const gKey = egfr >= 90 ? "G1" : egfr >= 60 ? "G2" : egfr >= 45 ? "G3a" : egfr >= 30 ? "G3b" : egfr >= 15 ? "G4" : "G5";
    const aKey = acr < 30 ? "A1" : acr <= 300 ? "A2" : "A3";
    const a = aKey === "A1" ? "A1 正常或轻度升高" : aKey === "A2" ? "A2 中度升高" : "A3 重度升高";
    const riskMatrix = {
      "G1|A1": "低危", "G1|A2": "中危", "G1|A3": "高危",
      "G2|A1": "低危", "G2|A2": "中危", "G2|A3": "高危",
      "G3a|A1": "中危", "G3a|A2": "高危", "G3a|A3": "极高危",
      "G3b|A1": "高危", "G3b|A2": "极高危", "G3b|A3": "极高危",
      "G4|A1": "极高危", "G4|A2": "极高危", "G4|A3": "极高危",
      "G5|A1": "极高危", "G5|A2": "极高危", "G5|A3": "极高危",
    };
    const risk = riskMatrix[`${gKey}|${aKey}`];
    return {
      value: `GFR 分期：${g}\n白蛋白尿分期：${a}\nCKD 风险：${risk}`,
      warn: egfr < 60 ? "eGFR < 60 持续 3 个月以上可诊断 CKD，注意避免肾毒性药物" : "",
      note: "CKD 分期（KDIGO）：\n  G1 ≥90　G2 60-89　G3a 45-59　G3b 30-44　G4 15-29　G5 <15\n白蛋白尿分期（尿白蛋白/肌酐 mg/g）：\n  A1 <30　A2 30-300　A3 >300\n风险按 KDIGO G/A 矩阵判读。注意：\n  1. G3a 起需评估并发症（贫血、钙磷代谢、酸中毒）\n  2. eGFR <30 时用药需按肾功能显著减量\n  3. CKD 诊断需异常持续至少 3 个月",
    };
  },
  calc_pfr(h) {
    const pao2 = h.num("pao2");
    const fio2 = h.num("fio2");
    if (!(pao2 > 0)) return { error: "PaO2 必须>0 mmHg" };
    if (!(fio2 > 0) || fio2 > 1) return { error: "FiO2 应在 0.21-1.0 之间" };
    const pfr = pao2 / fio2;
    const grade = pfr > 400 ? "正常" : pfr > 300 ? "轻度氧合障碍" : pfr > 200 ? "轻度 ARDS" : pfr > 100 ? "中度 ARDS" : "重度 ARDS";
    return {
      value: `氧合指数 PaO₂/FiO₂ = ${CALC_NUM(pfr, 1)} mmHg\n分级：${grade}`,
      warn: pfr <= 300 ? "氧合指数 ≤300，符合 ARDS 柏林标准范畴，需评估机械通气指征" : "",
      note: "公式：PaO₂/FiO₂ = 动脉氧分压 / 吸氧浓度\n参考：\n  >400 正常\n  300-400 轻度氧合障碍\n  200-300 轻度 ARDS\n  100-200 中度 ARDS\n  ≤100 重度 ARDS\n注意：FiO2 以小数表示（如 0.4 即 40% 吸氧浓度）",
    };
  },
  calc_curb65(h) {
    const rows = [["意识障碍", "confusion"], ["尿素氮 >7 mmol/L", "bun"], ["呼吸 ≥30 次/分", "rr"], ["收缩压<90 或舒张压≤60 mmHg", "bp"], ["年龄 ≥65 岁", "age"]];
    const detail = [];
    let score = 0;
    rows.forEach(([label, key]) => { if (h.bool(key)) { score += 1; detail.push(`  ✓ ${label}  +1`); } });
    const mortality = score <= 1 ? "低危（<3%）" : score === 2 ? "中危（约 9%）" : "高危（15-40%）";
    return {
      value: `CURB-65 评分 = ${score} 分\n死亡风险：${mortality}`,
      warn: score >= 2 ? "评分 ≥2 分，建议住院治疗；≥3 分建议入住 ICU 评估" : "评分 0-1 分，可考虑门诊治疗",
      note: `阳性项目：\n${detail.length ? detail.join("\n") : "  （无）"}\n\n评分说明（每项 1 分，满分 5 分）：\n  C 意识障碍　U 尿素氮>7mmol/L　R 呼吸≥30次/分\n  B 血压（SBP<90 或 DBP≤60）　65 年龄≥65岁\n处理：\n  0-1 分：门诊口服抗生素\n  2 分：住院治疗\n  ≥3 分：住院 + 评估 ICU`,
    };
  },
  calc_mmse(h) {
    const items = [["定向力", "orientation", 10], ["记忆力（即刻）", "memory", 3], ["注意力与计算", "attention", 5], ["回忆（延迟）", "recall", 3], ["语言", "language", 9]];
    let total = 0;
    const detail = [];
    items.forEach(([label, key, max]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} / ${max}`); });
    const grade = total >= 27 ? "认知功能正常" : total >= 21 ? "轻度认知障碍" : total >= 10 ? "中度认知障碍" : "重度认知障碍";
    return {
      value: `MMSE 总分 = ${total} / 30 分\n认知评定：${grade}`,
      warn: total < 10 ? "重度认知障碍，需评估日常照护与安全防护" : "",
      note: `各分项得分：\n${detail.join("\n")}\n\n结果判读（按受教育程度校正）：\n  文盲 ≤17 分、小学 ≤20 分、中学及以上 ≤24 分提示认知障碍\n  27-30 正常　21-26 轻度　10-20 中度　<10 重度\n注意：\n  1. 结果受教育程度影响，需结合文化背景\n  2. 与 MoCA 相比对轻度认知障碍敏感度较低`,
    };
  },
  calc_moca(h) {
    const items = [["视空间与执行", "visuospatial", 5], ["命名", "naming", 3], ["记忆", "memory", 5], ["注意力", "attention", 6], ["语言", "language", 3], ["抽象", "abstraction", 2], ["定向", "orientation", 6]];
    let total = 0;
    const detail = [];
    items.forEach(([label, key, max]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} / ${max}`); });
    const normal = total >= 26;
    return {
      value: `MoCA 总分 = ${total} / 30 分\n认知评定：${normal ? "正常范围" : "提示认知功能损害"}`,
      warn: normal ? "" : "MoCA <26 分提示轻度认知障碍，建议进一步神经心理评估",
      note: `各分项得分：\n${detail.join("\n")}\n\n判读标准：\n  ≥26 分正常　<26 分提示认知损害\n  受教育年限 <12 年者总分加 1 分\n注意：\n  1. MoCA 对轻度认知障碍与早期阿尔茨海默病较 MMSE 敏感\n  2. 需在安静环境、患者清醒状态下完成`,
    };
  },
  calc_hamd(h) {
    const rows = [["抑郁情绪", "depressed", 4], ["有罪感", "guilt", 4], ["自杀", "suicide", 4], ["入睡困难", "insomnia1", 2], ["睡眠不深", "insomnia2", 2], ["早醒", "insomnia3", 2], ["工作与兴趣", "work", 4], ["阻滞", "retardation", 4], ["激越", "agitation", 4], ["焦虑（躯体）", "anxiety_s", 4], ["焦虑（精神）", "anxiety_p", 4], ["胃肠道症状", "gi", 2], ["全身症状", "general", 2], ["性症状", "sexual", 2], ["疑病", "hypo", 4], ["体重减轻", "weight", 2], ["自知力", "insight", 2]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key, max]) => { const v = h.num(key); total += v; const name = key === "weight" ? "体重减轻" : label; detail.push(`  ${name}：${v} / ${max}`); });
    const grade = total <= 7 ? "无抑郁症状" : total <= 17 ? "轻度抑郁" : total <= 24 ? "中度抑郁" : "重度抑郁";
    return {
      value: `HAMD 总分 = ${total} 分\n抑郁程度：${grade}`,
      warn: h.num("suicide") >= 3 ? "自杀条目评分高，需立即评估自杀风险并加强看护" : "",
      note: `各条目得分（HAMD-17）：\n${detail.join("\n")}\n\n判读标准：\n  <8 分 无抑郁　8-17 轻度　18-24 中度　>24 重度\n注意：\n  1. 由经过培训的医师半结构化访谈评定\n  2. 自杀条目单独记载，不作为总分唯一依据`,
    };
  },
  calc_hama(h) {
    const rows = [["焦虑心境", "mood"], ["紧张", "tension"], ["害怕", "fear"], ["失眠", "insomnia"], ["认知功能", "cognition"], ["抑郁心境", "depressed"], ["躯体性焦虑-肌肉", "muscle"], ["躯体性焦虑-感觉", "sensory"], ["心血管症状", "cv"], ["呼吸系统症状", "resp"], ["胃肠道症状", "gi"], ["生殖泌尿症状", "gu"], ["自主神经症状", "auto"], ["会谈时行为", "behavior"]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} / 4`); });
    const grade = total < 7 ? "无焦虑症状" : total < 14 ? "可能有焦虑" : total < 21 ? "肯定有焦虑" : total < 29 ? "明显焦虑" : "严重焦虑";
    return {
      value: `HAMA 总分 = ${total} 分\n焦虑程度：${grade}`,
      warn: total >= 29 ? "严重焦虑，建议联合药物治疗并专科随诊" : "",
      note: `各条目得分（HAMA-14，每项 0-4 分）：\n${detail.join("\n")}\n\n判读标准：\n  <7 无焦虑　7-13 可能有焦虑　14-20 肯定有焦虑\n  21-28 明显焦虑　>29 严重焦虑\n注意：分躯体性与精神性焦虑两大类，可分别计算因子分`,
    };
  },
  calc_mmrc(h) {
    const levels = [["1 级", "grade1"], ["2 级", "grade2"], ["3 级", "grade3"], ["4 级", "grade4"]];
    let grade = "0 级：仅在剧烈活动时气促";
    levels.forEach(([label, key]) => { if (h.bool(key)) grade = `${label}（与选项描述相符）`; });
    return {
      value: `mMRC 呼吸困难分级：${grade}`,
      warn: /3 级|4 级/.test(grade) ? "mMRC ≥3 级，提示重度呼吸困难，需评估肺功能与氧疗指征" : "",
      note: "分级标准：\n  0 级：仅在剧烈活动时感到气促\n  1 级：平地行走或上缓坡时气促\n  2 级：平地行走比同龄人慢或需停下喘气\n  3 级：平地行走约 100 米或数分钟后需停下\n  4 级：穿衣脱衣时即气促，不能离开居所\n应用：mMRC ≥2 级是 COPD 症状负担较重的重要指标（对应 CAT ≥10）",
    };
  },
  calc_cat(h) {
    const rows = [["咳嗽", "cough"], ["咳痰", "sputum"], ["胸闷", "tightness"], ["爬坡或上楼气喘", "climb"], ["家务活动受限", "housework"], ["外出信心", "outdoor"], ["睡眠", "sleep"], ["精力", "energy"]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} / 5`); });
    const grade = total <= 10 ? "症状轻微" : total <= 20 ? "症状中等" : "症状严重";
    return {
      value: `CAT 总分 = ${total} / 40 分\n症状影响：${grade}`,
      warn: total >= 20 ? "CAT ≥20 分提示症状严重影响生活质量，需加强治疗" : "",
      note: `各条目得分：\n${detail.join("\n")}\n\n判读标准：\n  <10 分 症状轻微　10-20 分 中等　>20 分 严重\n应用：\n  1. CAT ≥10 分提示症状负担重，需规律长效支气管扩张剂治疗\n  2. 与 mMRC 联合用于 COPD 综合评估分组（A/B/E）`,
    };
  },
  calc_meld(h) {
    const bili = h.num("bili");
    const inr = h.num("inr");
    const cr = h.num("cr");
    const na = h.num("na");
    const cause = h.str("cause");
    const missing = [["bili", "胆红素"], ["inr", "INR"], ["cr", "肌酐"]].filter(([key]) => !h.has(key)).map(([, label]) => label);
    if (missing.length) return { error: `MELD 必须完整录入：${missing.join("、")}` };
    if (!(bili > 0) || !(inr > 0) || !(cr > 0)) return { error: "胆红素、INR 和肌酐必须>0" };
    const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
    const b = clamp(bili, 1, 100);
    const i = clamp(inr, 1, 10);
    const c = clamp(cr, 1, 4.0);
    const l = Math.log;
    let meld = Math.round(3.78 * l(b) + 11.2 * l(i) + 9.57 * l(c) + 6.43);
    meld = clamp(meld, 6, 40);
    let meldna = meld;
    let naText = "钠未填，未计算 MELD-Na";
    if (na > 0) {
      const sodium = clamp(na, 125, 137);
      meldna = Math.round(meld + 1.32 * (137 - sodium) - 0.033 * meld * (137 - sodium));
      meldna = clamp(meldna, 6, 40);
      naText = `MELD-Na = ${meldna} 分（血钠 ${CALC_NUM(na, 1)} mmol/L）`;
    }
    const mortality = meld <= 9 ? "约 1.9%" : meld <= 19 ? "约 6%" : meld <= 29 ? "约 19.6%" : meld <= 39 ? "约 52.6%" : "约 71.3%";
    return {
      value: `MELD 评分 = ${meld} 分\n${naText}\n3 个月死亡风险约 ${mortality}`,
      warn: meld >= 15 ? "MELD ≥15 分，应启动肝移植评估" : "",
      note: `计算参数：\n  胆红素 ${CALC_NUM(bili, 2)} mg/dL　INR ${CALC_NUM(inr, 2)}　肌酐 ${CALC_NUM(cr, 2)} mg/dL${na > 0 ? `　血钠 ${CALC_NUM(na, 1)} mmol/L` : ""}\n  病因：${cause || "未填"}\n\n公式（UNOS 改良）：\n  MELD = 3.78×ln(胆红素) + 11.2×ln(INR) + 9.57×ln(肌酐) + 6.43\n  MELD-Na = MELD + 1.32×(137-Na) - 0.033×MELD×(137-Na)\n取值限制：胆红素 1-100、INR 1-10、肌酐 1-40、钠 125-137；透析患者肌酐按 4.0 计\n注意：多次检测结果波动时取最差值计算`,
    };
  },
  calc_asa(h) {
    const rows = [["Ⅰ级 正常健康", "p1"], ["Ⅱ级 轻度系统疾病", "p2"], ["Ⅲ级 重度系统疾病", "p3"], ["Ⅳ级 重度疾病持续威胁生命", "p4"], ["Ⅴ级 濒死患者", "p5"], ["Ⅵ级 脑死亡器官捐献", "p6"]];
    let current = "Ⅰ 级";
    rows.forEach(([label, key]) => { if (h.bool(key)) current = label; });
    return {
      value: `ASA 麻醉分级：${current}`,
      warn: /Ⅳ|Ⅴ|Ⅵ/.test(current) ? "ASA ≥Ⅳ 级，麻醉风险显著增高，需多学科评估与术后 ICU 准备" : "",
      note: "分级标准：\n  ASA Ⅰ：正常健康患者\n  ASA Ⅱ：轻度系统疾病，无功能受限\n  ASA Ⅲ：重度系统疾病，活动受限但未丧失能力\n  ASA Ⅳ：重度系统疾病，持续威胁生命\n  ASA Ⅴ：濒死患者，不手术难以存活\n  ASA Ⅵ：脑死亡器官捐献者\n注：急诊手术加后缀「E」，如 ASA ⅢE",
    };
  },
  calc_caprini(h) {
    const rows = [["年龄 41-60 岁", "age1", 1], ["年龄 61-74 岁", "age2", 2], ["年龄 ≥75 岁", "age3", 3], ["大手术（>45 分钟）", "surgery", 2], ["卧床 >72 小时", "bedrest", 2], ["恶性肿瘤", "cancer", 2], ["既往 VTE 史", "vte", 3], ["肥胖 BMI>25", "obesity", 1], ["妊娠或产后", "preg", 1], ["口服避孕药/激素替代", "ocp", 1], ["中心静脉通路", "cvc", 2], ["心衰或呼衰", "failure", 1], ["脓毒症", "sepsis", 1], ["炎症性肠病", "ibd", 1]];
    let score = 0;
    const detail = [];
    rows.forEach(([label, key, point]) => { if (h.bool(key)) { score += point; detail.push(`  ✓ ${label}  +${point}`); } });
    const grade = score <= 1 ? "低危" : score === 2 ? "中危" : score <= 4 ? "高危" : "极高危";
    return {
      value: `Caprini 血栓风险评分 = ${score} 分\n风险分层：${grade}`,
      warn: score >= 3 ? "血栓风险高，建议药物预防 + 机械预防（如无禁忌）" : "",
      note: `阳性项目：\n${detail.length ? detail.join("\n") : "  （无）"}\n\n风险分层与预防：\n  0-1 分 低危：尽早下床活动\n  2 分 中危：机械预防（间歇充气加压）\n  3-4 分 高危：药物预防 + 机械预防\n  ≥5 分 极高危：药物预防 + 机械预防，延长预防至 4 周\n注意：用药前评估出血风险（HAS-BLED 等）`,
    };
  },
  calc_apgar(h) {
    const items = [["心率", "hr"], ["呼吸", "resp"], ["肌张力", "tone"], ["反射", "reflex"], ["肤色", "color"]];
    const detail = [];
    let total = 0;
    items.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} 分`); });
    const grade = total >= 8 ? "正常" : total >= 4 ? "轻度窒息" : "重度窒息";
    return {
      value: `Apgar 评分 = ${total} 分\n新生儿状态：${grade}`,
      warn: total <= 7 ? "Apgar ≤7 分提示窒息，需立即复苏并评估" : "",
      note: `各项目得分（每项 0-2 分）：\n${detail.join("\n")}\n\n判读：\n  8-10 分 正常\n  4-7 分 轻度窒息\n  0-3 分 重度窒息\n评分时间：出生后 1 分钟、5 分钟各评一次，5 分钟 <7 分应每 5 分钟复评至 20 分钟\n注意：心率是评分中最重要的指标`,
    };
  },
  calc_pews(h) {
    const behavior = h.num("behavior");
    const cv = h.num("cv");
    const resp = h.num("resp");
    const spo2 = h.num("spo2");
    const total = behavior + cv + resp + spo2;
    const grade = total <= 2 ? "低危" : total <= 4 ? "中危" : "高危";
    return {
      value: `PEWS 评分 = ${total} 分\n预警级别：${grade}`,
      warn: total >= 3 ? "PEWS ≥3 分：通知医师并加强监护，准备急救设备" : "",
      note: `各项目得分：\n  行为：${behavior}\n  心血管：${cv}\n  呼吸：${resp}\n  血氧：${spo2}\n\n评分说明（每项 0-3 分）：\n  行为：0 正常　1 烦躁　2 嗜睡　3 昏迷\n  心血管：0 正常　1 心动过速　2 心动过缓\n  呼吸：0 正常　1 增快　2 减慢　3 呼衰\n  血氧：0 ≥95%　1 90-95%　2 <90%\n处理：\n  ≤2 分 每 4 小时评估　3-4 分 每 1-2 小时评估并通知医师　≥5 分 立即抢救`,
    };
  },
  calc_news(h) {
    const rows = [["呼吸", "resp"], ["血氧饱和度", "spo2"], ["吸氧情况", "o2"], ["体温", "temp"], ["收缩压", "sbp"], ["心率", "hr"], ["意识", "avpu"]];
    const detail = [];
    let total = 0;
    rows.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} 分`); });
    const grade = total <= 4 ? "低危（每 12 小时监测）" : total <= 6 ? "中危（每小时监测，通知医师）" : "高危（立即评估，考虑转入 ICU）";
    return {
      value: `NEWS 总分 = ${total} 分\n预警级别：${grade}`,
      warn: total >= 5 ? "NEWS ≥5 分：病情恶化风险高，建议立即评估并加强监护" : "",
      note: `各项目得分：\n${detail.join("\n")}\n\n评分说明（每项 0-3 分）：\n  呼吸 12-20 计 0；9-11 计 1；21-24 计 2；≤8 或 ≥25 计 3\n  血氧 ≥96% 计 0；94-95 计 1；92-93 计 2；≤91 计 3\n  吸氧 空气 0；吸氧 2\n  体温 36.1-38.0 计 0；35.1-36.0 或 38.1-39.0 计 1；≤35 或 ≥39.1 计 2\n  收缩压 111-219 计 0；101-110 计 1；91-100 计 2；≤90 或 ≥220 计 3\n  心率 51-90 计 0；41-50 或 91-110 计 1；31-40 或 111-130 计 2；≤30 或 ≥131 计 3\n  意识 清醒 0；新发意识混乱或 V/P/U 计 3\n处理：\n  0 分 常规监测　1-4 分 每 4-6 小时　5-6 分 每小时并通知医师　≥7 分 持续监护并转 ICU`,
    };
  },
  calc_ranson(h) {
    const first = [["年龄 >55 岁", "age"], ["白细胞 >16×10⁹/L", "wbc"], ["血糖 >11.1 mmol/L", "glu"], ["LDH >350 U/L", "ldh"], ["AST >250 U/L", "ast"]];
    const second = [["血细胞比容下降 >10%", "hct"], ["尿素氮升高 >1.8 mmol/L", "bun"], ["血钙 <2 mmol/L", "ca"], ["PaO₂ <60 mmHg", "pao2"], ["碱缺失 >4 mmol/L", "be"], ["液体丢失 >6 L", "fluid"]];
    const d1 = [];
    const d2 = [];
    let s1 = 0;
    let s2 = 0;
    first.forEach(([label, key]) => { if (h.bool(key)) { s1 += 1; d1.push(`  ✓ ${label}`); } });
    second.forEach(([label, key]) => { if (h.bool(key)) { s2 += 1; d2.push(`  ✓ ${label}`); } });
    const total = s1 + s2;
    const mortality = total <= 2 ? "约 1%" : total <= 4 ? "约 15%" : total <= 6 ? "约 40%" : "接近 100%";
    return {
      value: `Ranson 评分 = ${total} 分（入院 ${s1} 分 + 48 小时 ${s2} 分）\n预计病死率 ${mortality}`,
      warn: total >= 3 ? "Ranson ≥3 分提示重症急性胰腺炎，需监护治疗并评估器官功能" : "",
      note: `入院时（0-5 项）：\n${d1.length ? d1.join("\n") : "  （无）"}\n48 小时内（6-11 项）：\n${d2.length ? d2.join("\n") : "  （无）"}\n\n评分说明（每项 1 分，满分 11 分）：\n  ≥3 分 重症胰腺炎　≥5 分 预后极差\n注意：需动态评估，不能仅凭入院首次结果判断`,
    };
  },
  calc_gbs(h) {
    const required = [["gender", "性别"], ["sbp", "收缩压"], ["bun", "BUN"], ["pulse", "脉搏"]];
    const female = CALC_GIRL(h);
    required.push([female ? "hb_f" : "hb_m", "血红蛋白"]);
    const missing = required.filter(([key]) => !h.has(key)).map(([, label]) => label);
    if (missing.length) return { error: `Glasgow-Blatchford 请完整填写：${missing.join("、")}` };
    let score = 0;
    const detail = [];
    const sbp = h.num("sbp");
    const hbm = h.num("hb_m");
    const hbf = h.num("hb_f");
    const bun = h.num("bun");
    const pulse = h.num("pulse");
    if (sbp || h.num("sbp") >= 0) { /* 收缩压为分级选项，直接取值 */ }
    score += sbp;
    detail.push(`  收缩压　${sbp} 分`);
    const hb = female ? hbf : hbm;
    score += hb;
    detail.push(`  血红蛋白（${female ? "女" : "男"}）　${hb} 分`);
    score += bun;
    detail.push(`  BUN　${bun} 分`);
    score += pulse;
    detail.push(`  脉搏　${pulse} 分`);
    [["黑便", "melena"], ["晕厥", "syncope"], ["肝病", "liver"], ["心衰", "hf"]].forEach(([label, key]) => {
      if (h.bool(key)) { const point = key === "melena" ? 1 : 2; score += point; detail.push(`  ${label}　${point} 分`); }
    });
    const grade = score <= 1 ? "极低危" : score <= 3 ? "低危" : score <= 5 ? "中危" : "高危";
    return {
      value: `Glasgow-Blatchford 评分 = ${score} 分\n风险分层：${grade}`,
      warn: score >= 6 ? "评分 ≥6 分：需输血或内镜干预风险高，建议住院并早期内镜" : "",
      note: `计分明细：\n${detail.join("\n")}\n\n评分说明：\n  收缩压 ≥110 计 0；100-109 计 1；90-99 计 2；<90 计 3\n  血红蛋白（男）≥13 计 0；12-12.9 计 1；10-11.9 计 3；<10 计 6\n  血红蛋白（女）≥12 计 0；10-11.9 计 1；<10 计 6\n  BUN <6.5 计 0；6.5-7.9 计 2；8-9.9 计 3；≥10 计 4\n  脉搏 <100 计 0；≥100 计 1\n  黑便/晕厥/肝病/心衰 各计 1\n判读：\n  0-1 分 极低危，可门诊\n  2-5 分 中低危，住院观察\n  ≥6 分 高危，需输血/内镜干预，尽早内镜止血`,
    };
  },

  calc_rockall(h) {
    const age = h.num("age");
    const shock = h.num("shock");
    const comorbidity = h.num("comorbidity");
    const diagnosis = h.num("diagnosis");
    const stigmata = h.num("stigmata");
    const total = age + shock + comorbidity + diagnosis + stigmata;
    const mortality = total <= 2 ? "低危（<5%）" : total <= 4 ? "中危（约 10-20%）" : "高危（>40%）";
    return {
      value: `Rockall 评分 = ${total} 分\n再出血/死亡风险：${mortality}`,
      warn: total >= 5 ? "Rockall ≥5 分：高危，需强化抑酸、内镜止血并考虑 ICU 监护" : "",
      note: `计分明细：\n  年龄 ${age} 分（<60 计 0；60-79 计 1；≥80 计 2）\n  休克 ${shock} 分（无 0；心动过速 1；低血压 2）\n  合并症 ${comorbidity} 分（无 0；心衰/缺血性心脏病 2；肾衰/肝衰/癌转移 3）\n  内镜诊断 ${diagnosis} 分（Mallory-Weiss 0；其他 1；恶性肿瘤 2）\n  内镜出血征象 ${stigmata} 分（无 0；血凝块/血管裸露/活动性出血 2）\n\n判读：\n  0-2 分 低危，可门诊治疗\n  3-4 分 中危，住院治疗\n  ≥5 分 高危，需内镜下止血 ± 介入/外科`,
    };
  },
  calc_lipemic_exchange(h) {
    const total = h.num("total");
    const replace = h.num("replace");
    const measured = h.num("measured");
    const unit = h.str("unit") || "";
    if (!(total > 0)) return { error: "标本总体积必须>0 mL" };
    if (!(replace >= 0) || replace >= total) return { error: "置换体积需 ≥0 且小于标本总体积" };
    const corrected = (measured * total) / (total - replace);
    const rate = (replace / total) * 100;
    return {
      value: `校正后浓度 = ${CALC_NUM(corrected, 2)} ${unit}\n（实测 ${CALC_NUM(measured, 2)} ${unit}，置换比例 ${CALC_NUM(rate, 1)}%）`,
      warn: rate > 10 ? "置换比例 >10%：校正结果误差较大，建议重新采血复查" : "",
      note: `公式：校正浓度 = 实测浓度 × 总体积 / (总体积 - 置换体积)\n  = ${CALC_NUM(measured, 2)} × ${CALC_NUM(total, 1)} / (${CALC_NUM(total, 1)} - ${CALC_NUM(replace, 1)})\n\n注意：\n  1. 适用于脂血标本经血浆置换/离心去脂后的浓度校正\n  2. 置换比例越大误差越大，一般建议 <10%\n  3. 校正结果仅供临床参考，关键指标应重新采血检测`,
    };
  },
  calc_dilution(h) {
    const measured = h.num("measured");
    const factor = h.num("factor");
    const unit = h.str("unit") || "";
    if (!(factor > 0)) return { error: "稀释倍数必须>0" };
    const real = measured * factor;
    return {
      value: `实际浓度 = ${CALC_NUM(real, 3)} ${unit}\n（稀释 ${CALC_NUM(factor, 1)} 倍，实测 ${CALC_NUM(measured, 3)} ${unit}）`,
      warn: factor > 20 ? "稀释倍数较大，结果误差被放大，建议复测确认" : "",
      note: `公式：实际浓度 = 实测浓度 × 稀释倍数\n  稀释倍数 = (标本量 + 稀释液量) / 标本量\n示例：标本 1 份 + 生理盐水 9 份 → 稀释 10 倍，需 ×10 还原\n注意：\n  1. 超出检测线性范围时需稀释后复测\n  2. 结果保留有效数字，避免过度修约`,
    };
  },
  calc_arithmetic(h) {
    const a = h.num("a");
    const b = h.num("b");
    const op = h.str("op") || "+";
    let result;
    if (op === "+") result = a + b;
    else if (op === "-") result = a - b;
    else if (op === "×" || op === "*") result = a * b;
    else if (op === "÷" || op === "/") {
      if (b === 0) return { error: "除数不能为 0" };
      result = a / b;
    } else return { error: "请选择运算符 +、-、×、÷" };
    return {
      value: `${CALC_NUM(a, 4)} ${op} ${CALC_NUM(b, 4)} = ${CALC_NUM(result, 6)}`,
      note: "说明：\n  支持加、减、乘、除四则运算\n  结果保留最多 6 位小数，未做临床修约\n  如需剂量计算请使用对应的专用计算器",
    };
  },
  calc_bloodgas(h) {
    const ph = h.num("ph");
    const paco2 = h.num("paco2");
    const hco3 = h.num("hco3");
    const na = h.num("na");
    const cl = h.num("cl");
    if (!h.has("ph") || !h.has("paco2") || !h.has("hco3")) return { error: "请输入 pH、PaCO₂ 与 HCO₃⁻" };
    if (!(ph > 0) || !(paco2 > 0) || !(hco3 > 0)) return { error: "pH、PaCO₂ 与 HCO₃⁻ 必须>0" };
    const ag = na > 0 ? na - cl - hco3 : 0;
    const expected = 1.5 * hco3 + 8;
    const low = expected - 2;
    const high = expected + 2;
    const primary = [];
    if (ph < 7.35) {
      if (hco3 < 22) primary.push("代谢性酸中毒");
      if (paco2 > 45) primary.push("呼吸性酸中毒");
      if (!primary.length) primary.push("酸血症，原发因素需结合临床和代偿公式判断");
    } else if (ph > 7.45) {
      if (hco3 > 26) primary.push("代谢性碱中毒");
      if (paco2 < 35) primary.push("呼吸性碱中毒");
      if (!primary.length) primary.push("碱血症，原发因素需结合临床和代偿公式判断");
    } else {
      if (hco3 < 22 && paco2 < 35) primary.push("pH 正常，可能为代偿性或混合性酸碱失衡");
      else if (hco3 > 26 && paco2 > 45) primary.push("pH 正常，可能为代偿性或混合性酸碱失衡");
      else primary.push("酸碱状态基本正常");
    }
    const acidBase = primary.join(" + ");
    const respComp = hco3 < 22 ? (paco2 < low ? "合并呼吸性碱中毒（过度通气代偿过度）" : paco2 > high ? "合并呼吸性酸中毒（代偿不足）" : "呼吸代偿适当") : "";
    const respStatus = paco2 > 45 ? "呼吸性酸中毒（通气不足）" : paco2 < 35 ? "呼吸性碱中毒（过度通气）" : "PaCO₂ 大致正常";
    const lines = [`  pH ${CALC_NUM(ph, 2)}：${acidBase}`];
    if (respComp) lines.push(`  预计 PaCO₂（Winter 公式）= ${CALC_NUM(expected, 1)} mmHg（范围 ${CALC_NUM(low, 1)}-${CALC_NUM(high, 1)}）`);
    if (respComp) lines.push(`  实际 PaCO₂ = ${CALC_NUM(paco2, 1)} mmHg → ${respComp}`);
    lines.push(`  通气状态：${respStatus}`);
    if (ag) lines.push(`  阴离子间隙 AG = ${CALC_NUM(ag, 1)} mmol/L（参考 8-16）`);
    return {
      value: `${acidBase}\n${respComp || respStatus}`,
      warn: ag > 16 ? `AG 升高（${CALC_NUM(ag, 1)} mmol/L），提示高 AG 型代谢性酸中毒` : "",
      note: `计算参数：\n  pH ${CALC_NUM(ph, 2)}　PaCO₂ ${CALC_NUM(paco2, 1)} mmHg　HCO₃⁻ ${CALC_NUM(hco3, 1)} mmol/L${na > 0 ? `　Na⁺ ${CALC_NUM(na, 1)}　Cl⁻ ${CALC_NUM(cl, 1)} mmol/L` : ""}\n\n公式：\n  预计 PaCO₂ = 1.5 × HCO₃⁻ + 8 ± 2（Winter 公式，仅用于原发代酸）\n  AG = Na⁺ - Cl⁻ - HCO₃⁻\n判断流程：\n${lines.join("\n")}\n\n参考范围：pH 7.35-7.45，PaCO₂ 35-45 mmHg，HCO₃⁻ 22-26 mmol/L`,
    };
  },
  calc_micropump(h) {
    const dose = h.num("dose");
    const conc = h.num("conc");
    const target = h.num("target");
    const weight = h.num("weight");
    if (!(conc > 0)) return { error: "药物浓度必须>0 mg/ml" };
    if (!(target > 0)) return { error: "目标剂量必须>0 μg/kg/min" };
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    const rate = (target * weight * 60) / (conc * 1000);
    const hours = dose > 0 && rate > 0 ? dose / conc / rate : 0;
    return {
      value: `泵速 = ${CALC_NUM(rate, 2)} ml/h\n（${CALC_NUM(conc, 2)} mg/ml，目标 ${CALC_NUM(target, 2)} μg/kg/min，${CALC_NUM(weight, 1)} kg）`,
      warn: rate > 60 ? "泵速 >60 ml/h，注意容量负荷与药物外渗风险" : "",
      note: `公式：泵速(ml/h) = 目标剂量(μg/kg/min) × 体重(kg) × 60 / (浓度mg/ml × 1000)\n${dose > 0 ? `本次配药总量 ${CALC_NUM(dose, 1)} mg，按此速度可维持约 ${CALC_NUM(hours, 1)} 小时\n` : ""}\n常用配置示例（按 50ml 泵）：\n  多巴胺：体重kg×3 mg 加至 50ml，1 ml/h = 1 μg/kg/min\n  去甲肾上腺素：体重kg×0.3 mg 加至 50ml，1 ml/h ≈ 0.1 μg/kg/min\n注意：\n  1. 血管活性药应经中心静脉泵入并严密监测血压\n  2. 换泵前后注意浓度衔接，避免血压波动`,
    };
  },
  calc_menstrual(h) {
    const cycle = h.num("cycle");
    const period = h.num("period");
    if (!(cycle >= 21) || !(cycle <= 40)) return { error: "月经周期天数建议在 21-40 天之间" };
    const ovulation = cycle - 14;
    const from = ovulation - 5;
    const to = ovulation + 4;
    const shift = (day) => (day <= 0 ? day + cycle : day);
    return {
      value: `排卵日：约周期第 ${ovulation} 天\n易孕期：周期第 ${shift(from)} - ${shift(to)} 天\n经期长度：${CALC_NUM(period, 0)} 天`,
      warn: cycle < 21 || cycle > 35 ? "月经周期超出 21-35 天，建议评估排卵障碍或内分泌因素" : "",
      note: `推算方法（以月经来潮第 1 天为周期第 1 天）：\n  排卵日 ≈ 下次月经前 14 天 = 周期第 ${ovulation} 天\n  易孕期 = 排卵日前 5 天至排卵后 4 天（精子存活约 3-5 天，卵子约 24 小时）\n注意：\n  1. 周期不规律者此法不准确，建议用基础体温、排卵试纸或超声监测\n  2. 避孕不建议单独依赖安全期法\n  3. 周期 <21 天为月经过频，>35 天为月经稀发，均需进一步评估`,
    };
  },
  calc_renal_failure(h) {
    const una = h.num("una");
    const scr = h.num("scr");
    const ucr = h.num("ucr");
    const sna = h.num("sna");
    if (!(scr > 0) || !(ucr > 0)) return { error: "血肌酐与尿肌酐必须>0" };
    const rfi = una / (ucr / scr);
    let fena = 0;
    if (sna > 0) fena = ((una * scr) / (sna * ucr)) * 100;
    const type = rfi < 1 ? "提示肾前性氮质血症" : rfi > 2 ? "提示急性肾小管坏死（肾性）" : "介于两者之间，需结合临床判断";
    return {
      value: `肾衰指数 RFI = ${CALC_NUM(rfi, 2)}\n${type}`,
      warn: fena > 0 && fena < 1 ? `FENa = ${CALC_NUM(fena, 2)}%，支持肾前性少尿（补液试验可助鉴别）` : "",
      note: `公式：RFI = 尿钠 / (尿肌酐 / 血肌酐)\n  = ${CALC_NUM(una, 1)} / (${CALC_NUM(ucr, 1)} / ${CALC_NUM(scr, 1)}) = ${CALC_NUM(rfi, 2)}\n${fena > 0 ? `钠排泄分数：FENa = (尿钠 × 血肌酐) / (血钠 × 尿肌酐) × 100% = ${CALC_NUM(fena, 2)}%\n` : ""}\n判读：\n  RFI <1 / FENa <1%：肾前性（有效循环血量不足）\n  RFI >2 / FENa >2%：急性肾小管坏死\n注意：\n  1. 使用利尿剂后 FENa 假性升高，此时参考尿素排泄分数\n  2. 需结合尿渗透压、尿比重及容量状态综合判断`,
    };
  },
  calc_ctr(h) {
    const heart = h.num("heart");
    const thorax = h.num("thorax");
    if (!(thorax > 0)) return { error: "胸廓横径必须>0 mm" };
    const ctr = heart / thorax;
    const self = ctr > 0.5;
    return {
      value: `心胸比例 CTR = ${CALC_NUM(ctr, 2)}（${CALC_NUM(ctr * 100, 1)}%）`,
      warn: self ? "CTR >0.5：提示心脏增大，建议心脏超声进一步评估" : "",
      note: `公式：CTR = 心脏横径 / 胸廓最大横径\n  = ${CALC_NUM(heart, 1)} / ${CALC_NUM(thorax, 1)} = ${CALC_NUM(ctr, 2)}\n参考：\n  ≤0.5 正常　>0.5 心脏增大\n注意：\n  1. 需在标准后前位（PA）胸片、吸气末测量\n  2. 测量位置为心影最宽处与胸廓内径最宽处\n  3. 卧位片、呼气相、胸廓畸形会影响结果`,
    };
  },
  calc_carboplatin(h) {
    const auc = h.num("auc");
    const age = h.num("age");
    const weight = h.num("weight");
    const scr = h.num("scr");
    if (!(auc > 0)) return { error: "目标 AUC 必须>0" };
    if (!(scr > 0)) return { error: "血肌酐必须>0 μmol/L" };
    const mgdl = scr / 88.4;
    let gfr = ((140 - age) * weight) / (72 * mgdl);
    if (CALC_GIRL(h)) gfr *= 0.85;
    const gfrCapped = Math.min(gfr, 125);
    const dose = auc * (gfrCapped + 25);
    return {
      value: `卡铂剂量（Calvert 法）= ${CALC_NUM(dose, 1)} mg\nGFR 估算 ${CALC_NUM(gfr, 1)} mL/min（计算取 ${CALC_NUM(gfrCapped, 1)}）`,
      warn: gfr < 45 ? "GFR <45 mL/min，骨髓抑制风险高，建议减量并加强血象监测" : "",
      note: `公式（Calvert）：卡铂剂量(mg) = 目标 AUC × (GFR + 25)\nGFR 采用 Cockcroft-Gault 估算：\n  GFR = (140 - 年龄) × 体重 / (72 × 血肌酐mg/dL)（女性 ×0.85）\n  = ${CALC_NUM(gfr, 1)} mL/min，按上限 125 mL/min 取值\n\n常用 AUC：\n  卵巢癌/肺癌联合化疗 AUC 5-6\n  单药或一般状况差 AUC 4-5\n  肾功能不全 AUC 4\n注意：\n  1. 血肌酐单位需为 μmol/L（本计算已按 ÷88.4 换算）\n  2. 化疗前需查血常规、肝肾功能，4 周后重复给药\n  3. 实际剂量请结合体表面积与方案上限调整`,
    };
  },
  calc_fetal_weight(h) {
    const bpd = h.num("bpd");
    const ac = h.num("ac");
    const fl = h.num("fl");
    const hc = h.num("hc");
    if (!(ac > 0) || !(fl > 0)) return { error: "请输入腹围 AC 与股骨长 FL" };
    const hasHc = hc > 0;
    let log10;
    if (hasHc && bpd > 0) {
      log10 = 1.3596 - 0.00386 * ac * fl + 0.0064 * hc + 0.00061 * bpd * ac + 0.0424 * ac + 0.174 * fl;
    } else if (bpd > 0) {
      log10 = 1.335 - 0.0034 * ac * fl + 0.0316 * bpd + 0.0457 * ac + 0.153 * fl;
    } else {
      log10 = 1.304 + 0.05281 * ac + 0.1938 * fl - 0.004 * ac * fl;
    }
    const grams = 10 ** log10;
    const range = grams * 0.1;
    return {
      value: `估算胎儿体重 ≈ ${CALC_NUM(grams, 0)} g（${CALC_NUM(grams / 1000, 2)} kg）\n参考区间 ±10%：${CALC_NUM(grams - range, 0)} - ${CALC_NUM(grams + range, 0)} g`,
      warn: grams < 2500 ? "估重 <2500 g，注意胎儿生长受限（FGR）可能，需结合孕周与多普勒评估" : "",
      note: `公式（Hadlock${hasHc && bpd > 0 ? " 四参数" : bpd > 0 ? " 三参数" : " AC-FL"}）：\n  log10(体重g) = 1.3596 - 0.00386×AC×FL + 0.0064×HC + 0.00061×BPD×AC + 0.0424×AC + 0.174×FL\n输入：BPD ${CALC_NUM(bpd, 2)} cm　AC ${CALC_NUM(ac, 2)} cm　FL ${CALC_NUM(fl, 2)} cm${hasHc ? `　HC ${CALC_NUM(hc, 2)} cm` : ""}\n\n判读：\n  <2500 g 低出生体重　≥4000 g 巨大儿\n注意：\n  1. 超声估重误差约 ±10-15%\n  2. 需结合孕周、羊水量、脐血流综合评估胎儿生长\n  3. 测量需由有经验的超声医师完成`,
    };
  },
  calc_ideal_weight(h) {
    const height = h.num("height");
    if (!(height >= 30) || height > 250) return { error: "身高应在 30-250 cm 之间" };
    const male = !CALC_GIRL(h);
    const inch = height / 2.54;
    const devine = (male ? 50 : 45.5) + 2.3 * (inch - 60);
    const cn = male ? (height - 80) * 0.7 : (height - 70) * 0.6;
    return {
      value: `理想体重 IBW（Devine 公式）：${CALC_NUM(devine, 1)} kg\n中国简化式：${CALC_NUM(cn, 1)} kg`,
      note: `公式：\n  Devine：男 = 50 + 2.3×(身高英寸 - 60)，女 = 45.5 + 2.3×(身高英寸 - 60)\n  中国简化式：男 = (身高cm - 80) × 0.7，女 = (身高cm - 70) × 0.6\n\n用途：\n  1. 药物剂量计算（尤其肥胖患者）\n  2. 机械通气潮气量设定：6-8 ml/kg IBW\n  3. 营养评估与能量需求估算\n注意：身高 ${CALC_NUM(height, 1)} cm，按${male ? "男" : "女"}性公式计算`,
    };
  },
  calc_abw(h) {
    const weight = h.num("weight");
    const height = h.num("height");
    if (!(weight > 0)) return { error: "实际体重必须>0 kg" };
    if (!(height >= 30) || height > 250) return { error: "身高应在 30-250 cm 之间" };
    const male = !CALC_GIRL(h);
    const inch = height / 2.54;
    const ibw = (male ? 50 : 45.5) + 2.3 * (inch - 60);
    const abw = ibw + 0.4 * (weight - ibw);
    const ratio = ibw > 0 ? (weight / ibw) * 100 : 0;
    return {
      value: `理想体重 IBW = ${CALC_NUM(ibw, 1)} kg\n校正体重 ABW = ${CALC_NUM(abw, 1)} kg`,
      warn: ratio > 120 ? `实际体重为 IBW 的 ${CALC_NUM(ratio, 0)}%，建议按校正体重给药` : "实际体重未超过理想体重，可直接按实际体重给药",
      note: `公式：ABW = IBW + 0.4 × (实际体重 - IBW)\n  IBW（Devine）= ${male ? "50" : "45.5"} + 2.3 × (身高英寸 - 60) = ${CALC_NUM(ibw, 1)} kg\n  计算：${CALC_NUM(ibw, 1)} + 0.4 × (${CALC_NUM(weight, 1)} - ${CALC_NUM(ibw, 1)}) = ${CALC_NUM(abw, 1)} kg\n\n注意：\n  1. 仅当实际体重显著高于 IBW（如 >120% IBW）时使用 ABW\n  2. 部分药物（如肝素、某些化疗药）仍按实际体重或理想体重给药，请查药品说明书\n  3. 氨基糖苷类、镇静药等水溶性药物通常按 ABW 给药`,
    };
  },
  calc_mews(h) {
    const hr = h.num("hr");
    const sbp = h.num("sbp");
    const rr = h.num("rr");
    const temp = h.num("temp");
    const avpu = (h.str("avpu") || "A").charAt(0).toUpperCase();
    const rows = [];
    let total = 0;
    const add = (label, value, point) => { total += point; rows.push(`  ${label}：${value} → ${point} 分`); };
    add("心率", `${CALC_NUM(hr, 0)} 次/分`, hr > 130 ? 3 : hr >= 111 ? 2 : hr >= 101 ? 1 : hr >= 51 ? 0 : hr >= 41 ? 1 : 2);
    add("收缩压", `${CALC_NUM(sbp, 0)} mmHg`, sbp > 199 ? 2 : sbp >= 101 ? 0 : sbp >= 81 ? 1 : sbp >= 71 ? 2 : 3);
    add("呼吸", `${CALC_NUM(rr, 0)} 次/分`, rr > 29 ? 3 : rr >= 21 ? 2 : rr >= 15 ? 1 : rr >= 9 ? 0 : 2);
    add("体温", `${CALC_NUM(temp, 1)} ℃`, temp > 38.4 ? 2 : temp >= 35 ? 0 : 2);
    add("意识", avpu, avpu === "A" ? 0 : 3);
    const grade = total >= 5 ? "高危（立即处理，考虑 ICU）" : total >= 3 ? "中危（增加监护频次，通知医师）" : "低危（常规监测）";
    return {
      value: `MEWS 评分 = ${total} 分\n预警级别：${grade}`,
      warn: total >= 3 ? "MEWS ≥3 分：提示病情可能恶化，建议每 30-60 分钟复评" : "",
      note: `计分明细：\n${rows.join("\n")}\n\n评分说明（每项 0-3 分）：\n  心率 <40 或 >130 计 2-3；51-100 计 0；101-110 计 1；111-129 计 2\n  收缩压 ≤70 计 3；71-80 计 2；81-100 计 1；101-199 计 0；≥200 计 2\n  呼吸 <9 计 2；9-14 计 1；15-20 计 0；21-29 计 2；≥30 计 3\n  体温 <35 或 >38.4 计 2\n  意识 A 清醒计 0；V 声音 / P 疼痛 / U 无反应计 3\n处理：\n  ≥3 分通知医师并加密监测　≥5 分立即抢救并考虑转入 ICU`,
    };
  },
  calc_cardiac_output(h) {
    const hr = h.num("hr");
    const sv = h.num("sv");
    const bsa = h.num("bsa");
    if (!(hr > 0) || !(sv > 0)) return { error: "心率与每搏量必须>0" };
    const co = (hr * sv) / 1000;
    const ci = bsa > 0 ? co / bsa : 0;
    const low = co < 4;
    return {
      value: `心输出量 CO = ${CALC_NUM(co, 2)} L/min${ci > 0 ? `\n心指数 CI = ${CALC_NUM(ci, 2)} L/min/m²` : ""}`,
      warn: low ? "CO <4 L/min：提示低心排，需评估容量状态、心肌收缩力与前负荷" : "",
      note: `公式：CO = 心率 × 每搏量 / 1000 = ${CALC_NUM(hr, 0)} × ${CALC_NUM(sv, 1)} / 1000\n${ci > 0 ? `心指数：CI = CO / BSA = ${CALC_NUM(co, 2)} / ${CALC_NUM(bsa, 2)} = ${CALC_NUM(ci, 2)} L/min/m²\n` : ""}\n参考范围：\n  CO 4.0-8.0 L/min\n  CI 2.5-4.0 L/min/m²\n注意：\n  1. 每搏量可由超声心动图测得（正常 60-100 ml）\n  2. 感染性休克常表现为高排低阻，CO 可正常或升高\n  3. 需结合血压、乳酸、尿量等灌注指标综合判断`,
    };
  },
  calc_shock_index(h) {
    const hr = h.num("hr");
    const sbp = h.num("sbp");
    if (!(sbp > 0)) return { error: "收缩压必须>0 mmHg" };
    const si = hr / sbp;
    const grade = si < 0.5 ? "偏低（需结合临床）" : si <= 0.7 ? "正常（0.5-0.7）" : si <= 0.9 ? "正常上限，需警惕" : si <= 1.2 ? "轻中度升高，提示循环应激" : "显著升高，提示休克";
    return {
      value: `休克指数 SI = ${CALC_NUM(si, 2)}\n临床判读：${grade}`,
      warn: si > 0.9 ? "SI >0.9 提示血流动力学不稳定，需评估失血/感染/心源性因素" : "",
      note: `公式：SI = 心率 / 收缩压 = ${CALC_NUM(hr, 0)} / ${CALC_NUM(sbp, 0)} = ${CALC_NUM(si, 2)}\n\n参考意义：\n  SI = 0.5-0.7：血容量正常\n  SI = 0.7-0.9：正常上限\n  SI = 1.0：失血约 10-20%（约 800-1000 ml）\n  SI >1.0：失血约 20-30%\n  SI >1.5：失血约 30-50%，提示重度休克\n注意：\n  1. 老年、β受体阻滞剂使用者心率反应迟钝，SI 可能低估\n  2. 需结合血压、尿量、乳酸、意识状态综合判断`,
    };
  },
  calc_insulin_correction(h) {
    const tdd = h.num("tdd");
    const glu = h.num("glu");
    const target = h.num("target") || 7;
    if (!(tdd > 0)) return { error: "每日胰岛素总量必须>0 U" };
    const isf1800 = 1800 / tdd;
    const isfMmol = isf1800 / 18;
    const diff = glu - target;
    const dose = diff > 0 ? diff / isfMmol : 0;
    return {
      value: `胰岛素敏感系数 ISF ≈ ${CALC_NUM(isf1800, 1)} mg/dL（${CALC_NUM(isfMmol, 2)} mmol/L/U）\n校正剂量 = ${CALC_NUM(dose, 1)} U（血糖 ${CALC_NUM(glu, 1)} → 目标 ${CALC_NUM(target, 1)} mmol/L）`,
      warn: dose > 10 ? "单次校正剂量 >10 U，建议分次给药并复核计算" : "",
      note: `公式（1800 法则）：\n  ISF(mg/dL) = 1800 / 每日胰岛素总量 = 1800 / ${CALC_NUM(tdd, 0)} = ${CALC_NUM(isf1800, 1)} mg/dL\n  换算 mmol/L：÷18 = ${CALC_NUM(isfMmol, 2)} mmol/L 每 1 U\n  校正剂量 = (实测血糖 - 目标血糖) / ISF(mmol/L) = ${CALC_NUM(diff, 1)} / ${CALC_NUM(isfMmol, 2)} = ${CALC_NUM(dose, 1)} U\n\n注意：\n  1. 1800 法则适用于短效人胰岛素，速效类似物可用 1500-1700 法则\n  2. 目标血糖一般 5.6-7.0 mmol/L（危重患者 7.8-10.0）\n  3. 该剂量需与餐时胰岛素叠加，注意总量限制\n  4. 需结合血糖监测频次与低血糖风险个体化调整`,
    };
  },
  calc_wells_pe(h) {
    const rows = [["临床 DVT 症状体征", "dvt", 3], ["PE 为最可能诊断", "pe_likely", 3], ["心率 >100 次/分", "tachy", 1.5], ["制动 ≥3 天或 4 周内手术", "immobile", 1.5], ["既往 DVT/PE 史", "history", 1.5], ["咯血", "hemoptysis", 1], ["恶性肿瘤（治疗中或 6 个月内）", "cancer", 1]];
    let score = 0;
    const detail = [];
    rows.forEach(([label, key, point]) => { if (h.bool(key)) { score += point; detail.push(`  ✓ ${label}  +${point}`); } });
    const grade = score > 6 ? "高度可能（>60%）" : score >= 2 ? "中度可能（20-60%）" : "低度可能（<20%）";
    return {
      value: `Wells-PE 评分 = ${CALC_NUM(score, 1)} 分\nPE 临床可能性：${grade}`,
      warn: score > 4 ? "PE 可能性大，建议直接行 CT 肺动脉造影（CTPA）" : "",
      note: `阳性项目：\n${detail.length ? detail.join("\n") : "  （无）"}\n\n评分标准：\n  临床 DVT 体征 +3　PE 最可能诊断 +3\n  心率 >100 +1.5　制动/手术 +1.5　既往 DVT/PE +1.5\n  咯血 +1　恶性肿瘤 +1\n处理路径（两阶梯法）：\n  ≤4 分：查 D-二聚体，阴性可排除\n  >4 分：直接行 CTPA 或下肢静脉超声\n注意：\n  1. 妊娠期建议改用 YEARS 标准\n  2. 血流动力学不稳定者优先床旁超声评估右心`,
    };
  },
  calc_lab_interp(h) {
    const query = String(h.str("item") || "").trim();
    const rawValue = String(h.raw("value") ?? "").trim();
    if (!query) return { error: "请输入项目名称或缩写（如 WBC、K、肌酐）" };
    const labs = DATA.content_labs || {};
    const items = Array.isArray(labs.lab_exam_items) ? labs.lab_exam_items : [];
    const low = query.toLowerCase();
    const item = items.find((entry) => String(entry.abbr || "").toLowerCase() === low)
      || items.find((entry) => String(entry.name || "").includes(query))
      || items.find((entry) => String(entry.abbr || "").toLowerCase().includes(low));
    if (!item) return { error: `未找到「${query}」，请核对名称或缩写` };
    const value = CALC_RAW(rawValue);
    const range = String(item.normal || "").match(/([\d.]+)\s*[-~～]\s*([\d.]+)/);
    let judge = "未提供数值，仅显示参考范围";
    if (range && rawValue !== "") {
      const lo = Number(range[1]);
      const hi = Number(range[2]);
      judge = value < lo ? `低于参考范围（${item.normal} ${item.unit || ""}）` : value > hi ? `高于参考范围（${item.normal} ${item.unit || ""}）` : "在参考范围内";
    }
    const high = item.high ? `\n\n【升高提示】${item.high}` : "";
    const lower = item.low ? `\n\n【降低提示】${item.low}` : "";
    const next = item.next_step ? `\n\n【下一步建议】${item.next_step}` : "";
    return {
      value: `${item.name}${item.abbr ? `（${item.abbr}）` : ""}\n检验值：${rawValue || "—"} ${item.unit || ""}\n参考范围：${item.normal || "—"} ${item.unit || ""}\n判读：${judge}`,
      warn: /高于|低于/.test(judge) ? "结果异常，请结合临床表现与既往结果动态分析" : "",
      note: `项目：${item.name}${item.abbr ? `（${item.abbr}）` : ""}\n参考范围：${item.normal || "—"} ${item.unit || ""}${high}${lower}${next}`,
    };
  },
  calc_dose_convert(h) {
    const perKg = h.num("dose_per_kg");
    const times = h.num("times");
    const weight = h.num("weight");
    if (!(perKg > 0)) return { error: "剂量必须>0 mg/kg/次" };
    if (!(times > 0)) return { error: "每日次数必须>0 次/日" };
    const perDay = perKg * times;
    const total = weight > 0 ? perDay * weight : 0;
    const single = weight > 0 ? perKg * weight : 0;
    return {
      value: `日剂量 = ${CALC_NUM(perDay, 3)} mg/kg/日${weight > 0 ? `\n单次总量 = ${CALC_NUM(single, 1)} mg（按 ${CALC_NUM(weight, 1)} kg）\n每日总量 = ${CALC_NUM(total, 1)} mg` : ""}`,
      note: `换算：\n  单次剂量 ${CALC_NUM(perKg, 3)} mg/kg/次 × ${CALC_NUM(times, 1)} 次/日 = ${CALC_NUM(perDay, 3)} mg/kg/日\n${weight > 0 ? `  按体重 ${CALC_NUM(weight, 1)} kg：单次 ${CALC_NUM(single, 1)} mg，每日 ${CALC_NUM(total, 1)} mg\n` : "  填写体重可自动换算单次与每日总量\n"}\n注意：\n  1. 儿童按体重给药时单次剂量不得超过成人剂量上限\n  2. 肾功能不全、肝功能不全者需相应减量\n  3. 具体用法用量请以药品说明书为准`,
    };
  },
  calc_child_growth(h) {
    const month = h.num("month");
    const weight = h.num("weight");
    const height = h.num("height");
    if (!(month >= 0) || month > 60) return { error: "月龄应在 0-60 之间" };
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    const male = !CALC_GIRL(h);
    const ages = [0, 3, 6, 9, 12, 18, 24, 36, 48, 60];
    const boys = [3.3, 6.4, 7.9, 8.9, 9.6, 10.9, 12.2, 14.3, 16.3, 18.3];
    const girls = [3.2, 5.8, 7.3, 8.2, 8.9, 10.2, 11.5, 13.9, 16.1, 18.2];
    const table = male ? boys : girls;
    let median = table[0];
    for (let i = 0; i < ages.length; i += 1) {
      if (month <= ages[i]) {
        const prevAge = i === 0 ? 0 : ages[i - 1];
        const prev = i === 0 ? table[0] : table[i - 1];
        const ratio = ages[i] === prevAge ? 0 : (month - prevAge) / (ages[i] - prevAge);
        median = prev + (table[i] - prev) * ratio;
        break;
      }
      median = table[table.length - 1];
    }
    const weightPercent = median > 0 ? (weight / median) * 100 : 0;
    const grade = weightPercent < 80 ? "明显低于同龄中位数，需进一步评估" : weightPercent < 90 ? "低于同龄中位数" : weightPercent <= 110 ? "接近同龄中位数" : "高于同龄中位数";
    const bmi = height > 0 ? CALC_BMI_OF(weight, height) : 0;
    return {
      value: `体重为同龄中位数的 ${CALC_NUM(weightPercent, 1)}%\n筛查提示：${grade}${bmi ? `\nBMI = ${CALC_NUM(bmi, 1)} kg/m²` : ""}`,
      warn: weightPercent < 80 || weightPercent > 120 ? "明显偏离同龄中位数，建议使用 WHO Anthro/WHO LMS 表进行 Z 评分并评估喂养、内分泌或代谢因素" : "",
      note: `本工具仅使用 0-5 岁体重-年龄中位数做简易筛查，不冒充 WHO Z 评分。\n  月龄 ${CALC_NUM(month, 0)} 个月中位数 ≈ ${CALC_NUM(median, 2)} kg（${male ? "男" : "女"}）\n  中位数百分比 = 实测体重 / 中位数 × 100 = ${CALC_NUM(weightPercent, 1)}%\n\n注意：\n  1. 生长迟缓、消瘦、超重/肥胖必须使用 WHO LMS 参数计算年龄别 Z 评分（WHO Anthro 软件）\n  2. 同时评估身长/身高、头围、体重指数及发育里程碑\n  3. 单次测量不能确诊生长异常，需连续生长曲线随访`,
    };
  },

  calc_braden(h) {
    const rows = [["感觉", "sensation"], ["潮湿", "moisture"], ["活动", "activity"], ["移动", "mobility"], ["营养", "nutrition"], ["摩擦剪切", "friction"]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} 分`); });
    const grade = total >= 19 ? "无风险" : total >= 15 ? "轻度风险" : total >= 13 ? "中度风险" : total >= 10 ? "高度风险" : "极高度风险";
    return {
      value: `Braden 评分 = ${total} 分\n压疮风险：${grade}`,
      warn: total <= 12 ? "压疮高度风险：需使用减压床垫并每 2 小时翻身，交接班检查皮肤" : "",
      note: `各项目得分（每项 1-4 分）：\n${detail.join("\n")}\n\n判读：\n  ≥19 分 无风险　15-18 轻度　13-14 中度　10-12 高度　≤9 极高度\n注意：\n  1. ≤12 分需建立翻身卡并上报压疮风险\n  2. 摩擦剪切项（1-3 分）评估移动时的剪切伤害\n  3. 建议入院 8 小时内完成首次评估，病情变化时复评`,
    };
  },
  calc_morse(h) {
    const rows = [["跌倒史", "history"], ["次要诊断", "secondary"], ["辅助行走", "aid"], ["静脉输液/肝素", "iv"], ["步态", "gait"], ["精神状态", "mental"]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} 分`); });
    const grade = total >= 45 ? "高度风险" : total >= 25 ? "中度风险" : "低度风险";
    return {
      value: `Morse 跌倒评分 = ${total} 分\n跌倒风险：${grade}`,
      warn: total >= 45 ? "高度跌倒风险：挂警示标识，床栏保护，行动需专人陪护" : "",
      note: `各项目得分：\n${detail.join("\n")}\n\n评分说明：\n  跌倒史 无 0 / 有 25\n  次要诊断 无 0 / 有 15\n  辅助行走 无 0 / 拐杖 15 / 扶持 30\n  静脉输液或肝素 无 0 / 有 20\n  步态 正常 0 / 虚弱 10 / 失调 20\n  精神状态 自知 0 / 高估能力 15\n分层：\n  <25 分 低度　25-44 分 中度　≥45 分 高度\n注意：≥45 分需执行防跌倒护理措施并每班评估`,
    };
  },
  calc_nrs2002(h) {
    const bmi = h.num("bmi");
    const loss = h.num("loss");
    const intake = h.num("intake");
    const severity = h.num("severity");
    const age = h.bool("age");
    const lossScore = loss >= 15 ? 3 : loss >= 10 ? 2 : loss >= 5 ? 1 : 0;
    const intakeScore = intake >= 75 ? 3 : intake >= 50 ? 2 : intake >= 25 ? 1 : 0;
    const bmiScore = bmi > 0 && bmi < 18.5 ? 3 : bmi > 0 && bmi < 20.5 ? 2 : 0;
    const nutrition = Math.max(lossScore, intakeScore, bmiScore);
    const total = nutrition + severity + (age ? 1 : 0);
    const risk = total >= 3 ? "有营养风险（需营养干预）" : "无营养风险";
    return {
      value: `NRS2002 总分 = ${total} 分\n评估结论：${risk}`,
      warn: total >= 3 ? "NRS2002 ≥3 分：建议请营养科会诊并制定营养支持方案" : "",
      note: `计分明细：\n  营养状况受损（取最大项）：${nutrition} 分\n    体重下降 ${CALC_NUM(loss, 0)}% → ${lossScore} 分\n    进食减少 ${CALC_NUM(intake, 0)}% → ${intakeScore} 分\n    BMI ${bmi > 0 ? `${CALC_NUM(bmi, 1)} kg/m²` : "未填"} → ${bmiScore} 分\n  疾病严重度：${severity} 分\n  年龄 >70 岁：${age ? "是 +1" : "否 0"} 分\n\n判读：\n  ≥3 分 有营养风险，需制定营养支持计划\n  <3 分 无营养风险，住院期间每周复评\n注意：疾病严重度分为 0 无 / 1 轻度 / 2 中度 / 3 重度（如 ICU 患者计 3 分）`,
    };
  },
  calc_barthel(h) {
    const rows = [["进食", "feeding", 10], ["洗澡", "bath", 5], ["修饰", "groom", 5], ["穿衣", "dress", 10], ["大便控制", "stool", 10], ["小便控制", "urine", 10], ["如厕", "toilet", 10], ["床椅转移", "transfer", 15], ["平地行走", "walk", 15], ["上下楼梯", "stairs", 10]];
    let total = 0;
    const detail = [];
    rows.forEach(([label, key, max]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${v} / ${max} 分`); });
    const grade = total === 100 ? "生活自理" : total >= 75 ? "轻度依赖" : total >= 50 ? "中度依赖" : total >= 25 ? "重度依赖" : "完全依赖";
    return {
      value: `Barthel 指数 = ${total} / 100 分\nADL 分级：${grade}`,
      warn: total <= 40 ? "重度依赖：需全面护理，注意压疮、误吸与深静脉血栓预防" : "",
      note: `各项目得分：\n${detail.join("\n")}\n\n判读：\n  100 分 生活自理\n  75-95 分 轻度依赖\n  50-70 分 中度依赖\n  25-45 分 重度依赖\n  0-20 分 完全依赖\n注意：\n  1. 入院、出院及病情变化时各评估一次\n  2. 反映日常生活活动能力，是康复疗效的重要指标`,
    };
  },
  calc_epworth(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8"];
    let total = 0;
    keys.forEach((key) => { total += h.num(key); });
    const grade = total <= 10 ? "正常" : total <= 12 ? "轻度嗜睡" : total <= 15 ? "中度嗜睡" : "重度嗜睡";
    const high = keys.filter((key) => h.num(key) >= 3).length;
    return {
      value: `Epworth 嗜睡评分 = ${total} / 24 分\n嗜睡程度：${grade}`,
      warn: high >= 2 && total > 10 ? "存在高危条目（≥3 分）2 项以上，建议行多导睡眠图（PSG）检查" : "",
      note: `评分说明（每项 0-3 分）：\n  0 从不打瞌睡　1 很少　2 有时　3 经常\n总分 0-24 分：\n  ≤10 分 正常　11-12 分 轻度　13-15 分 中度　16-24 分 重度\n注意：\n  1. ≥2 个条目为 3 分提示高危，需排除 OSA\n  2. 建议结合 STOP-Bang 问卷与夜间血氧监测\n  3. 服药、抑郁、睡眠不足均可致评分升高`,
    };
  },
  calc_asrs(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6"];
    let total = 0;
    let positive = 0;
    const detail = [];
    keys.forEach((key, index) => {
      const v = h.num(key);
      total += v;
      if (index < 3 ? v >= 2 : v >= 3) positive += 1;
      detail.push(`  第${index + 1}题：${v} 分${v >= 2 ? "（≥有时）" : ""}`);
    });
    const result = positive >= 4 ? "筛查阳性，建议进一步评估" : "筛查阴性";
    return {
      value: `ASRS 总分 = ${total} 分\n阳性条目数 = ${positive} / 6\n结论：${result}`,
      warn: positive >= 4 ? "ASRS ≥4 个条目达到「有时」及以上：建议由精神科医师进一步评估 ADHD" : "",
      note: `各条目得分（0-4 分）：\n${detail.join("\n")}\n\n判读：\n  6 个条目中有 ≥4 个达到「有时/经常/非常频繁」即筛查阳性\n注意：\n  1. ASRS 仅为筛查工具，确诊需专业临床访谈与病史追溯\n  2. 症状需在 12 岁前出现并持续 6 个月以上，且影响社会功能\n  3. 需排除焦虑、抑郁、睡眠障碍等导致的注意力问题`,
    };
  },
  calc_audit(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8", "i9", "i10"];
    let total = 0;
    keys.forEach((key) => {
      const value = h.num(key);
      total += key === "i9" || key === "i10"
        ? value >= 4 ? 4 : value >= 2 ? 2 : 0
        : value;
    });
    const grade = total <= 7 ? "低危饮酒" : total <= 15 ? "危险饮酒" : total <= 19 ? "有害饮酒" : "酒精依赖可能";
    return {
      value: `AUDIT 总分 = ${total} / 40 分\n饮酒风险分级：${grade}`,
      warn: total >= 16 ? "AUDIT ≥16 分：提示有害饮酒，建议专科评估并提供戒酒干预" : "",
      note: `判读标准：\n  0-7 分 低危饮酒\n  8-15 分 危险饮酒，建议简短干预\n  16-19 分 有害饮酒，需进一步评估\n  ≥20 分 酒精依赖可能，建议戒断治疗与随访\n注意：\n  1. 第 1-8 题 0-4 分，第 9-10 题 0/2/4 分计分\n  2. 总分 ≥8 分提示存在有害饮酒\n  3. 需结合肝功能、社会功能与戒断症状综合判断`,
    };
  },
  calc_ganzoni(h) {
    const weight = h.num("weight");
    const target = h.num("target_hb");
    const actual = h.num("actual_hb");
    const store = h.num("store") || 500;
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    if (!(target > 0) || !(actual > 0)) return { error: "目标 Hb 与实际 Hb 必须>0 g/L" };
    const deficit = weight * (target - actual) * 0.24 + store;
    const rounded = Math.round(deficit / 100) * 100;
    const sessions = Math.ceil(rounded / 200);
    return {
      value: `补铁总量 = ${CALC_NUM(deficit, 0)} mg（建议取整 ${rounded} mg）\n按每次 200 mg 计算 ≈ ${sessions} 次`,
      warn: target - actual <= 0 ? "实测 Hb 已达目标值，仅需补充铁储备" : "",
      note: `公式（Ganzoni）：\n  补铁总量(mg) = 体重 × (目标Hb - 实际Hb) [g/L] × 0.24 + 铁储备(500 mg)\n  = ${CALC_NUM(weight, 1)} × (${CALC_NUM(target, 0)} - ${CALC_NUM(actual, 0)}) × 0.24 + ${CALC_NUM(store, 0)} = ${CALC_NUM(deficit, 0)} mg\n\n注意：\n  1. 静脉铁剂单次一般 100-200 mg（蔗糖铁），每周 2-3 次\n  2. 首次给药需备抢救设备并观察 30 分钟\n  3. 活动性感染、严重肝病、铁过载者禁用\n  4. 补充后 2-4 周复查血常规与网织红细胞`,
    };
  },
  calc_nutrition(h) {
    const age = h.num("age");
    const weight = h.num("weight");
    const height = h.num("height");
    const factor = h.num("factor") || 1.2;
    if (!(weight > 0) || !(height > 0)) return { error: "体重与身高必须>0" };
    const male = !CALC_GIRL(h);
    const bmr = male
      ? 66.5 + 13.75 * weight + 5.003 * height - 6.775 * age
      : 655.1 + 9.563 * weight + 1.85 * height - 4.676 * age;
    const need = bmr * factor;
    return {
      value: `基础代谢 BMR ≈ ${CALC_NUM(bmr, 0)} kcal/日\n每日能量需求 ≈ ${CALC_NUM(need, 0)} kcal（活动系数 ${CALC_NUM(factor, 3)}）\n建议蛋白质 ${CALC_NUM(weight * 1.0, 0)} - ${CALC_NUM(weight * 1.5, 0)} g/日`,
      warn: need > 0 && weight > 0 && need / weight > 40 ? "能量需求 >40 kcal/kg/日，注意再喂养综合征风险，需缓慢加量" : "",
      note: `公式（Harris-Benedict）：\n  男：BMR = 66.5 + 13.75×体重 + 5.003×身高 - 6.775×年龄\n  女：BMR = 655.1 + 9.563×体重 + 1.850×身高 - 4.676×年龄\n  每日能量 = BMR × 活动系数\n活动系数：1.2 久坐 / 1.375 轻度 / 1.55 中度 / 1.725 重度 / 2.0 极重\n\n注意：\n  1. 重症患者可用 25-30 kcal/kg 简化估算\n  2. 蛋白质：一般 1.0-1.2 g/kg，重症/烧伤可达 1.5-2.0 g/kg\n  3. 再喂养综合征高危者（BMI<16、长期摄入不足）需监测磷、钾、镁`,
    };
  },
  calc_phq9(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8", "i9"];
    let total = 0;
    keys.forEach((key) => { total += h.num(key); });
    const grade = total <= 4 ? "无抑郁症状" : total <= 9 ? "轻度抑郁" : total <= 14 ? "中度抑郁" : total <= 19 ? "中重度抑郁" : "重度抑郁";
    const suicide = h.num("i9");
    return {
      value: `PHQ-9 总分 = ${total} / 27 分\n抑郁程度：${grade}`,
      warn: suicide >= 1 ? `第 9 题（自伤念头）${suicide} 分：需立即评估自杀风险并转介心理/精神科` : "",
      note: `判读标准：\n  0-4 分 无抑郁　5-9 分 轻度　10-14 分 中度\n  15-19 分 中重度　20-27 分 重度\n注意：\n  1. ≥10 分建议进一步临床评估并考虑治疗\n  2. 第 9 题任何非 0 分均须单独评估自杀风险\n  3. 建议 2 周后复评以观察变化`,
    };
  },
  calc_gad7(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6", "i7"];
    let total = 0;
    keys.forEach((key) => { total += h.num(key); });
    const grade = total <= 4 ? "无焦虑症状" : total <= 9 ? "轻度焦虑" : total <= 14 ? "中度焦虑" : "重度焦虑";
    return {
      value: `GAD-7 总分 = ${total} / 21 分\n焦虑程度：${grade}`,
      warn: total >= 15 ? "GAD-7 ≥15 分：重度焦虑，建议专科评估并考虑药物治疗" : "",
      note: `判读标准：\n  0-4 分 无焦虑　5-9 分 轻度　10-14 分 中度　≥15 分 重度\n注意：\n  1. ≥10 分建议进一步评估并制定干预方案\n  2. 需排除躯体疾病、药物或物质所致的焦虑\n  3. 建议与 PHQ-9 联合筛查，焦虑抑郁常共病`,
    };
  },
  calc_madrs(h) {
    const keys = ["i1", "i2", "i3", "i4", "i5", "i6", "i7", "i8", "i9", "i10"];
    let total = 0;
    keys.forEach((key) => { total += h.num(key); });
    const grade = total <= 6 ? "正常或无抑郁" : total <= 19 ? "轻度抑郁" : total <= 34 ? "中度抑郁" : "重度抑郁";
    const suicide = h.num("i10");
    return {
      value: `MADRS 总分 = ${total} / 60 分\n抑郁程度：${grade}`,
      warn: suicide >= 4 ? "自杀观念条目评分高，需立即评估自杀风险并加强看护" : "",
      note: `判读标准：\n  0-6 分 正常　7-19 分 轻度　20-34 分 中度　≥35 分 重度\n注意：\n  1. 由临床医师访谈评定，10 个条目各 0-6 分\n  2. 第 10 项为自杀观念，需单独记录与处置\n  3. 常用于抗抑郁治疗疗效随访，减分 ≥50% 视为有效`,
    };
  },
  open_pump_calc(h) {
    return CALC_FORMULAS.calc_micropump(h);
  },
  open_kcl_calc(h) {
    const weight = h.num("body_weight");
    const now = h.num("k_now");
    const target = h.num("k_target");
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    if (!(now > 0)) return { error: "实测血钾必须>0 mmol/L" };
    if (!(target > 0)) return { error: "目标血钾必须>0 mmol/L" };
    const deficit = (target - now) * weight * 0.3;
    const need = Math.max(deficit, 0);
    const maxRate = 10;
    const hours = need > 0 ? (need / maxRate) : 0;
    return {
      value: `估算补钾量 ≈ ${CALC_NUM(need, 1)} mmol（氯化钾 ≈ ${CALC_NUM(need * 0.7455, 0)} g）\n按外周静脉 ≤10 mmol/h：输注时长 ≥ ${CALC_NUM(Math.max(hours, 1), 1)} 小时`,
      warn: now < 3 ? "血钾 <3.0 mmol/L：需心电监护，静脉补钾并每 2-4 小时复查血钾" : now > 5.5 ? "血钾 >5.5 mmol/L：暂停补钾并评估高钾血症处理" : "",
      note: `公式（估算）：缺钾量(mmol) ≈ (目标血钾 - 实测血钾) × 体重 × 0.3\n  = (${CALC_NUM(target, 1)} - ${CALC_NUM(now, 1)}) × ${CALC_NUM(weight, 1)} × 0.3 = ${CALC_NUM(need, 1)} mmol\n换算：1 g 氯化钾 ≈ 13.4 mmol K⁺（本结果按 0.7455 g/mmol 估算）\n\n补钾原则：\n  1. 见尿补钾：尿量 >30 ml/h 方可补钾\n  2. 浓度：外周静脉 ≤0.3%（约 40 mmol/L），中心静脉可至 0.6%\n  3. 速度：外周 ≤10 mmol/h，中心静脉 ≤20 mmol/h，严禁静推\n  4. 每日补钾总量一般 3-6 g（重症可达 8-12 g）\n注意：低镁血症会阻碍补钾效果，需同时纠正低镁`,
    };
  },
  open_pediatric_dose_calc(h) {
    const adult = h.num("adult_dose");
    const weight = h.num("weight");
    const age = h.num("age");
    if (!(adult > 0)) return { error: "成人剂量必须>0 mg" };
    if (!(weight > 0)) return { error: "小儿体重必须>0 kg" };
    const byWeight = (adult * weight) / 70;
    const byAgeFactor = age > 0 ? adult * Math.min(1, (age + 12) / 36) : 0;
    const young = age < 2;
    const calculated = young ? byWeight * 0.8 : byWeight;
    const final = Math.min(calculated, adult);
    const capped = calculated > adult;
    return {
      value: `按体重折算剂量 ≈ ${CALC_NUM(final, 1)} mg\n（成人剂量 ${CALC_NUM(adult, 1)} mg，${CALC_NUM(weight, 1)} kg）${byAgeFactor ? `\n按年龄折算参考 ≈ ${CALC_NUM(byAgeFactor, 1)} mg` : ""}`,
      warn: capped ? "折算值超过成人剂量，已自动按成人剂量上限封顶" : weight > 40 ? "体重接近成人，仍需核对成人单次和每日剂量上限" : "",
      note: `常用折算方法：\n  1. 按体重：小儿剂量 = 成人剂量 × 小儿体重 / 70 = ${CALC_NUM(adult, 1)} × ${CALC_NUM(weight, 1)} / 70 = ${CALC_NUM(byWeight, 1)} mg\n${byAgeFactor ? `  2. 按年龄（Young 公式）：成人剂量 × (年龄 + 12) / 36 = ${CALC_NUM(byAgeFactor, 1)} mg\n` : ""}  3. 按体表面积：剂量 = 成人剂量 × 小儿体表面积 / 1.73 （最准确）\n\n注意：\n  1. 结果已强制不超过成人剂量，并需继续核对儿童单次及每日最大剂量\n  2. 新生儿、早产儿肝肾功能未成熟，需进一步减少并按日龄调整\n  3. 毒副作用大的药物（如氨基糖苷类、抗癫痫药）建议监测血药浓度\n  4. 具体剂量以药品说明书与儿科学教材为准`,
    };
  },
  open_unit_converter(h) {
    const value = h.num("value");
    const from = String(h.str("from_unit") || "").trim();
    const to = String(h.str("to_unit") || "").trim();
    if (!from || !to) return { error: "请填写原单位与目标单位（如 mg/dL → mmol/L）" };
    const table = [
      ["血糖", "mg/dl", "mmol/l", 0.0555], ["肌酐", "mg/dl", "umol/l", 88.4],
      ["总胆固醇", "mg/dl", "mmol/l", 0.0259], ["甘油三酯", "mg/dl", "mmol/l", 0.0113],
      ["胆红素", "mg/dl", "umol/l", 17.1], ["尿素", "mg/dl", "mmol/l", 0.1665],
      ["血钙", "mg/dl", "mmol/l", 0.25], ["尿酸", "mg/dl", "umol/l", 59.48],
      ["白蛋白", "g/l", "g/dl", 0.1],
    ];
    const norm = (unit) => unit.toLowerCase().replace(/\s+/g, "").replace(/μ/g, "u").replace(/µ/g, "u").replace(/毫摩尔/g, "mmol").replace(/微摩尔/g, "umol");
    const f = norm(from);
    const t = norm(to);
    const hits = table.filter((row) => (row[1] === f && row[2] === t) || (row[1] === t && row[2] === f));
    if (hits.length) {
      const lines = hits.map((row) => {
        const forward = row[1] === f;
        const result = forward ? value * row[3] : value / row[3];
        return `  ${row[0]}：${CALC_NUM(value, 4)} ${from} = ${CALC_NUM(result, 4)} ${to}`;
      });
      return {
        value: lines.join("\n"),
        note: `换算方向：${from} → ${to}\n${lines.join("\n")}\n\n备注：同一对单位在不同项目中的换算系数不同，故按项目分别列出，请按检测项目取值\n常用系数：\n  血糖 mg/dL → mmol/L：×0.0555（÷18）\n  肌酐 mg/dL → μmol/L：×88.4\n  总胆固醇 ×0.0259　甘油三酯 ×0.0113\n  胆红素 ×17.1　尿素 ×0.1665　血钙 ×0.25　尿酸 ×59.48\n  白蛋白 g/L → g/dL：÷10`,
      };
    }
    const generic = [
      ["kg", "lb", 2.20462], ["cm", "inch", 0.393701], ["inch", "cm", 2.54],
      ["c", "f", 1], ["g/l", "mg/dl", 100],
    ];
    const genericHit = generic.find((row) => (row[0] === f && row[1] === t) || (row[0] === t && row[1] === f));
    if (genericHit) {
      const forward = genericHit[0] === f;
      let result;
      if (genericHit[0] === "c" && genericHit[1] === "f") result = forward ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;
      else result = forward ? value * genericHit[2] : value / genericHit[2];
      return {
        value: `${CALC_NUM(value, 4)} ${from} = ${CALC_NUM(result, 4)} ${to}`,
        note: `换算方向：${from} → ${to}\n结果：${CALC_NUM(value, 4)} ${from} = ${CALC_NUM(result, 4)} ${to}\n\n支持单位：kg↔lb、cm↔inch、℃↔℉、g/L↔mg/dL 及常用检验项目单位\n提示：检验项目单位换算请使用标准写法，如 mg/dL、mmol/L、μmol/L`,
      };
    }
    return { error: `暂不支持 ${from} → ${to} 的换算，请检查单位写法` };
  },
  open_sodium_calc(h) {
    const weight = h.num("body_weight");
    const now = h.num("na_now");
    const target = h.num("na_target");
    if (!(weight > 0)) return { error: "体重必须>0 kg" };
    if (!(now > 0)) return { error: "实测血钠必须>0 mmol/L" };
    if (!(target > 0)) return { error: "目标血钠必须>0 mmol/L" };
    const female = CALC_GIRL(h);
    const factor = female ? 0.5 : 0.6;
    const change = target - now;
    const deficit = change * weight * factor;
    const nacl = deficit * 0.0585;
    const maxRate = now < 120 ? 8 : 10;
    const minHours = change > 0 ? change / maxRate : 0;
    return {
      value: change > 0
        ? `估算钠缺失 ≈ ${CALC_NUM(deficit, 1)} mmol（氯化钠 ≈ ${CALC_NUM(nacl, 2)} g）\n达到所选目标血钠并按 ≤${maxRate} mmol/L/24h 限速，理论最短纠正时间 ≥ ${CALC_NUM(minHours, 1)} 小时`
        : `目标血钠不高于实测值，不计算补钠总量${change < 0 ? "，应按低钠/正常钠血症病因处理或限水" : ""}`,
      warn: now < 120 ? "血钠 <120 mmol/L：重度低钠，需在有监测条件下处理；伴抽搐、意识改变时按规范使用 3% 高渗盐水小剂量冲击并频繁复测" : change < 0 ? "目标血钠低于实测值，本计算不生成补钠量" : "",
      note: `公式：缺钠量仅作为估算\n  钠缺失(mmol) = (目标血钠 - 实测血钠) × 体重 × 系数；男 0.6、女 0.5\n  = (${CALC_NUM(target, 1)} - ${CALC_NUM(now, 1)}) × ${CALC_NUM(weight, 1)} × ${factor} = ${CALC_NUM(deficit, 1)} mmol\n\n纠正与限速：\n  1. 慢性低钠通常 ≤8 mmol/L/24h；高风险或一般成人不超过 8-10 mmol/L/24h\n  2. 理论最短时间仅由目标变化量/限速计算，不能把估算钠缺失总量一次性补入\n  3. 有严重神经症状时可用 3% 高渗盐水 100-150 ml 于 10-20 分钟静脉输注，复评神经症状与血钠；通常目标为先行提高约 4-6 mmol/L\n  4. 每 2-4 小时复查血钠，出现纠正过快时及时停止并评估降钠处理\n\n注意：补钠同时需查找病因（利尿剂、SIADH、心衰、甲减、肾上腺功能不全等）`,
    };
  },
  calc_burn_area(h) {
    const regions = [["头部", "head"], ["颈部", "neck"], ["胸部", "chest"], ["腹部", "abdomen"], ["背部", "back"], ["左臂", "left_arm"], ["右臂", "right_arm"], ["左腿", "left_leg"], ["右腿", "right_leg"], ["会阴", "perineum"]];
    let total = 0;
    const detail = [];
    regions.forEach(([label, key]) => { const v = h.num(key); total += v; detail.push(`  ${label}：${CALC_NUM(v, 1)}%`); });
    const grade = total < 10 ? "轻度烧伤" : total < 30 ? "中度烧伤" : total < 50 ? "重度烧伤" : "特重度烧伤";
    return {
      value: `烧伤面积 TBSA = ${CALC_NUM(total, 1)}%\n烧伤程度：${grade}`,
      warn: total >= 20 ? "TBSA ≥20%：需按烧伤补液公式（Parkland：4 ml × 体重kg × TBSA%，前 8 小时补一半）进行液体复苏" : "",
      note: `各部位面积：\n${detail.join("\n")}\n\n中国新九分法（成人）：\n  头颈 9%（头 6% + 颈 3%）\n  双上肢 18%（各 9%）\n  躯干 27%（前 13% + 后 13% + 会阴 1%）\n  双下肢 46%（含臀部 5%，各 23%）\n\n补液估算（Parkland 公式）：\n  第一个 24 小时乳酸林格液 = 4 ml × 体重(kg) × TBSA%\n  前 8 小时输入总量的一半，后 16 小时输入其余一半\n  第二个 24 小时按胶体与电解质调整\n注意：\n  1. 儿童、老年人及特殊部位（面部、手、会阴、呼吸道）烧伤需结合临床综合判断\n  2. 手部、面部、会阴烧伤及 III 度烧伤面积 >5% 均需住院治疗`,
    };
  },
};

function flattenGuidelines() {
  const ysc = (DATA.content_guidelines_ysc && DATA.content_guidelines_ysc.items) || [];
  const v343 = (DATA.content_guidelines_v343 && DATA.content_guidelines_v343.items) || [];
  const items = state.guidelineRecords || [...ysc, ...v343];
  return items.length ? items : Object.values(DATA.guidelines || {}).flat();
}

const LIST_PAGE_SIZE = 240;
const searchableMetaCache = new WeakMap();
const searchWarmCache = new WeakSet();
const searchWarmKeys = new Set();
const searchWarmQueue = [];
let searchWarmupScheduled = false;

function normalizeSearchQuery(value) {
  const text = String(value ?? "").trim().toLowerCase();
  const compact = text.replace(/\s+/g, "");
  return { text, compact, needsCompact: compact !== text };
}

// 每条记录只序列化、转小写和算首字母一次，后续输入直接复用。
function searchMetaFor(item) {
  if (!item || typeof item !== "object") {
    const text = String(item ?? "").toLowerCase();
    return {
      text,
      lightText: text,
      name: text,
      initials: "",
      looseInitials: "",
      nameInitials: "",
      nameLooseInitials: "",
      nameLength: text.length,
      compactText: null,
      lightCompactText: null,
      source: null,
    };
  }
  let meta = searchableMetaCache.get(item);
  if (meta) return meta;
  const name = String(item.name || "").toLowerCase();
  const initials = pinyinInitialsOf(pinyinSourceText(item)).toLowerCase();
  const nameInitials = pinyinInitialsOf(String(item.name || "")).toLowerCase();
  const lightParts = [];
  Object.entries(item).forEach(([key, value]) => {
    if (key === "search" || key === "markdown") return;
    const visit = (entry) => {
      if (entry === undefined || entry === null) return;
      if (Array.isArray(entry)) {
        entry.slice(0, 40).forEach(visit);
        return;
      }
      if (typeof entry === "object") return;
      const text = String(entry).trim();
      if (text) lightParts.push(text.length > 240 ? text.slice(0, 240) : text);
    };
    visit(value);
  });
  const lightText = `${lightParts.join(" ")}\u0001${initials}`.toLowerCase();
  meta = {
    text: null,
    lightText,
    name,
    initials,
    looseInitials: initials.replace(/^[^a-z0-9]+/, ""),
    nameInitials,
    nameLooseInitials: nameInitials.replace(/^[^a-z0-9]+/, ""),
    nameLength: String(item.name || "").length,
    compactText: null,
    lightCompactText: null,
    source: item,
  };
  searchableMetaCache.set(item, meta);
  return meta;
}

// 排序权重：名称完全命中 > 名称开头 > 名称包含 > 名称拼音首字母 > 仅正文命中
// 中文与拼音查询一视同仁，保证「类风湿」这类查询把「类风湿关节炎」顶到第一条
function searchRankMeta(meta, query, compact) {
  const name = meta.name;
  if (name) {
    if (name === query || name === compact) return 0;
    if (name.startsWith(query) || (compact !== query && name.startsWith(compact))) return 1;
    if (name.includes(query) || (compact !== query && name.includes(compact))) return 2;
  }
  if (compact) {
    if (meta.nameInitials.startsWith(compact) || meta.nameLooseInitials.startsWith(compact)) return 3;
    if (meta.nameInitials.includes(compact)) return 4;
  }
  return 5;
}

function searchSort(a, b) {
  if (a.weight !== b.weight) return a.weight - b.weight;
  // 都是名称命中时，名字越短离查询越近（糖尿病 > 糖尿病酮症酸中毒）
  if (a.weight <= 2 && a.length !== b.length) return a.length - b.length;
  return a.index - b.index;
}

function searchMetaMatches(meta, q, compact, needsCompact, full = false) {
  if (full && meta.text === null) meta.text = JSON.stringify(meta.source).toLowerCase();
  const text = full ? meta.text : meta.lightText;
  let hit = text.includes(q);
  if (!hit && needsCompact) {
    if (full && meta.compactText === null) meta.compactText = text.replace(/\s+/g, "");
    if (!full && meta.lightCompactText === null) meta.lightCompactText = text.replace(/\s+/g, "");
    hit = (full ? meta.compactText : meta.lightCompactText).includes(compact);
  }
  return hit;
}

function searchable(items, query, fields) {
  const { text: q, compact, needsCompact } = normalizeSearchQuery(query);
  if (!q) return items;
  const lightMatched = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const meta = searchMetaFor(item);
    if (!searchMetaMatches(meta, q, compact, needsCompact)) continue;
    const rank = searchRankMeta(meta, q, compact);
    lightMatched.push({ item, index, weight: rank === 5 ? 5 : rank, length: meta.nameLength });
  }
  // 名称、拼音等强匹配存在时，不再把仅正文命中的弱相关条目混进结果。
  const direct = lightMatched.filter((entry) => entry.weight <= 4);
  if (direct.length) return direct.sort(searchSort).map((entry) => entry.item);
  if (lightMatched.length) return lightMatched.sort(searchSort).map((entry) => entry.item);
  if (q.length < 2) return [];
  const fullMatched = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const meta = searchMetaFor(item);
    if (!searchMetaMatches(meta, q, compact, needsCompact, true)) continue;
    fullMatched.push({ item, index, weight: 6, length: meta.nameLength });
  }
  return fullMatched.sort(searchSort).map((entry) => entry.item);
}

function moreResultsHtml(key, total, shown) {
  return total > shown
    ? `<button class="more-btn" data-action="list-more" data-list-more="${esc(key)}">显示更多（还有 ${total - shown} 条）</button>`
    : "";
}

function pageSearchResults(key, filtered) {
  const configured = Number(state.listLimit[key]);
  const limit = Math.max(LIST_PAGE_SIZE, Number.isFinite(configured) && configured > 0 ? configured : LIST_PAGE_SIZE);
  const shown = Math.min(filtered.length, limit);
  return { items: filtered.slice(0, shown), shown, total: filtered.length, moreHtml: moreResultsHtml(key, filtered.length, shown) };
}

// 空闲时分片预热长列表，避免第一次输入时集中做几万次序列化。
function scheduleSearchWarmup() {
  if (searchWarmupScheduled || !searchWarmQueue.length) return;
  searchWarmupScheduled = true;
  const run = (deadline) => {
    searchWarmupScheduled = false;
    const started = performance.now();
    while (searchWarmQueue.length) {
      const task = searchWarmQueue[0];
      while (task.index < task.items.length) {
        searchMetaFor(task.items[task.index]);
        task.index += 1;
        if ((deadline && deadline.timeRemaining() < 2) || performance.now() - started > 6) break;
      }
      if (task.index < task.items.length) break;
      searchWarmQueue.shift();
    }
    scheduleSearchWarmup();
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 0);
}

function warmSearchCache(items, key = "") {
  if (key && searchWarmKeys.has(key)) return;
  if (!Array.isArray(items) || !items.length || searchWarmCache.has(items)) return;
  searchWarmCache.add(items);
  if (key) searchWarmKeys.add(key);
  searchWarmQueue.push({ items, index: 0 });
  scheduleSearchWarmup();
}

// 列表局部刷新：搜索时只换左侧列表和右侧详情，搜索框本身保留在原位。
// 输入框不被重建，输入法组词就不会被打断，中文/首字母输入无需回车即可出结果。
function updateDataShell(shell, { rowsHtml, detailHtml, countText }) {
  const scroll = shell.querySelector(".list-scroll, .orders-list-scroll, .tool-items");
  if (scroll && rowsHtml !== undefined) {
    const top = scroll.scrollTop;
    scroll.innerHTML = rowsHtml;
    scroll.scrollTop = top;
  }
  const pane = shell.querySelector(".detail-pane, .tool-detail");
  if (pane && detailHtml) pane.innerHTML = detailHtml;
  const count = shell.querySelector("[data-shell-count]");
  if (count && countText) count.textContent = countText;
}

function bindListRows(key, handler, root = document) {
  root.querySelectorAll(`[data-list-key='${key}']`).forEach((button) => button.addEventListener("click", () => handler(button)));
}

function dataLayout({ key, title, subtitle, items, searchPlaceholder, listMeta, detail, listTitle, nav = "", bindNav = null, actions = "", afterDetail = null, bindActions = null }) {
  const query = queryFor(key);
  const filtered = searchable(items, query, ["name", "category", "department", "main_diagnosis", "description"]);
  let selectedIndex = Number.isInteger(state.selected[key]) ? state.selected[key] : 0;
  if (selectedIndex >= items.length || selectedIndex < 0) selectedIndex = 0;
  if (query && filtered.length && !filtered.includes(items[selectedIndex])) selectedIndex = items.indexOf(filtered[0]);
  const selectedItem = items[selectedIndex] || items[0];
  if (selectedItem) state.selected[key] = selectedIndex;
  const indexOfItem = new Map(items.map((item, index) => [item, index]));
  const page = pageSearchResults(key, filtered);
  const rowsHtml = page.items.length ? page.items.map((item) => {
    const originalIndex = indexOfItem.get(item);
    const titleText = listTitle ? listTitle(item, originalIndex) : (item.name || item.code || `条目 ${originalIndex + 1}`);
    return `<button class="list-row ${originalIndex === selectedIndex ? "active" : ""}" data-list-key="${key}" data-list-index="${originalIndex}"><div class="row-title"><span>${esc(titleText)}</span></div><div class="row-meta">${esc(listMeta(item))}</div></button>`;
  }).join("") + page.moreHtml : '<div class="empty-list">没有匹配条目</div>';
  const detailHtml = selectedItem ? detail(selectedItem, selectedIndex) : '<div class="detail-placeholder">选择左侧条目查看详情</div>';
  const onRowClick = (button) => {
    const index = Number(button.dataset.listIndex);
    state.selected[key] = index;
    document.querySelectorAll(`[data-list-key='${key}']`).forEach((item) => item.classList.toggle("active", item === button));
    const selected = items[index];
    const pane = document.querySelector("#content .detail-pane");
    if (pane) pane.innerHTML = selected ? detail(selected, index) : '<div class="detail-placeholder">选择左侧条目查看详情</div>';
    if (pane && selected && afterDetail) afterDetail(pane, selected, index);
  };
  const shell = document.querySelector(`#content [data-shell="${key}"]`);
  if (shell && document.querySelector(`#${key}-search`)) {
    updateDataShell(shell, { rowsHtml, detailHtml, countText: `${filtered.length} 条结果` });
    bindListRows(key, onRowClick, shell);
    const pane = shell.querySelector(".detail-pane");
    if (pane && selectedItem && afterDetail) afterDetail(pane, selectedItem, selectedIndex);
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead(title, subtitle, actions || '<button class="outline-btn" data-action="copy-detail">复制当前</button>')}
    <div class="panel data-layout" data-shell="${key}">
      <div class="data-list"><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="${key}-search" value="${esc(query)}" placeholder="${esc(searchPlaceholder)}"></label>${nav ? `<div class="order-filter-stack">${nav}</div>` : ""}<div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 条结果</span></div></div><div class="list-scroll">${rowsHtml}</div></div>
      <div class="detail-pane">${detailHtml}</div>
    </div>`;
  if (bindNav) bindNav();
  if (bindActions) bindActions();
  if (afterDetail && selectedItem) { const pane = document.querySelector("#content .detail-pane"); if (pane) afterDetail(pane, selectedItem, selectedIndex); }
  document.querySelector(`#${key}-search`)?.addEventListener("input", (event) => rerenderSearch(key, event));
  document.querySelector(`#${key}-search`)?.addEventListener("keydown", (event) => submitLocalSearch(key, event));
  bindListRows(key, onRowClick);
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => { const current = items[state.selected[key]] || selectedItem; if (current) copyText(detailPlainText(current), "当前内容已复制"); });
  restoreSearchFocus(key);
}

function detailPlainText(item) {
  return Object.entries(item).filter(([key]) => key !== "func").map(([key, value]) => `${key}: ${key === "references" ? (value || []).map(refPlainText).join("\n\n") : typeof value === "string" ? value : JSON.stringify(value)}`).join("\n\n");
}

const RICH_TEXT_RE = /\[(h1|h2|b|center|img)\]/;
function detailImg(src) {
  const map = (typeof window !== "undefined" && window.__YSC_IMG__) || null;
  const resolved = (map && map[src]) || src;
  return `<img class="detail-img" loading="lazy" src="${esc(String(resolved).trim())}" alt="">`;
}
function detailValue(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "string") return RICH_TEXT_RE.test(value) ? formatText(value) : esc(value).replace(/\n/g, "<br>");
  if (Array.isArray(value)) {
    return `<div class="detail-list">${value.map((item) => `<div class="detail-item">${detailValue(item)}</div>`).join("")}</div>`;
  }
  if (typeof value === "object") {
    return `<div class="detail-fields">${Object.entries(value).map(([key, item]) => `<div class="detail-field"><span class="detail-field-label">${esc(key)}</span><div>${detailValue(item)}</div></div>`).join("")}</div>`;
  }
  return esc(String(value));
}

const ORDER_FIELD_LABELS = {
  summary: "疾病概要",
  symptoms: "症状 / 主诉",
  diagnostic_points: "诊断要点",
  diagnosis: "诊断",
  category: "疾病分类",
  physical_exam: "体格检查",
  lab_tests: "实验室检查",
  aux_exam: "辅助检查",
  iv_meds: "静脉用药",
  iv_drugs: "静脉用药",
  infusion: "静脉用药",
  oral_meds: "口服用药",
  oral_drugs: "口服用药",
  oral_medication: "口服用药",
  content: "医嘱内容",
  medication_ref: "常用药物参考",
  referral: "住院 / 转诊提示",
  clinical_tips: "临床提示",
  guideline_ref: "参考指南",
  treatment: "治疗方案",
  management: "管理与随访",
  emergency: "紧急处理",
  nursing: "护理要点",
  diet: "饮食指导",
  differential: "鉴别诊断",
  tcm_fangji: "中医方剂",
  emergency_process: "急救流程",
  iv_meds_extra: "静脉用药（专项）",
  oral_meds_extra: "口服用药（专项）",
  acupuncture: "针灸治疗",
  tcm_fa: "中医治法",
  tcm_xue: "针灸穴位",
  tcm_show: "中医辨证表现",
  tcm_rehab: "中医康复方案",
  emergency_flow: "急救流程",
  precautions: "注意事项",
  treatment_note: "治疗说明",
  notes: "执行要点",
  department: "所属部门",
  order_group: "医嘱分组",
  path: "分类路径",
};

// 桌面 v3.30（临床工具整合版）13 栏显示名：键序与字面逐字取自 EXE 内的 key/label 平行表
// D.asummary…anotes. → u疾病概述…u注意事项.
// 只在「临床工具整合版-v3.29」来源（DOM .src-default）生效，其余三个来源沿用原栏名。
const V330_FIELD_LABELS = {
  summary: "疾病概述",
  symptoms: "常见症状",
  diagnosis: "诊断要点",
  physical_exam: "体格检查",
  lab_tests: "建议检查",
  nursing: "护理要点",
  diet: "饮食指导",
  infusion: "输液方案",
  oral_medication: "口服药物",
  treatment: "治疗原则",
  management: "处理方法",
  emergency: "院前急救/紧急处理",
  notes: "注意事项",
};

function orderFieldLabel(key) {
  if (state.orderSource === "default" && V330_FIELD_LABELS[key]) return V330_FIELD_LABELS[key];
  return ORDER_FIELD_LABELS[key] || key;
}

// ── 临床医嘱：本地编辑 + 收藏（存在 localStorage，不改动 data/*.json） ──────
const ORDER_EDIT_STORAGE = "speed-diagnosis-order-edits";
const ORDER_FAV_STORAGE = "speed-diagnosis-order-favorites";
const orderEdits = readStorage(ORDER_EDIT_STORAGE, {}) || {};
const orderFavorites = new Set((readStorage(ORDER_FAV_STORAGE, []) || []).filter((value) => typeof value === "string"));

// 名称 + 分类路径在本数据集里唯一（1954 条记录，同名校验后无重复键），用它当稳定主键
function orderKey(item) {
  if (!item) return "";
  return `${String(item.name || "").trim()}||${String(item.path || item.department || "").trim()}`;
}
function orderHasEdit(item) {
  const patch = orderEdits[orderKey(item)];
  return Boolean(patch && Object.keys(patch).length);
}
function isFavoriteOrder(item) {
  return orderFavorites.has(orderKey(item));
}
function mergeOrder(item) {
  const patch = orderEdits[orderKey(item)];
  return patch && Object.keys(patch).length ? { ...item, ...patch } : item;
}
function persistOrderEdits() {
  try { localStorage.setItem(ORDER_EDIT_STORAGE, JSON.stringify(orderEdits)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
}
function persistOrderFavorites() {
  try { localStorage.setItem(ORDER_FAV_STORAGE, JSON.stringify([...orderFavorites])); } catch { /* 同上 */ }
}
function toggleFavoriteOrder(item) {
  const key = orderKey(item);
  if (!key) return false;
  if (orderFavorites.has(key)) orderFavorites.delete(key);
  else orderFavorites.add(key);
  persistOrderFavorites();
  return orderFavorites.has(key);
}

function orderBodyKeys(item) {
  const excluded = new Set(["name", "category", "department", "order_group", "path", "func", "references", "medication_ref_table", "pinyin", "icd10"]);
  return [
    "summary", "symptoms", "diagnostic_points", "diagnosis", "physical_exam", "lab_tests",
    "treatment", "medication_ref", "infusion", "oral_medication", "management", "referral",
    "emergency", "notes", "clinical_tips", "nursing", "diet", "differential", "guideline_ref",
    "tcm_fangji",
    ...Object.keys(item),
  ].filter((key, index, all) => !excluded.has(key) && all.indexOf(key) === index);
}

// 编辑 / 收藏按钮放在页头（右上角），详情栏本身只负责展示内容
let orderFocus = { original: null, merged: null, editing: false };

function orderHeadToolbar(original, merged, editing) {
  if (!original) return "";
  if (editing) {
    return `<button class="primary-btn" data-action="order-save">保存</button><button class="outline-btn" data-action="order-cancel">取消</button>`;
  }
  const favorite = isFavoriteOrder(original);
  const edited = orderHasEdit(original);
  return `<button class="outline-btn" data-action="order-edit">✎ 编辑</button><button class="outline-btn fav-btn${favorite ? " on" : ""}" data-action="order-fav">${favorite ? "★ 已收藏" : "☆ 收藏"}</button>${edited ? '<button class="outline-btn" data-action="order-revert">↺ 还原原始内容</button><span class="detail-pill edited-pill">已编辑</span>' : ""}`;
}

function mountOrderHeadTools(original, merged, editing = false) {
  orderFocus = { original, merged, editing };
  const host = document.querySelector("#order-head-tools");
  if (!host) return;
  host.innerHTML = orderHeadToolbar(original, merged, editing);
  host.querySelector("[data-action='order-edit']")?.addEventListener("click", startOrderEdit);
  host.querySelector("[data-action='order-fav']")?.addEventListener("click", toggleOrderFavorite);
  host.querySelector("[data-action='order-revert']")?.addEventListener("click", () => revertOrderEdit(orderFocus.original));
  host.querySelector("[data-action='order-save']")?.addEventListener("click", saveOrderEdit);
  host.querySelector("[data-action='order-cancel']")?.addEventListener("click", cancelOrderEdit);
}

function orderPaneEl() {
  return document.querySelector("#content .detail-pane");
}

function startOrderEdit() {
  const { original, merged } = orderFocus;
  const pane = orderPaneEl();
  if (!original || !pane) return;
  pane.innerHTML = `<div class="order-pane-body">${orderEditMarkup(merged, original)}</div>`;
  resetOrderPaneScroll(pane);
  mountOrderHeadTools(original, merged, true);
}

function cancelOrderEdit() {
  const { original } = orderFocus;
  const pane = orderPaneEl();
  if (!original || !pane) return;
  const restored = mergeOrder(original);
  const view = orderDisplayItem(original, restored);
  pane.innerHTML = orderPaneHtml(original, restored);
  bindOrderSourceSelect(pane);
  mountOrderHeadTools(original, view, false);
}

function saveOrderEdit() {
  const { original } = orderFocus;
  const pane = orderPaneEl();
  if (!original || !pane) return;
  const key = orderKey(original);
  const patch = {};
  const nameInput = pane.querySelector("[data-edit-name]");
  if (nameInput) {
    const value = nameInput.value.trim();
    if (value && value !== String(original.name || "")) patch.name = value;
  }
  pane.querySelectorAll("[data-edit-key]").forEach((field) => {
    const fieldKey = field.dataset.editKey;
    const parsed = field.dataset.editArray === "1"
      ? field.value.split("\n").map((line) => line.trim()).filter(Boolean)
      : field.value.replace(/\s+$/, "");
    if (JSON.stringify(parsed) !== JSON.stringify(original[fieldKey])) patch[fieldKey] = parsed;
  });
  const next = { ...(orderEdits[key] || {}), ...patch };
  if (Object.keys(next).length) orderEdits[key] = next;
  else delete orderEdits[key];
  persistOrderEdits();
  invalidateOrderMergedRecords();
  showToast("已保存到本机");
  orderFocus.editing = false;
  renderModule();
}

function toggleOrderFavorite() {
  const { original, merged } = orderFocus;
  if (!original) return;
  const on = toggleFavoriteOrder(original);
  showToast(on ? `已收藏：${merged?.name || ""}` : `已取消收藏：${merged?.name || ""}`);
  const button = document.querySelector("#order-head-tools [data-action='order-fav']");
  if (button) {
    button.textContent = on ? "★ 已收藏" : "☆ 收藏";
    button.classList.toggle("on", on);
  }
  refreshOrdersFavoriteUi();
  if (state.ordersFavOnly) renderModule();
}

// ── 临床医嘱 · 参考专著（夜班宝典 / 临床实践手册）──────────────────────────
// 交互与医速查1.0.12「疾病速查」一致：疾病标题右侧出现胶囊按钮，点击弹出居中模态窗，
// 弹窗内展示「临床医嘱处方 + 注意事项与警示要点」，正文不再并入参考专著内容。
let orderRefCache = null;

function orderRefList(item) {
  return Array.isArray(item?.references) ? item.references.filter((ref) => ref && ref.book) : [];
}

function orderRefBadges(item) {
  const refs = orderRefList(item);
  if (!refs.length) { orderRefCache = null; return ""; }
  orderRefCache = { refs, name: item.name || item.title || "" };
  return `<span class="ref-book-badges">${refs.map((ref, index) => `<button type="button" class="ref-book-badge-btn" data-ref-badge="${index}" title="查看《${esc(ref.book)}》实战医嘱与注意事项"><span class="ref-badge-icon">📖</span><span class="ref-badge-name">${esc(ref.book)}</span></button>`).join("")}</span>`;
}

function refInline(text) {
  return esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
}

// 轻量 markdown 渲染：标题 / 粗体 / 有序无序列表 / 表格 / 引用 / 分隔线
function refMarkdown(text) {
  const lines = String(text ?? "").replace(/\r/g, "").split("\n");
  const out = [];
  let list = null;
  let para = [];
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const closePara = () => { if (para.length) { out.push(`<p>${para.join("<br>")}</p>`); para = []; } };
  const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) { closePara(); closeList(); continue; }
    if (line.startsWith("|") && /^\|[\s:|-]+\|?$/.test((lines[i + 1] || "").trim())) {
      closePara(); closeList();
      const head = cells(line);
      const body = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) { body.push(cells(lines[i])); i += 1; }
      i -= 1;
      out.push(`<div class="ref-table-wrap"><table class="ref-table"><thead><tr>${head.map((cell) => `<th>${refInline(cell)}</th>`).join("")}</tr></thead><tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${refInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) { closePara(); closeList(); out.push(`<div class="ref-h">${refInline(heading[1])}</div>`); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { closePara(); closeList(); out.push('<hr class="ref-hr">'); continue; }
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet) {
      closePara();
      if (list !== "ul") { closeList(); out.push('<ul class="ref-list">'); list = "ul"; }
      out.push(`<li>${refInline(bullet[1])}</li>`);
      continue;
    }
    const ordered = line.match(/^(\d+)\s*[.、)]\s+(.*)$/);
    if (ordered) {
      closePara();
      if (list !== "ol") { closeList(); out.push('<ol class="ref-list">'); list = "ol"; }
      out.push(`<li>${refInline(ordered[2])}</li>`);
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) { closePara(); closeList(); out.push(`<div class="ref-quote">${refInline(quote[1])}</div>`); continue; }
    closeList();
    para.push(refInline(line));
  }
  closePara(); closeList();
  return out.join("");
}

function refPlainText(ref) {
  const parts = [`《${ref.book}》${ref.title ? ` · ${ref.title}` : ""}`];
  (ref.prescriptions || []).forEach((item) => {
    if (item.title) parts.push(item.title);
    if (item.content) parts.push(item.content);
  });
  if (ref.notesText) parts.push(`注意事项与警示要点\n${ref.notesText}`);
  else if ((ref.notes || []).length) parts.push(`注意事项与警示要点\n${ref.notes.map((note, index) => `${index + 1}. ${String(note).replace(/^>\s*/, "")}`).join("\n")}`);
  return parts.join("\n\n");
}

function openOrderRefModal(index) {
  const ref = orderRefCache?.refs?.[Number(index)];
  if (!ref) return;
  const rx = (ref.prescriptions || []).filter((item) => item && (item.title || item.content));
  // notes 里可能夹带 markdown（### 标题 / 表格），只走 refInline 会把符号原样显示出来
  const notesArr = (ref.notes || []).map((note) => String(note).replace(/^>\s*/, ""));
  const notesHasMd = notesArr.some((note) => /(?:^|\n)\s*#{1,6}\s|\|\s*[-:]{2,}/.test(note));
  const notes = ref.notesText
    ? `<div class="ref-markdown">${refMarkdown(ref.notesText)}</div>`
    : notesArr.length
      ? (notesHasMd
        ? `<div class="ref-markdown">${refMarkdown(notesArr.join("\n"))}</div>`
        : `<ol class="ref-notes-list">${notesArr.map((note) => `<li>${refInline(note)}</li>`).join("")}</ol>`)
      : "";
  const body = `${rx.length ? `<section class="ref-section"><div class="ref-section-label">📋 临床医嘱</div><div class="ref-rx-list">${rx.map((item, rxIndex) => `<div class="ref-rx-card"><div class="ref-rx-header"><span class="ref-rx-title">${refInline(item.title || `处方 ${rxIndex + 1}`)}</span><button type="button" class="ref-rx-copy-btn" data-ref-rx="${rxIndex}">复制处方</button></div><div class="ref-rx-body ref-markdown">${refMarkdown(item.content)}</div></div>`).join("")}</div></section>` : ""}${notes ? `<section class="ref-section"><div class="ref-section-label">⚠️ 注意事项与警示要点</div>${notes}</section>` : ""}`;
  const modal = showModal(`《${ref.book}》${ref.title ? ` · ${ref.title}` : ""}`, body || '<div class="detail-placeholder">该专著条目暂无详细内容</div>');
  modal.querySelector(".modal")?.classList.add("ref-modal");
  const head = modal.querySelector(".modal-head");
  head?.querySelector("[data-action='close-modal']")?.insertAdjacentHTML("beforebegin", '<button type="button" class="ref-copy-all-btn">复制全部医嘱</button>');
  head?.querySelector(".ref-copy-all-btn")?.addEventListener("click", () => copyText(refPlainText(ref), "参考专著内容已复制"));
  modal.querySelectorAll("[data-ref-rx]").forEach((button) => button.addEventListener("click", () => {
    const item = rx[Number(button.dataset.refRx)];
    if (item) copyText(`${item.title || ""}\n${item.content || ""}`.trim(), "处方已复制");
  }));
}

// ── 同名多版本条目 · 分段 ─────────────────────────────────────────────────
// 临智宝等来源把「同名不同科室」的正文合并进同一条记录，用
// 【另一版本 · 科室 / 分类】 作为分隔标记。合并后同一个面板里会出现
// 两组「方案1／药物1／诊断要点」，看起来就是重复内容。
// 这里按标记把每个字段切成「主版本 + 各版本段落」，面板一次只显示一个版本。
const ORDER_VERSION_MARK = "\u3010\u53e6\u4e00\u7248\u672c";
const ORDER_VERSION_SPLIT = /\u3010\u53e6\u4e00\u7248\u672c(?:\s*\u00b7\s*([^\u3011]+))?\u3011/;

function orderVersionSplit(value) {
  if (typeof value !== "string" || value.indexOf(ORDER_VERSION_MARK) < 0) return null;
  const parts = value.split(ORDER_VERSION_SPLIT);
  // 部分来源（如医速查）只写【另一版本】不带科室名，这里自动补一个可读的版本名
  let altTotal = 0;
  for (let i = 1; i < parts.length; i += 2) if (!String(parts[i] || "").trim()) altTotal += 1;
  const versions = new Map();
  let altIndex = 0;
  for (let i = 1; i < parts.length; i += 2) {
    let label = String(parts[i] || "").trim();
    if (!label) {
      altIndex += 1;
      label = altTotal === 1 ? "另一版本" : `另一版本${altIndex}`;
    }
    if (!versions.has(label)) versions.set(label, []);
    versions.get(label).push(String(parts[i + 1] || "").trim());
  }
  if (!versions.size) return null;
  return { main: String(parts[0] || "").trim(), versions };
}

// 记录里出现过的全部版本名（按首次出现顺序）
function orderVersionLabels(item, keys) {
  const labels = [];
  keys.forEach((key) => {
    const split = orderVersionSplit(item[key]);
    if (!split) return;
    split.versions.forEach((bodies, label) => { if (!labels.includes(label)) labels.push(label); });
  });
  return labels;
}

// 同病名但不同科室/分类的记录在左侧是独立条目，这里把它们作为版本项接入同一面板
function orderSiblingVersionKey(name) {
  const full = String(name || "").trim();
  if (!full) return "";
  if (/高热惊厥|热性惊厥/.test(full)) return "clinical:热性惊厥";
  const bridgeTcmAlias = (key) => {
    if (!key) return "";
    return ORDER_TCM_ALIAS_LOOKUP.get(key)
      || ORDER_TCM_ALIAS_LOOKUP.get(orderDiseaseLookupKey(orderDiseaseReduceName(key)))
      || "";
  };
  // 中医病名与常用西医病名归入同一个版本键，例如 不寐/失眠、消渴/糖尿病。
  const tcm = orderTcmCanonical(full);
  const tcmAlias = bridgeTcmAlias(orderDiseaseLookupKey(tcm.label));
  if (tcmAlias) return `disease:${tcmAlias}`;
  const exact = orderDiseaseExactLookupKey(full);
  if (exact && ORDER_DISEASE_EXACT_ALIAS_LOOKUP.has(exact)) {
    const label = ORDER_DISEASE_EXACT_ALIAS_LOOKUP.get(exact);
    return bridgeTcmAlias(orderDiseaseLookupKey(label)) ? `disease:${bridgeTcmAlias(orderDiseaseLookupKey(label))}` : `alias:${label}`;
  }
  const base = orderBaseName(full);
  const baseKey = orderDiseaseLookupKeyCached(base);
  if (baseKey && ORDER_DISEASE_ALIAS_LOOKUP.has(baseKey)) {
    const label = ORDER_DISEASE_ALIAS_LOOKUP.get(baseKey);
    return bridgeTcmAlias(orderDiseaseLookupKey(label)) ? `disease:${bridgeTcmAlias(orderDiseaseLookupKey(label))}` : `alias:${label}`;
  }
  // 先按临床同义表识别“小儿/儿童 + 急性/慢性”等规范化名称，避免儿科版本落单
  const reducedKey = orderDiseaseLookupKey(orderDiseaseReduceName(full));
  if (reducedKey && ORDER_DISEASE_ALIAS_LOOKUP.has(reducedKey)) {
    const label = ORDER_DISEASE_ALIAS_LOOKUP.get(reducedKey);
    return bridgeTcmAlias(orderDiseaseLookupKey(label)) ? `disease:${bridgeTcmAlias(orderDiseaseLookupKey(label))}` : `alias:${label}`;
  }
  // 同病但仅年龄人群前缀不同，例如“小儿急性肾小球肾炎 / 急性肾小球肾炎”
  const ageNeutral = full.replace(/^(?:儿童期|新生儿期|儿童|小儿|婴幼儿|新生儿|成人|老年性|老年)/, "").trim();
  const ageKey = orderDiseaseLookupKey(orderBaseName(ageNeutral));
  if (ageNeutral !== full && ageKey && ageKey !== baseKey) {
    return `base:${ageKey}`;
  }
  return baseKey ? `base:${baseKey}` : "";
}

function orderSiblingVersionEntries(original) {
  const records = state.ordersRecords;
  if (!original || !Array.isArray(records) || !records.length) return [];
  const entries = [];
  // 版本维度按临床同义病名归并后，再按分科/分类路径聚合成一个版本；科内的型别交给「疾病分型」
  const key = orderSiblingVersionKey(original.name);
  if (!key) return entries;
  const byPath = new Map();
  records.forEach((record, index) => {
    // 同病但不同科室/分类路径都进入“版本”，中医条目也按规范病名参与归并。
    if (orderSiblingVersionKey(record?.name) !== key) return;
    const path = orderItemPath(record);
    if (!path) return;
    if (!byPath.has(path)) byPath.set(path, []);
    byPath.get(path).push({ index, record });
  });
  byPath.forEach((items, path) => {
    const self = items.find((item) => item.record === original);
    const preferred = self
      || items.find((item) => (orderGroupForIndex(item.index)?.items.length || 0) > 1)
      || items.find((item) => orderGroupForIndex(item.index))
      || items[0];
    const label = orderDisplayPath(preferred.record) || path;
    entries.push({ index: preferred.index, label, path, record: preferred.record, items });
  });
  return entries;
}

// 当前内容来源实际提供的版本，第三方来源没有同名内容时不借用默认库版本
function orderSourceVersionEntries(original, entries = orderSiblingVersionEntries(original)) {
  const sourceId = state.orderSource;
  const meta = orderSourceMeta(sourceId);
  if (!meta?.contentKey || !orderSourceData[sourceId]?.loaded) return entries;
  const scoped = [];
  entries.forEach((entry) => {
    const items = entry.items.filter((item) => orderSourceOptionVisible(sourceId, item.record));
    if (!items.length) return;
    const preferred = items.find((item) => item.record === original) || items[0];
    scoped.push({ ...entry, index: preferred.index, record: preferred.record, items });
  });
  return scoped;
}

// label 为空 = 主版本；含该版本段落就取该段，不含则原样保留主版本正文
function orderVersionValue(value, label) {
  if (Array.isArray(value)) {
    if (!label && !value.some((item) => orderVersionSplit(item))) return value;
    return value.map((item) => orderVersionValue(item, label)).filter((item) => item !== "" && item !== null && item !== undefined);
  }
  const split = orderVersionSplit(value);
  if (!split) return value;
  if (!label) {
    if (split.main) return split.main;
    // 主版本为空 = 整个栏目只有版本段落，取第一段兜底，任何内容都不会被藏起来
    const first = split.versions.values().next().value;
    return first && first.length ? first.join("\n\n") : value;
  }
  const bodies = split.versions.get(label);
  return bodies && bodies.length ? bodies.join("\n\n") : value;
}

// 版本 = 同一疾病在不同分科/分类路径下的记录，选择一个分科即切换整条记录
function orderVersionBar(entries, selectedIndex, disabled = false) {
  if (!entries.length) return "";
  const options = entries
    .map((entry) => `<option value="${entry.index}"${Number(entry.index) === Number(selectedIndex) ? " selected" : ""}>${esc(entry.label)}</option>`)
    .join("");
  const unavailable = disabled || entries.length < 2;
  const note = unavailable
    ? "当前内容来源暂无其他版本可切换"
    : `同病分科版本 · 共 ${entries.length} 个分科；切换分科后「疾病分型」跟随该分科`;
  return `<div class="order-source-bar order-version-bar"><label class="order-source-field"><span class="order-source-label">版本</span><select class="field-select" id="orders-version" aria-label="版本"${unavailable ? " disabled" : ""}>${options}</select></label><span class="detail-pill order-source-note">${esc(note)}</span></div>`;
}

// 回退：没有跨分科记录时，沿用正文里的【另一版本】分段
function orderBodyVersionBar(labels, selected, currentLabel) {
  if (!labels.length) return "";
  const primaryLabel = String(currentLabel || "").trim() || "当前分科";
  const options = [`<option value=""${selected ? "" : " selected"}>${esc(primaryLabel)}</option>`]
    .concat(labels.map((label) => `<option value="${esc(label)}"${selected === label ? " selected" : ""}>${esc(label)}</option>`))
    .join("");
  const note = `正文版本 · 共 ${labels.length + 1} 个版本`;
  return `<div class="order-source-bar order-version-bar"><label class="order-source-field"><span class="order-source-label">版本</span><select class="field-select" id="orders-version" aria-label="版本">${options}</select></label><span class="detail-pill order-source-note">${esc(note)}</span></div>`;
}

// ── 医速查来源 · 「常用药物参考」按医速查1.0.12原版渲染 ────────────────
// 数据来自 data/content_ysc_orders.json 的 medication_ref_table（逐字校验 0 差异）。
// 单元格保留原始 markdown（**粗体** / <br>），这里转成同样的 HTML。
function medCell(value) {
  return esc(value == null ? "" : value)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/&lt;br\s*\/?&gt;/g, "<br>");
}

function orderMedTableHtml(blocks, versionLabel) {
  if (!Array.isArray(blocks) || !blocks.length) return "";
  const isAlt = (block) => /【另一版本/.test(String(block.tag || ""));
  let use = versionLabel ? blocks.filter(isAlt) : blocks.filter((block) => !isAlt(block));
  if (!use.length) use = blocks; // 兜底：任何情况下都不隐藏内容
  const out = [];
  use.forEach((block) => {
    const tag = String(block.tag || "");
    if (tag && !isAlt(block)) out.push(`<div class="med-version-tag">${esc(tag)}</div>`);
    (block.items || []).forEach((item) => {
      if (item.t === "note") {
        out.push(`<div class="markdown-callout">${formatText(item.v)}</div>`);
      } else if (item.t === "text") {
        out.push(`<div class="detail-text">${formatText(item.v)}</div>`);
      } else if (item.t === "table") {
        const head = (item.header || []).map((cell) => `<th>${medCell(cell)}</th>`).join("");
        const body = (item.rows || []).map((row) => `<tr>${row.map((cell) => `<td>${medCell(cell)}</td>`).join("")}</tr>`).join("");
        out.push(`<div class="table-responsive"><table class="med-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
      }
    });
  });
  return out.join("");
}

// ── 桌面 v3.30 渲染规则（仅「临床工具整合版-v3.29」来源）──────
// 依据 v3.30 EXE 内 _insert_item / _insert_table：行首「标签：」上色加粗，竖线行按列对齐成表（首行表头）。
// 只做包裹，不改一字，不丢一行；未命中的行原样输出。
const V330_LABEL_RE = /^([^：:，。；\[\]]{1,14}[：:])/;
const V330_CJK_RE = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
function v330Cells(line) {
  return String(line).split("|").map((cell) => cell.trim());
}
function v330IsTableRow(line) {
  const text = String(line);
  if (!text.includes("|")) return false;
  const cells = v330Cells(text);
  return cells.length >= 2 && cells.every((cell) => cell && cell.length <= 70);
}
function v330Table(rows) {
  const cell = (value, tag) => `<${tag}>${formatText(value)}</${tag}>`;
  if (rows.length === 1) {
    return `<table class="detail-tbl"><tbody><tr>${v330Cells(rows[0]).map((value) => cell(value, "td")).join("")}</tr></tbody></table>`;
  }
  const head = `<thead><tr>${v330Cells(rows[0]).map((value) => cell(value, "th")).join("")}</tr></thead>`;
  const body = rows.slice(1).map((line) => `<tr>${v330Cells(line).map((value) => cell(value, "td")).join("")}</tr>`).join("");
  return `<table class="detail-tbl">${head}<tbody>${body}</tbody></table>`;
}
function v330Line(line) {
  const text = String(line);
  const match = text.match(V330_LABEL_RE);
  if (match && match[1].length < text.length && V330_CJK_RE.test(match[1])) {
    return `<strong class="t-num">${esc(match[1])}</strong>${formatText(text.slice(match[1].length))}`;
  }
  return formatText(text);
}
function v330Block(lines) {
  const out = [];
  let table = [];
  const flush = () => {
    if (!table.length) return;
    out.push(v330Table(table));
    table = [];
  };
  lines.forEach((line) => {
    if (v330IsTableRow(line)) { table.push(line); return; }
    flush();
    // 空行：<br> 写法会撑满一整行高，用药条目之间显得很空 → 压成固定小间距
    if (!String(line).trim()) {
      if (out.length && out[out.length - 1].indexOf("t-gap") < 0) out.push('<div class="t-gap"></div>');
      return;
    }
    out.push(`<div class="t-ln">${v330Line(line)}</div>`);
  });
  flush();
  return out.join("");
}
// 字符串 / 全字符串数组 → 同一段落流（与 v3.30 一致：整栏当一段文本渲染），表格行才能跨行连成一张表
function v330Flatten(value, lines) {
  if (typeof value === "string") {
    value.split("\n").forEach((line) => lines.push(line));
    return true;
  }
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    value.forEach((item) => item.split("\n").forEach((line) => lines.push(line)));
    return true;
  }
  return false;
}
function orderBodyHtml(value) {
  if (value === undefined || value === null || value === "") return "";
  const lines = [];
  if (v330Flatten(value, lines)) return v330Block(lines);
  if (Array.isArray(value)) {
    return `<div class="detail-list">${value.map((item) => `<div class="detail-item">${orderBodyHtml(item)}</div>`).join("")}</div>`;
  }
  if (typeof value === "object") return detailValue(value);
  return v330Block([String(value)]);
}

function orderDetail(item, versionLabel = "", displayName = "", sourceName = "") {
  item = orderMergedContentRecord(item, sourceName, displayName);
  const keys = orderBodyKeys(item);
  const asText = (v) => (v == null ? "" : (Array.isArray(v) ? v.join(" ") : String(v)));
  const NL = String.fromCharCode(10), CR = String.fromCharCode(13), TAB = String.fromCharCode(9);
  const flat = (v) => { let s = asText(v).split(NL).join(" ").split(CR).join(" ").split(TAB).join(" "); for (let g = 0; g < 6; g++) { const t = s.split("  ").join(" "); if (t === s) break; s = t; } return s.trim(); };
  const PUNC = "。；;，,、：:）)]}】」 　";
  const isDefaultSrc = state.orderSource === "default";
  const dpTxt = flat(item.diagnostic_points);
  const dxTxt = flat(item.diagnosis);
  const dxDuplicated = dpTxt !== "" && dpTxt === dxTxt;
  const dxRelabel = isDefaultSrc && dpTxt !== "" && !dxDuplicated;
  const rendered = [];
  const body = keys.map((key) => {
    if (key === "diagnosis" && dxDuplicated) return "";
    let value = versionLabel || orderVersionSplit(item[key]) ? orderVersionValue(item[key], versionLabel) : item[key];
    const label = key === "diagnosis" && dxRelabel ? "诊断依据" : orderFieldLabel(key);
    if (key === "medication_ref" && item.medication_ref_table) {
      const table = orderMedTableHtml(item.medication_ref_table, versionLabel);
      if (table) return `<div class="detail-section" data-field="medication_ref"><h3>${esc(label)}</h3><div class="detail-medtable">${table}</div></div>`;
    }
    if (value === undefined || value === null || value === "") {
      if (key === "nursing" || key === "diet" || key === "lab_tests") {
        return `<div class="detail-section" data-field="${key}"><h3>${esc(label)}</h3><div class="detail-text" style="color:#8a8a8a">（本条目暂未提供该项内容，请按临床常规处置）</div></div>`;
      }
      return "";
    }
    if (Array.isArray(value) && !value.length) return "";
    const raw = flat(value);
    if (raw.length >= 12) {
      if (rendered.indexOf(raw) >= 0) return "";
      let text = raw;
      let guard = 0;
      let changed = true;
      while (changed && guard++ < 20) {
        changed = false;
        let best = null;
        for (let k = 0; k < rendered.length; k++) {
          const prev = rendered[k];
          if (prev.length >= 12 && text.startsWith(prev) && (best === null || prev.length > best.length)) best = prev;
        }
        if (best !== null) {
          text = text.slice(best.length);
          while (text.length && PUNC.indexOf(text.charAt(0)) >= 0) text = text.slice(1);
          changed = true;
        }
      }      rendered.push(raw);
      if (text === "") return "";
      if (text !== raw) value = text;
    }
    const rich = state.orderSource === "default" ? orderBodyHtml(value) : detailValue(value);
    return `<div class="detail-section" data-field="${esc(key)}"><h3>${esc(label)}</h3><div class="detail-text">${rich}</div></div>`;
  }).join("");
  return `<h2 class="detail-title">${esc(displayName || item.name || item.content || "医嘱详情")}${orderRefBadges(item)}</h2><div class="detail-meta"><span class="detail-pill">${esc(orderDisplayPath(item))}</span></div>${body}`;
}
function orderEditableKeys(merged) {
  return orderBodyKeys(merged).filter((key) => merged[key] !== undefined && merged[key] !== null && String(merged[key]) !== "");
}

function orderEditMarkup(merged, original) {
  const raw = original || merged;
  const title = `<label class="edit-field"><span class="edit-label">疾病名称</span><input class="edit-input edit-title-input" data-edit-name="1" value="${esc(merged.name || "")}"></label>`;
  const fields = orderEditableKeys(merged).map((key) => {
    const value = merged[key];
    const text = Array.isArray(value) ? value.join("\n") : String(value ?? "");
    const rows = Math.min(16, Math.max(3, text.split("\n").length + 1));
    const lab = (state.orderSource === "default" && key === "diagnosis" && String(merged.diagnostic_points || "").trim() !== "") ? "诊断依据" : orderFieldLabel(key);
    return `<label class="edit-field"><span class="edit-label">${esc(lab)}</span><textarea class="edit-input" data-edit-key="${esc(key)}" data-edit-array="${Array.isArray(raw[key]) ? "1" : "0"}" rows="${rows}">${esc(text)}</textarea></label>`;
  }).join("");
  return `<h2 class="detail-title">✎ 编辑内容</h2>
    <div class="detail-meta"><span class="detail-pill">修改只保存在本机</span><span class="detail-pill">右上角「保存 / 取消」</span></div>
    ${title}
    <div class="order-edit-hint">每个条目一行，换行即分行；保存后左侧名称与右侧内容同步更新，原始数据不会被覆盖。</div>
    <div class="order-edit-form">${fields}</div>`;
}

function isOrderCategoryGroup(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    && Object.values(value).some((child) => Array.isArray(child));
}

function orderFilterOptions(source, records, department = "all") {
  const departments = [];
  const diseasePaths = [];
  const departmentSeen = new Set();
  const diseaseSeen = new Set();
  const matchesDepartment = (path) => department === "all" || path === department || path.startsWith(`${department} / `);
  const addDepartment = (path) => {
    if (!departmentSeen.has(path)) {
      departmentSeen.add(path);
      departments.push(path);
    }
  };
  const addDiseasePath = (path) => {
    if (path && matchesDepartment(path) && !diseaseSeen.has(path)) {
      diseaseSeen.add(path);
      diseasePaths.push(path);
    }
  };

  Object.entries(source.orders || {}).forEach(([name, value]) => {
    if (HIDDEN_ORDER_PATHS.has(name)) return;
    const group = isOrderCategoryGroup(value);
    if (Array.isArray(value) || group) addDepartment(name);
    if (group) Object.entries(value).forEach(([child, items]) => {
      if (Array.isArray(items)) addDiseasePath(`${name} / ${child}`);
    });
    else if (Array.isArray(value)) addDiseasePath(name);
  });

  // Keep every visible category path available even when a source branch has an irregular shape.
  records.forEach((item) => {
    const itemDepartment = String(item.department || item.category || item.path || "").split("-")[0].trim();
    const itemCategory = String(item.category || item.order_group || item.path || "").trim();
    if (itemDepartment) addDepartment(itemDepartment);
    if (itemCategory && !HIDDEN_ORDER_PATHS.has(item.path)) addDiseasePath(`${itemDepartment} / ${itemCategory}`);
  });
  const labelCounts = diseasePaths.reduce((counts, path) => {
    const label = path.split(" / ").pop();
    counts.set(label, (counts.get(label) || 0) + 1);
    return counts;
  }, new Map());
  const diseases = diseasePaths.map((path) => {
    const label = path.split(" / ").pop();
    return { value: path, label: labelCounts.get(label) > 1 ? path : label };
  });
  return { departments, diseases };
}

function orderFilterMatches(item, department, disease) {
  const path = String(item.path || "");
  const matchesDepartment = department === "all" || path === department || path.startsWith(`${department} / `);
  const matchesDisease = disease === "all" || path === disease || path.startsWith(`${disease} / `);
  return matchesDepartment && matchesDisease;
}

function orderItemPath(item) {
  return String(
    item?.path
      || [item?.department, item?.category, item?.order_group].filter(Boolean).join(" / ")
      || "未分类",
  ).trim();
}

function orderDisplayPath(item) {
  const rawPath = orderItemPath(item);
  const parts = rawPath.split(/\s*\/\s*/).map((part) => String(part || "").trim()).filter(Boolean);
  const department = String(item?.department || parts[0] || "").trim();
  const displayParts = [];
  parts.forEach((part, index) => {
    let value = part;
    if (department && index > 0) {
      if (value === department) return;
      if (value.startsWith(`${department}-`)) value = value.slice(department.length + 1).trim();
    }
    if (value && !displayParts.includes(value)) displayParts.push(value);
  });
  if (!displayParts.length) return department || rawPath;
  if (department && !displayParts.includes(department)) displayParts.unshift(department);
  return displayParts.join(" / ");
}

function orderBaseName(name) {
  const full = String(name || "").trim();
  let base = full;
  let changed = true;
  while (changed) {
    changed = false;
    const next = base.replace(/\s*[（(][^（）()]*[）)]\s*$/, "").trim();
    if (next && next !== base) {
      base = next;
      changed = true;
    }
  }
  return base || full;
}

function orderVariantName(name) {
  const full = String(name || "").trim();
  const base = orderBaseName(full);
  if (!full || full === base) return "";
  return full
    .slice(base.length)
    .trim()
    .replace(/^[（(]\s*/, "")
    .replace(/\s*[）)]$/, "")
    .trim();
}

// 疾病分型里的科室、急诊、急救、值班/速查等只是展示路径，不构成临床分型。
// 术后、恢复期、儿童等可能代表真实临床差异，不能放进这里，避免误并。
const ORDER_VARIANT_SCENE_WORDS = [
  "急诊抢救处理",
  "甲状腺乳腺外科",
  "神经内科",
  "神经外科",
  "泌尿外科",
  "肝胆外科",
  "胸外科",
  "妇产科",
  "精神心理",
  "耳鼻喉",
  "呼吸内科",
  "消化内科",
  "心血管内科",
  "内分泌",
  "感染科",
  "风湿免疫科",
  "血液科",
  "肾内科",
  "肿瘤科",
  "重症医学科",
  "儿科",
  "内科",
  "外科",
  "妇科",
  "产科",
  "眼科",
  "口腔",
  "皮肤科",
  "中医科",
  "急诊科",
  "院前急救",
  "急救",
  "急诊",
  "急症",
  "夜班",
  "值班",
  "速查",
  "抢救",
  "处理",
  "诊疗",
  "临床",
  "路径",
  "流程",
  "规范",
  "常规",
  "管理",
  "护理",
  "住院",
  "门诊",
  "患者",
  "疾病",
  "病种",
];

function orderVariantSceneRemainder(value) {
  let text = String(value || "").normalize("NFKC").trim();
  if (!text) return "";
  text = text.replace(/[\s\-—–_/／·、，,；;|｜+＋和及与（）()]+/g, "");
  let changed = true;
  while (changed && text) {
    changed = false;
    ORDER_VARIANT_SCENE_WORDS.forEach((word) => {
      if (!text.includes(word)) return;
      text = text.split(word).join("");
      changed = true;
    });
  }
  return text;
}

function orderVariantIsSceneOnly(value) {
  return Boolean(String(value || "").trim()) && !orderVariantSceneRemainder(value);
}

const ORDER_VARIANT_CONTENT_EXCLUDE = new Set([
  "name",
  "category",
  "department",
  "order_group",
  "path",
  "pinyin",
  "icd10",
  "source",
  "label",
  "source_total",
  "engine_total",
  "matched",
  "imported",
  "references",
  "medication_ref_table",
]);

// 疾病分型只要含有下列实质差异，即使正文高度相似也不能折叠。
const ORDER_VARIANT_SUBSTANTIVE_RE = /(?:[ⅠⅡⅢⅣVX]+型|[ⅠⅡⅢⅣVX]+度|[ⅠⅡⅢⅣVX]+期|I+型|I+度|I+期|[0-9]+型|[0-9]+度|[0-9]+期|NYHA|TI-RADS|CKD|G[1-5]A[1-3]|T[1-9][NM]?[0-9]?|N[0-3]M[0-1]|轻度|中度|重度|危重|高危|中危|低危|I级|II级|III级|IV级|一级|二级|三级|四级|术后|术前|切除后|根治术|介入后|支架后|置换后|修补后|保守|手术|介入|溶栓|抗凝|药物|胰岛素|口服药|静脉|肌注|妊娠|孕期|产后|哺乳|儿童|小儿|新生儿|婴幼儿|青少年|成人|老年|男|女|左侧|右侧|双侧|单侧|上肢|下肢|上段|中段|下段|前壁|下壁|后壁|前间壁|高侧壁|基底节|丘脑|脑叶|小脑|脑干|额叶|顶叶|颞叶|枕叶|胃|十二指肠|幽门|球后|结肠|直肠|空肠|回肠|肾型|关节型|腹型|单纯型|混合型|皮肤型|胃肠型|神经型|轮状病毒|诺如病毒|腺病毒|细菌|病毒|真菌|结核|支原体|衣原体|肺炎链球菌|金黄色葡萄球菌|溶血性链球菌|沙门菌|志贺菌|霍乱|寄生虫|原发性|继发性|急性|亚急性|慢性|晚期|中期|早期|复发|初发|再发|持续|阵发|代偿期|失代偿期|稳定期|急性期|恢复期|康复期|围手术期|型别|分型|发作|部分性|全面性|失神|肌阵挛|强直|痉挛|偏执型|紧张型|青春型|未分化型|衰退期|残留期|绒毛膜|输卵管|卵巢|腹腔|宫颈|子宫|阴道|流产|宫外孕|异位|前置|胎盘|脐带|羊水|胎儿|自然|人工|药物性|过敏性|感染性|缺血性|出血性|血栓性|栓塞性|阻塞性|梗阻性|穿孔|嵌顿|扭转|破裂|可复性|难复性|绞窄|开放|闭合|良性|恶性|癌前病变|转移|原位|浸润|非浸润|自身免疫|免疫|遗传|获得性|先天|后天|C[1-8]|T[1-9]|G[1-5]A[1-3]|Ⅰ|Ⅱ|Ⅲ|Ⅳ|V|X)/;
const ORDER_VARIANT_DUP_EXCLUDE = new Set([
  "name", "category", "department", "order_group", "path", "pinyin", "icd10",
  "source", "label", "source_total", "engine_total", "matched", "imported",
  "references", "medication_ref_table",
]);
function orderVariantDupText(record) {
  const values = [];
  const visit = (value) => {
    if (value == null) return;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      const text = String(value).normalize("NFKC").replace(/\s+/g, "").replace(/[，,；;、。：:（）()【】\[\]]/g, "");
      if (text) values.push(text);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([key, nested]) => {
        if (!ORDER_VARIANT_DUP_EXCLUDE.has(key)) visit(nested);
      });
    }
  };
  Object.entries(record || {}).forEach(([key, value]) => {
    if (!ORDER_VARIANT_DUP_EXCLUDE.has(key)) visit(value);
  });
  return values.join("\n");
}
function orderVariantDupBigrams(text) {
  const counts = new Map();
  if (!text || text.length < 2) return counts;
  for (let index = 0; index < text.length - 1; index += 1) {
    const gram = text.slice(index, index + 2);
    counts.set(gram, (counts.get(gram) || 0) + 1);
  }
  return counts;
}
function orderVariantDupScore(left, right) {
  if (!left || !right) return 0;
  if (left === right) return 1;
  const leftCounts = orderVariantDupBigrams(left);
  const rightCounts = orderVariantDupBigrams(right);
  if (!leftCounts.size || !rightCounts.size) return 0;
  let overlap = 0;
  let total = 0;
  leftCounts.forEach((count, gram) => {
    overlap += Math.min(count, rightCounts.get(gram) || 0);
    total += count;
  });
  rightCounts.forEach((count) => { total += count; });
  return total ? (2 * overlap) / total : 0;
}
function orderVariantNearAliasEquivalent(leftBase, rightBase) {
  if (!leftBase || !rightBase) return false;
  const shorter = leftBase.length <= rightBase.length ? leftBase : rightBase;
  const longer = leftBase.length > rightBase.length ? leftBase : rightBase;
  if (longer.length - shorter.length > 2) return false;
  let extra = "";
  let cursor = 0;
  for (let index = 0; index < longer.length; index += 1) {
    if (longer[index] === shorter[cursor]) {
      cursor += 1;
      continue;
    }
    extra += longer[index];
  }
  if (cursor !== shorter.length) return false;
  return /^[性病症疾部菌]+$/.test(extra);
}
// “三度房室传导阻滞”与“房室传导阻滞（三度）”等前后缀互置的同名写法。
function orderVariantSkeletonEquivalent(leftName, rightName) {
  const key = (value) => String(value || "").normalize("NFKC").replace(/[\s\-—–_/·、，,（）()的]/g, "");
  const left = key(orderVariantSceneRemainder(orderVariantName(leftName)) + orderBaseName(leftName));
  const right = key(orderVariantSceneRemainder(orderVariantName(rightName)) + orderBaseName(rightName));
  if (!left || !right || left === right) return Boolean(left) && left === right;
  // 同一组内疾病名与分型词位置互换（如“中风恢复期（气虚血瘀证）”与“中风（气虚血瘀证-恢复期）”），字序不同但用字相同。
  return [...left].sort().join("") === [...right].sort().join("");
}
// 部位/病原/术式等实质维度：两侧命中同一维度但取值不同，视为不同临床类型，不折叠。
const ORDER_VARIANT_CONFLICT_GROUPS = [
  ["左侧", "右侧", "双侧", "单侧"],
  ["上肢", "下肢", "上段", "中段", "下段"],
  ["前壁", "下壁", "后壁", "前间壁", "高侧壁"],
  ["基底节", "丘脑", "脑叶", "小脑", "脑干", "额叶", "顶叶", "颞叶", "枕叶"],
  ["十二指肠", "幽门", "球后", "结肠", "直肠"],
  ["膝关节", "髋关节", "踝关节", "肩关节", "肘关节", "腕关节", "颈椎", "胸椎", "腰椎"],
  ["肺叶", "肺段", "全肺"],
  ["肾结石", "输尿管", "膀胱"],
  ["宫颈", "子宫", "卵巢", "输卵管"],
  ["轮状病毒", "诺如病毒", "腺病毒", "细菌", "真菌", "结核", "支原体", "衣原体", "肺炎链球菌", "金黄色葡萄球菌"],
  ["原发性", "继发性"],
];
function orderVariantSubstantiveConflict(leftName, rightName) {
  const left = String(leftName || "").normalize("NFKC");
  const right = String(rightName || "").normalize("NFKC");
  return ORDER_VARIANT_CONFLICT_GROUPS.some((words) => {
    const leftHits = new Set(words.filter((word) => left.includes(word)));
    const rightHits = new Set(words.filter((word) => right.includes(word)));
    if (!leftHits.size || !rightHits.size) return false;
    return [...leftHits].some((word) => !rightHits.has(word))
      && [...rightHits].some((word) => !leftHits.has(word));
  });
}
function orderVariantStrongDuplicate(left, right, sameGroup) {
  if (!left || !right || left.record === right.record) return false;
  if (isTcmOrderRecord(left.record) || isTcmOrderRecord(right.record)) return false;
  // 脑梗死病因/部位/时间窗亚型必须保留在疾病分型中，不能被正文相似度折叠。
  const brainInfarctSubtype = /(?:小脑|分水岭|腔隙|腔隙性|大动脉粥样硬化|小动脉闭塞|多发性|纯运动|动脉粥样硬化|醒后卒中|大血管闭塞)/;
  if (/脑梗死|缺血性卒中/.test(left.name) && brainInfarctSubtype.test(left.name)) return false;
  if (/脑梗死|缺血性卒中/.test(right.name) && brainInfarctSubtype.test(right.name)) return false;
  const leftBase = orderDiseaseLookupKey(left.baseName);
  const rightBase = orderDiseaseLookupKey(right.baseName);
  if (!leftBase || !rightBase) return false;
  const leftVariant = String(left.variant || "").trim();
  const rightVariant = String(right.variant || "").trim();
  const leftCore = orderVariantSceneRemainder(leftVariant);
  const rightCore = orderVariantSceneRemainder(rightVariant);
  const leftSceneOnly = Boolean(leftVariant) && !leftCore;
  const rightSceneOnly = Boolean(rightVariant) && !rightCore;
  const sameBase = leftBase === rightBase;
  const sameCore = leftCore && rightCore && leftCore === rightCore;
  const synonymEquivalent = ORDER_VARIANT_SYNONYM_LOOKUP.has([leftBase, rightBase].sort().join("\u0000"));
  // 同一展示分组内，病名仅差“性/病/症”等虚词，或“三度XX / XX（三度）”分型位置互换时，视为同一医嘱。
  const aliasEquivalent = Boolean(sameGroup) && (orderVariantNearAliasEquivalent(leftBase, rightBase) || orderVariantSkeletonEquivalent(left.name, right.name));
  if (!sameBase && !synonymEquivalent && !sameCore && !aliasEquivalent) return false;
  const samePath = orderItemPath(left.record) === orderItemPath(right.record);
  if (!samePath) return false;
  const names = [left.baseName, right.baseName, left.variant, right.variant];
  const substantiveVariant = names.some((value) => ORDER_VARIANT_SUBSTANTIVE_RE.test(value || ""));
  const scenePair = (leftSceneOnly || !leftVariant) && (rightSceneOnly || !rightVariant);
  const tierWords = /(?:轻度|中度|重度|高危|中危|低危|I{1,3}度|[ⅠⅡⅢ1-3]度|I{1,4}期|[ⅠⅡⅢⅣ1-4]期|急性|亚急性|慢性)/g;
  const leftVariantTail = orderVariantSceneRemainder(leftVariant).replace(tierWords, "").trim();
  const rightVariantTail = orderVariantSceneRemainder(rightVariant).replace(tierWords, "").trim();
  const severityOnlyPair = !leftVariantTail && !rightVariantTail;
  if (sameBase && !scenePair && leftVariant !== rightVariant && substantiveVariant && !severityOnlyPair && !aliasEquivalent && !orderVariantNearAliasEquivalent(leftVariant, rightVariant)) return false;
  const leftText = orderVariantDupText(left.record);
  const rightText = orderVariantDupText(right.record);
  const score = orderVariantDupScore(leftText, rightText);
  const ratio = Math.max(leftText.length, rightText.length)
    ? Math.min(leftText.length, rightText.length) / Math.max(leftText.length, rightText.length)
    : 0;
  const clinicalTier = /(?:轻度|中度|重度|高危|中危|低危|I{1,3}度|[ⅠⅡⅢ1-3]度|I{1,4}期|[ⅠⅡⅢⅣ1-4]期|急性|亚急性|慢性)/;
  const substantiveCollisionWords = /(?:膝|髖|髋|踝|足|肩|肘|腕|手|颈椎|胸椎|腰椎|颅|脑|肺叶|肺段|胃|十二指肠|幽门|球后|结肠|直肠|上段|中段|下段|左侧|右侧|双侧|术前|术后|切除|根治|置换|妊娠|产后|儿童|小儿|新生儿|婴幼儿|成人|老年|病毒|细菌|真菌|结核|支原体|衣原体|原发性|继发性|转移|复发|T[1-9]|C[1-8]|L[1-5]|NYHA|TI-RADS)/;
  const severityPair = (clinicalTier.test(leftVariant) || clinicalTier.test(rightVariant)) &&
    !substantiveCollisionWords.test(leftVariant) && !substantiveCollisionWords.test(rightVariant);
  // 真正不同的部位/病原/术式/原发继发即使正文重合，也不能折叠。
  if (orderVariantSubstantiveConflict(left.name, right.name)) return false;
  // 同一分组内正文高度重合：分层、同义异写、场景前后缀差异都保留内容最完整的一条。
  if (score >= 0.995) return true;
  if (score >= 0.985 && ratio >= 0.9) return true;
  const tierPair = (clinicalTier.test(leftVariant) || clinicalTier.test(rightVariant)) && severityOnlyPair;
  if (tierPair && score >= 0.95 && ratio >= 0.9) return true;
  if (sameBase && severityPair && score >= 0.95 && ratio >= 0.92) return true;
  return score >= 0.97 && ratio >= 0.92;
}
function orderVariantContentLength(record) {
  let length = 0;
  const visit = (value) => {
    if (value == null) return;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      length += String(value).normalize("NFKC").replace(/\s+/g, "").length;
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([key, nested]) => {
        if (!ORDER_VARIANT_CONTENT_EXCLUDE.has(key)) visit(nested);
      });
    }
  };
  Object.entries(record || {}).forEach(([key, value]) => {
    if (!ORDER_VARIANT_CONTENT_EXCLUDE.has(key)) visit(value);
  });
  return length;
}

const __odlkCache = new Map();
function orderDiseaseLookupKeyCached(value) {
  const k = String(value == null ? "" : value);
  let v = __odlkCache.get(k);
  if (v === undefined) {
    v = orderDiseaseLookupKey(k);
    if (__odlkCache.size > 20000) __odlkCache.clear();
    __odlkCache.set(k, v);
  }
  return v;
}

function orderDiseaseLookupKey(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/^危急值[：:]\s*/, "")
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/[\s\-—–_/·、，,（）()的]/g, "")
    .trim();
}

function orderDiseaseExactLookupKey(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/^危急值[：:]\s*/, "")
    .replace(/\s+/g, "")
    .trim();
}

function orderDiseasePrimaryName(value) {
  return String(value || "").trim().split(/[·•]/)[0].trim();
}

function orderDiseaseCombinationKey(value) {
  const normalized = String(value || "")
    .normalize("NFKC")
    .replace(/^危急值[：:]\s*/, "")
    .replace(/\s+/g, "");
  const parts = normalized
    .split(/[\/、，,]|与|和|及/)
    .map((part) => orderDiseaseLookupKey(part))
    .filter(Boolean);
  const unique = [...new Set(parts)].sort();
  return unique.length > 1 ? unique.join("\u0001") : "";
}

const ORDER_DISEASE_COMBINATION_LABELS = new Map([
  ["痛风/高尿酸血症", "痛风/高尿酸血症"],
  ["雷诺病/雷诺现象", "雷诺病/雷诺现象"],
  ["体癣/股癣", "体癣/股癣"],
  ["鸡眼/胼胝", "鸡眼/胼胝"],
  ["心室颤动/心室扑动", "心室颤动/心室扑动"],
  ["包皮过长/包茎", "包皮过长/包茎"],
  ["伤寒/副伤寒", "伤寒/副伤寒"],
  ["正常分娩/产程管理", "正常分娩/产程管理"],
].map(([label, preferred]) => [orderDiseaseCombinationKey(label), preferred]));

function orderDiseaseCombinationLabel(value) {
  const key = orderDiseaseCombinationKey(value);
  if (!key) return "";
  return ORDER_DISEASE_COMBINATION_LABELS.get(key) || key.split("\u0001").join("/");
}

const ORDER_DISEASE_ALIAS_GROUPS = [
  ["房颤", ["房颤", "心房颤动", "心律失常-房颤", "心律失常-心房颤动"]],
  ["肾衰竭", ["肾衰竭", "肾功能衰竭"]],
  ["支气管扩张", ["支气管扩张", "支气管扩张症"]],
  ["梅尼埃病", ["梅尼埃病", "美尼尔综合征", "美尼尔病"]],
  ["泌尿系结石", ["泌尿系结石", "尿石症", "肾结石", "输尿管结石", "肾输尿管结石", "肾输尿管结石症", "肾结石/泌尿系结石"]],
  ["肺栓塞", ["肺栓塞", "肺血栓栓塞症"]],
  ["深静脉血栓", ["深静脉血栓", "深静脉血栓形成", "下肢深静脉血栓形成", "下肢深静脉血栓"]],
  ["糖尿病肾病", ["糖尿病肾病", "糖尿病肾脏疾病"]],
  ["冠心病", ["冠心病", "冠心病心绞痛", "心绞痛", "稳定型心绞痛", "不稳定型心绞痛", "不稳定性心绞痛"]],
  ["痔", ["痔", "痔疮"]],
  ["睑腺炎", ["睑腺炎", "麦粒肿"]],
  ["睑板腺囊肿", ["睑板腺囊肿", "霰粒肿"]],
  ["面神经炎", ["面神经炎", "面神经麻痹", "周围性面瘫", "贝尔面瘫", "特发性面神经麻痹"]],
  ["肩周炎", ["肩周炎", "肩关节周围炎", "冻结肩"]],
  ["高血压", ["高血压", "高血压病", "原发性高血压", "高血压疾病"]],
  ["高渗高血糖综合征", ["高渗高血糖综合征", "高渗高血糖状态", "高渗性高血糖状态"]],
  ["卵巢早衰", ["卵巢早衰", "早发性卵巢功能不全"]],
  ["矽肺", ["矽肺", "硅沉着病"]],
  ["尿路感染", ["尿路感染", "泌尿系感染", "泌尿系统感染", "泌尿道感染"]],
  ["结膜炎", ["结膜炎", "急性结膜炎", "红眼病"]],
  ["热性惊厥", ["热性惊厥", "高热惊厥"]],
  ["心肌梗死", ["心肌梗死", "ST段抬高型心肌梗死", "急性ST段抬高型心肌梗死", "ST段抬高型急性心肌梗死", "急性非ST段抬高型心肌梗死"]],
  ["慢性阻塞性肺疾病", ["慢性阻塞性肺疾病", "慢阻肺", "COPD"]],
  ["甲状腺功能亢进症", ["甲状腺功能亢进症", "甲状腺功能亢进", "甲亢"]],
  ["甲状腺功能减退症", ["甲状腺功能减退症", "甲状腺功能减退", "甲状腺功能减低症", "先天性甲状腺功能减退症", "先天性甲状腺功能减低症", "亚临床甲状腺功能减退症", "亚临床甲状腺功能减退", "甲减"]],
  ["消化性溃疡", ["消化性溃疡", "胃溃疡", "十二指肠溃疡"]],
  ["上呼吸道感染", ["上呼吸道感染", "急性上呼吸道感染", "感冒"]],
  ["脓毒症", ["脓毒症", "社区获得性脓毒症", "脓毒症与脓毒性休克"]],
  ["慢性肾脏病", ["慢性肾脏病"]],
  ["肝硬化", ["肝硬化"]],
  ["支气管哮喘", ["哮喘", "支气管哮喘", "儿童支气管哮喘", "小儿支气管哮喘", "儿童哮喘", "小儿哮喘", "重症哮喘", "哮喘急性发作", "小儿哮喘急性发作", "重症哮喘急性发作"]],
  ["心源性哮喘", ["心源性哮喘"]],
  ["肥胖症", ["肥胖症", "肥胖", "单纯性肥胖症", "单纯性肥胖"]],
  ["胆囊炎胆石症", ["胆囊炎", "胆囊炎胆石症", "急性胆囊炎胆石症", "胆囊炎/胆石症", "急性胆囊炎和胆石症", "胆囊结石与急性胆囊炎", "胆囊结石伴急性胆囊炎", "急性结石性胆囊炎"]],
  ["特发性震颤", ["特发性震颤", "原发性震颤"]],
  ["过敏性肺炎", ["过敏性肺炎", "外源性过敏性肺泡炎"]],
  ["痛风/高尿酸血症", ["痛风", "高尿酸血症", "痛风/高尿酸血症", "痛风与高尿酸血症", "高尿酸血症与痛风", "痛风性关节炎", "痛风石性慢性关节炎"]],
  ["高尿酸血症肾病", ["高尿酸血症肾病", "高尿酸肾病"]],
  ["结节病", ["结节病", "肺结节病"]],
  ["淋巴管肌瘤病", ["淋巴管肌瘤病", "肺淋巴管肌瘤病", "淋巴管平滑肌瘤病", "肺淋巴管平滑肌瘤病"]],
  ["半月板损伤", ["半月板损伤", "膝半月板损伤", "膝关节半月板损伤"]],
  ["交叉韧带损伤", ["交叉韧带损伤", "前交叉韧带损伤", "膝关节交叉韧带损伤", "膝关节交叉韧带断裂"]],
  ["胫腓骨骨折", ["胫腓骨骨折", "胫腓骨骨干骨折", "胫腓骨干骨折", "胫腓骨双骨折"]],
  ["宫颈癌", ["宫颈癌", "子宫颈癌"]],
  ["宫颈炎", ["宫颈炎", "子宫颈炎", "急性宫颈炎", "急性子宫颈炎"]],
  ["支气管炎", ["支气管炎", "气管支气管炎", "急性气管支气管炎"]],
  ["先天性心脏病", ["先天性心脏病", "小儿先天性心脏病"]],
  ["隐睾", ["隐睾", "小儿隐睾"]],
  ["过敏性紫癜", ["过敏性紫癜", "小儿过敏性紫癜"]],
  ["上消化道出血", ["上消化道出血", "急性上消化道出血", "上消化道出血急诊处理", "急性上消化道出血抢救流程"]],
  ["下消化道出血", ["下消化道出血", "下消化道出血急诊处理"]],
  ["肠息肉", ["肠息肉", "结肠息肉"]],
  ["药疹", ["药疹", "重症药疹"]],
  ["腹泻病", ["腹泻", "腹泻病", "慢性腹泻", "小儿腹泻", "小儿腹泻病", "儿童腹泻病"]],
  ["阵发性室上性心动过速", ["阵发性室上性心动过速", "室上性心动过速", "心律失常-阵发性室上性心动过速"]],
  ["房室传导阻滞", ["房室传导阻滞", "二度房室传导阻滞", "三度房室传导阻滞"]],
  ["再生障碍性贫血", ["再生障碍性贫血", "重型再生障碍性贫血", "非重型再生障碍性贫血"]],
  ["多发性肌炎/皮肌炎", ["多发性肌炎", "皮肌炎", "多发性肌炎/皮肌炎"]],
  ["ANCA相关血管炎", ["ANCA相关血管炎", "ANCA相关性血管炎"]],
  ["吸入性肺炎", ["吸入性肺炎", "吸入性肺炎/误吸"]],
  ["肺孢子菌肺炎", ["卡氏肺孢子菌肺炎", "肺孢子菌肺炎"]],
  ["结直肠癌", ["直肠癌", "结直肠癌"]],
  ["肥厚型心肌病", ["肥厚型心肌病", "心肌病-肥厚型心肌病", "心尖肥厚型心肌病"]],
  ["扩张型心肌病", ["扩张型心肌病", "心肌病-扩张型心肌病"]],
  ["病毒性肝炎", ["病毒性肝炎", "病毒性肝炎-急性", "慢性乙型病毒性肝炎", "慢性丙型病毒性肝炎"]],
  ["肾上腺皮质功能减退症", ["肾上腺皮质功能减退症", "肾上腺皮质功能减退"]],
  ["阵发性睡眠性血红蛋白尿症", ["阵发性睡眠性血红蛋白尿", "阵发性睡眠性血红蛋白尿症"]],
  ["嗜铬细胞瘤", ["嗜铬细胞瘤", "嗜铬细胞瘤危象"]],
  ["结节性甲状腺肿", ["结节性甲状腺肿", "单纯性/结节性甲状腺肿"]],
  ["化脓性腮腺炎", ["化脓性腮腺炎", "急性化脓性腮腺炎", "腮腺炎（急性化脓性）"]],
  ["前列腺炎", ["前列腺炎", "急性前列腺炎", "慢性前列腺炎", "急性/慢性前列腺炎"]],
  ["妊娠期贫血", ["妊娠期贫血", "妊娠合并贫血"]],
  ["支原体肺炎", ["支原体肺炎", "肺炎支原体肺炎", "小儿支原体肺炎", "小儿肺炎支原体肺炎", "儿童肺炎支原体肺炎"]],
  ["淋巴管平滑肌瘤病", ["淋巴管平滑肌瘤病", "肺淋巴管平滑肌瘤病", "淋巴管肌瘤病", "肺淋巴管肌瘤病"]],
  ["束支传导阻滞", ["束支传导阻滞", "左束支传导阻滞", "右束支传导阻滞"]],
  ["贲门黏膜撕裂综合征", ["贲门黏膜撕裂综合征", "食管贲门黏膜撕裂综合征"]],
  ["乙型肝炎病毒相关性肾炎", ["乙型肝炎病毒相关性肾炎", "乙型肝炎病毒相关性肾病", "乙肝病毒相关性肾炎", "乙肝病毒相关性肾病"]],
  ["血友病", ["血友病", "血友病A", "血友病B"]],
  ["药物诱发免疫性溶血性贫血", ["药物诱发的免疫性溶血性贫血", "药物诱发免疫性溶血性贫血"]],
  ["维生素D缺乏性佝偻病", ["维生素D缺乏性佝偻病", "营养性维生素D缺乏性佝偻病", "小儿营养性维生素D缺乏性佝偻病"]],
  ["口腔颌面部间隙感染", ["口腔颌面部间隙感染", "颌面部间隙感染"]],
  ["嗜酸性粒细胞增多症", ["嗜酸性粒细胞增多症", "嗜酸粒细胞增多症"]],
  ["前庭大腺囊肿", ["前庭大腺囊肿", "前庭大腺脓肿", "前庭大腺囊肿/脓肿"]],
  ["扁桃体肥大", ["扁桃体肥大", "慢性扁桃体炎/扁桃体肥大"]],
  ["消化道大出血", ["消化道大出血", "消化道大出血处理流程"]],
  ["上消化道大出血", ["上消化道大出血", "上消化道大出血抢救流程"]],
  ["下消化道大出血", ["下消化道大出血"]],
  ["智齿冠周炎", ["智齿冠周炎", "下颌智齿冠周炎"]],
  ["粒细胞缺乏伴发热", ["粒细胞缺乏伴发热", "中性粒细胞缺乏伴发热"]],
  ["颌骨骨折", ["颌骨骨折", "下颌骨骨折"]],
  ["乳腺导管内乳头状瘤", ["乳腺导管内乳头状瘤", "导管内乳头状瘤"]],
  ["关节脱位", ["关节脱位", "肩关节脱位", "肘关节脱位", "髋关节脱位"]],
  ["尿道损伤", ["尿道损伤", "前尿道损伤", "后尿道损伤"]],
  ["髋关节发育不良", ["髋关节发育不良", "发育性髋关节发育不良"]],
  ["结直肠息肉", ["结直肠息肉", "直肠息肉"]],
  ["射血分数保留的心力衰竭", ["射血分数保留的心力衰竭", "心力衰竭-射血分数保留"]],
  ["Lambert-Eaton综合征", ["Lambert-Eaton 肌无力综合征", "Lambert-Eaton综合征"]],
  ["股外侧皮神经病", ["股外侧皮神经炎", "股外侧皮神经病"]],
  ["肺朗格汉斯细胞组织细胞增生症", ["肺朗格汉斯细胞组织细胞增生症", "肺朗格汉斯细胞组织细胞增多症"]],
  ["原发性巨球蛋白血症", ["原发性巨球蛋白血症", "华氏巨球蛋白血症"]],
  ["根尖周炎", ["根尖周炎", "根尖脓肿", "根尖周脓肿", "根尖周炎/根尖脓肿", "根尖周炎/根尖周脓肿"]],
  ["膝关节侧副韧带损伤", ["膝关节侧副韧带损伤", "膝关节内侧副韧带损伤"]],
  ["纯红细胞再生障碍", ["纯红细胞再生障碍", "纯红细胞再生障碍性贫血"]],
  ["营养性巨幼细胞贫血", ["营养性巨幼细胞性贫血", "营养性巨幼细胞贫血", "小儿营养性巨幼细胞贫血"]],
  ["自身免疫性溶血性贫血", ["自身免疫性溶血性贫血", "温抗体型自身免疫性溶血性贫血"]],
  ["支气管肺曲霉病", ["变应性支气管肺曲霉病", "过敏性支气管肺曲霉病"]],
  ["嗜酸性粒细胞性肺炎", ["嗜酸粒细胞性肺炎", "嗜酸性粒细胞性肺炎"]],
  ["嗜酸性粒细胞性食管炎", ["嗜酸细胞性食管炎", "嗜酸粒细胞性食管炎"]],
  ["结肠憩室炎", ["结肠憩室炎", "结肠憩室病/憩室炎"]],
  ["腹膜透析相关性腹膜炎", ["腹膜透析相关腹膜炎", "腹膜透析相关性腹膜炎"]],
  ["色素性紫癜性皮肤病", ["色素性紫癜性皮病", "色素性紫癜性皮肤病"]],
  ["特应性皮炎", ["特应性皮炎", "湿疹/特应性皮炎"]],
  ["糖尿病乳酸酸中毒", ["糖尿病乳酸性酸中毒", "糖尿病乳酸酸中毒"]],
  ["高血压急症", ["高血压急症", "高血压急症/亚急症"]],
  ["伤寒/副伤寒", ["伤寒/副伤寒", "伤寒与副伤寒", "副伤寒", "副伤寒甲", "副伤寒乙"]],
  ["小舞蹈病", ["小舞蹈病", "舞蹈病"]],
  ["脑胶质瘤", ["脑胶质瘤", "胶质瘤"]],
  ["脓毒性休克", ["脓毒性休克", "脓毒症/脓毒性休克"]],
  ["慢性炎性脱髓鞘性多发性神经根神经病", ["慢性炎性脱髓鞘性多发性神经根神经病", "慢性炎症性脱髓鞘性多发性神经病"]],
  ["周期性瘫痪", ["低钾型周期性瘫痪", "高钾型周期性瘫痪", "正常钾型周期性瘫痪"]],
  ["卵巢囊肿蒂扭转", ["卵巢囊肿蒂扭转", "卵巢囊肿蒂扭转/破裂"]],
  ["粘连性肠梗阻", ["粘连性肠梗阻", "肠梗阻-粘连性"]],
  ["脾功能亢进", ["脾功能亢进", "脾功能亢进/脾大"]],
  ["食管平滑肌瘤", ["食管平滑肌瘤", "食管平滑肌瘤/食管良性肿瘤", "食管良性肿瘤与平滑肌瘤"]],
  ["脑出血", ["脑出血", "脑干出血", "小脑出血"]],
  ["灭鼠药中毒", ["鼠药中毒", "灭鼠药中毒", "灭鼠药中毒-抗凝血类", "抗凝血类灭鼠药中毒"]],
  ["非酒精性脂肪性肝病", ["非酒精性脂肪性肝病", "非酒精性脂肪性肝炎"]],
  ["代谢相关脂肪性肝病", ["代谢相关脂肪性肝病", "炎症性/代谢相关脂肪性肝病"]],
  ["慢性血栓栓塞性肺动脉高压", ["慢性血栓栓塞性肺动脉高压", "肺栓塞慢性血栓栓塞性肺动脉高压"]],
  ["诺如病毒胃肠炎", ["诺如病毒胃肠炎", "诺如病毒/轮状病毒胃肠炎"]],
  ["蛛网膜下腔出血", ["蛛网膜下腔出血", "创伤性蛛网膜下腔出血"]],
  ["闭角型青光眼", ["闭角型青光眼", "急性闭角型青光眼发作"]],
  ["葡萄膜炎", ["葡萄膜炎", "后葡萄膜炎"]],
  ["磨牙症", ["磨牙症", "夜磨牙症"]],
  ["乳腺癌", ["乳腺癌", "副乳腺癌"]],
  ["食管憩室病", ["食管憩室", "食管憩室炎"]],
  ["镇静催眠药/阿片类药物中毒", ["镇静催眠药/阿片类药物中毒", "镇静催眠药/阿片类中毒"]],
  ["跟腱断裂", ["跟腱病/跟腱断裂术后康复", "跟腱断裂术后康复", "跟腱断裂"]],
  ["肺结核", ["肺结核", "继发性肺结核", "肺结核（继发性，涂阳）", "继发性肺结核（涂阳）"]],
  ["盆底功能障碍", ["盆底功能障碍康复", "产后盆底功能障碍康复"]],
  ["布鲁菌病", ["布鲁菌病", "布鲁氏菌病"]],
  ["胆道蛔虫症", ["胆道蛔虫症", "胆道蛔虫病"]],
];

const ORDER_VARIANT_SYNONYM_PAIRS = new Set([
  "间质性肺病\u0000间质性肺疾病",
  "高血压病\u0000高血压",
  "巨幼细胞贫血\u0000巨幼细胞性贫血",
  "类风湿关节炎\u0000类风湿性关节炎",
  "盆腔炎\u0000盆腔炎性疾病",
  "小儿腹泻\u0000小儿腹泻病",
  "支气管扩张症\u0000支气管扩张",
  "ANCA相关性血管炎\u0000ANCA相关血管炎",
  "肾上腺皮质功能减退症\u0000肾上腺皮质功能减退",
  "布鲁菌病\u0000布鲁氏菌病",
  "干眼症\u0000干眼",
  "虫咬皮炎\u0000虫咬性皮炎",
  "胆道蛔虫症\u0000胆道蛔虫病",
  "阵发性睡眠性血红蛋白尿\u0000阵发性睡眠性血红蛋白尿症",
  "嗜酸性粒细胞增多症\u0000嗜酸粒细胞增多症",
  "糖尿病乳酸性酸中毒\u0000糖尿病乳酸酸中毒",
  "腹膜透析相关腹膜炎\u0000腹膜透析相关性腹膜炎",
  "产后抑郁症\u0000产后抑郁",
  "高渗高血糖状态\u0000高渗性高血糖状态",
  "亚临床甲状腺功能减退\u0000亚临床甲状腺功能减退症",
  "微小病变性肾病\u0000微小病变肾病",
  "特发性颅内压增高\u0000特发性颅内压增高症",
  "慢性嗜酸性粒细胞性肺炎\u0000慢性嗜酸粒细胞性肺炎",
  "无症状性心肌缺血\u0000无症状心肌缺血",
  "髌骨软化\u0000髌骨软化症",
  "营养性巨幼细胞贫血\u0000营养性巨幼细胞性贫血",
  "耳廓假性囊肿\u0000耳廓假囊肿",
  "单纯性肥胖\u0000单纯性肥胖症",
  "低颅压头痛\u0000低颅压性头痛",
  "原发性慢性肾上腺皮质功能减退\u0000原发性慢性肾上腺皮质功能减退症",
  "过敏性紫癜性肾炎\u0000过敏性紫癜肾炎",
  "癫痫全面性强直阵挛发作\u0000癫痫全面强直阵挛发作",
  "膝关节骨性关节炎\u0000膝关节骨关节炎",
  "髋关节骨性关节炎\u0000髋关节骨关节炎",
  "儿童支气管哮喘\u0000小儿支气管哮喘",
  "儿童癫痫\u0000小儿癫痫",
  "儿童哮喘\u0000小儿哮喘",
  "儿童腹泻病\u0000小儿腹泻病",
  "小儿泌尿道感染\u0000儿童泌尿道感染",
  "小儿缺铁性贫血\u0000儿童缺铁性贫血",
  "小儿功能性腹痛\u0000儿童功能性腹痛",
  "小儿热性惊厥\u0000儿童热性惊厥",
  "小儿急性感染性喉炎\u0000儿童急性感染性喉炎",
  "小儿急性阑尾炎\u0000儿童急性阑尾炎",
  "小儿心律失常\u0000儿童心律失常",
  "小儿维生素D缺乏性佝偻病\u0000儿童维生素D缺乏性佝偻病",
]);
// Only reviewed synonymous names; never use the broader disease-family aliases for deduplication.
const ORDER_REVIEWED_DUPLICATE_NAMES = [
  ["小脑出血", "脑出血（小脑）"],
  ["中风恢复期（气虚血瘀证）", "中风（气虚血瘀证-恢复期）"],
  ["冠心病PCI术后心脏康复", "冠心病PCI术后康复", "冠心病康复（PCI术后）"],
  ["腔隙性脑梗死（纯运动性）", "脑梗死（腔隙性，纯运动型）"],
  ["帕金森综合征（血管性）", "血管性帕金森综合征（神经）"],
  ["粘连性肩关节囊炎（冻结肩/肩周炎）", "冻结肩（肩周炎，骨科）"],
  ["肩袖损伤术后康复", "肩袖损伤术后系统康复"],
  ["支气管扩张症合并感染", "支气管扩张症伴感染"],
  ["关节炎康复（类风湿）", "类风湿关节炎康复"],
  ["消化性溃疡伴出血", "消化性溃疡并出血"],
  ["脑静脉窦血栓形成", "颅内静脉窦血栓（神经）"],
  ["慢性肾脏病3期", "慢性肾脏病（CKD3期）"],
  ["心律失常-室性早搏", "室性早搏"],
  ["癫痫全面强直阵挛发作", "癫痫（全面性强直阵挛发作，药物调整）"],
  ["慢性肾脏病5期（血液透析）", "慢性肾脏病5期（维持性血液透析）"],
  ["急性阑尾炎（保守治疗）", "急性阑尾炎（内科保守/观察）"],
  ["胎盘早剥（妇产科，急症）", "胎盘早剥（Ⅱ度）"],
  ["间质性肺病", "间质性肺疾病"],
  ["布鲁菌病", "布鲁氏菌病"],
  ["嗜酸性粒细胞增多症", "嗜酸粒细胞增多症"],
  ["慢性嗜酸性粒细胞性肺炎", "慢性嗜酸粒细胞性肺炎"],
  ["小儿维生素D缺乏性佝偻病", "儿童维生素D缺乏性佝偻病"],
  ["儿童支气管哮喘", "小儿支气管哮喘"],
  ["小儿泌尿道感染", "儿童泌尿道感染"],
  ["儿童癫痫", "小儿癫痫"],
  ["儿童哮喘", "小儿哮喘"],
  ["儿童腹泻病", "小儿腹泻病"],
  ["小儿缺铁性贫血", "儿童缺铁性贫血"],
  ["小儿功能性腹痛", "儿童功能性腹痛"],
  ["小儿热性惊厥", "儿童热性惊厥"],
  ["小儿急性感染性喉炎", "儿童急性感染性喉炎"],
  ["小儿急性阑尾炎", "儿童急性阑尾炎"],
  ["小儿心律失常", "儿童心律失常"],
];
// 同病同义的不同写法：只登记临床确认可共用一个条目的名称，不混入分级、部位或独立急症类型。
const ORDER_EXPLICIT_MERGE_GROUPS = [
  ["脑梗死", "脑梗死", "脑梗死（急性缺血性脑卒中）", "脑梗死（缺血性脑卒中）",
    "急性脑梗死（大动脉粥样硬化型）", "脑梗死（腔隙性，纯运动型）",
    "动脉粥样硬化性脑梗死", "脑梗死（缺血性卒中，神经内科）",
    "多发性腔隙性脑梗死（神经）"],
  ["急性缺血性脑卒中", "脑梗死（分水岭梗死）", "小脑梗死"],
  ["妊娠期高血压疾病", "妊娠期高血压疾病", "妊娠高血压疾病", "妊娠合并高血压"],
  ["新型冠状病毒感染（中型）", "新型冠状病毒感染（中型）", "新型冠状病毒感染（普通型）"],
  ["甲状腺结节", "甲状腺结节", "甲状腺结节（TI-RADS评估）", "甲状腺结节（良性评估）", "甲状腺结节（内分泌评估）"],
  ["湿疹（急性）", "湿疹（急性泛发）", "湿疹（急性）"],
  ["食管癌（根治术后）", "食管癌（根治术）", "食管癌（根治术后）"],
  ["纵隔肿瘤（神经源性，术后）", "纵隔肿瘤（神经源性肿瘤，术后）", "纵隔肿瘤（神经源性，术后）"],
  ["急性阑尾炎（保守治疗）", "急性阑尾炎（内科保守/观察）", "急性阑尾炎（保守治疗）"],
  ["硬膜外血肿（急性）", "硬膜外血肿（神外，急诊）", "急性硬膜外血肿"],
  ["肺性脑病", "肺性脑病（呼吸重症）", "肺性脑病"],
  ["鼻咽纤维血管瘤", "鼻咽纤维血管瘤（耳鼻喉，青少年）", "鼻咽纤维血管瘤"],
  ["室上性心动过速", "心律失常-阵发性室上性心动过速", "室上性心动过速"],
  ["流行性感冒（甲/乙型流感）", "流行性感冒（甲/乙型流感）", "流行性感冒(甲型流感)"],
  ["谵妄（急性脑综合征）", "谵妄（急性脑综合征，精神科会诊）", "谵妄（精神心理科，急性脑综合征）"],
  ["运动神经元病（渐冻症）", "运动神经元病（渐冻症）", "运动神经元病（神经内科，渐冻症）"],
  ["慢性乙型病毒性肝炎", "慢性乙型病毒性肝炎", "病毒性肝炎（慢性乙型）"],
  ["镇静催眠药/阿片类药物中毒", "镇静催眠药/阿片类药物中毒", "镇静催眠药/阿片类中毒"],
  ["脾功能亢进（脾切除术后）", "脾功能亢进（脾切除术）", "脾功能亢进（脾切除术后）"],
  ["壶腹周围癌（胰十二指肠切除术后）", "壶腹周围癌（胰十二指肠切除术后）", "壶腹周围癌（Whipple术后）"],
  ["手汗症（胸腔镜交感神经切断术后）", "手汗症（胸腔镜交感神经切断术后）", "手汗症（胸交感神经手术）"],
  ["慢性间质性肾炎（镇痛剂肾病）", "慢性间质性肾炎（镇痛剂肾病）", "慢性间质性肾炎（止痛药性）"],
  ["异位妊娠", "异位妊娠（输卵管妊娠）", "异位妊娠（宫外孕）"],
  ["腹股沟疝（嵌顿）", "腹股沟疝（嵌顿）", "腹股沟疝（斜疝，嵌顿）"],
  ["自然流产", "自然流产（妇产科）", "自然流产（难免流产）", "自然流产（不全/难免，妇科处理）", "自然流产"],
  ["湿疹/特应性皮炎", "湿疹/特应性皮炎", "湿疹（特应性皮炎急性/慢性）"],
  ["变应性鼻炎", "变应性鼻炎（持续性，中重度）", "变应性鼻炎（过敏性鼻炎）"],
  ["皮质基底节变性", "皮质基底节变性（神经）", "帕金森叠加-皮质基底节变性"],
  ["肾结石", "肾结石（内科评估）", "肾结石/泌尿系结石（肾内科，与泌尿交叉）"],
  ["肝硬化代偿期", "肝硬化（代偿期，乙肝）", "肝硬化代偿期"],
  // 第 263 轮：同一病名下内容重复的分型/来源条目，只保留内容最完整、带指南复核的一条。
  ["急性胰腺炎", "急性胰腺炎", "胰腺炎"],
  ["自身免疫性胰腺炎", "自身免疫性胰腺炎（消化）", "自身免疫性胰腺炎"],
  ["智齿冠周炎", "智齿冠周炎（急性）", "智齿冠周炎（口腔）"],
  ["牙外伤", "牙外伤（牙震荡/脱位/折裂）", "牙外伤（口腔，急诊）"],
  ["小儿急性肠套叠", "小儿急性肠套叠（儿科急诊）", "小儿急性肠套叠（儿科，外科急诊）", "肠套叠"],
  ["耳硬化症", "耳硬化症（人工镫骨术后）", "耳硬化症（术后）"],
  ["多囊肾", "多囊肾（常染色体显性遗传）", "多囊肾（肾内科，遗传性）"],
  ["脐带脱垂", "脐带脱垂（产科急症）", "脐带脱垂"],
  ["肺包虫病", "肺包虫病", "肺包虫病（棘球蚴病）"],
  ["重症急性胰腺炎", "重症急性胰腺炎", "急性胰腺炎（重症）"],
  ["精神分裂症", "精神分裂症", "精神分裂症（青春型）", "精神分裂症（残留期）", "精神分裂症（未分化型）", "精神分裂症（偏执型）", "精神分裂症（紧张型）", "精神分裂症（单纯型）", "精神分裂症（衰退期）"],
  ["异位妊娠", "异位妊娠", "异位妊娠（产科急诊）", "异位妊娠（妇产科，急症）", "异位妊娠（宫外孕）"],
  ["脑梗死（缺血性脑卒中）", "脑梗死（缺血性脑卒中）", "脑梗死（缺血性卒中，神经内科）", "脑梗死（急性缺血性脑卒中）"],
  ["过敏性肺炎", "过敏性肺炎（外源性）", "过敏性肺炎（外源性过敏性肺泡炎）", "过敏性肺炎", "外源性过敏性肺泡炎"],
  ["子宫肌瘤", "子宫肌瘤（肌壁间）", "子宫肌瘤（妇产科）"],
  ["骨关节炎", "骨关节炎", "骨关节炎（风湿免疫科，退行性）"],
  ["小儿腹泻病", "小儿腹泻病（中度脱水）", "小儿腹泻病"],
  ["胃癌", "胃癌（根治术）", "胃癌（胃肠外科根治）"],
  ["直肠癌", "直肠癌（Miles术）", "直肠癌（Miles术后）"],
  ["白塞病", "白塞病", "白塞病（贝赫切特，风湿免疫科）"],
  ["小儿急性喉炎", "小儿急性喉炎（儿科，急诊）", "小儿急性喉炎（儿科急症）"],
  ["输尿管结石", "输尿管结石（肾绞痛）", "输尿管结石"],
  ["肺栓塞", "肺栓塞（中危）", "肺栓塞（急性，中危）"],
  ["牙外伤", "牙外伤（牙震荡/脱位/折裂）", "牙外伤"],
  ["龋病", "龋病", "龋病(蛀牙)"],
  ["耳硬化症", "耳硬化症（耳鼻喉）", "耳硬化症"],
  ["肥胖症", "肥胖症", "肥胖症（内分泌评估与管理）"],
  ["脑膜瘤", "脑膜瘤", "脑膜瘤（神外）"],
  ["胎盘早剥", "胎盘早剥（妇产科，急症）", "胎盘早剥"],
  ["股骨颈骨折", "股骨颈骨折", "股骨颈骨折（髋部骨折）"],
  ["口腔念珠菌病", "口腔念珠菌病", "口腔念珠菌病（鹅口疮）", "口腔念珠菌病（口腔）"],
  ["慢性根尖周炎", "慢性根尖周炎（根管治疗术后）", "慢性根尖周炎"],
  ["急性牙髓炎", "急性牙髓炎（根管治疗术后）", "急性牙髓炎（口腔急症）", "急性牙髓炎"],
  ["慢性间质性肾炎", "慢性间质性肾炎（镇痛剂肾病）", "慢性间质性肾炎"],
  ["乳腺纤维腺瘤", "乳腺纤维腺瘤（多发，切除术后）", "乳腺纤维腺瘤（乳腺外科）"],
  ["副乳", "副乳（手术切除）", "副乳（双侧，切除术后）", "副乳（切除术后）"],
  ["脑转移瘤", "脑转移瘤（多发，肺癌脑转移）", "脑转移瘤（肺癌脑转移）"],
  ["急性阑尾炎", "急性阑尾炎（腹腔镜术后）", "急性阑尾炎（胃肠外科手术）"],
  ["过敏性休克", "过敏性休克（药物所致，抢救后）", "过敏性休克（急诊抢救）"],
  ["带状疱疹", "带状疱疹（胸背部，恢复期）", "带状疱疹（缠腰龙）"],
  ["胸外伤", "胸外伤（多发肋骨骨折，保守治疗）", "胸外伤（血气胸，胸腔闭式引流术后）"],
  ["盆腔炎性疾病后遗症", "盆腔炎性疾病后遗症", "盆腔炎性疾病后遗症（不孕）"],
  ["急性酒精中毒", "急性酒精中毒（重度）", "急性酒精中毒（中度）"],
  ["肺癌", "肺癌（肺叶切除术后）", "肺癌（全肺切除术后）"],
  ["肺结核球", "肺结核球（楔形切除术后）", "肺结核球"],
  ["深部真菌感染", "深部真菌感染（念珠菌/曲霉/隐球菌，感染科）", "深部真菌感染（侵袭性念珠菌）"],
  ["新生儿呕吐", "新生儿呕吐（咽下综合征）", "新生儿呕吐（鉴别）"],
  ["牙周炎", "牙周炎（重度）", "牙周炎（口腔）"],
  ["肺隔离症", "肺隔离症（肺叶切除术后）", "肺隔离症（胸外）"],
  ["急性扁桃体炎", "急性扁桃体炎（化脓性）", "急性扁桃体炎（耳鼻喉）"],
  ["脐疝", "脐疝（成人，术后）", "脐疝（普外，成人）"],
  // 同名重复：两条记录名称相同，按记录顺序保留字段更全、内容已合并的第一条。
  ["肾上腺皮质功能减退症", "肾上腺皮质功能减退症", "肾上腺皮质功能减退症", "肾上腺皮质功能减退症（内分泌）", "肾上腺皮质功能减退"],
  ["甲状腺功能亢进症", "甲状腺功能亢进症", "甲状腺功能亢进症"],
  // 颅脑损伤：综合条目（三合一总论）并入总论条目，分型条目各自保留
  ["颅脑损伤", "颅脑损伤", "颅脑损伤(脑震荡/脑挫裂伤/颅内血肿)", "颅脑损伤(脑震荡/脑挫裂伤)"],
  // 第 267 轮全库复审：同一病种内两种写法（场景括注 / 同义病名）正文≥0.90 且无实体差异的，收为一条。
  ["胆囊炎胆石症", "急性胆囊炎/胆石症", "急性胆囊炎（内科评估）"],
  ["急性非ST段抬高型心肌梗死", "急性非ST段抬高型心肌梗死", "急性非ST段抬高型心肌梗死（高危）"],
  ["继发性肺结核", "继发性肺结核", "肺结核（继发性，涂阳）"],
  ["感冒（风寒证）", "感冒（风寒证）", "感冒（风寒束表，荆防败毒散）"],
  ["肩周炎康复", "肩周炎康复", "肩周炎（冻结期，康复治疗）"],
  ["脑出血恢复期康复", "脑出血恢复期康复", "脑出血恢复期康复（左侧偏瘫）"],
  ["多发性肌炎/皮肌炎（风湿）", "多发性肌炎/皮肌炎（风湿）", "皮肌炎（多发性肌炎）"],
  ["冻结肩（肩周炎，骨科）", "冻结肩（肩周炎，骨科）", "肩关节周围炎（冻结肩）"],
  ["慢性肾脏病（CKD4期）", "慢性肾脏病（CKD4期）", "慢性肾脏病4期"],
  ["热性惊厥（单纯型）", "热性惊厥（单纯型）", "小儿热性惊厥（儿科，急诊）"],
  ["水肿（脾肾阳虚证）", "水肿（脾肾阳虚证）", "水肿（阴水-肾阳衰微）"],
];
// 仅合并正文高度相同的同病异写；相似度不足的名称保留为疾病分型，避免丢失临床差异。
const ORDER_EXPLICIT_MERGE_MIN_SCORE = 0.95;
const ORDER_EXPLICIT_MERGE_MIN_SCORE_BY_LABEL = new Map([
  ["脑梗死", 0],
  ["妊娠期高血压疾病", 0.5],
  // 概述型短条目与专题型长条目正文差异大，但属同一病种，按病名合并（保留长条目）。
  ["急性胰腺炎", 0],
  ["自身免疫性胰腺炎", 0],
  ["多囊肾", 0.8],
  ["智齿冠周炎", 0.9],
  ["牙外伤", 0.9],
  ["小儿急性肠套叠", 0.9],
  ["耳硬化症", 0.9],
  ["脐带脱垂", 0.9],
  // 同一病种的两条记录正文写法差异大但内容互补，按病名合并到内容最全的一条。
  ["重症急性胰腺炎", 0],
  ["小儿急性肠套叠", 0],
  ["肺包虫病", 0.9],
  ["精神分裂症", 0],
  ["异位妊娠", 0],
  ["脑梗死（缺血性脑卒中）", 0],
  ["甲状腺结节", 0],
  ["肾上腺皮质功能减退症", 0],
  ["甲状腺功能亢进症", 0],
  ["颅脑损伤", 0],
  ["胆囊炎胆石症", 0.9],
  ["急性非ST段抬高型心肌梗死", 0.9],
  ["继发性肺结核", 0.9],
  ["感冒（风寒证）", 0.9],
  ["肩周炎康复", 0.9],
  ["脑出血恢复期康复", 0.9],
  ["多发性肌炎/皮肌炎（风湿）", 0.9],
  ["冻结肩（肩周炎，骨科）", 0.9],
  ["慢性肾脏病（CKD4期）", 0.9],
  ["热性惊厥（单纯型）", 0.9],
  ["水肿（脾肾阳虚证）", 0.9],
  ["过敏性肺炎", 0],
  ["子宫肌瘤", 0],
  ["骨关节炎", 0],
  ["小儿腹泻病", 0],
  ["胃癌", 0],
  ["直肠癌", 0],
  ["白塞病", 0],
  ["小儿急性喉炎", 0],
  ["输尿管结石", 0],
  ["自然流产", 0],
  ["肺栓塞", 0],
  ["龋病", 0],
  ["肥胖症", 0],
  ["脑膜瘤", 0],
  ["胎盘早剥", 0],
  ["股骨颈骨折", 0],
  ["口腔念珠菌病", 0],
  ["慢性根尖周炎", 0],
  ["急性牙髓炎", 0],
  ["慢性间质性肾炎", 0],
  ["乳腺纤维腺瘤", 0],
  ["副乳", 0],
  ["脑转移瘤", 0],
  ["急性阑尾炎", 0],
  ["过敏性休克", 0],
  ["带状疱疹", 0],
  ["盆腔炎性疾病后遗症", 0],
  ["急性酒精中毒", 0],
  ["肺癌", 0],
  ["肺结核球", 0],
  ["深部真菌感染", 0],
  ["新生儿呕吐", 0],
  ["牙周炎", 0],
  ["肺隔离症", 0],
  ["急性扁桃体炎", 0],
  ["脐疝", 0],
]);
// 同分科正文高度一致的条目按内容连通合并；名称只取正文实际覆盖的规范病名。
const ORDER_CONTENT_EQUIVALENT_MIN_SCORE = 0.93;
const ORDER_CONTENT_EQUIVALENT_MIN_RATIO = 0.9;
const ORDER_CONTENT_EQUIVALENT_GROUP_LABELS = new Map([
  ["心内膜炎", "感染性心内膜炎"],
  ["心力衰竭", "慢性心力衰竭"],
  ["癫痫", "癫痫"],
  ["房颤", "心房颤动"],
  ["腹泻病", "小儿腹泻病"],
  ["痛风/高尿酸血症", "痛风性关节炎"],
  ["心肌梗死", "心肌梗死"],
  ["糖尿病", "2型糖尿病"],
  ["高血压", "高血压病"],
  ["泌尿系结石", "肾结石"],
  ["睡眠呼吸暂停低通气综合征", "阻塞性睡眠呼吸暂停低通气综合征"],
]);
const ORDER_CONTENT_EQUIVALENT_COMPONENT_LABELS = [
  ["肺源性心脏病", [
    "慢性肺源性心脏病（急性加重）",
    "肺源性心脏病（慢性）",
  ], "肺源性心脏病"],
  ["心肌梗死", [
    "急性非ST段抬高型心肌梗死",
    "ST段抬高型心肌梗死（STEMI，心血管内科）",
  ], "急性心肌梗死"],
  ["糖尿病", [
    "1型糖尿病（初诊，胰岛素治疗）",
    "继发性糖尿病",
  ], "糖尿病"],
  ["中风", [
    "中风（风痰瘀阻证-恢复期）",
    "中风（气虚血瘀证-恢复期）",
  ], "中风恢复期"],
  ["黄疸", [
    "黄疸（肝胆湿热证）",
    "黄疸（阳黄-热重于湿）",
  ], "黄疸"],
  ["腰痛", [
    "腰痛（寒湿腰痛）",
    "腰痛（湿热腰痛）",
    "腰痛（瘀血腰痛）",
  ], "腰痛"],
  ["脑卒中后偏瘫", [
    "脑卒中后偏瘫（康复评定）",
    "脑卒中后偏瘫（运动功能障碍）",
  ], "脑卒中后偏瘫康复"],
  ["脊髓损伤", [
    "脊髓损伤（康复评定）",
    "脊髓损伤（C5，康复期）",
    "脊髓损伤（T6，康复期）",
    "脊髓损伤（T10，康复期）",
    "脊髓损伤（四肢瘫/截瘫）",
  ], "脊髓损伤康复"],
  ["烧伤后", [
    "烧伤后康复",
    "烧伤后康复（手部）",
  ], "烧伤后康复"],
  ["脑梗死恢复期", [
    "脑梗死恢复期康复",
    "脑梗死恢复期康复（右侧偏瘫）",
  ], "脑梗死恢复期康复"],
  ["髋关节置换术后康复", [
    "髋关节置换术后康复",
    "全髋关节置换术后康复",
  ], "髋关节置换术后康复"],
  ["膝关节置换术后康复", [
    "膝关节置换术后康复",
    "全膝关节置换术后康复",
  ], "膝关节置换术后康复"],
  ["腰椎间盘突出症", [
    "腰椎间盘突出症（保守/术后）康复",
    "腰椎间盘突出症（康复治疗）",
    "腰椎间盘突出症术后康复",
  ], "腰椎间盘突出症康复"],
  ["股骨颈骨折", [
    "股骨颈骨折术后康复",
    "股骨颈骨折术后（康复评定）",
  ], "股骨颈骨折术后康复"],
  ["颈椎病", [
    "颈椎病术后康复",
    "颈椎病（神经根型，康复治疗）",
  ], "颈椎病康复"],
  ["周围神经损伤", [
    "周围神经损伤（尺神经）",
    "周围神经损伤（桡/尺/正中神经）",
  ], "周围神经损伤"],
  ["心力衰竭", ["急性心力衰竭（急性肺水肿）"], "急性心力衰竭"],
  ["癫痫", ["癫痫（全面性强直阵挛发作，药物调整）", "癫痫全面强直阵挛发作"], "癫痫（全面强直阵挛发作）"],
  ["心肌梗死", ["急性ST段抬高型心肌梗死（前壁）", "急性ST段抬高型心肌梗死（下壁）"], "急性ST段抬高型心肌梗死"],
  ["糖尿病", ["1型糖尿病（初诊，胰岛素治疗）", "继发性糖尿病"], "糖尿病（1型/继发性）"],
  ["高血压", ["原发性高血压1级", "原发性高血压2级", "原发性高血压3级（很高危）"], "原发性高血压"],
  ["泌尿系结石", ["输尿管结石（上段）", "输尿管结石（中段）"], "输尿管结石"],
  ["支气管哮喘", ["支气管哮喘（儿童）", "小儿支气管哮喘"], "支气管哮喘（儿童）"],
  ["胆囊炎胆石症", ["急性胆囊炎（内科评估）", "急性胆囊炎/胆石症"], "急性胆囊炎/胆石症"],
  ["胆囊炎胆石症", ["慢性胆囊炎（腹腔镜胆囊切除术后）", "慢性胆囊炎（萎缩性）"], "慢性胆囊炎"],
  ["阑尾炎", ["急性阑尾炎（腹腔镜术后）", "急性阑尾炎（胃肠外科手术）", "阑尾炎（穿孔，术后）", "急性阑尾炎（化脓性）"], "急性阑尾炎"],
  ["阑尾炎", ["小儿急性阑尾炎（穿孔性）", "小儿急性阑尾炎"], "小儿急性阑尾炎"],
  ["颅脑损伤", ["颅脑损伤（急性硬膜外血肿，术后）", "颅脑损伤（急性硬膜下血肿，术后）"], "颅脑损伤（血肿术后）"],
  ["结肠癌", ["结肠癌（左半结肠，梗阻，造瘘术后）", "结肠癌（左半，梗阻，造瘘术后）"], "结肠癌（左半结肠梗阻，造瘘术后）"],
  ["结直肠癌", ["直肠癌（Dixon术）", "直肠癌（低位，保肛术后）"], "直肠癌（保肛术后）"],
  ["胰腺假性囊肿", ["胰腺假性囊肿（内引流术）", "胰腺假性囊肿（内引流术后）"], "胰腺假性囊肿（内引流术后）"],
  ["便秘", ["便秘（气虚秘，黄芪汤）", "便秘（虚秘-气虚）"], "便秘（气虚型）"],
  ["咳嗽", ["咳嗽（肺阴亏耗，沙参麦冬汤）", "咳嗽（肺阴亏虚证）"], "咳嗽（肺阴亏虚证）"],
  ["头痛", ["头痛（肝阳上亢，天麻钩藤饮）", "头痛（肝阳头痛）"], "头痛（肝阳上亢证）"],
  ["水肿", ["水肿（脾阳虚衰，实脾饮）", "水肿（阴水-脾阳虚衰）"], "水肿（脾阳虚衰证）"],
  ["感冒", ["感冒（风热证）", "感冒（风热犯表，银翘散）"], "感冒（风热证）"],
  ["感冒", ["感冒（风寒证）", "感冒（风寒束表，荆防败毒散）"], "感冒（风寒证）"],
  ["咳嗽", ["咳嗽（风寒犯肺）", "咳嗽（风寒袭肺，三拗汤合止嗽散）"], "咳嗽（风寒犯肺证）"],
];
const ORDER_CONTENT_EQUIVALENT_ALIAS_PAIRS = [
  ["乙型肝炎病毒相关性肾炎", "乙型肝炎病毒相关性肾病"],
  ["结节病", "肺结节病"],
  ["甲状腺功能减退症", "亚临床甲状腺功能减退"],
  ["嗜酸性粒细胞性肺炎", "慢性嗜酸性粒细胞性肺炎"],
  ["糖尿病酮症酸中毒昏迷", "糖尿病酮症酸中毒"],
  ["心律失常-心房颤动", "房颤"],
  ["睑腺炎", "麦粒肿"],
  ["癫痫（全面性强直阵挛发作，药物调整）", "癫痫全面强直阵挛发作"],
  ["癫痫（全面性强直阵挛发作，药物调整）", "癫痫全面性强直阵挛发作"],
];
const ORDER_CONTENT_EQUIVALENT_ALIAS_LOOKUP = new Set(
  ORDER_CONTENT_EQUIVALENT_ALIAS_PAIRS.map(([left, right]) => (
    [orderDiseaseLookupKey(left), orderDiseaseLookupKey(right)].sort().join("\u0000")
  )),
);
// 中医仅合并同名病、同一证型的异写；不同证型、不同节段仍保留为疾病分型。
const ORDER_TCM_CONTENT_EQUIVALENT_ALIAS_PAIRS = [
  ["便秘（气虚秘，黄芪汤）", "便秘（虚秘-气虚）"],
  ["咳嗽（肺阴亏耗，沙参麦冬汤）", "咳嗽（肺阴亏虚证）"],
  ["头痛（肝阳上亢，天麻钩藤饮）", "头痛（肝阳头痛）"],
  ["水肿（脾阳虚衰，实脾饮）", "水肿（阴水-脾阳虚衰）"],
  ["感冒（风热证）", "感冒（风热犯表，银翘散）"],
  ["感冒（风寒证）", "感冒（风寒束表，荆防败毒散）"],
  ["咳嗽（风寒犯肺）", "咳嗽（风寒袭肺，三拗汤合止嗽散）"],
];
const ORDER_TCM_CONTENT_EQUIVALENT_ALIAS_LOOKUP = new Set(
  ORDER_TCM_CONTENT_EQUIVALENT_ALIAS_PAIRS.map(([left, right]) => (
    [orderDiseaseExactLookupKey(left), orderDiseaseExactLookupKey(right)].sort().join("\u0000")
  )),
);
// 不同临床实体即使共用模板正文，也不能仅凭相似度合并。
const ORDER_CONTENT_EQUIVALENT_CONFLICT_GROUPS = [
  ["肾盂肾炎", "膀胱炎"],
  ["急性化脓性中耳炎", "慢性化脓性中耳炎"],
  ["胃溃疡", "十二指肠溃疡"],
  ["胆脂瘤型", "鼓膜穿孔"],
];
function orderContentEquivalentNameKey(value) {
  let key = orderDiseaseLookupKey(value);
  let changed = true;
  while (changed && key) {
    changed = false;
    ["阻塞性", "小儿", "儿童", "婴幼儿", "新生儿", "急性", "亚急性"].forEach((prefix) => {
      if (key.startsWith(prefix) && key.length > prefix.length) {
        key = key.slice(prefix.length);
        changed = true;
      }
    });
  }
  key = key.replace(/(?:NYHA[ⅠⅡⅢⅣIVX]+|[ⅠⅡⅢⅣIVX]+级|[1-4一二三四]级|轻度|中度|重度|低危|中危|高危|C[1-6](?:级)?|G[1-5]A[1-3]|Wagner[1-6]级)/g, "");
  return key;
}
function orderContentEquivalentDeleteOneCharEquivalent(left, right) {
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length > right.length ? left : right;
  if (longer.length - shorter.length !== 1) return false;
  const removed = [...longer].find((_, index) => longer.slice(0, index) + longer.slice(index + 1) === shorter);
  return Boolean(removed && /^[性病疾症部菌骨]$/.test(removed));
}
function orderContentEquivalentNameCompatible(left, right) {
  const leftKey = orderContentEquivalentNameKey(left.baseName || left.name);
  const rightKey = orderContentEquivalentNameKey(right.baseName || right.name);
  if (!leftKey || !rightKey) return false;
  const leftFull = orderDiseaseExactLookupKey(left.name);
  const rightFull = orderDiseaseExactLookupKey(right.name);
  const conflict = ORDER_CONTENT_EQUIVALENT_CONFLICT_GROUPS.some((words) => {
    const leftHits = new Set(words.filter((word) => leftFull.includes(word)));
    const rightHits = new Set(words.filter((word) => rightFull.includes(word)));
    return leftHits.size && rightHits.size
      && [...leftHits].some((word) => !rightHits.has(word))
      && [...rightHits].some((word) => !leftHits.has(word));
  });
  if (conflict) return false;
  return true;
}
function orderTcmContentEquivalentCompatible(left, right) {
  if (!isTcmOrderRecord(left.record) || !isTcmOrderRecord(right.record)) return false;
  // 同一疾病组、同一分科内正文已达到等价阈值时，按用户要求收敛不同证型/部位/阶段入口。
  return true;
}
function orderContentEquivalentLabel(groupName, component) {
  const names = new Set(component.map((item) => item.name));
  const rule = ORDER_CONTENT_EQUIVALENT_COMPONENT_LABELS.find(([name, members]) => (
    name === groupName && members.some((member) => names.has(member))
  ));
  return rule?.[2] || ORDER_CONTENT_EQUIVALENT_GROUP_LABELS.get(groupName) || groupName;
}
const ORDER_GLOBAL_SEARCH_ALIASES = [];
ORDER_EXPLICIT_MERGE_GROUPS.forEach(([label, keepName, ...aliasNames]) => {
  [keepName, ...aliasNames].filter(Boolean).forEach((alias) => ORDER_GLOBAL_SEARCH_ALIASES.push([alias, label]));
});
const ORDER_GLOBAL_SEARCH_ALIAS_LOOKUP = new Map(
  ORDER_GLOBAL_SEARCH_ALIASES.map(([alias, label]) => [orderDiseaseExactLookupKey(alias), label]),
);
function orderReviewedDuplicate(left, right) {
  if (left.name === right.name || orderItemPath(left.record) !== orderItemPath(right.record) || !ORDER_REVIEWED_DUPLICATE_NAMES.some((names) => names.includes(left.name) && names.includes(right.name))) return false;
  const text = (record, field) => orderVariantDupText({ [field]: record[field] });
  if (orderVariantDupScore(orderVariantDupText(left.record), orderVariantDupText(right.record)) < 0.97) return false;
  return ["iv_meds", "oral_meds", "treatment", "emergency_process", "notes", "tcm_fa", "tcm_fangji", "tcm_show", "tcm_xue"].every((field) => {
    const a = text(left.record, field), b = text(right.record, field);
    if (!a && !b) return true;
    if (!a || !b || orderVariantDupScore(a, b) < 0.9) return false;
    const numbers = (value) => {
      let content = value;
      [left.name, right.name].forEach((name) => { content = content.split(orderVariantDupText({ [field]: name })).join(""); });
      return JSON.stringify(content.match(/\d+(?:\.\d+)?/g) || []);
    };
    return numbers(a) === numbers(b);
  });
}
// 用户确认：同病正文高度重合时只保留最完整一条，不因“I/II型”“慢性管理”名称差异重复展示。
const ORDER_VARIANT_FORCE_DUP_GROUPS = [
  ["I型呼吸衰竭", "II型呼吸衰竭", "呼吸衰竭（呼吸内科，慢性管理）"],
  ["间质性肺病", "间质性肺疾病"],
  ["布鲁菌病", "布鲁氏菌病"],
  ["嗜酸性粒细胞增多症", "嗜酸粒细胞增多症"],
  ["慢性嗜酸性粒细胞性肺炎", "慢性嗜酸粒细胞性肺炎"],
  ["小儿维生素D缺乏性佝偻病", "儿童维生素D缺乏性佝偻病"],
  ["儿童支气管哮喘", "小儿支气管哮喘"],
  ["小儿泌尿道感染", "儿童泌尿道感染"],
  ["儿童癫痫", "小儿癫痫"],
  ["儿童哮喘", "小儿哮喘"],
  ["儿童腹泻病", "小儿腹泻病"],
  ["小儿缺铁性贫血", "儿童缺铁性贫血"],
  ["小儿功能性腹痛", "儿童功能性腹痛"],
  ["小儿热性惊厥", "儿童热性惊厥"],
  ["小儿急性感染性喉炎", "儿童急性感染性喉炎"],
  ["小儿急性阑尾炎", "儿童急性阑尾炎"],
  ["小儿心律失常", "儿童心律失常"],
  ["慢性肾脏病5期（血液透析）", "慢性肾脏病5期（维持性血液透析）"],
  ["急性阑尾炎（保守治疗）", "急性阑尾炎（内科保守/观察）"],
  ["胎盘早剥（妇产科，急症）", "胎盘早剥（Ⅱ度）"],
  ["应激性心肌病", "应激性心肌病（心碎综合征）"],
  ["晕厥", "晕厥（鉴别与处理）"],
  ["急性心力衰竭", "急性心力衰竭（急性肺水肿）"],
  ["股骨头坏死", "股骨头坏死（全髋关节置换）"],
  ["间质性肺疾病", "间质性肺疾病(特发性肺纤维化)"],
  ["紫癜性肾炎", "紫癜性肾炎（肾病型）"],
  ["烟雾病", "烟雾病（神经/神外）"],
  ["慢性淋巴细胞白血病", "慢性淋巴细胞白血病（Binet B期）"],
  ["急性淋巴细胞白血病", "急性淋巴细胞白血病（L2型，成人）"],
  ["慢性粒细胞白血病", "慢性粒细胞白血病（慢性期）"],
  ["弱视", "弱视（屈光参差性）"],
  ["莱姆病", "莱姆病（感染科，蜱传）"],
  ["膀胱结石", "膀胱结石（巨大）"],
  ["尿道结石", "尿道结石（后尿道）"],
  ["鞘膜积液", "鞘膜积液（睾丸）"],
  ["巨细胞病毒感染", "巨细胞病毒感染（免疫正常者）"],
  ["踝部骨折", "踝部骨折（双踝）"],
  ["前庭神经炎", "前庭神经炎（神经）"],
  ["先天性白内障", "先天性白内障（术后）"],
  ["适应障碍", "适应障碍（应激相关，精神科）"],
  ["Brugada综合征", "Brugada综合征（心内科）"],
  ["包茎", "包茎（包皮环切术后）"],
  ["斜视", "斜视（共同性内斜视，矫正术后）"],
  ["正常分娩", "正常分娩（产后观察）"],
  ["脑淀粉样血管病", "脑淀粉样血管病（神经）"],
  ["溶血尿毒综合征", "溶血尿毒综合征（典型D+ HUS）"],
  ["长QT综合征", "长QT综合征（先天性）"],
  ["颌骨骨折", "颌骨骨折（口腔颌面外科）"],
  ["Evans综合征", "Evans综合征（血液）"],
  ["继发性高血压", "继发性高血压（嗜铬细胞瘤）"],
  ["黄斑变性", "黄斑变性（眼科，年龄相关）"],
  ["耳鸣", "耳鸣（耳鼻喉评估）"],
  ["耳廓假性囊肿", "耳廓假性囊肿（耳廓软骨膜炎）"],
  ["肩关节脱位", "肩关节脱位（前脱位）"],
  ["肘关节脱位", "肘关节脱位（骨科，急诊）"],
  ["非酒精性脂肪性肝炎", "非酒精性脂肪性肝炎（NASH/MASH，消化）"],
  ["漏斗胸", "漏斗胸（Nuss手术）"],
  ["睡眠呼吸暂停低通气综合征", "睡眠呼吸暂停低通气综合征（重度）"],
  ["肱骨髁上骨折", "肱骨髁上骨折（儿童）"],
  ["桡骨头半脱位", "桡骨头半脱位（骨科，幼儿）"],
  ["高血压病", "高血压"],
  ["巨幼细胞贫血", "巨幼细胞性贫血"],
  ["类风湿关节炎", "类风湿性关节炎"],
  ["盆腔炎", "盆腔炎性疾病"],
  ["小儿腹泻", "小儿腹泻病"],
  ["支气管扩张症", "支气管扩张"],
  ["ANCA相关性血管炎", "ANCA相关血管炎"],
  ["肾上腺皮质功能减退症", "肾上腺皮质功能减退"],
  ["干眼症", "干眼"],
  ["虫咬皮炎", "虫咬性皮炎"],
  ["胆道蛔虫症", "胆道蛔虫病"],
  ["阵发性睡眠性血红蛋白尿", "阵发性睡眠性血红蛋白尿症"],
  ["糖尿病乳酸性酸中毒", "糖尿病乳酸酸中毒"],
  ["腹膜透析相关腹膜炎", "腹膜透析相关性腹膜炎"],
  ["产后抑郁症", "产后抑郁"],
  ["高渗高血糖状态", "高渗性高血糖状态"],
  ["亚临床甲状腺功能减退", "亚临床甲状腺功能减退症"],
  ["微小病变性肾病", "微小病变肾病"],
  ["特发性颅内压增高", "特发性颅内压增高症"],
  ["无症状性心肌缺血", "无症状心肌缺血"],
  ["髌骨软化", "髌骨软化症"],
  ["营养性巨幼细胞贫血", "营养性巨幼细胞性贫血"],
  ["耳廓假性囊肿", "耳廓假囊肿"],
  ["单纯性肥胖", "单纯性肥胖症"],
  ["低颅压头痛", "低颅压性头痛"],
  ["原发性慢性肾上腺皮质功能减退", "原发性慢性肾上腺皮质功能减退症"],
  ["过敏性紫癜性肾炎", "过敏性紫癜肾炎"],
  ["癫痫全面性强直阵挛发作", "癫痫全面强直阵挛发作"],
  ["膝关节骨性关节炎", "膝关节骨关节炎"],
  ["髋关节骨性关节炎", "髋关节骨关节炎"],
  ["支气管哮喘", "哮喘"],
  ["脓疱疮", "脓疱疮（儿童传染性皮肤病）"],
  ["腺样体肥大", "腺样体肥大（儿童，耳鼻喉）"],
  ["感冒（中医辨证）", "小儿感冒（中医辨证）"],
  ["咳嗽（中医辨证）", "小儿咳嗽（中医辨证）"],
  ["维生素D缺乏性佝偻病", "小儿维生素D缺乏性佝偻病"],
  ["腹痛（中医辨证）", "小儿腹痛（中医辨证）"],
  ["小儿肾病综合征", "肾病综合征（儿童）"],
  ["自闭症", "小儿自闭症"],
  ["弱视", "弱视（儿童）"],
  ["疱疹性咽峡炎", "小儿疱疹性咽峡炎"],
  ["毛细支气管炎", "小儿毛细支气管炎"],
  ["泄泻", "小儿泄泻"],
  ["便秘（中医辨证）", "小儿便秘（中医辨证）"],
  ["汗证（中医辨证）", "小儿汗证（中医辨证）"],
  ["萎缩性阴道炎", "萎缩性阴道炎（老年性）"],
  ["支气管肺炎", "小儿支气管肺炎"],
  ["肠套叠（成人，手术复位后）", "肠套叠（成人/外科评估）"],
  ["热性惊厥", "小儿热性惊厥"],
  ["单纯性肥胖", "儿童单纯性肥胖"],
  ["小儿过敏性紫癜", "过敏性紫癜（儿童）"],
  ["营养性巨幼细胞贫血", "小儿营养性巨幼细胞贫血"],
  ["儿童支气管哮喘", "儿童哮喘", "支气管哮喘（儿童）", "小儿支气管哮喘"],
  ["结节病", "肺结节病"],
  ["结节病（Ⅰ期）", "肺结节病（Ⅰ期）"],
  ["肺淋巴管平滑肌瘤病", "淋巴管平滑肌瘤病", "淋巴管肌瘤病", "肺淋巴管肌瘤病"],
  ["小儿贫血（营养性缺铁性）", "小儿贫血（缺铁性）"],
  ["腺样体肥大（切除术后）", "腺样体肥大（术后）"],
  ["颞下颌关节紊乱病（肌筋膜痛型）", "颞下颌关节紊乱病（肌筋膜痛）"],
  ["眩晕（中医辨证）", "眩晕（中医）"],
  ["急性呼吸窘迫综合征(ARDS)", "急性呼吸窘迫综合征（ARDS，呼吸重症）"],
  ["系统性肥大细胞增多症", "肥大细胞增多症"],
  ["感冒（风寒束表，荆防败毒散）","感冒（风寒证）","感冒·风寒束表"],
  ["感冒（风热犯表，银翘散）","感冒（风热证）","感冒·风热犯表"],
  ["感冒（暑湿伤表，新加香薷饮）","感冒·暑湿伤表"],
  ["感冒（气虚感冒，参苏饮）","感冒·气虚感冒"],
  ["咳嗽（风寒袭肺，三拗汤合止嗽散）","咳嗽（风寒犯肺）","咳嗽·风寒咳嗽"],
  ["咳嗽（风热犯肺）","咳嗽·风热咳嗽"],
  ["咳嗽（肺阴亏耗，沙参麦冬汤）","咳嗽（肺阴亏虚证）"],
  ["不寐（心肾不交证）","不寐·心肾不交证"],
  ["不寐（心脾两虚）","不寐·心脾两虚"],
  ["不寐（肝火扰心证）","不寐·肝火扰心"],
  ["眩晕（气血亏虚，归脾汤）","眩晕·气血亏虚"],
  ["眩晕（痰湿中阻证）","眩晕·痰湿中阻"],
  ["眩晕（肝阳上亢）","眩晕·肝阳上亢"],
  ["胸痹(心血瘀阻证)","胸痹·心血瘀阻"],
  ["胸痹（气阴两虚，生脉散合人参养荣汤）","胸痹·气阴两虚"],
  ["胸痹（痰浊闭阻证）","胸痹·痰浊闭阻"],
  ["头痛（肝阳上亢，天麻钩藤饮）","头痛（肝阳头痛）"],
  ["水肿（阴水-脾阳虚衰）","水肿·阴水-脾阳虚衰"],
  ["胃痛（寒邪客胃，良附丸）","胃痛·寒邪客胃"],
  ["胃痛（肝气犯胃，柴胡疏肝散）","胃痛·肝气犯胃"],
  ["胃痛（胃阴亏耗，一贯煎合芍药甘草汤）","胃痛·胃阴亏耗"],
  ["胃痛(脾胃虚寒证)","胃痛·脾胃虚寒"],
  ["胃痛（饮食伤胃证）","胃痛·饮食伤胃"],
  ["乳痈（气滞热壅证，急性乳腺炎初期）","乳痈·气滞热壅"],
  ["胁痛（肝胆湿热，龙胆泻肝汤）","胁痛·肝胆湿热"],
  ["胁痛（肝郁气滞证）","胁痛·肝郁气滞"],
  ["感冒","感冒（中医辨证）"],
  ["感冒（风寒束表，荆防败毒散）","感冒·风寒束表"],
  ["感冒（风热犯表，银翘散）","感冒·风热犯表"],
  ["感冒（暑湿伤表，新加香薷饮）","感冒·暑湿伤表"],
  ["感冒（气虚感冒，参苏饮）","感冒·气虚感冒"],
  ["咳嗽","咳嗽（中医辨证）","咳嗽（中医）"],
  ["不寐（心肾不交证）","不寐·心肾不交证"],
  ["不寐（心脾两虚）","不寐·心脾两虚"],
  ["不寐（肝火扰心证）","不寐·肝火扰心"],
  ["眩晕","眩晕（中医辨证）","眩晕（中医）"],
  ["眩晕（气血亏虚，归脾汤）","眩晕·气血亏虚"],
  ["眩晕（痰湿中阻证）","眩晕·痰湿中阻"],
  ["眩晕（肝阳上亢）","眩晕·肝阳上亢"],
  ["胸痹(心血瘀阻证)","胸痹·心血瘀阻"],
  ["胸痹（气阴两虚，生脉散合人参养荣汤）","胸痹·气阴两虚"],
  ["胸痹（痰浊闭阻证）","胸痹·痰浊闭阻"],
  ["便秘（中医辨证）","便秘（中医）"],
  ["痛经（中医辨证）","痛经（中医）"],
  ["腰痛（中医辨证）","腰痛（中医）"],
  ["头痛（中医辨证）","头痛（中医）"],
  ["郁证（中医辨证）","郁证"],
  ["水肿（阴水-脾阳虚衰）","水肿·阴水-脾阳虚衰"],
  ["胃痛","胃痛（中医辨证）"],
  ["胃痛（寒邪客胃，良附丸）","胃痛·寒邪客胃"],
  ["胃痛（肝气犯胃，柴胡疏肝散）","胃痛·肝气犯胃"],
  ["胃痛（胃阴亏耗，一贯煎合芍药甘草汤）","胃痛·胃阴亏耗"],
  ["胃痛(脾胃虚寒证)","胃痛·脾胃虚寒"],
  ["胃痛（饮食伤胃证）","胃痛·饮食伤胃"],
  ["心悸（中医辨证）","心悸（中医）"],
  ["泄泻（中医辨证）","泄泻"],
  ["乳痈（气滞热壅证，急性乳腺炎初期）","乳痈·气滞热壅"],
  ["胁痛（肝胆湿热，龙胆泻肝汤）","胁痛·肝胆湿热"],
  ["胁痛（肝郁气滞证）","胁痛·肝郁气滞"],
  ["痹证（中医辨证）","痹证"],
  ["汗证（中医辨证）","汗证"],
  ["呃逆（中医辨证）","呃逆"],
  ["乳癖（中医辨证）","乳癖"],
  ["水肿（阳水-风水相搏）","水肿·阳水风水相搏"],
  ["水肿（阴水-肾阳衰微）","水肿·阴水肾阳衰微"],
  ["水肿（阴水-脾阳虚衰）","水肿·阴水-脾阳虚衰"],
  ["消渴（中消-胃热炽盛）","消渴·中消胃热炽盛"],
  ["不寐（心肾不交证）","不寐·心肾不交证"],
  ["不寐（心脾两虚）","不寐·心脾两虚"],
  ["眩晕（肝阳上亢）","眩晕·肝阳上亢"],
  ["原发性高血压3级（很高危）","原发性高血压（3级 很高危）"],
  ["癫痫(全面性强直-阵挛发作)","癫痫全面性强直阵挛发作"],
  ["癫痫（部分性发作）","癫痫部分性发作"],
];
const ORDER_VARIANT_SYNONYM_LOOKUP = new Set();
ORDER_VARIANT_SYNONYM_PAIRS.forEach((pair) => {
  const [left, right] = String(pair).split("\u0000");
  ORDER_VARIANT_SYNONYM_LOOKUP.add([orderDiseaseLookupKey(left), orderDiseaseLookupKey(right)].sort().join("\u0000"));
});
const ORDER_DISEASE_ALIAS_LOOKUP = new Map();
const ORDER_DISEASE_EXACT_ALIAS_LOOKUP = new Map();
ORDER_DISEASE_ALIAS_GROUPS.forEach(([label, aliases]) => {
  aliases.forEach((alias) => {
    ORDER_DISEASE_ALIAS_LOOKUP.set(orderDiseaseLookupKey(alias), label);
    ORDER_DISEASE_EXACT_ALIAS_LOOKUP.set(orderDiseaseExactLookupKey(alias), label);
  });
});

const ORDER_TCM_ALIAS_GROUPS = [
  ["胃脘痛", ["胃脘痛", "胃痛"]],
  ["不寐", ["不寐", "失眠"]],
  ["痔", ["痔", "痔疮"]],
  ["中风", ["中风", "中风恢复期", "脑卒中", "脑梗死"]],
  ["湿疹", ["湿疹", "湿疮"]],
  ["泄泻", ["泄泻", "腹泻"]],
  ["消渴", ["消渴", "糖尿病"]],
  ["胸痹", ["胸痹", "冠心病"]],
  ["膝关节置换术后康复", ["全膝关节置换术后康复", "膝关节置换术后康复"]],
  ["髋关节置换术后康复", ["全髋关节置换术后康复", "髋关节置换术后康复"]],
];
const ORDER_TCM_ALIAS_LOOKUP = new Map();
ORDER_TCM_ALIAS_GROUPS.forEach(([label, aliases]) => {
  aliases.forEach((alias) => ORDER_TCM_ALIAS_LOOKUP.set(orderDiseaseLookupKey(alias), label));
});

const ORDER_DISEASE_UMBRELLA_BASES = new Set(["急腹症"].map(orderDiseaseLookupKey));
const ORDER_DISEASE_FAMILY_BLOCKLIST = new Set([
  "心脏病",
  "呼吸窘迫综合征",
  "患者夜班处理要点",
  "脂肪肝",
  "腮腺炎",
  "关节炎",
  "结肠炎",
  "肠炎",
  "肝炎",
  "腹膜后肿瘤",
  "甲状腺疾病",
  "呼吸困难",
  "腹痛",
  "腹泻",
  "咳嗽",
  "中毒",
  "休克",
  "震颤",
  "贫血",
  "紫癜",
  "惊厥",
  "哮喘",
].map(orderDiseaseLookupKey));
const ORDER_DISEASE_QUALIFIER_PREFIX = /^(?:妊娠合并|妊娠期|妊娠|儿童|小儿|新生儿|婴幼儿|成人|老年性|老年|产后|双侧|营养性|系统性|急性|亚急性|慢性|重症|危重|原发性|继发性|特发性|先天性|复发性|稳定型|不稳定型|单纯性|复杂性|多发性|大面积|腔隙性|缺血性|出血性|化脓性|感染性|过敏性|结石性|胆源性|心源性|高渗性|社区获得性|医院获得性|亚临床|非重型|重型|不完全性|完全性|阻塞性|[1-4一二三四]度|[1-4一二三四]型|[ⅠⅡⅢⅣIVX]+[度期型]?)+/;
const ORDER_DISEASE_FLOW_SUFFIX = /(?:围手术期管理|术后管理|术后康复|心脏康复|处理流程|抢救流程|诊疗流程|临床路径|值班速查|夜班速查|急诊处理|诊疗常规|急诊处理原则|处理原则|形成|复位|筛查|康复|外科|术后)$/;
const ORDER_DISEASE_STAGE_SUFFIX = /(?:[0-9]+级|轻度|中度|重度|早期|中期|晚期|代偿期|失代偿期|昏迷|[ⅠⅡⅢⅣIVX]+期)$/;
const ORDER_DISEASE_SYNDROME_SUFFIX = /症$/;

function orderDiseaseReduceName(value) {
  let name = orderDiseaseLookupKey(value).replace(ORDER_DISEASE_FLOW_SUFFIX, "");
  let previous = "";
  while (previous !== name) {
    previous = name;
    name = name.replace(ORDER_DISEASE_QUALIFIER_PREFIX, "");
  }
  return name.replace(ORDER_DISEASE_STAGE_SUFFIX, "").replace(ORDER_DISEASE_SYNDROME_SUFFIX, "");
}

function orderDiseaseCanonicalPhrase(value, familyRoots) {
  const exactKey = orderDiseaseExactLookupKey(value);
  if (ORDER_DISEASE_EXACT_ALIAS_LOOKUP.has(exactKey)) return ORDER_DISEASE_EXACT_ALIAS_LOOKUP.get(exactKey);
  const key = orderDiseaseLookupKey(value).replace(ORDER_DISEASE_FLOW_SUFFIX, "");
  if (!key) return "";
  if (ORDER_DISEASE_ALIAS_LOOKUP.has(key)) return ORDER_DISEASE_ALIAS_LOOKUP.get(key);
  const combinationKey = orderDiseaseCombinationKey(value);
  if (combinationKey && familyRoots instanceof Set && familyRoots.has(combinationKey)) return orderDiseaseCombinationLabel(value);
  if (/癫痫/.test(key) && !/抗癫痫/.test(key)) return "癫痫";
  if (/脑梗死|缺血性脑卒中|缺血性卒中/.test(key)) return "脑梗死";
  if (/妊娠期高血压疾病|妊娠高血压疾病|妊娠合并高血压/.test(key)) return "妊娠期高血压疾病";
  if (/异位妊娠|宫外孕/.test(key)) return "异位妊娠";
  if (/^慢性肾脏病/.test(key)) return "慢性肾脏病";
  const reduced = orderDiseaseReduceName(key);
  if (reduced !== key && ORDER_DISEASE_FAMILY_BLOCKLIST.has(reduced)) return "";
  if (ORDER_DISEASE_ALIAS_LOOKUP.has(reduced)) return ORDER_DISEASE_ALIAS_LOOKUP.get(reduced);
  if (familyRoots instanceof Set && familyRoots.has(reduced)) return reduced;
  return "";
}

function isTcmOrderRecord(record) {
  const path = orderItemPath(record);
  const department = String(record?.department || "").trim();
  return /^中医(?:\s*\/|$)/.test(path)
    || department === "中医"
    || /^中医-/.test(String(record?.category || "").trim());
}

function buildOrderDiseaseFamilyRoots(records) {
  const namesByRoot = new Map();
  records.forEach((record) => {
    const name = String(record?.name || record?.content || "").trim();
    if (!name) return;
    const base = orderBaseName(name);
    const normalized = orderDiseaseLookupKeyCached(base).replace(ORDER_DISEASE_FLOW_SUFFIX, "");
    if (normalized.length < 2) return;
    const combinationKey = orderDiseaseCombinationKey(base);
    const canonical = orderDiseaseCanonicalPhrase(normalized) || orderDiseaseReduceName(normalized);
    const key = combinationKey || orderDiseaseLookupKeyCached(canonical);
    if (!key || ORDER_DISEASE_FAMILY_BLOCKLIST.has(key)) return;
    if (!namesByRoot.has(key)) namesByRoot.set(key, new Set());
    namesByRoot.get(key).add(orderDiseaseLookupKeyCached(base) || normalized);
  });
  return new Set([...namesByRoot.entries()].filter(([, names]) => names.size > 1).map(([key]) => key));
}

function orderDiseaseCanonical(name, familyRoots) {
  const full = String(name || "").trim();
  const base = orderBaseName(full);
  const baseKey = orderDiseaseLookupKeyCached(base);
  const candidates = [];
  let umbrellaFallback = "";
  if (ORDER_DISEASE_UMBRELLA_BASES.has(baseKey)) {
    const variant = orderVariantName(full).split(/[，,；;]/)[0].trim();
    if (variant) candidates.push(variant);
  }
  const umbrella = base.match(/^急腹症[-—–]?(.+)$/);
  if (umbrella && umbrella[1]) {
    umbrellaFallback = umbrella[1];
    candidates.push(umbrella[1]);
  }
  candidates.push(full);
  candidates.push(base);
  for (const candidate of candidates) {
    const canonical = orderDiseaseCanonicalPhrase(candidate, familyRoots);
    if (canonical) return { key: canonical, label: canonical };
  }
  if (umbrellaFallback) {
    const key = orderDiseaseLookupKey(umbrellaFallback);
    if (key) return { key, label: umbrellaFallback };
  }
  const fallbackKey = orderDiseaseLookupKeyCached(base) || base || full;
  return { key: fallbackKey, label: base || full };
}

function orderTcmCanonical(name) {
  const full = String(name || "").trim();
  const base = orderBaseName(full);
  const primary = orderDiseasePrimaryName(full);
  const local = primary && primary !== full ? primary : base;
  const ageNeutral = local.replace(/^(?:小儿|儿童|婴幼儿|新生儿)/, "").trim();
  const flowNeutral = (ageNeutral || local).replace(ORDER_DISEASE_FLOW_SUFFIX, "").trim();
  const canonicalLocal = flowNeutral || ageNeutral || local;
  const localKey = orderDiseaseLookupKey(local);
  const flowKey = orderDiseaseLookupKey(canonicalLocal);
  const key = flowKey || localKey || full;
  const label = ORDER_TCM_ALIAS_LOOKUP.get(localKey) || ORDER_TCM_ALIAS_LOOKUP.get(flowKey) || canonicalLocal || full;
  return { key: label, label };
}

// 同一分类内仅差一个“性/型”、末尾“病/症”或已确认规范异写的病名，按同一疾病归并。
// 只在当前分类实际同时出现两个名称时生效，避免跨分类或跨疾病过度合并。
function buildOrderNearDuplicateAliases(values) {
  const names = [];
  const seen = new Set();
  values.forEach((value) => {
    const name = String(value || "").trim();
    if (name.length < 4 || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  });
  const parent = new Map(names.map((name) => [name, name]));
  const find = (name) => {
    let root = name;
    while (parent.get(root) !== root) root = parent.get(root);
    let cursor = name;
    while (parent.get(cursor) !== root) {
      const next = parent.get(cursor);
      parent.set(cursor, root);
      cursor = next;
    }
    return root;
  };
  const union = (left, right) => {
    const leftRoot = find(left);
    const rightRoot = find(right);
    if (leftRoot !== rightRoot) parent.set(rightRoot, leftRoot);
  };
  const isNearVariant = (left, right) => {
    if (left === right) return true;
    if (left.length === right.length) {
      const changed = [...left]
        .map((char, index) => (char === right[index] ? "" : `${char}${right[index]}`))
        .filter(Boolean);
      if (changed.length !== 1) return false;
      const pair = changed[0];
      if (pair === "型性" || pair === "性型") return true;
      if (pair === "诺奴" || pair === "奴诺") return true;
      if (pair === "弯凸" || pair === "凸弯") return true;
      if (pair === "生多" || pair === "多生") {
        return (left.includes("增生") && right.includes("增多"))
          || (left.includes("增多") && right.includes("增生"));
      }
      if (/[跗跖踝]/.test(pair[0]) && /[跗跖踝]/.test(pair[1])) {
        return /[跗跖踝]管综合征$/.test(left) && /[跗跖踝]管综合征$/.test(right);
      }
      return false;
    }
    if (Math.abs(left.length - right.length) !== 1) return false;
    const shortName = left.length < right.length ? left : right;
    const longName = left.length < right.length ? right : left;
    const at = [...longName].findIndex((_, index) => longName.slice(0, index) + longName.slice(index + 1) === shortName);
    if (at < 0) return false;
    const removed = longName[at];
    if (removed === "性") return true;
    if (at === longName.length - 1 && (removed === "病" || removed === "症")) return true;
    if (removed === "疾" && at === longName.length - 2 && longName.endsWith("疾病")) return true;
    if (removed === "菌" && at === longName.length - 2 && longName.endsWith("菌病")) return true;
    if (removed === "部" && longName.startsWith("肺部") && shortName.startsWith("肺")) return true;
    return false;
  };
  names.forEach((left, index) => {
    names.slice(index + 1).forEach((right) => {
      if (isNearVariant(left, right)) union(left, right);
    });
  });
  const preferred = new Map();
  names.forEach((name) => {
    const root = find(name);
    const current = preferred.get(root);
    if (!current || name.length < current.length) preferred.set(root, name);
  });
  return new Map(names.map((name) => [name, preferred.get(find(name)) || name]));
}

const ORDER_MERGED_DISPLAY_NAMES = [
  ["呼吸衰竭", ["I型呼吸衰竭", "II型呼吸衰竭", "呼吸衰竭（呼吸内科，慢性管理）"]],
  ["肺栓塞", ["肺栓塞（低危）", "肺栓塞（中危）", "肺栓塞（急性，中危）"]],
  ["缺铁性贫血", ["缺铁性贫血（重度）", "缺铁性贫血（中度）"]],
  ["特发性血小板减少性紫癜", ["特发性血小板减少性紫癜（急性）", "特发性血小板减少性紫癜（慢性）"]],
  ["不稳定型心绞痛", ["不稳定型心绞痛（中危）", "不稳定型心绞痛（高危）"]],
  ["过敏性肺炎", ["过敏性肺炎（急性）", "过敏性肺炎（亚急性）"]],
  ["急性一氧化碳中毒", ["急性一氧化碳中毒（轻度）", "急性一氧化碳中毒（中度）"]],
  ["急性有机磷农药中毒", ["急性有机磷农药中毒（中度）", "急性有机磷农药中毒（重度）"]],
  ["骨折康复", ["骨折术后（上肢）功能康复", "骨折术后（下肢）功能康复"]],
  ["消化性溃疡（穿孔修补术后）", ["胃溃疡（穿孔，修补术后）", "十二指肠溃疡（穿孔，修补术后）"]],
  ["脑梗死", ["脑梗死（分水岭梗死）", "小脑梗死"]],
  ["小儿腹泻", ["小儿腹泻病（病毒性）", "小儿腹泻（轮状病毒，重度脱水）"]],
  ["接触性皮炎", ["接触性皮炎（面部）", "接触性皮炎（刺激性）", "接触性皮炎（化妆品所致）"]],
  ["分泌性中耳炎", ["分泌性中耳炎（积液）", "分泌性中耳炎（粘连性）"]],
  ["甲状腺功能亢进症", ["甲状腺功能亢进症", "甲状腺功能亢进症（碘131治疗后）"]],
  ["异位妊娠", ["异位妊娠（妇产科，急症）", "异位妊娠（产科急诊）", "异位妊娠（保守治疗）"]],
  ["肺曲霉菌病", ["肺曲霉菌病", "肺曲霉菌病（侵袭性）", "肺曲霉菌病（侵袭性/变应性/曲霉球）"]],
  ["慢性化脓性中耳炎", ["慢性化脓性中耳炎（耳鼻喉）", "慢性化脓性中耳炎（单纯型）"]],
  ["智齿冠周炎", ["智齿冠周炎（口腔）", "智齿冠周炎（急性）"]],
  ["口腔扁平苔藓", ["口腔扁平苔藓（口腔）", "口腔扁平苔藓（糜烂型）"]],
  ["急性非ST段抬高型心肌梗死", ["急性非ST段抬高型心肌梗死", "急性非ST段抬高型心肌梗死（高危）"]],
  ["支气管哮喘急性发作", ["支气管哮喘急性发作", "支气管哮喘急性发作（重度）"]],
  ["肾上腺皮质功能减退症", ["肾上腺皮质功能减退症（内分泌）", "原发性慢性肾上腺皮质功能减退"]],
  ["盆腔炎性疾病后遗症", ["盆腔炎性疾病后遗症", "盆腔炎性疾病后遗症（不孕）"]],
  ["颈椎病康复", ["颈椎病（神经根型）康复", "颈椎病（保守/术后）康复"]],
  ["带状疱疹", ["带状疱疹（缠腰龙）", "带状疱疹（后遗神经痛）"]],
  ["糖尿病酮症酸中毒昏迷", ["糖尿病酮症酸中毒昏迷", "糖尿病酮症酸中毒昏迷（抢救后）"]],
  ["急性肺栓塞", ["急性肺栓塞", "急性肺栓塞（高危）"]],
];
function orderMergedDisplayLabels(allItems, visibleItems) {
  const labels = new Map();
  const visible = new Set(visibleItems.map((item) => item.index));
  // 仅为已隐藏且正文高度相似的登记条目改显示名，不改分组、正文或来源匹配。
  ORDER_MERGED_DISPLAY_NAMES.forEach(([label, names]) => {
    const members = allItems.filter((item) => names.includes(item.name));
    const hidden = members.filter((item) => !visible.has(item.index));
    if (!hidden.length) return;
    members.filter((item) => visible.has(item.index)).forEach((item) => {
      const matches = hidden.filter((other) => other.name !== item.name && other.path === item.path
        && orderVariantDupScore(orderVariantDupText(item.record), orderVariantDupText(other.record)) >= 0.9);
      if (matches.length) {
        labels.set(item.index, label);
        matches.forEach((other) => labels.set(other.index, label));
      }
    });
  });
  return labels;
}

function orderMergedContentValue(value, from, to) {
  if (typeof value === "string") return value.split(from).join(to);
  if (Array.isArray(value)) return value.map((item) => orderMergedContentValue(item, from, to));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, orderMergedContentValue(item, from, to)]));
  }
  return value;
}

function orderMergedContentRecord(record, from, to) {
  const source = String(from || "").trim();
  const target = String(to || "").trim();
  if (!record || !source || !target || source === target) return record;
  return orderMergedContentValue(record, source, target);
}

// 已被其下属单列条目完全覆盖的「合并列」条目，不再展示
const ORDER_HIDDEN_VARIANT_NAMES = new Set([
  "单纯疱疹（口唇/生殖器）",
]);
function buildOrderGroups(records) {
  const groupsByKey = new Map();
  const recordsByPath = new Map();
  records.forEach((record, index) => {
    if (record && ORDER_HIDDEN_VARIANT_NAMES.has(String(record.name || "").trim())) return;
    const path = orderItemPath(record);
    if (!recordsByPath.has(path)) recordsByPath.set(path, []);
    recordsByPath.get(path).push({ record, index });
  });

  recordsByPath.forEach((entries, path) => {
    const isTcmScope = entries.some(({ record }) => isTcmOrderRecord(record));
    const familyRoots = isTcmScope ? null : buildOrderDiseaseFamilyRoots(entries.map(({ record }) => record));
    const preparedEntries = entries.map(({ record, index }) => {
      const name = String(record?.name || record?.content || "").trim();
      if (!name) return null;
      const baseName = orderBaseName(name);
      const variant = orderVariantName(name);
      return {
        record,
        index,
        name,
        baseName,
        nearBase: orderDiseaseLookupKey(baseName),
        variant,
        variantSceneOnly: orderVariantIsSceneOnly(variant),
      };
    }).filter(Boolean);
    const nearAliases = buildOrderNearDuplicateAliases(preparedEntries.map((item) => item.nearBase));
    const preferredBases = new Map();
    preparedEntries.forEach(({ baseName, nearBase }) => {
      const root = nearAliases.get(nearBase) || nearBase;
      const current = preferredBases.get(root);
      if (!current || baseName.length < current.length) preferredBases.set(root, baseName);
    });
    const canonicalEntries = preparedEntries.map((item) => {
      const nearRoot = nearAliases.get(item.nearBase) || item.nearBase;
      const sourceName = preferredBases.get(nearRoot) || item.baseName;
      const canonical = isTcmScope ? orderTcmCanonical(sourceName) : orderDiseaseCanonical(sourceName, familyRoots);
      return { ...item, nearRoot, canonical };
    });
    ORDER_REVIEWED_DUPLICATE_NAMES.forEach((names) => {
      const members = canonicalEntries.filter((item) => names.includes(item.name));
      const anchor = members.find((item) => item.name === names[0]);
      if (!anchor) return;
      members.forEach((item) => {
        if (item === anchor || orderReviewedDuplicate(anchor, item)) item.canonical = anchor.canonical;
      });
    });
    const nearLabels = new Map();
    canonicalEntries.forEach(({ canonical }) => {
      const root = canonical.key;
      const current = nearLabels.get(root);
      if (!current || canonical.label.length < current.length) nearLabels.set(root, canonical.label);
    });
    canonicalEntries.forEach(({ record, index, name, canonical, baseName, nearBase, nearRoot, variant, variantSceneOnly }) => {
      const canonicalRoot = canonical.key;
      const displayName = nearLabels.get(canonicalRoot) || canonical.label;
      const key = `${path}\u0001${canonicalRoot}`;
      let group = groupsByKey.get(key);
      if (!group) {
        group = {
          key,
          baseName: displayName,
          displayName,
          path,
          paths: new Set(),
          items: [],
        };
        groupsByKey.set(key, group);
      }
      group.paths.add(path);
      const searchAliases = [name];
      if (variant) {
        const compactVariant = variant.replace(/[\s，,、/]+/g, "");
        if (compactVariant) {
          searchAliases.push(`${baseName}${compactVariant}`);
          searchAliases.push(`${compactVariant}${baseName}`);
        }
      }
      group.items.push({
        index,
        name,
        baseName,
        nearBase,
        searchName: [...new Set(searchAliases)].map((value) => String(value).toLowerCase()).join("\u0001"),
        searchInitials: pinyinInitialsOf(name).toLowerCase(),
        variant,
        variantSceneOnly,
        path,
        record,
      });
    });
  });

  const groups = [];
  for (const group of groupsByKey.values()) {
    const allItems = [...group.items].sort((a, b) => a.index - b.index);
    const collapseGroups = new Map();
    const contentLengths = new Map();
    const contentLengthOf = (item) => {
      if (!contentLengths.has(item.index)) contentLengths.set(item.index, orderVariantContentLength(item.record));
      return contentLengths.get(item.index);
    };
    allItems.forEach((item) => {
      if (item.variant && !item.variantSceneOnly) return;
      const key = item.nearBase || orderDiseaseLookupKey(item.baseName);
      if (!collapseGroups.has(key)) collapseGroups.set(key, []);
      collapseGroups.get(key).push(item);
    });
    const collapsedLabels = new Map();
    const collapsedRepresentatives = [];
    const hiddenItems = new Set();
    collapseGroups.forEach((items) => {
      if (items.length < 2) return;
      const representative = [...items].sort((a, b) => {
        const lengthDiff = contentLengthOf(b) - contentLengthOf(a);
        if (lengthDiff) return lengthDiff;
        const aBase = a.name === group.displayName ? 0 : 1;
        const bBase = b.name === group.displayName ? 0 : 1;
        if (aBase !== bBase) return aBase - bBase;
        return a.index - b.index;
      })[0];
      const label = items.reduce((best, item) => {
        const candidate = item.baseName || orderBaseName(item.name);
        return !best || candidate.length < best.length ? candidate : best;
      }, "");
      collapsedLabels.set(representative.index, label);
      collapsedRepresentatives.push(representative);
      items.forEach((item) => {
        if (item !== representative) hiddenItems.add(item);
      });
    });
    const sceneRepresentative = collapsedRepresentatives.sort((a, b) => {
      const aLabel = collapsedLabels.get(a.index) || a.baseName;
      const bLabel = collapsedLabels.get(b.index) || b.baseName;
      if (aLabel.length !== bLabel.length) return aLabel.length - bLabel.length;
      return contentLengthOf(b) - contentLengthOf(a);
    })[0] || null;
    // 同一分组内可能存在多组强制去重登记，必须全部处理，否则先匹配到的那组会“吃掉”机会
    ORDER_VARIANT_FORCE_DUP_GROUPS.forEach((names) => {
      if (!names.every((name) => allItems.some((item) => item.name === name))) return;
      const members = allItems.filter((item) => names.includes(item.name));
      if (members.length < 2) return;
      const keeper = [...members].sort((a, b) => {
        const lengthDiff = orderVariantContentLength(b.record) - orderVariantContentLength(a.record);
        if (lengthDiff) return lengthDiff;
        return a.index - b.index;
      })[0];
      members.forEach((item) => {
        if (item !== keeper) hiddenItems.add(item);
      });
    });
    const visibleItems = allItems.filter((item) => !hiddenItems.has(item));
    const defaultItem = visibleItems.find((item) => item.name === group.displayName);
    const representative = sceneRepresentative || defaultItem || [...visibleItems].sort((a, b) => {
      if (a.name.length !== b.name.length) return a.name.length - b.name.length;
      return a.index - b.index;
    })[0];
    let sortedItems = (() => {
      const base = [...visibleItems].sort((a, b) => {
        if (a.index === representative.index) return -1;
        if (b.index === representative.index) return 1;
        return a.index - b.index;
      });
      const kept = [];
      base.forEach((item) => {
        const duplicate = kept.find((candidate) => orderVariantStrongDuplicate(candidate, item, true));
        if (!duplicate) {
          kept.push(item);
          return;
        }
        if (orderVariantContentLength(item.record) > orderVariantContentLength(duplicate.record)) {
          const at = kept.indexOf(duplicate);
          kept[at] = item;
        }
      });
      return kept;
    })();
    const duplicateRepresentatives = new Map();
    const reviewedKeepers = [];
    [...sortedItems].sort((a, b) => contentLengthOf(b) - contentLengthOf(a) || a.index - b.index).forEach((item) => {
      const keeper = reviewedKeepers.find((candidate) => orderReviewedDuplicate(candidate, item));
      if (keeper) duplicateRepresentatives.set(item.index, keeper.index);
      else reviewedKeepers.push(item);
    });
    sortedItems = sortedItems.filter((item) => !duplicateRepresentatives.has(item.index));
    const explicitDisplayLabels = new Map();
    let explicitRepresentativeIndex = -1;
    let explicitGroupLabel = "";
    const explicitMergeRecords = [];
    ORDER_EXPLICIT_MERGE_GROUPS.forEach(([label, keepName, ...aliasNames]) => {
      const names = [keepName, ...aliasNames];
      const members = sortedItems.filter((item) => names.includes(item.name));
      if (members.length < 2) return;
      const keeper = members.find((item) => item.name === keepName)
        || [...members].sort((a, b) => contentLengthOf(b) - contentLengthOf(a) || a.index - b.index)[0];
      const mergedMembers = [keeper];
      members.forEach((item) => {
        if (item === keeper) return;
        const samePath = orderItemPath(item.record) === orderItemPath(keeper.record);
        const score = orderVariantDupScore(orderVariantDupText(item.record), orderVariantDupText(keeper.record));
        const minScore = ORDER_EXPLICIT_MERGE_MIN_SCORE_BY_LABEL.get(label)
          ?? ORDER_EXPLICIT_MERGE_MIN_SCORE;
        if (samePath && score >= minScore) {
          mergedMembers.push(item);
          duplicateRepresentatives.set(item.index, keeper.index);
        }
      });
      if (mergedMembers.length < 2) return;
      mergedMembers.forEach((item) => explicitDisplayLabels.set(item.index, label));
      explicitMergeRecords.push({ label, keeperIndex: keeper.index,
        hiddenIndexes: mergedMembers.filter((item) => item !== keeper).map((item) => item.index),
        retainedIndexes: members.filter((item) => !mergedMembers.includes(item)).map((item) => item.index) });
      if (!explicitGroupLabel) {
        explicitGroupLabel = label;
        explicitRepresentativeIndex = keeper.index;
      }
    });
    sortedItems = sortedItems.filter((item) => !duplicateRepresentatives.has(item.index));
    const contentEquivalentParent = new Map(sortedItems.map((item) => [item.index, item.index]));
    const contentEquivalentFind = (index) => {
      let root = index;
      while (contentEquivalentParent.get(root) !== root) root = contentEquivalentParent.get(root);
      let cursor = index;
      while (contentEquivalentParent.get(cursor) !== root) {
        const next = contentEquivalentParent.get(cursor);
        contentEquivalentParent.set(cursor, root);
        cursor = next;
      }
      return root;
    };
    const contentEquivalentUnion = (left, right) => {
      const leftRoot = contentEquivalentFind(left);
      const rightRoot = contentEquivalentFind(right);
      if (leftRoot !== rightRoot) contentEquivalentParent.set(rightRoot, leftRoot);
    };
    for (let leftIndex = 0; leftIndex < sortedItems.length; leftIndex += 1) {
      const left = sortedItems[leftIndex];
      const leftTcm = isTcmOrderRecord(left.record);
      for (let rightIndex = leftIndex + 1; rightIndex < sortedItems.length; rightIndex += 1) {
        const right = sortedItems[rightIndex];
        const rightTcm = isTcmOrderRecord(right.record);
        if (leftTcm !== rightTcm || orderItemPath(left.record) !== orderItemPath(right.record)) continue;
        if (!leftTcm && left.name === right.name) {
          contentEquivalentUnion(left.index, right.index);
          continue;
        }
        const leftText = orderVariantDupText(left.record);
        const rightText = orderVariantDupText(right.record);
        if (!leftText || !rightText) continue;
        const score = orderVariantDupScore(leftText, rightText);
        if (score < ORDER_CONTENT_EQUIVALENT_MIN_SCORE) continue;
        const compatible = leftTcm
          ? orderTcmContentEquivalentCompatible(left, right)
          : orderContentEquivalentNameCompatible(left, right);
        if (!compatible) continue;
        const ratio = Math.min(leftText.length, rightText.length) / Math.max(leftText.length, rightText.length);
        if (ratio >= ORDER_CONTENT_EQUIVALENT_MIN_RATIO) contentEquivalentUnion(left.index, right.index);
      }
    }
    const contentEquivalentComponents = new Map();
    sortedItems.forEach((item) => {
      const root = contentEquivalentFind(item.index);
      if (!contentEquivalentComponents.has(root)) contentEquivalentComponents.set(root, []);
      contentEquivalentComponents.get(root).push(item);
    });
    contentEquivalentComponents.forEach((component) => {
      if (component.length < 2) return;
      const keeper = [...component].sort((a, b) => (
        contentLengthOf(b) - contentLengthOf(a) || a.index - b.index
      ))[0];
      const label = orderContentEquivalentLabel(group.displayName, component);
      component.forEach((item) => explicitDisplayLabels.set(item.index, label));
      component.forEach((item) => {
        if (item !== keeper) duplicateRepresentatives.set(item.index, keeper.index);
      });
    });
    sortedItems = sortedItems.filter((item) => !duplicateRepresentatives.has(item.index));
    const mergedDisplayLabels = orderMergedDisplayLabels(allItems, sortedItems);
    explicitDisplayLabels.forEach((label, index) => mergedDisplayLabels.set(index, label));
    const nameCounts = sortedItems.reduce((counts, item) => {
      counts.set(item.name, (counts.get(item.name) || 0) + 1);
      return counts;
    }, new Map());
    const tierLabelsByBase = new Map();
    const tierBases = new Set();
    allItems.forEach((item) => {
      const base = orderDiseaseLookupKey(item.baseName);
      const label = String(item.variant || "").trim();
      if (!label) return;
      if (!tierLabelsByBase.has(base)) tierLabelsByBase.set(base, []);
      const labels = tierLabelsByBase.get(base);
      if (!labels.includes(label)) labels.push(label);
    });
    tierLabelsByBase.forEach((labels, base) => {
      if (labels.length > 1 && labels.every((value) => /^(?:轻度|中度|重度|高危|中危|低危|急性|慢性|亚急性)/.test(value))) tierBases.add(base);
    });
    let provisionalOptions = sortedItems.map((item) => {
      const place = String(item.record?.department || item.path || "").trim();
      const collapsedLabel = collapsedLabels.get(item.index);
      return {
        ...item,
        label: mergedDisplayLabels.get(item.index) || collapsedLabel || (nameCounts.get(item.name) > 1 && place ? `${item.name} · ${place}` : item.name),
      };
    });
    const optionsByLabel = new Map();
    provisionalOptions.forEach((item) => {
      if (!optionsByLabel.has(item.label)) optionsByLabel.set(item.label, []);
      optionsByLabel.get(item.label).push(item);
    });
    const duplicateOptionRepresentatives = new Map();
    optionsByLabel.forEach((items) => {
      if (items.length < 2) return;
      const keeper = items.find((item) => !mergedDisplayLabels.has(item.index) && item.name === item.label)
        || items.find((item) => !mergedDisplayLabels.has(item.index))
        || items[0];
      items.filter((item) => item !== keeper && mergedDisplayLabels.has(item.index))
        .forEach((item) => duplicateOptionRepresentatives.set(item.index, keeper.index));
    });
    if (duplicateOptionRepresentatives.size) {
      sortedItems = sortedItems.filter((item) => !duplicateOptionRepresentatives.has(item.index));
      provisionalOptions = provisionalOptions.filter((item) => !duplicateOptionRepresentatives.has(item.index));
      duplicateOptionRepresentatives.forEach((keeper, index) => duplicateRepresentatives.set(index, keeper));
    }
    const visibleIndexSet = new Set(sortedItems.map((item) => item.index));
    const visibleByBase = new Map();
    sortedItems.forEach((item) => {
      const base = orderDiseaseLookupKey(item.baseName || item.name);
      if (base && !visibleByBase.has(base)) visibleByBase.set(base, item);
    });
    const fallbackKeeper = visibleIndexSet.has(representative?.index) ? representative : sortedItems[0];
    const resolveVisibleKeeper = (index, seen = new Set()) => {
      const keeper = duplicateRepresentatives.get(index);
      if (!Number.isInteger(keeper) || seen.has(keeper)) return null;
      if (visibleIndexSet.has(keeper)) return keeper;
      seen.add(keeper);
      return resolveVisibleKeeper(keeper, seen);
    };
    allItems.forEach((item) => {
      if (visibleIndexSet.has(item.index) || !fallbackKeeper) return;
      const existingKeeper = resolveVisibleKeeper(item.index);
      if (Number.isInteger(existingKeeper)) {
        duplicateRepresentatives.set(item.index, existingKeeper);
        return;
      }
      const base = orderDiseaseLookupKey(item.baseName || item.name);
      const keeper = visibleByBase.get(base) || fallbackKeeper;
      if (keeper.index !== item.index) duplicateRepresentatives.set(item.index, keeper.index);
    });
    const labelCounts = provisionalOptions.reduce((counts, item) => {
      counts.set(item.label, (counts.get(item.label) || 0) + 1);
      return counts;
    }, new Map());
    const paths = [...group.paths];
    const mergedGroupName = sortedItems.length === 1
      ? (explicitGroupLabel || mergedDisplayLabels.get(sortedItems[0].index))
      : "";
    const explicitRepresentative = allItems.find((item) => item.index === explicitRepresentativeIndex);
    groups.push({
      ...group,
      baseName: mergedGroupName || group.baseName,
      displayName: mergedGroupName || group.displayName,
      path: explicitRepresentative?.path || representative.path || group.path,
      displayPath: orderDisplayPath((explicitRepresentative || representative).record),
      paths,
      searchName: [group.baseName, mergedGroupName].filter(Boolean).join("\u0001").toLowerCase(),
      searchInitials: pinyinInitialsOf(mergedGroupName || group.baseName).toLowerCase(),
      searchPath: paths.join(" ").toLowerCase(),
      hasVariants: sortedItems.length > 1,
      searchItems: allItems.map((item) => ({
        ...item,
        searchName: item.searchName || String(item.name || "").toLowerCase(),
        searchInitials: item.searchInitials || pinyinInitialsOf(item.name).toLowerCase(),
      })),
      hiddenDuplicateCount: allItems.length - sortedItems.length,
      duplicateRepresentatives,
      explicitMerges: explicitMergeRecords,
      mergedDisplayLabels,
      representativeIndex: sortedItems.length === 1 && explicitRepresentativeIndex >= 0
        ? explicitRepresentativeIndex
        : duplicateRepresentatives.get(representative.index) ?? representative.index,
      allItems,
      items: sortedItems,
      options: provisionalOptions.map((item) => ({
        ...item,
        label: labelCounts.get(item.label) > 1 && ![...mergedDisplayLabels.values()].includes(item.label) ? `${item.label} · ${item.index + 1}` : item.label,
      })),
    });
  }

  groups.sort((a, b) => a.representativeIndex - b.representativeIndex);
  return groups;
}

function orderGroupForIndex(index) {
  return state.orderGroupByIndex instanceof Map
    ? state.orderGroupByIndex.get(Number(index)) || null
    : null;
}

function orderPreferredIndex(group, fallback) {
  if (!group) return fallback;
  fallback = group.duplicateRepresentatives?.get(fallback) ?? fallback;
  const saved = Number(state.orderVariantGroups?.[group.key]);
  if (Number.isInteger(saved) && group.items.some((item) => item.index === saved)) return saved;
  if (Number.isInteger(fallback) && group.items.some((item) => item.index === fallback)) return fallback;
  return group.representativeIndex;
}

function searchTextRank(value, query, compact) {
  const texts = String(value ?? "").toLowerCase().split("\u0001");
  let best = -1;
  for (const text of texts) {
    if (!text) continue;
    let rank = -1;
    if (text === query || text === compact) rank = 0;
    else if (text.startsWith(query) || (compact !== query && text.startsWith(compact))) rank = 1;
    else if (text.includes(query) || (compact !== query && text.includes(compact))) rank = 2;
    if (rank >= 0 && (best < 0 || rank < best)) best = rank;
    if (best === 0) break;
  }
  return best;
}

function searchInitialsRank(value, compact) {
  if (!compact) return -1;
  const initials = pinyinInitialsOf(String(value ?? "")).toLowerCase();
  if (!initials) return -1;
  if (initials === compact) return 3;
  if (initials.startsWith(compact)) return 4;
  return -1;
}


const ORDER_BODY_FALLBACK_LIMIT = 60;

function searchOrderGroups(groups, query, list) {
  const { text: q, compact, needsCompact } = normalizeSearchQuery(query);
  if (!q) return groups.map((group) => ({ group, index: group.items[0].index, itemIndex: -1 }));
  const matched = [];
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    const groupNameRank = searchTextRank(group.searchName || group.baseName, q, compact);
    const groupInitialsRank = searchInitialsRank(group.searchInitials || group.baseName, compact);
    const groupPathRank = searchTextRank(group.searchPath || group.paths?.join(" ") || group.path || "", q, compact);
    let weight = 99;
    let itemIndex = -1;
    if (groupNameRank >= 0) weight = Math.min(weight, groupNameRank);
    if (groupInitialsRank >= 0) weight = Math.min(weight, groupInitialsRank);
    if (groupPathRank >= 0) weight = Math.min(weight, 5 + groupPathRank);
    for (const entry of group.items) {
      const itemNameRank = searchTextRank(entry.searchName || list[entry.index]?.name, q, compact);
      const itemInitialsRank = searchInitialsRank(entry.searchInitials || list[entry.index]?.name, compact);
      let nextWeight = 99;
      if (itemNameRank >= 0) nextWeight = Math.min(nextWeight, itemNameRank);
      if (itemInitialsRank >= 0) nextWeight = Math.min(nextWeight, itemInitialsRank);
      if (nextWeight < weight || (nextWeight === weight && itemIndex < 0)) {
        weight = nextWeight;
        itemIndex = entry.index;
      }
    }
    // 折叠进分型的同义异名/分层名称仍参与搜索，命中后定位到所在疾病分组。
    for (const entry of group.searchItems || group.items) {
      const itemNameRank = searchTextRank(entry.searchName || list[entry.index]?.name, q, compact);
      const itemInitialsRank = searchInitialsRank(entry.searchInitials || list[entry.index]?.name, compact);
      let nextWeight = 99;
      if (itemNameRank >= 0) nextWeight = Math.min(nextWeight, itemNameRank);
      if (itemInitialsRank >= 0) nextWeight = Math.min(nextWeight, itemInitialsRank);
      if (nextWeight < weight || (nextWeight === weight && itemIndex < 0)) {
        weight = nextWeight;
        itemIndex = entry.index;
      }
    }
    if (weight < 99) matched.push({ group, index, itemIndex, weight, length: group.baseName.length });
  }
  const direct = matched.filter((entry) => entry.weight <= 4);
  if (direct.length) return direct.sort(searchSort);
  const scoped = matched.filter((entry) => entry.weight <= 7);
  if (scoped.length) return scoped.sort(searchSort);
  if (compact.length < 2) return [];
  const fallback = [];
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    let hitIndex = -1;
    for (const entry of group.searchItems || group.items) {
      const item = list[entry.index];
      if (!item) continue;
      if (searchMetaMatches(searchMetaFor(item), q, compact, needsCompact, true)) {
        hitIndex = entry.index;
        break;
      }
    }
    if (hitIndex >= 0) fallback.push({ group, index, itemIndex: hitIndex, weight: 9, length: group.baseName.length });
    if (fallback.length >= ORDER_BODY_FALLBACK_LIMIT) break;
  }
  return fallback.sort(searchSort);
}

function renderOrderSelect(label, id, options, selected) {
  return `<label class="order-filter-field"><span class="order-filter-label"><span class="order-filter-icon">▣</span>${esc(label)}：</span><select class="field-select" id="${id}" aria-label="${esc(label)}"><option value="all" ${selected === "all" ? "selected" : ""}>全部</option>${options.map((option) => `<option value="${esc(option.value || option)}" ${selected === (option.value || option) ? "selected" : ""}>${esc(option.label || option)}</option>`).join("")}</select></label>`;
}

// ── 临床医嘱 · 右侧内容来源切换（默认库 / 临床小助手 / 医速查 / 临智宝） ─────
// 只做展示层切换：左侧列表、分类筛选、收藏与本地编辑仍以默认库记录为主键
const ORDER_SOURCES = [
  { id: "default", label: "临床工具整合版" },
  { id: "assistant", label: "临床小助手", contentKey: "orders_assistant", sourceName: "临床小助手_v3.3.4" },
  { id: "ysc", label: "医速查", contentKey: "orders_ysc", sourceName: "医速查1.0.12" },
  { id: "lzb9613", label: "临智宝", contentKey: "orders_lzb9613", sourceName: "临智宝9.61.3" },
];
const ORDER_SOURCE_STORAGE = "speed-diagnosis-order-source";
const orderSourceData = {}; // id -> { loaded, loading, map }
let orderSourceDedupeSummary = null;

function orderSourceMeta(id = state.orderSource) {
  return ORDER_SOURCES.find((entry) => entry.id === id) || null;
}
function orderNameKey(name) {
  return String(name ?? "").replace(/[\s\u3000]+/g, "");
}
function orderSourceLabel(id = state.orderSource) {
  return (orderSourceMeta(id) || ORDER_SOURCES[0]).label;
}
// 第三方来源数据按需加载：不进临床医嘱模块就不加载，避免拖慢启动
function ensureOrderSource(id) {
  const meta = orderSourceMeta(id);
  if (!meta || !meta.contentKey) return Promise.resolve(null);
  const entry = (orderSourceData[id] = orderSourceData[id] || { loaded: false, loading: null, map: null });
  if (entry.loaded) return Promise.resolve(entry.map);
  if (!entry.loading) {
    entry.loading = loadContent(meta.contentKey).then((data) => {
      // 跨来源去重：superseded_by 标记的条目已并入更完整的默认库，不再在其他来源重复展示
      const list = (data.records || data.diseases || []).filter((item) => !item || !item.superseded_by);
      entry.map = new Map(list.map((item) => [orderNameKey(item.name), item]));
      entry.total = list.length;
      entry.loaded = true;
      return entry.map;
    }).catch(() => {
      entry.loading = null;
      return null;
    });
  }
  return entry.loading;
}
const ORDER_SOURCE_CONTENT_EXCLUDE = new Set([
  "name",
  "category",
  "department",
  "order_group",
  "path",
  "references",
  "medication_ref_table",
  "source",
  "label",
  "source_total",
  "engine_total",
  "matched",
  "imported",
]);

function orderSourceContentFingerprint(record) {
  const values = [];
  const visit = (value) => {
    if (value == null) return;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      const text = String(value).trim();
      if (text) values.push(text);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([key, nested]) => {
        if (!ORDER_SOURCE_CONTENT_EXCLUDE.has(key)) visit(nested);
      });
    }
  };
  Object.entries(record || {}).forEach(([key, value]) => {
    if (!ORDER_SOURCE_CONTENT_EXCLUDE.has(key)) visit(value);
  });
  return values.join("\n").normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
}

function orderSourceFieldFingerprint(value) {
  return orderSourceContentFingerprint(Object.fromEntries([["field", value]]));
}

function orderSourceRawRecord(id, item) {
  const entry = orderSourceData[id];
  if (!entry || !entry.loaded || !item) return null;
  return entry.map.get(orderNameKey(item.name)) || null;
}
const ORDER_SOURCE_SIMILARITY_THRESHOLD = 0.9;
const ORDER_SOURCE_SIMILARITY_IDS = new Set(["assistant", "lzb9613"]);
const ORDER_SOURCE_FIELD_MATCH_IDS = new Set(["assistant"]);
const orderSourceSimilarityCache = new Map();
const orderSourceFieldMatchCache = new Map();

function orderSourceBigramCounts(text) {
  const counts = new Map();
  if (!text || text.length < 2) return counts;
  for (let index = 0; index < text.length - 1; index += 1) {
    const gram = text.slice(index, index + 2);
    counts.set(gram, (counts.get(gram) || 0) + 1);
  }
  return counts;
}
function orderSourceTextSimilarity(left, right) {
  if (!left || !right) return 0;
  if (left === right) return 1;
  const leftCounts = orderSourceBigramCounts(left);
  const rightCounts = orderSourceBigramCounts(right);
  if (!leftCounts.size || !rightCounts.size) return 0;
  let intersection = 0;
  let leftTotal = 0;
  let rightTotal = 0;
  leftCounts.forEach((count, gram) => {
    leftTotal += count;
    intersection += Math.min(count, rightCounts.get(gram) || 0);
  });
  rightCounts.forEach((count) => { rightTotal += count; });
  return (2 * intersection) / (leftTotal + rightTotal);
}
function buildOrderDefaultContentIndex(records) {
  if (state.orderDefaultContentIndex && state.orderDefaultContentRecords === records) return state.orderDefaultContentIndex;
  const recordsByKey = new Map();
  (records || []).forEach((record) => {
    const key = orderNameKey(record?.name);
    if (!key) return;
    let items = recordsByKey.get(key);
    if (!items) recordsByKey.set(key, (items = []));
    items.push(record);
  });
  orderSourceSimilarityCache.clear();
  orderSourceFieldMatchCache.clear();
  state.orderDefaultContentIndex = new Map();
  state.orderDefaultContentRecords = records;
  state.orderDefaultContentRecordsByKey = recordsByKey;
  return state.orderDefaultContentIndex;
}
function orderDefaultContentBucket(key) {
  const index = state.orderDefaultContentIndex;
  if (!index || !key) return null;
  const cached = index.get(key);
  if (cached) return cached;
  const records = state.orderDefaultContentRecordsByKey?.get(key) || [];
  if (!records.length) return null;
  const bucket = { fingerprints: new Set(), contents: [], contentSet: new Set(), fields: new Map() };
  records.forEach((record) => {
    const fingerprint = orderSourceContentFingerprint(record);
    if (fingerprint) {
      bucket.fingerprints.add(fingerprint);
      if (!bucket.contentSet.has(fingerprint)) {
        bucket.contentSet.add(fingerprint);
        bucket.contents.push(fingerprint);
      }
    }
    Object.entries(record || {}).forEach(([field, value]) => {
      if (ORDER_SOURCE_CONTENT_EXCLUDE.has(field)) return;
      const fieldFingerprint = orderSourceFieldFingerprint(value);
      if (!fieldFingerprint) return;
      let values = bucket.fields.get(field);
      if (!values) bucket.fields.set(field, (values = new Set()));
      values.add(fieldFingerprint);
    });
  });
  index.set(key, bucket);
  return bucket;
}
function orderSourceDefaultSimilarity(id, item) {
  if (id === "default") return 0;
  const record = orderSourceRawRecord(id, item);
  const key = orderNameKey(item?.name || record?.name);
  const bucket = orderDefaultContentBucket(key);
  if (!record || !bucket) return 0;
  const fingerprint = orderSourceContentFingerprint(record);
  if (!fingerprint) return 0;
  const cacheKey = `${id}\u0000${key}\u0000${fingerprint}`;
  if (orderSourceSimilarityCache.has(cacheKey)) return orderSourceSimilarityCache.get(cacheKey);
  const fingerprints = bucket.fingerprints || bucket;
  let similarity = fingerprints.has(fingerprint) ? 1 : 0;
  if (!similarity && ORDER_SOURCE_SIMILARITY_IDS.has(id)) {
    const contents = bucket.contents || [];
    for (const content of contents) {
      similarity = Math.max(similarity, orderSourceTextSimilarity(fingerprint, content));
      if (similarity >= ORDER_SOURCE_SIMILARITY_THRESHOLD) break;
    }
  }
  orderSourceSimilarityCache.set(cacheKey, similarity);
  return similarity;
}
function orderSourceDefaultFieldMatch(id, item) {
  if (!ORDER_SOURCE_FIELD_MATCH_IDS.has(id)) return false;
  const record = orderSourceRawRecord(id, item);
  const key = orderNameKey(item?.name || record?.name);
  const bucket = orderDefaultContentBucket(key);
  if (!record || !bucket?.fields) return false;
  const cacheKey = `${id}\u0000${key}\u0000${orderSourceContentFingerprint(record)}`;
  if (orderSourceFieldMatchCache.has(cacheKey)) return orderSourceFieldMatchCache.get(cacheKey);
  let matched = false;
  Object.entries(record).forEach(([field, value]) => {
    if (matched || ORDER_SOURCE_CONTENT_EXCLUDE.has(field)) return;
    const values = bucket.fields.get(field);
    if (!values) return;
    const fieldFingerprint = orderSourceFieldFingerprint(value);
    if (fieldFingerprint && values.has(fieldFingerprint)) matched = true;
  });
  orderSourceFieldMatchCache.set(cacheKey, matched);
  return matched;
}
function orderSourceMatchesDefaultContent(id, item) {
  if (id === "default") return false;
  if (orderSourceDefaultFieldMatch(id, item)) return true;
  const threshold = ORDER_SOURCE_SIMILARITY_IDS.has(id) ? ORDER_SOURCE_SIMILARITY_THRESHOLD : 1;
  return orderSourceDefaultSimilarity(id, item) >= threshold;
}
function orderSourceRecord(id, item) {
  const record = orderSourceRawRecord(id, item);
  if (!record || orderSourceMatchesDefaultContent(id, item)) return null;
  return record;
}
let orderSourcesReady = null;
function ensureAllOrderSources() {
  if (!orderSourcesReady) {
    if (!state.orderDefaultContentIndex && state.ordersRecords?.length) buildOrderDefaultContentIndex(state.ordersRecords);
    orderSourcesReady = (async () => {
      const loaded = [];
      for (const entry of ORDER_SOURCES.filter((item) => item.contentKey)) {
        loaded.push(await ensureOrderSource(entry.id));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      orderSourceDedupeSummary = null;
      if (loaded.every(Boolean)) updateOrderCountNote();
      return loaded;
    })();
  }
  return orderSourcesReady;
}
function orderSourceOptionVisible(id, original) {
  if (id === "default") return true;
  const meta = orderSourceMeta(id);
  if (!meta?.contentKey || !original) return false;
  if (!orderSourceData[id]?.loaded) return id === state.orderSource;
  const record = orderSourceRawRecord(id, original);
  return Boolean(record) && !orderSourceMatchesDefaultContent(id, original);
}
function orderSourceOptionsFor(original) { return ORDER_SOURCES.filter((entry) => orderSourceOptionVisible(entry.id, original)); }
function normalizeOrderSourceForRecord(original) {
  const meta = orderSourceMeta(state.orderSource);
  if (!meta || state.orderSource === "default") return "default";
  if (!orderSourceData[state.orderSource]?.loaded) return state.orderSource;
  if (orderSourceOptionVisible(state.orderSource, original)) return state.orderSource;
  state.orderSource = "default";
  try { localStorage.setItem(ORDER_SOURCE_STORAGE, JSON.stringify("default")); } catch { /* 本地存储不可用时仅当前会话生效 */ }
  return "default";
}
function activeOrderSourceMeta() {
  return orderSourceMeta(state.orderSource);
}
function activeOrderRecord(item) {
  const meta = activeOrderSourceMeta();
  if (!meta || !meta.contentKey) return null;
  return orderSourceRecord(meta.id, item);
}
// 左侧列表 / 分类路径 / 收藏与本地编辑都以默认库记录为主键，这里只换右侧展示的内容本身
const ORDER_NAV_KEYS = ["name", "category", "department", "order_group", "path"];
// 当前右侧真正展示的记录：
//   默认库     = 默认库记录 + 本机修改；
//   第三方来源 = 同名条目的原文整体顶掉默认库内容（本机修改最优先）；
//                没有同名内容时保持默认库内容，来源提示里标注「无同名疾病」。
function orderDisplayItem(original, merged) {
  const meta = activeOrderSourceMeta();
  if (!meta || !meta.contentKey || !original || !merged) return merged;
  const record = activeOrderRecord(original);
  if (!record) return merged;
  const base = {};
  ORDER_NAV_KEYS.forEach((key) => {
    if (original[key] !== undefined) base[key] = original[key];
  });
  const fields = {};
  Object.entries(record).forEach(([key, value]) => {
    if (key === "name" || key === "pinyin") return;
    fields[key] = value;
  });
  const patch = orderEdits[orderKey(original)];
  return { ...base, ...fields, ...(patch || {}) };
}
// 侧栏提示里带上同名条数，方便核对导入量
function orderSourceCount(id) {
  const entry = orderSourceData[id];
  return entry && entry.loaded && entry.map ? entry.map.size : 0;
}
function orderSourceDedupeStats() {
  if (orderSourceDedupeSummary) return orderSourceDedupeSummary;
  if (!state.ordersRecords?.length) return null;
  const sources = ORDER_SOURCES.filter((entry) => entry.contentKey);
  if (!sources.every((entry) => orderSourceData[entry.id]?.loaded)) return null;
  scheduleOrderSourceDedupeStats();
  return null;
}
let orderSourceDedupeScheduled = false;
function scheduleOrderSourceDedupeStats() {
  if (orderSourceDedupeScheduled || orderSourceDedupeSummary) return;
  const sources = ORDER_SOURCES.filter((entry) => entry.contentKey);
  if (!sources.every((entry) => orderSourceData[entry.id]?.loaded)) return;
  orderSourceDedupeScheduled = true;
  const counts = {};
  let sourceIndex = 0;
  let iterator = null;
  let count = 0;
  let total = 0;
  const run = (deadline) => {
    const started = performance.now();
    while (sourceIndex < sources.length) {
      const entry = sources[sourceIndex];
      if (!iterator) iterator = orderSourceData[entry.id].map.values();
      let step = iterator.next();
      while (!step.done) {
        if (orderSourceMatchesDefaultContent(entry.id, step.value)) count += 1;
        if ((deadline && deadline.timeRemaining() < 2) || performance.now() - started > 8) break;
        step = iterator.next();
      }
      if (!step.done) break;
      counts[entry.id] = count;
      total += count;
      count = 0;
      iterator = null;
      sourceIndex += 1;
      if ((deadline && deadline.timeRemaining() < 2) || performance.now() - started > 8) break;
    }
    if (sourceIndex >= sources.length) {
      orderSourceDedupeSummary = { counts, total };
      orderSourceDedupeScheduled = false;
      updateOrderCountNote();
      return;
    }
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 });
    else setTimeout(run, 0);
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 0);
}
function orderSourceNote(original) {
  const meta = activeOrderSourceMeta();
  if (!meta || !meta.contentKey) return `默认库 · ${orderSourceLabel("default")} · 共 ${state.ordersRecords?.length || 0} 条`;
  if (!orderSourceData[meta.id]?.loaded) return `${meta.sourceName} 数据加载中…`;
  const record = orderSourceRawRecord(meta.id, original);
  if (!record || orderSourceMatchesDefaultContent(meta.id, original)) return `默认库 · ${orderSourceLabel("default")} · 共 ${state.ordersRecords?.length || 0} 条`;
  return `${meta.sourceName} · 同名疾病内容 · 共 ${orderSourceCount(meta.id)} 条`;
}
function orderSourceWarn(original) {
  return false;
}
function orderVariantField(original, forcedIndex) {
  const index = Number.isInteger(forcedIndex)
    ? forcedIndex
    : (state.orderRecordIndex?.get(original) ?? -1);
  const group = orderGroupForIndex(index);
  if (!group) return "";
  const sourceItems = (group.options || group.items).filter((item) => {
    const meta = orderSourceMeta(state.orderSource);
    return !meta?.contentKey || !orderSourceData[state.orderSource]?.loaded || orderSourceOptionVisible(state.orderSource, item.record);
  });
  if (!sourceItems.length) return "";
  const selectedIndex = sourceItems.some((item) => item.index === index) ? index : sourceItems[0].index;
  const options = sourceItems.map((item) => `<option value="${item.index}"${item.index === selectedIndex ? " selected" : ""}>${esc(item.label || item.name)}</option>`).join("");
  const disabled = sourceItems.length > 1 ? "" : " disabled";
  const aria = sourceItems.length > 1
    ? `共 ${sourceItems.length} 个同病异名、分型或分度`
    : "当前内容来源暂无其他分型";
  return `<label class="order-source-field order-variant-field" title="${esc(aria)}"><span class="order-source-label">疾病分型</span><select class="field-select" id="orders-variant" aria-label="疾病分型"${disabled}>${options}</select></label>`;
}
function orderCountText() {
  const total = state.ordersRecords ? state.ordersRecords.length : 0;
  const groups = state.orderGroups ? state.orderGroups.length : 0;
  const summary = orderSourceDedupeStats();
  const base = `共 ${groups} 个疾病 · ${total} 条医嘱（默认库）`;
  return summary?.total ? `${base} · 外部重复来源 ${summary.total} 条（未计入总数）` : base;
}
function updateOrderCountNote() {
  const node = document.querySelector("[data-order-count-note]");
  if (node) node.textContent = orderCountText();
}
function orderSourceBar(original, forcedIndex) {
  normalizeOrderSourceForRecord(original);
  const sourceOptions = orderSourceOptionsFor(original);
  const options = sourceOptions.map((entry) => `<option value="${entry.id}"${state.orderSource === entry.id ? " selected" : ""}>${esc(entry.label)}</option>`).join("");
  const disabled = sourceOptions.length > 1 ? "" : " disabled";
  const warn = orderSourceWarn(original);
  return `<div class="order-source-bar"><label class="order-source-field"><span class="order-source-label">内容来源</span><select class="field-select" id="orders-source" aria-label="内容来源"${disabled}>${options}</select></label>${orderVariantField(original, forcedIndex)}<span class="detail-pill order-source-note${warn ? " warn" : ""}" data-source-note>${esc(orderSourceNote(original))}</span></div>`;
}
// 当前面板实际查看的记录：优先「版本」选中的分科记录，其次左侧选中的记录
function orderViewIndex() {
  const records = Array.isArray(state.ordersRecords) ? state.ordersRecords : [];
  const requested = Number(state.orderVersion);
  if (state.orderVersion !== "" && Number.isInteger(requested) && requested >= 0 && records[requested]) return requested;
  const selected = Number(state.selected.orders);
  return Number.isInteger(selected) && records[selected] ? selected : -1;
}

function orderViewRecord() {
  const index = orderViewIndex();
  return index >= 0 && Array.isArray(state.ordersRecords) ? state.ordersRecords[index] : null;
}

function orderPaneHtml(original, merged) {
  // 内容来源吸顶栏固定在面板顶部，正文放进独立滚动容器，横线与面板边缘齐平
  const records = Array.isArray(state.ordersRecords) ? state.ordersRecords : [];
  const originalIndex = state.orderRecordIndex?.get(original) ?? records.indexOf(original);
  const resolved = orderViewIndex();
  const viewIndex = resolved >= 0 ? resolved : originalIndex;
  const viewRecord = records[viewIndex] || original;
  const view = viewRecord === original
    ? orderDisplayItem(original, merged)
    : orderDisplayItem(viewRecord, mergeOrder(viewRecord));
  normalizeOrderSourceForRecord(view);
  // 跨分科版本：版本下拉列出各分科；疾病分型跟随当前分科整条记录
  const versions = orderSourceVersionEntries(original);
  const useDepartments = versions.length > 1;
  let versionBar = "";
  let detailVersion = "";
  if (useDepartments) {
    const selectedEntry = versions.find((entry) => entry.items.some((item) => item.index === viewIndex))
      || versions.find((entry) => entry.index === viewIndex)
      || versions[0];
    versionBar = orderVersionBar(versions, selectedEntry.index);
  } else {
    const labels = orderVersionLabels(view, orderBodyKeys(view));
    const selected = labels.includes(state.orderVersion) ? state.orderVersion : "";
    detailVersion = selected;
    versionBar = !labels.length && versions.length === 1
      ? orderVersionBar(versions, versions[0].index, true)
      : orderBodyVersionBar(labels, selected, orderDisplayPath(view) || orderItemPath(view));
  }
  const srcClass = `src-${(activeOrderSourceMeta() || {}).id || "default"}`;
  const displayName = orderGroupForIndex(viewIndex)?.mergedDisplayLabels?.get(viewIndex) || "";
  return `${orderSourceBar(view, viewIndex)}${versionBar}<div class="order-pane-body ${srcClass}">${orderDetail(view, detailVersion, displayName, view.name)}</div>`;
}
function refreshOrderPane() {
  const pane = orderPaneEl();
  const index = Number(state.selected.orders);
  const original = state.ordersRecords?.[index];
  if (!pane || !original) return;
  renderOrderPane(pane, original, mergeOrder(original));
}
function syncOrderSourceUi() {
  if (state.currentModule !== "clinical_orders" || orderFocus.editing) return;
  const original = orderViewRecord() || state.ordersRecords?.[Number(state.selected.orders)];
  const note = document.querySelector("#content [data-source-note]");
  if (!note || !original) return;
  note.textContent = orderSourceNote(original);
  note.classList.toggle("warn", orderSourceWarn(original));
}
// 当前来源的数据没加载完时先补齐，再刷新右侧内容与来源提示
function ensureActiveOrderSource() {
  const meta = activeOrderSourceMeta();
  if (!meta || !meta.contentKey || orderSourceData[meta.id]?.loaded) return null;
  if (!state.orderDefaultContentIndex && state.ordersRecords?.length) buildOrderDefaultContentIndex(state.ordersRecords);
  return ensureOrderSource(meta.id).then(() => {
    syncOrderSourceUi();
    refreshOrderPane();
  });
}

function syncOrderVariantUi(index) {
  const group = orderGroupForIndex(index);
  if (!group) return;
  document.querySelectorAll("#content [data-order-index]").forEach((row) => {
    const rowGroup = orderGroupForIndex(Number(row.dataset.orderIndex));
    if (rowGroup && rowGroup.key === group.key) row.dataset.orderIndex = String(index);
  });
  refreshOrdersFavoriteUi();
}

function bindOrderSourceSelect(root = document) {
  const variantSelect = (root.querySelector ? root.querySelector("#orders-variant") : null) || document.querySelector("#orders-variant");
  if (variantSelect && variantSelect.dataset.bound !== "1") {
    variantSelect.dataset.bound = "1";
    variantSelect.addEventListener("change", (event) => {
      const index = Number(event.target.value);
      const group = orderGroupForIndex(index);
      const original = state.ordersRecords?.[index];
      if (!group || !original) return;
      state.orderVariantGroups[group.key] = index;
      state.selected.orders = index;
      state.orderVersion = "";
      orderFocus.editing = false;
      syncOrderVariantUi(index);
      refreshOrderPane();
    });
  }
  const select = (root.querySelector ? root.querySelector("#orders-source") : null) || document.querySelector("#orders-source");
  if (!select || select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  const versionSelect = (root.querySelector ? root.querySelector("#orders-version") : null) || document.querySelector("#orders-version");
  if (versionSelect && versionSelect.dataset.bound !== "1") {
    versionSelect.dataset.bound = "1";
    versionSelect.addEventListener("change", (event) => {
      const value = event.target.value;
      if (!value) {
        state.orderVersion = "";
        refreshOrderPane();
        return;
      }
      const index = Number(value);
      const isRecord = Number.isInteger(index) && Boolean(state.ordersRecords?.[index]);
      state.orderVersion = isRecord ? String(index) : value;
      refreshOrderPane();
    });
  }
  select.addEventListener("change", async (event) => {
    const next = event.target.value;
    const meta = orderSourceMeta(next);
    if (!meta || next === state.orderSource) return;
    const nextLabel = orderSourceLabel(next);
    state.orderSource = next;
    state.orderVersion = "";
    try { localStorage.setItem(ORDER_SOURCE_STORAGE, JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    orderFocus.editing = false;
    if (meta.contentKey && !orderSourceData[next]?.loaded) await ensureOrderSource(next);
    const original = orderViewRecord() || state.ordersRecords?.[Number(state.selected.orders)];
    if (!orderSourceOptionVisible(next, original)) {
      state.orderSource = "default";
      try { localStorage.setItem(ORDER_SOURCE_STORAGE, JSON.stringify("default")); } catch { /* 本地存储不可用时仅当前会话生效 */ }
      refreshOrderPane();
      showToast(`${nextLabel}当前疾病无可用内容，已显示默认库`);
      return;
    }
    refreshOrderPane();
    showToast(`已切换到${nextLabel}内容`);
  });
}

// 右侧内容栏：渲染详情（顶部固定「内容来源」选择框，编辑/收藏按钮在页头 #order-head-tools）
// 正文滚动条挂在 .order-pane-body 上（旧版直接滚 .detail-pane）
function resetOrderPaneScroll(pane) {
  const body = pane && pane.querySelector(".order-pane-body");
  if (body) body.scrollTop = 0;
  else if (pane) pane.scrollTop = 0;
}
function renderOrderPane(pane, original, merged) {
  if (!pane || !original || !merged) return;
  const viewRecord = orderViewRecord() || original;
  const view = viewRecord === original
    ? orderDisplayItem(original, merged)
    : orderDisplayItem(viewRecord, mergeOrder(viewRecord));
  pane.innerHTML = orderPaneHtml(original, merged);
  resetOrderPaneScroll(pane);
  bindOrderSourceSelect(pane);
  mountOrderHeadTools(viewRecord, view, false);
}

// ── 症状鉴别 · 右侧内容来源切换（临床工具整合版 / 临床小助手 / 医速查）─────────
// 与临床医嘱同一套机制：左侧列表、搜索与右侧选中项都以默认库记录为主键，只换右侧展示的内容本身。
const SYMPTOM_SOURCES = [
  { id: "default", label: "临床工具整合版" },
  { id: "assistant", label: "临床小助手", contentKey: "symptoms_assistant", sourceName: "临床小助手_v3.3.4" },
  { id: "ysc", label: "医速查", contentKey: "symptoms_ysc", sourceName: "医速查1.0.12" },
];
const SYMPTOM_SOURCE_STORAGE = "speed-diagnosis-symptom-source-v2";
const SYMPTOM_SHELL_SIG = "symptom-source-shell";
const symptomSourceData = {}; // id -> { loaded, loading, map }
// ── 症状鉴别 · 本机编辑 ─────────────────────────────────
const SYMPTOM_EDIT_STORAGE = "speed-diagnosis-symptom-edits";
let symptomEdits = readStorage(SYMPTOM_EDIT_STORAGE, {});
if (!symptomEdits || typeof symptomEdits !== "object" || Array.isArray(symptomEdits)) symptomEdits = {};
function persistSymptomEdits() {
  try { localStorage.setItem(SYMPTOM_EDIT_STORAGE, JSON.stringify(symptomEdits)); } catch (e) { /* 本地存储不可用时仅当前会话生效 */ }
}
function symptomEditKey(item) { return String(item && item.name || "").trim() + "|" + String(item && item.category || "").trim(); }
function mergeSymptom(item) {
  const patch = item ? symptomEdits[symptomEditKey(item)] : null;
  return patch ? Object.assign({}, item, patch) : item;
}
function symptomEditableKeys(item) {
  const skip = new Set(["markdown", "sections", "references", "func", "pinyin", "id", "sort_order", "title", "tag", "filename", "record_type", "name"]);
  return Object.keys(item || {}).filter((k) => !skip.has(k) && symptomHasValue(item, k));
}
function symptomEditFormHtml(item) {
  const merged = mergeSymptom(item);
  const keys = symptomEditableKeys(merged);
  const rows = keys.map((k) => {
    const v = merged[k];
    const text = Array.isArray(v) ? v.join("\n") : String(v == null ? "" : v);
    return '<label class="edit-field"><span class="edit-label">' + esc(symptomSectionLabel(k, false)) + '</span><textarea class="edit-input" data-symptom-edit-key="' + esc(k) + '" data-array="' + (Array.isArray(v) ? "1" : "0") + '" rows="' + Math.min(12, Math.max(3, text.split("\n").length + 1)) + '">' + esc(text) + '</textarea></label>';
  }).join("");
  return '<div class="symptom-pane-body">' + '<h2 class="detail-title">✎ 编辑内容</h2>' +
    '<div class="detail-meta"><span class="detail-pill">修改只保存在本机</span><span class="detail-pill">每行一条，换行即分行</span></div>' +
    '<div class="detail-meta"><button class="primary-btn" data-action="symptom-save">保存</button><button class="outline-btn" data-action="symptom-cancel">取消</button></div>' +
    '<label class="edit-field"><span class="edit-label">症状名称</span><input class="edit-input" data-symptom-edit-name="1" value="' + esc(merged.name || "") + '"></label>' +
    '<div class="order-edit-form">' + rows + '</div>' + '</div>';
}
function saveSymptomEdit() {
  const item = state.symptomsRecords ? state.symptomsRecords[Number(state.selected.symptom_differential)] : null;
  const pane = document.querySelector("#content .detail-pane");
  if (!item || !pane) return;
  const key = symptomEditKey(item);
  const patch = {};
  const nameInput = pane.querySelector("[data-symptom-edit-name]");
  if (nameInput && nameInput.value.trim() && nameInput.value.trim() !== String(item.name || "")) patch.name = nameInput.value.trim();
  pane.querySelectorAll("[data-symptom-edit-key]").forEach((field) => {
    const k = field.dataset.symptomEditKey;
    const parsed = field.dataset.array === "1" ? field.value.split("\n").map((x) => x.trim()).filter(Boolean) : field.value.replace(/\s+$/, "");
    if (JSON.stringify(parsed) !== JSON.stringify(item[k])) patch[k] = parsed;
  });
  const next = Object.assign({}, symptomEdits[key] || {}, patch);
  if (Object.keys(next).length) symptomEdits[key] = next; else delete symptomEdits[key];
  persistSymptomEdits();
  state.symptomEditing = false;
  showToast("已保存到本机");
  renderModule();
}
let symptomSourcesReady = null;
let symptomSourceRefreshScheduled = false;

function symptomSourceMeta(id = state.symptomSource) {
  return SYMPTOM_SOURCES.find((entry) => entry.id === id) || null;
}
// 第三方来源数据按需加载：不进症状鉴别模块就不加载，避免拖慢启动
function ensureSymptomSource(id) {
  const meta = symptomSourceMeta(id);
  if (!meta || !meta.contentKey) return Promise.resolve(null);
  const entry = (symptomSourceData[id] = symptomSourceData[id] || { loaded: false, loading: null, map: null });
  if (entry.loaded) return Promise.resolve(entry.map);
  if (!entry.loading) {
    entry.loading = loadContent(meta.contentKey).then((data) => {
      const list = data.records || data.symptoms || [];
      entry.map = new Map(list.map((item) => [orderNameKey(item.name), item]));
      entry.loaded = true;
      return entry.map;
    }).catch(() => {
      entry.loading = null;
      return null;
    });
  }
  return entry.loading;
}
function activeSymptomSourceMeta() {
  return symptomSourceMeta(state.symptomSource);
}
function ensureAllSymptomSources() {
  if (!symptomSourcesReady) {
    symptomSourcesReady = (async () => {
      const loaded = [];
      for (const entry of SYMPTOM_SOURCES.filter((item) => item.contentKey)) {
        loaded.push(await ensureSymptomSource(entry.id));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return loaded;
    })();
  }
  return symptomSourcesReady;
}
function symptomSourceRecord(id, item) {
  const meta = symptomSourceMeta(id);
  if (!meta?.contentKey || !item) return null;
  const entry = symptomSourceData[id];
  if (!entry?.loaded) return null;
  return entry.map.get(orderNameKey(item.name)) || null;
}
const SYMPTOM_SOURCE_CONTENT_EXCLUDE = new Set([
  "name", "title", "pinyin", "id", "sort_order", "filename", "record_type",
  "references", "sections", "category", "tag", "source", "label",
  "source_total", "engine_total", "matched", "imported",
]);
const symptomSourceFingerprintCache = new WeakMap();
const symptomSourceSimilarityCache = new Map();
function symptomSourceContentFingerprint(record) {
  if (!record || typeof record !== "object") return "";
  if (symptomSourceFingerprintCache.has(record)) return symptomSourceFingerprintCache.get(record);
  const values = [];
  const visit = (value) => {
    if (value == null) return;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      const text = String(value).trim();
      if (text) values.push(text);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([key, nested]) => {
        if (!SYMPTOM_SOURCE_CONTENT_EXCLUDE.has(key)) visit(nested);
      });
    }
  };
  Object.entries(record).forEach(([key, value]) => {
    if (!SYMPTOM_SOURCE_CONTENT_EXCLUDE.has(key)) visit(value);
  });
  const fingerprint = values.join("\n").normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
  symptomSourceFingerprintCache.set(record, fingerprint);
  return fingerprint;
}
function symptomSourceTextGrams(text) {
  const grams = new Set();
  if (!text || text.length < 2) return grams;
  for (let index = 0; index < text.length - 1; index += 1) {
    grams.add(text.slice(index, index + 2));
    if (index + 3 <= text.length) grams.add(text.slice(index, index + 3));
  }
  return grams;
}
function symptomSourceTextSimilarity(left, right) {
  if (!left || !right) return 0;
  if (left === right) return 1;
  const leftGrams = symptomSourceTextGrams(left);
  const rightGrams = symptomSourceTextGrams(right);
  if (!leftGrams.size || !rightGrams.size) return 0;
  let overlap = 0;
  for (const gram of leftGrams) if (rightGrams.has(gram)) overlap += 1;
  return (2 * overlap) / (leftGrams.size + rightGrams.size);
}
const SYMPTOM_SOURCE_COVERAGE_FIELDS = ["common_causes", "differential", "red_flags", "recommended_tests", "treatment"];
function symptomSourceTextCoverage(sourceText, defaultText) {
  const sourceGrams = symptomSourceTextGrams(sourceText);
  const defaultGrams = symptomSourceTextGrams(defaultText);
  if (!sourceGrams.size) return 1;
  let overlap = 0;
  for (const gram of sourceGrams) if (defaultGrams.has(gram)) overlap += 1;
  return overlap / sourceGrams.size;
}
function symptomSourceCoveredByDefault(item, record) {
  if (!item || !record) return false;
  const sourceFingerprint = symptomSourceContentFingerprint(record);
  const defaultFingerprint = symptomSourceContentFingerprint(item);
  if (!sourceFingerprint || !defaultFingerprint || defaultFingerprint.length < sourceFingerprint.length) return false;
  const scores = [];
  let strongFields = 0;
  let supportedFields = 0;
  const fieldScores = Object.create(null);
  for (const field of SYMPTOM_SOURCE_COVERAGE_FIELDS) {
    const sourceValue = record[field];
    const defaultValue = item[field];
    if (sourceValue === undefined || sourceValue === null || sourceValue === "" || defaultValue === undefined || defaultValue === null || defaultValue === "") continue;
    const score = symptomSourceTextCoverage(
      symptomSourceContentFingerprint({ field: sourceValue }),
      symptomSourceContentFingerprint({ field: defaultValue }),
    );
    scores.push(score);
    fieldScores[field] = score;
    if (score >= 0.7) strongFields += 1;
    if (score >= 0.55) supportedFields += 1;
  }
  if (scores.length < 4) return false;
  const average = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const commonScore = fieldScores.common_causes || 0;
  const differentialScore = fieldScores.differential || 0;
  const redFlagScore = fieldScores.red_flags || 0;
  const overallCoverage = symptomSourceTextCoverage(sourceFingerprint, defaultFingerprint);
  const clearlyContained = overallCoverage >= 0.8;
  const fieldsStronglyCovered = strongFields >= 4 && average >= 0.8;
  const fieldsBroadlyCovered = supportedFields >= 4 && average >= 0.72;
  const muchLongerDefaultWithTreatmentCovered = defaultFingerprint.length >= sourceFingerprint.length * 1.8
    && supportedFields >= 3
    && average >= 0.72
    && (fieldScores.treatment || 0) >= 0.8;
  const coreCompletelyCovered = commonScore >= 0.9
    && differentialScore >= 0.85
    && redFlagScore >= 0.95;
  const warningAndCausesCovered = commonScore >= 0.9
    && redFlagScore >= 0.95
    && average >= 0.6;
  const noWarningAndDefaultMuchLonger = !record.red_flags
    && commonScore >= 0.9
    && defaultFingerprint.length >= sourceFingerprint.length * 1.8;
  return clearlyContained
    || fieldsStronglyCovered
    || fieldsBroadlyCovered
    || muchLongerDefaultWithTreatmentCovered
    || coreCompletelyCovered
    || warningAndCausesCovered
    || noWarningAndDefaultMuchLonger;
}
function symptomSourceMatchesDefaultContent(id, item) {
  if (id === "default" || !item) return false;
  const record = symptomSourceRecord(id, item);
  if (!record) return false;
  const defaultFingerprint = symptomSourceContentFingerprint(item);
  const sourceFingerprint = symptomSourceContentFingerprint(record);
  if (!defaultFingerprint || !sourceFingerprint) return false;
  const cacheKey = `${id}\u0000${defaultFingerprint}\u0000${sourceFingerprint}`;
  if (symptomSourceSimilarityCache.has(cacheKey)) return symptomSourceSimilarityCache.get(cacheKey);
  const matched = defaultFingerprint === sourceFingerprint
    || symptomSourceTextSimilarity(defaultFingerprint, sourceFingerprint) >= 0.9
    || symptomSourceCoveredByDefault(item, record);
  symptomSourceSimilarityCache.set(cacheKey, matched);
  return matched;
}
function symptomSourceOptionVisible(id, item) {
  if (id === "default") return true;
  const meta = symptomSourceMeta(id);
  if (!meta?.contentKey || !item) return false;
  if (!symptomSourceData[id]?.loaded) return id === state.symptomSource;
  return Boolean(symptomSourceRecord(id, item)) && !symptomSourceMatchesDefaultContent(id, item);
}
function symptomSourceOptionsFor(item) {
  return SYMPTOM_SOURCES.filter((entry) => symptomSourceOptionVisible(entry.id, item));
}
function normalizeSymptomSourceForRecord(item) {
  const meta = symptomSourceMeta(state.symptomSource);
  if (!meta || state.symptomSource === "default") return "default";
  if (!symptomSourceData[state.symptomSource]?.loaded) return state.symptomSource;
  if (symptomSourceOptionVisible(state.symptomSource, item)) return state.symptomSource;
  state.symptomSource = "default";
  try { localStorage.setItem(SYMPTOM_SOURCE_STORAGE, JSON.stringify("default")); } catch { /* 本地存储不可用时仅当前会话生效 */ }
  return "default";
}
function scheduleSymptomSecondaryWork() {
  if (symptomSourceRefreshScheduled || symptomSourcesReady) return;
  symptomSourceRefreshScheduled = true;
  const run = () => {
    if (state.currentModule !== "symptom_differential") {
      symptomSourceRefreshScheduled = false;
      return;
    }
    ensureAllSymptomSources().then(() => {
      symptomSourceRefreshScheduled = false;
      if (state.currentModule === "symptom_differential") refreshSymptomPane();
    });
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1800 });
  else setTimeout(run, 0);
}
// 当前右侧真正展示的记录：同名症状有该来源内容就整体顶掉默认库内容，没有则保持默认库原文
function activeSymptomView(item) {
  const meta = activeSymptomSourceMeta();
  if (!meta || !meta.contentKey || !item) return item;
  const record = symptomSourceRecord(meta.id, item);
  return record && !symptomSourceMatchesDefaultContent(meta.id, item) ? record : item;
}
function symptomSourceNote(item) {
  const total = state.symptomsRecords ? state.symptomsRecords.length : 0;
  const meta = activeSymptomSourceMeta();
  if (!meta || !meta.contentKey) return `默认库 · 医速查 · 共 ${total} 条`;
  const entry = symptomSourceData[meta.id];
  if (!entry || !entry.loaded) return `${meta.sourceName} 数据加载中…`;
  return symptomSourceRecord(meta.id, item) && !symptomSourceMatchesDefaultContent(meta.id, item)
    ? `${meta.sourceName} · 同名症状内容 · 共 ${entry.map.size} 条`
    : `${meta.sourceName} 无同名症状，显示医速查内容`;
}
function symptomSourceBar(item) {
  normalizeSymptomSourceForRecord(item);
  const sourceOptions = symptomSourceOptionsFor(item);
  const options = sourceOptions.map((entry) => `<option value="${entry.id}"${state.symptomSource === entry.id ? " selected" : ""}>${esc(entry.label)}</option>`).join("");
  const sourceDisabled = sourceOptions.length > 1 ? "" : " disabled";
  return `<div class="order-source-bar symptom-source-bar"><label class="order-source-field"><span class="order-source-label">内容来源</span><select class="field-select" id="symptoms-source" aria-label="内容来源"${sourceDisabled}>${options}</select></label><span class="detail-pill order-source-note" data-source-note>${esc(symptomSourceNote(item))}</span></div>`;
}

// ── 症状鉴别 · 症状分类（与临床医嘱「疾病分类」同一套下拉机制）─────────────────
// 三方数据的 category 口径不一（神经系统 / 神经内科 / 精神神经 / 神经与精神 / 眼耳鼻喉口腔 …），
// 这里把全部 117 个原始值归并成 19 个规范分类：左侧下拉、列表副标题、右侧「所属分类」统一用归并后的名称。
// 归并完全由原始数据推出（EXACT 精确表 + 关键词兜底），新数据遇到没见过的写法也有兜底，不会漏项。
const SYMPTOM_CATEGORY_ORDER = ["常见症状", "神经系统", "循环系统", "呼吸系统", "消化系统", "泌尿系统", "血液系统",
  "内分泌代谢", "风湿免疫", "皮肤科", "眼科", "五官科", "妇产科", "儿科", "精神心理", "骨骼肌肉",
  "感染性疾病", "中毒与急救", "其他"];
const SYMPTOM_CATEGORY_EXACT = {
  "全身体征": "常见症状",
  "全身症状": "常见症状",
  "急症与全身症状": "常见症状",
  "神经与精神": "神经系统",
  "精神神经": "神经系统",
  "心血管": "循环系统",
  "心血管系统": "循环系统",
  "血管外科": "循环系统",
  "泌尿与男性生殖": "泌尿系统",
  "泌尿外科": "泌尿系统",
  "泌尿生殖系统": "泌尿系统",
  "血液与淋巴系统": "血液系统",
  "血液科": "血液系统",
  "内分泌": "内分泌代谢",
  "内分泌与代谢": "内分泌代谢",
  "内分泌系统": "内分泌代谢",
  "皮肤": "皮肤科",
  "皮肤与性病": "皮肤科",
  "皮肤系统": "皮肤科",
  "五官": "五官科",
  "五官科": "五官科",
  "口腔": "五官科",
  "口腔科": "五官科",
  "感官系统": "五官科",
  "眼耳鼻喉口腔": "五官科",
  "耳鼻喉科": "五官科",
  "妇产": "妇产科",
  "运动系统": "骨骼肌肉",
  "骨科与运动系统": "骨骼肌肉",
  "感染科": "感染性疾病",
  "其他": "其他",
  "外科常见": "其他",
  "老年医学": "其他",
  "肿瘤科": "其他",
};
const SYMPTOM_CATEGORY_RULES = [
  ["神经系统", ["神经"]],
  ["精神心理", ["精神", "心理"]],
  ["循环系统", ["循环", "心血管", "血管", "心脏"]],
  ["呼吸系统", ["呼吸", "肺"]],
  ["消化系统", ["消化", "胃肠", "肝胆", "肝"]],
  ["泌尿系统", ["泌尿", "肾", "男科", "生殖"]],
  ["血液系统", ["血液", "淋巴"]],
  ["内分泌代谢", ["内分泌", "代谢", "营养"]],
  ["风湿免疫", ["风湿", "免疫"]],
  ["皮肤科", ["皮肤", "性病"]],
  ["五官科", ["耳鼻喉", "五官", "口腔", "感官"]],
  ["眼科", ["眼"]],
  ["妇产科", ["妇产", "妇科", "乳腺"]],
  ["儿科", ["儿科", "小儿", "新生儿"]],
  ["骨骼肌肉", ["骨骼", "骨科", "运动", "康复", "关节"]],
  ["感染性疾病", ["感染", "传染", "结核"]],
  ["中毒与急救", ["中毒", "理化", "急救", "急诊", "急症", "危重", "重症", "外伤"]],
  ["常见症状", ["常见症状", "全身", "体征", "体温", "症状"]],
];
const SYMPTOM_CATEGORY_OTHER = "其他";
// 多值写法（如「神经系统/精神」）按「/」切开后逐段判定，命中第一段就归位
function symptomCategoryOf(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return SYMPTOM_CATEGORY_OTHER;
  if (SYMPTOM_CATEGORY_EXACT[raw]) return SYMPTOM_CATEGORY_EXACT[raw];
  for (const token of raw.split("/").map((part) => part.trim()).filter(Boolean)) {
    for (const [label, keys] of SYMPTOM_CATEGORY_RULES) {
      if (keys.some((key) => token.includes(key))) return label;
    }
  }
  return SYMPTOM_CATEGORY_OTHER;
}
// 下拉选项按记录数倒序，「其他」固定排最后；选项形态与临床医嘱「疾病分类」一致（全部 + 各分类）
function symptomCategoryOptions(records) {
  const counts = new Map();
  records.forEach((item) => {
    const label = symptomCategoryOf(item.category);
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  const otherRank = (label) => (label === SYMPTOM_CATEGORY_OTHER ? 1 : 0);
  return [...counts.entries()]
    .sort((a, b) => otherRank(a[0]) - otherRank(b[0]) || b[1] - a[1] || SYMPTOM_CATEGORY_ORDER.indexOf(a[0]) - SYMPTOM_CATEGORY_ORDER.indexOf(b[0]))
    .map(([label]) => ({ value: label, label }));
}

// 栏名逐字取自各自客户端：默认来源 = v3.30 症状鉴别 _sec 的调用序，其余来源 = 各自原客户端栏名
const SYMPTOM_SECTION_ORDER = ["category", "common_causes", "differential", "red_flags", "recommended_tests", "examination", "recommended_exams", "key_features", "key_points", "treatment"];
const SYMPTOM_ASSIST_ORDER = ["common_causes", "differential", "red_flags", "recommended_tests", "treatment"];
const SYMPTOM_FIELD_LABELS = {
  category: "所属分类", common_causes: "常见病因", differential: "鉴别要点", red_flags: "⚠ 警示症状",
  recommended_tests: "推荐检查", examination: "体格检查要点", recommended_exams: "推荐检查项目",
  key_features: "关键特征", key_points: "核心要点", treatment: "💊 处理方向",
  notes: "注意事项", emergency: "紧急处理", description: "简介", cause: "病因", common_diseases: "常见疾病",
};
const SYMPTOM_ASSIST_LABELS = { common_causes: "常见病因", differential: "鉴别要点", red_flags: "警示症状", recommended_tests: "推荐检查", treatment: "处理方向" };
// 这些是数据搬运用的技术字段（或已在左侧栏/顶部胶囊里显示），不再重复渲染成一栏
const SYMPTOM_PLAIN_KEYS = new Set(["name", "pinyin", "id", "sort_order", "title", "tag", "filename", "record_type", "references", "markdown", "sections", "func", "category"]);

function symptomSectionLabel(key, assist) {
  if (assist) return SYMPTOM_ASSIST_LABELS[key] || SYMPTOM_FIELD_LABELS[key] || ORDER_FIELD_LABELS[key] || key;
  return SYMPTOM_FIELD_LABELS[key] || ORDER_FIELD_LABELS[key] || key;
}
function symptomHasValue(item, key) {
  const value = item[key];
  if (value === undefined || value === null || value === "") return false;
  if (Array.isArray(value) && !value.length) return false;
  return true;
}
function symptomSectionsHtml(item, keys, assist, patch) {
  const used = new Set();
  const html = keys.map((key) => {
    // patch 用来把「所属分类」换成归并后的规范分类，其余字段一律取原始值
    const value = patch && key in patch ? patch[key] : item[key];
    if (value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length)) return "";
    used.add(key);
    const rich = assist ? detailValue(value) : orderBodyHtml(value);
    return `<div class="detail-section" data-field="${esc(key)}"><h3>${esc(symptomSectionLabel(key, assist))}</h3><div class="detail-text">${rich}</div></div>`;
  }).join("");
  // 来源里多出来的字段照原样补在后面，一个字都不丢
  const extras = Object.keys(item).filter((key) => !used.has(key) && !SYMPTOM_PLAIN_KEYS.has(key) && symptomHasValue(item, key));
  return html + extras.map((key) => `<div class="detail-section" data-field="${esc(key)}"><h3>${esc(symptomSectionLabel(key, assist))}</h3><div class="detail-text">${assist ? detailValue(item[key]) : orderBodyHtml(item[key])}</div></div>`).join("");
}

// ── 医速查1.0.12 markdown 渲染（标题 / 段落 / 嵌套列表 / 粗体 / 行内代码）──────
// 规则照搬医速查1.0.12 markdown-parser.js：h1 → .markdown-title，h2/h3 → .markdown-heading，
// ⚠/警示/禁忌… 命中 .is-warning，参考指南… 命中 .is-reference。
const YSC_WARN_RE = /⚠|🚨|警示|警告|禁忌|红线|危象|严禁/;
const YSC_REF_RE = /参考指南|参考文献|指南参考|权威出处/;
function yscInline(text) {
  return esc(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\[\]]+)\]\(([^()]+)\)/g, '<a href="$2">$1</a>');
}
function yscMarkdown(md, badgeHtml = "") {
  const out = [];
  const stack = []; // 每层 { tag: "ul"|"ol", li: 是否有未闭合的 <li> }
  let para = [];
  let quote = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${para.join("\n")}</p>`); para = []; } };
  // 医速查原版把「> 引用」渲染成 .markdown-callout 提示块（含警告色判定）
  const flushQuote = () => {
    if (!quote.length) return;
    const warn = YSC_WARN_RE.test(quote.join(" ")) ? " is-warning" : "";
    out.push(`<blockquote class="markdown-callout${warn}">${quote.join("<br>")}</blockquote>`);
    quote = [];
  };
  const closeTo = (depth) => {
    while (stack.length > depth) {
      const top = stack.pop();
      if (top.li) out.push("</li>");
      out.push(`</${top.tag}>`);
    }
  };
  const pushItem = (tag, depth, text) => {
    while (stack.length < depth) { out.push(`<${tag}>`); stack.push({ tag, li: false }); }
    if (stack[depth - 1].tag !== tag) {
      closeTo(depth - 1);
      out.push(`<${tag}>`);
      stack.push({ tag, li: false });
    }
    closeTo(depth);
    const top = stack[depth - 1];
    if (top.li) out.push("</li>");
    out.push(`<li>${text}`);
    top.li = true;
  };
  const depthOf = (indent) => Math.min(3, Math.floor(indent.replace(/\t/g, "  ").length / 2) + 1);
  String(md == null ? "" : md).replace(/\r/g, "").split("\n").forEach((raw) => {
    // 医速查原版不把分类元数据渲染进正文
    if (/^【所属分类】/.test(raw.replace(/^\s+/, ""))) return;
    if (!raw.trim()) { flushPara(); flushQuote(); closeTo(0); return; }
    const line = raw.replace(/\s+$/, "");
    // 医速查原版把 --- 渲染成分隔线
    if (/^-{3,}$/.test(line.trim())) { flushPara(); flushQuote(); closeTo(0); out.push('<hr class="markdown-hr">'); return; }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushPara();
      flushQuote();
      closeTo(0);
      const level = heading[1].length;
      const title = heading[2];
      if (level === 1) {
        // 一级标题带英文括号时，原版把括号内容降级成小号副标题
        const en = title.match(/^(.*?[^\s（(])\s*[（(]([^\n）)]*[a-zA-Z][^\n）)]*)[）)]\s*$/);
        const main = en ? en[1] : title;
        const sub = en ? ` <small>(${yscInline(en[2])})</small>` : "";
        out.push(`<div class="markdown-title"><span class="markdown-title-text">${yscInline(main)}${sub}</span>${badgeHtml}</div>`);
      } else {
        out.push(`<h${level} class="markdown-heading h${level}${YSC_WARN_RE.test(title) ? " is-warning" : ""}${YSC_REF_RE.test(title) ? " is-reference" : ""}">${yscInline(title)}</h${level}>`);
      }
      return;
    }
    const quoted = line.match(/^\s*>\s?(.*)$/);
    if (quoted) { flushPara(); closeTo(0); quote.push(yscInline(quoted[1])); return; }
    const ordered = line.match(/^(\s*)\d+[.)]\s+(.*)$/);
    if (ordered) { flushPara(); flushQuote(); pushItem("ol", depthOf(ordered[1]), yscInline(ordered[2])); return; }
    const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (bullet) { flushPara(); flushQuote(); pushItem("ul", depthOf(bullet[1]), yscInline(bullet[2])); return; }
    flushQuote();
    para.push(yscInline(line));
  });
  flushPara();
  flushQuote();
  closeTo(0);
  return out.join("");
}

// ── 症状鉴别 · 右侧内容栏渲染（顶部固定「内容来源」选择框，正文独立滚动）──────
function symptomPaneHtml(item) {
  item = mergeSymptom(item);
  normalizeSymptomSourceForRecord(item);
  const meta = activeSymptomSourceMeta();
  const srcId = meta ? meta.id : "default";
  const view = activeSymptomView(item);
  const badges = orderRefBadges(view);
  const rawCategory = view.category || item.category || "";
  const canon = rawCategory ? symptomCategoryOf(rawCategory) : "症状资料";
  const assist = srcId === "assistant";
  const keys = assist ? SYMPTOM_ASSIST_ORDER : SYMPTOM_SECTION_ORDER;
  // 该来源只有 markdown 正文的条目（医速查独有症状 / 默认库里的医速查条目）：按医速查原版渲染，不留空白
  const markdownOnly = !keys.filter((key) => key !== "category").some((key) => symptomHasValue(view, key)) && view.markdown;
  const inner = (markdownOnly || (srcId === "ysc" && view.markdown))
    ? `<article class="med-article markdown-article disease-markdown-article">${yscMarkdown(view.markdown, badges)}</article>`
    : `<h2 class="detail-title">${esc(view.name || item.name || "症状详情")}${badges}</h2><div class="detail-meta"><span class="detail-pill">${esc(canon)}</span></div>${symptomSectionsHtml(view, keys, assist, { category: canon })}`;
  const cls = markdownOnly && srcId !== "ysc" ? "src-ysc" : `src-${srcId}`;
  return `${symptomSourceBar(item)}<div class="symptom-pane-body ${cls}">${inner}</div>`;
}
function renderSymptomPane(pane, item) {
  normalizeSymptomSourceForRecord(item);
  if (!pane || !item) return;
  pane.innerHTML = state.symptomEditing && state.symptomSource === "default" ? symptomEditFormHtml(item) : symptomPaneHtml(item);
  const body = pane.querySelector(".symptom-pane-body");
  if (body) body.scrollTop = 0;
  bindSymptomSourceSelect(pane);
}
function refreshSymptomPane() {
  const pane = document.querySelector("#content .detail-pane");
  const item = state.symptomsRecords?.[Number(state.selected.symptom_differential)];
  if (pane && item) renderSymptomPane(pane, item);
}
// 当前来源的数据没加载完时先补齐，再刷新右侧内容与来源提示
function ensureActiveSymptomSource() {
  const meta = activeSymptomSourceMeta();
  if (!meta || !meta.contentKey || symptomSourceData[meta.id]?.loaded) return null;
  return ensureSymptomSource(meta.id).then(refreshSymptomPane);
}
function bindSymptomSourceSelect(root = document) {
  const select = (root.querySelector ? root.querySelector("#symptoms-source") : null) || document.querySelector("#symptoms-source");
  if (!select || select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  select.addEventListener("change", async (event) => {
    const next = event.target.value;
    const meta = symptomSourceMeta(next);
    if (!meta || next === state.symptomSource) return;
    state.symptomSource = next;
    try { localStorage.setItem(SYMPTOM_SOURCE_STORAGE, JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    if (meta.contentKey && !symptomSourceData[next]?.loaded) await ensureSymptomSource(next);
    const item = state.symptomsRecords?.[Number(state.selected.symptom_differential)];
    if (!symptomSourceOptionVisible(next, item)) {
      state.symptomSource = "default";
      try { localStorage.setItem(SYMPTOM_SOURCE_STORAGE, JSON.stringify("default")); } catch { /* 本地存储不可用时仅当前会话生效 */ }
      refreshSymptomPane();
      showToast(`${meta.label}当前症状无可用内容，已显示临床工具整合版`);
      return;
    }
    refreshSymptomPane();
    showToast(`已切换到${meta.label}内容`);
  });
}

function revertOrderEdit(original) {
  const key = orderKey(original);
  if (!orderEdits[key]) return;
  delete orderEdits[key];
  persistOrderEdits();
  invalidateOrderMergedRecords();
  showToast("已还原为原始内容");
  renderModule();
}

function refreshOrdersFavoriteUi() {
  const count = document.querySelector("#content .fav-count");
  if (count) count.textContent = String(orderFavorites.size);
  // 按行自己的原始下标核对收藏状态，避免依赖可能过期的选中项
  document.querySelectorAll("#content [data-order-index]").forEach((row) => {
    const original = state.ordersRecords?.[Number(row.dataset.orderIndex)];
    const star = row.querySelector(".row-star");
    if (star && original) star.classList.toggle("on", isFavoriteOrder(original));
  });
}

function invalidateOrderMergedRecords() {
  state.orderMergedRecords = null;
}


function buildOrdersTreeFromRecords(records) {
  const tree = {};
  for (const item of records) {
    const parts = String(item.path || "").split(" / ").map((s) => s.trim()).filter(Boolean);
    const dept = parts.length >= 2 ? parts[0] : (item.department || "未分类");
    const group = parts.length >= 2 ? parts[parts.length - 1] : (item.order_group || item.category || "未分类");
    if (!tree[dept]) tree[dept] = {};
    if (!tree[dept][group]) tree[dept][group] = [];
    tree[dept][group].push(item);
  }
  return tree;
}

function prepareOrderData(source) {
  if (state.orderPreparedSource === source && state.ordersRecords && state.orderGroups.length && state.orderMergedRecords && state.orderFilterOptions) {
    return {
      records: state.ordersRecords,
      groups: state.orderGroups,
      list: state.orderMergedRecords,
      filterOptions: state.orderFilterOptions,
    };
  }
  const records = (source.records || source.diseases || []).filter((item) => !isHiddenOrderRecord(item)).map((item) => {
    if (item.path) return item;
    const category = String(item.category || "未分类").trim();
    const department = String(item.department || category.split("-")[0] || "未分类").trim();
    return { ...item, department, order_group: item.order_group || category, path: `${department} / ${category}` };
  });
  const groups = buildOrderGroups(records);
  const groupByIndex = new Map();
  // 隐藏的分型条目也要能被搜索命中并回落到所在分组。
  groups.forEach((group) => (group.searchItems || group.items).forEach((item) => groupByIndex.set(item.index, group)));
  // 精简数据不含 orders 目录树时，按记录 path 现建（6781 条，开销极小）
  const filterSource = source.orders ? source : { orders: buildOrdersTreeFromRecords(records) };
  const filterOptions = orderFilterOptions(filterSource, records, "all");
  state.ordersRecords = records;
  state.orderGroups = groups;
  state.orderGroupByIndex = groupByIndex;
  state.orderRecordIndex = new Map(records.map((item, index) => [item, index]));
  state.orderMergedRecords = records.map(mergeOrder);
  state.orderFilterOptions = filterOptions;
  state.orderPreparedSource = source;
  return { records, groups, list: state.orderMergedRecords, filterOptions };
}

function scheduleOrderSecondaryWork() {
  if (state.orderSecondaryScheduled) return;
  state.orderSecondaryScheduled = true;
  const run = () => {
    if (state.currentModule !== "clinical_orders") {
      state.orderSecondaryScheduled = false;
      return;
    }
    const records = state.ordersRecords;
    if (!Array.isArray(records) || !records.length) {
      state.orderSecondaryScheduled = false;
      return;
    }
    buildOrderDefaultContentIndex(records);
    ensureAllOrderSources().then(() => {
      if (state.currentModule === "clinical_orders") {
        updateOrderCountNote();
        refreshOrderPane();
      }
    });
  };
  const start = () => {
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 0);
  };
  setTimeout(start, 2500);
}

async function renderOrders(renderToken = state.renderToken) {
  const __t0 = performance.now();
  const source = await loadContent("orders");
  const __t1 = performance.now();
  if (renderToken !== state.renderToken || state.currentModule !== "clinical_orders") return;
  const { records, groups, list, filterOptions } = prepareOrderData(source);
  const __t2 = performance.now();
  const query = queryFor("orders");
  // 科室筛选已移除：始终按全部科室展示，仅保留「疾病分类」下拉
  const department = "all";
  let disease = state.orderDisease || "all";
  if (disease !== "all" && !filterOptions.diseases.some((option) => option.value === disease)) {
    disease = "all";
    state.orderDisease = disease;
  }
  // 编辑/收藏都以「原始记录」为主键，展示时再套用本机修改后的副本
  const favOnly = Boolean(state.ordersFavOnly);
  const baseGroups = groups.filter((group) => {
    const groupItems = group.allItems || group.items;
    if (!groupItems.some((item) => orderFilterMatches(item.record, department, disease))) return false;
    return !favOnly || groupItems.some((item) => isFavoriteOrder(item.record));
  });
  const matches = searchOrderGroups(baseGroups, query, list);
  const filtered = matches.map((entry) => entry.group);
  const matchIndex = new Map(matches.map((entry) => [entry.group, entry.group.duplicateRepresentatives?.get(entry.itemIndex) ?? entry.itemIndex]));
  const visibleGroups = new Set(filtered);
  let selectedIndex = Number.isInteger(state.selected.orders) ? state.selected.orders : -1;
  let selectedGroup = orderGroupForIndex(selectedIndex);
  if (!selectedGroup || !visibleGroups.has(selectedGroup)) {
    selectedGroup = filtered[0] || null;
    selectedIndex = selectedGroup
      ? (Number.isInteger(matchIndex.get(selectedGroup)) ? matchIndex.get(selectedGroup) : orderPreferredIndex(selectedGroup))
      : -1;
  }
  if (selectedGroup && query) {
    const hitIndex = matchIndex.get(selectedGroup);
    if (Number.isInteger(hitIndex) && hitIndex >= 0) selectedIndex = hitIndex;
  }
  selectedIndex = selectedGroup?.duplicateRepresentatives?.get(selectedIndex) ?? selectedIndex;
  if (selectedGroup && favOnly && !isFavoriteOrder(records[selectedIndex])) {
    const favorite = selectedGroup.items.find((item) => isFavoriteOrder(item.record));
    if (favorite) selectedIndex = favorite.index;
  }
  const selectedItem = selectedIndex >= 0 ? list[selectedIndex] : undefined;
  if (selectedItem) {
    state.selected.orders = selectedIndex;
    state.orderVariantGroups[selectedGroup.key] = selectedIndex;
  }
  const nav = `<div class="order-filter-stack">${renderOrderSelect("疾病分类", "orders-disease", filterOptions.diseases, disease)}</div>`;
  const favButton = `<button class="fav-filter${favOnly ? " active" : ""}" data-action="orders-fav-filter"><span class="fav-filter-label">★ 收藏</span><span class="fav-count">${orderFavorites.size}</span></button>`;
  const page = pageSearchResults("orders", filtered);
  const rows = page.items.length ? page.items.map((group) => {
    const groupItems = group.allItems || group.items;
    const favorite = groupItems.some((item) => isFavoriteOrder(item.record));
    const edited = groupItems.some((item) => orderHasEdit(item.record));
    const rowIndex = group.items.some((item) => item.index === selectedIndex)
      ? selectedIndex
      : orderPreferredIndex(group, matchIndex.get(group));
    const variantText = group.hasVariants ? `${group.items.length} 个同病异名或分型` : "";
    const displayPath = group.displayPath || group.path || "医嘱条目";
    const pathText = group.paths.length > 1 ? `${displayPath} 等 ${group.paths.length} 个分类` : displayPath;
    const meta = [pathText, variantText, edited ? "已编辑" : ""].filter(Boolean).join(" · ");
    return `<button class="list-row ${group === selectedGroup ? "active" : ""}" data-order-index="${rowIndex}"><div class="row-title"><span class="row-star${favorite ? " on" : ""}">★</span><span>${esc(group.baseName)}</span></div><div class="row-meta">${esc(meta)}</div></button>`;
  }).join("") + page.moreHtml : `<div class="empty-list">${favOnly ? "还没有收藏的疾病 —— 在右侧点「☆ 收藏」加入" : "没有匹配医嘱"}</div>`;
  const detailHtml = selectedItem ? orderPaneHtml(records[selectedIndex], selectedItem) : '<div class="detail-placeholder">选择左侧医嘱查看详情</div>';
  const bindRows = (root = document) => {
    root.querySelectorAll("[data-order-index]").forEach((button) => button.addEventListener("click", () => {
      const clickedIndex = Number(button.dataset.orderIndex);
      const group = orderGroupForIndex(clickedIndex);
      const index = group ? orderPreferredIndex(group, clickedIndex) : clickedIndex;
      if (!records[index]) return;
      if (group) state.orderVariantGroups[group.key] = index;
      state.selected.orders = index;
      state.orderVersion = ""; // 点击左栏疾病回到主版本
      document.querySelectorAll("[data-order-index]").forEach((item) => item.classList.toggle("active", Number(item.dataset.orderIndex) === index));
      renderOrderPane(document.querySelector("#content .detail-pane"), records[index], list[index]);
      if (window.innerWidth < 860) {
        const c = document.querySelector("#content");
        if (c) c.dataset.ordersMobile = "detail";
        window.scrollTo(0, 0);
      }
    }));
  };
  const shellSig = `${department}|${disease}|${favOnly ? 1 : 0}`;
  const shell = document.querySelector("#content [data-shell-sig]");
  if (shell && shell.dataset.shellSig === shellSig && document.querySelector("#orders-search")) {
    // 搜索 / 选择时只刷新列表和详情：搜索框与下拉框保留原位，输入法不被打断
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml: rows, detailHtml: orderFocus.editing ? "" : detailHtml, countText: `${filtered.length} 个疾病结果` });
    const countNote = shell.querySelector("[data-order-count-note]");
    if (countNote) countNote.textContent = orderCountText();
    shell.querySelector("[data-action='orders-fav-filter']")?.classList.toggle("active", favOnly);
    bindRows(shell);
    bindOrderSourceSelect(shell);
    if (selectedItem) mountOrderHeadTools(records[selectedIndex], orderDisplayItem(records[selectedIndex], selectedItem), Boolean(orderFocus.editing));
    ensureActiveOrderSource();
    scheduleOrderSecondaryWork();
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("临床医嘱", "按桌面版分类查看各专科医嘱，完整保留原始方案内容", '<button class="outline-btn" data-action="copy-detail">复制当前</button>')}<div class="panel data-layout orders-layout" data-shell-sig="${shellSig}"><div class="data-list"><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="orders-search" value="${esc(query)}" placeholder="搜索医嘱、疾病或分类"></label>${nav}<div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 个疾病结果</span><span class="detail-pill" data-order-count-note>${favOnly ? "仅显示收藏" : esc(orderCountText())}</span></div></div>${favButton}<div class="list-scroll orders-list-scroll">${rows}</div></div><div class="detail-pane">${detailHtml}</div></div>`;
  // 编辑 / 收藏按钮放到页头右上角
  document.querySelector("#content .page-actions")?.insertAdjacentHTML("afterbegin", '<span class="head-tools" id="order-head-tools"></span>');
  document.querySelector("#orders-search")?.addEventListener("input", (event) => rerenderSearch("orders", event));
  document.querySelector("#orders-search")?.addEventListener("keydown", (event) => submitLocalSearch("orders", event));
  // 「科室」下拉已删除，不再绑定切换事件
  document.querySelector("#orders-disease")?.addEventListener("change", (event) => { state.orderDisease = event.target.value; state.page.orders = 0; state.selected.orders = 0; renderModule(); });
  document.querySelector("[data-action='orders-fav-filter']")?.addEventListener("click", () => {
    state.ordersFavOnly = !state.ordersFavOnly;
    state.selected.orders = 0;
    renderModule();
  });
  bindRows();
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => { const copyIndex = Number(state.selected.orders); const current = orderDisplayItem(records[copyIndex], list[copyIndex]) || selectedItem; if (current) copyText(detailPlainText(current), "当前医嘱已复制"); });
  if (selectedItem) mountOrderHeadTools(records[selectedIndex], orderDisplayItem(records[selectedIndex], selectedItem), false);
  bindOrderSourceSelect();
  ensureActiveOrderSource();
  scheduleOrderSecondaryWork();
  restoreSearchFocus("orders");
}

async function renderSymptoms(renderToken = state.renderToken) {
  const source = await loadContent("symptom_differential");
  if (renderToken !== state.renderToken || state.currentModule !== "symptom_differential") return;
  const items = source.symptoms || source.records || [];
  state.symptomsRecords = items;
  warmSearchCache(items, `symptoms:${state.symptomSource}:${items.length}`);
  const query = queryFor("symptom_differential");
  // 症状分类筛选：与临床医嘱「疾病分类」同一个下拉；选「全部」时不筛，分类按归并后的规范名比对
  const categoryOptions = symptomCategoryOptions(items);
  let category = state.symptomCategory || "all";
  if (category !== "all" && !categoryOptions.some((option) => option.value === category)) {
    category = "all";
    state.symptomCategory = category;
  }
  const indexOfItem = new Map(items.map((item, index) => [item, index]));
  const base = [];
  items.forEach((item, index) => {
    if (category === "all" || symptomCategoryOf(item.category) === category) base.push(index);
  });
  const inBase = new Set(base);
  const filtered = searchable(base.map((index) => items[index]), query, ["name", "category", "common_causes", "differential", "red_flags", "recommended_tests", "treatment"]);
  let selectedIndex = Number.isInteger(state.selected.symptom_differential) ? state.selected.symptom_differential : -1;
  if (!inBase.has(selectedIndex)) selectedIndex = filtered.length ? indexOfItem.get(filtered[0]) : -1;
  if (query && filtered.length && !filtered.includes(items[selectedIndex])) selectedIndex = indexOfItem.get(filtered[0]);
  const selectedItem = filtered.length ? items[selectedIndex] : undefined;
  if (selectedItem) state.selected.symptom_differential = selectedIndex;
  const nav = `<div class="order-filter-stack">${renderOrderSelect("症状分类", "symptoms-category", categoryOptions, category)}</div>`;
  const page = pageSearchResults("symptom_differential", filtered);
  const rows = page.items.length ? page.items.map((item) => {
    const originalIndex = indexOfItem.get(item);
    return `<button class="list-row ${originalIndex === selectedIndex ? "active" : ""}" data-symptom-index="${originalIndex}"><div class="row-title"><span>${esc(item.name || `症状 ${originalIndex + 1}`)}</span></div><div class="row-meta">${esc(symptomCategoryOf(item.category))}</div></button>`;
  }).join("") + page.moreHtml : '<div class="empty-list">没有匹配症状</div>';
  const detailHtml = selectedItem ? (state.symptomEditing && state.symptomSource === "default" ? symptomEditFormHtml(selectedItem) : symptomPaneHtml(selectedItem)) : '<div class="detail-placeholder">选择左侧症状查看详情</div>';
  const bindRows = (root = document) => {
    root.querySelectorAll("[data-symptom-index]").forEach((button) => button.addEventListener("click", () => {
      const index = Number(button.dataset.symptomIndex);
      state.selected.symptom_differential = index;
      document.querySelectorAll("[data-symptom-index]").forEach((item) => item.classList.toggle("active", Number(item.dataset.symptomIndex) === index));
      renderSymptomPane(document.querySelector("#content .detail-pane"), items[index]);
    }));
  };
  const shellSig = `${SYMPTOM_SHELL_SIG}|${category}`;
  const shell = document.querySelector("#content [data-shell-sig]");
  if (shell && shell.dataset.shellSig === shellSig && document.querySelector("#symptom_differential-search")) {
    // 搜索 / 选择时只刷新列表和详情：搜索框、分类下拉与来源下拉保留原位，输入法不被打断
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml: rows, detailHtml, countText: `${filtered.length} 条结果` });
    bindRows(shell);
    bindSymptomSourceSelect(shell);
    ensureActiveSymptomSource();
    scheduleSymptomSecondaryWork();
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("症状鉴别", "按症状检索常见病因、鉴别要点、红旗征象和检查建议，完整保留桌面版内容", '<button class="outline-btn" data-action="copy-detail">复制当前</button>' + (state.symptomSource === "default" ? '<button class="outline-btn" data-action="symptom-edit">✎ 编辑</button>' : ''))}<div class="panel data-layout" data-shell-sig="${shellSig}"><div class="data-list"><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="symptom_differential-search" value="${esc(query)}" placeholder="搜索症状、病因或鉴别要点"></label>${nav}<div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 条结果</span><span class="detail-pill">共 ${items.length} 条</span></div></div><div class="list-scroll">${rows}</div></div><div class="detail-pane">${detailHtml}</div></div>`;
  document.querySelector("#symptom_differential-search")?.addEventListener("input", (event) => rerenderSearch("symptom_differential", event));
  document.querySelector("#symptom_differential-search")?.addEventListener("keydown", (event) => submitLocalSearch("symptom_differential", event));
  document.querySelector("#symptoms-category")?.addEventListener("change", (event) => {
    state.symptomCategory = event.target.value;
    state.page.symptom_differential = 0;
    state.selected.symptom_differential = -1;
    renderModule();
  });
  bindRows();
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => {
    const current = state.symptomsRecords?.[Number(state.selected.symptom_differential)];
    if (current) copyText(detailPlainText(activeSymptomView(current)), "当前症状内容已复制");
  });
  document.querySelector("[data-action='symptom-edit']")?.addEventListener("click", () => { state.symptomEditing = !state.symptomEditing; renderModule(); });
  document.querySelector("[data-action='symptom-save']")?.addEventListener("click", saveSymptomEdit);
  document.querySelector("[data-action='symptom-cancel']")?.addEventListener("click", () => { state.symptomEditing = false; renderModule(); });
  bindSymptomSourceSelect();
  ensureActiveSymptomSource();
  restoreSearchFocus("symptom_differential");
  scheduleSymptomSecondaryWork();
}

function detailFromObject(item, sections) {
  const heading = item.name || item.code || "详情";
  const meta = [item.category, item.department, item.update_year, item.average_length_of_stay].filter(Boolean);
  return `<h2 class="detail-title">${esc(heading)}</h2><div class="detail-meta">${meta.map((value) => `<span class="detail-pill">${esc(value)}</span>`).join("")}</div>${sections.map(([label, value]) => value !== undefined && value !== null && value !== "" ? `<div class="detail-section"><h3>${esc(label)}</h3><div class="detail-text">${detailValue(value)}</div></div>` : "").join("")}`;
}

// ── 医速查1.0.12 原文模块（临床指南 / 临床操作）────────────────────────────
// 正文整篇取自医速查1.0.12 markdown，右栏按医速查原版排版渲染（.src-ysc 配色）。
function yscCategoryOptions(records) {
  const counts = new Map();
  records.forEach((item) => {
    const label = String(item.category || "").trim();
    if (label) counts.set(label, (counts.get(label) || 0) + 1);
  });
  // 顺序 = 医速查1.0.12 原版分类顺序（数据已按原版 sort_order 排好，取首次出现次序）
  return [...counts.keys()].map((label) => ({ value: label, label }));
}

function yscPaneBody(item) {
  return `<div class="symptom-pane-body src-ysc"><article class="med-article markdown-article disease-markdown-article">${yscMarkdown(item.markdown, orderRefBadges(item))}</article></div>`;
}

async function renderGuidelines() {
  const [source, v343Source] = await Promise.all([
    loadContent("guidelines_ysc"),
    loadContent("guidelines_v343"),
  ]);
  if (state.currentModule !== "guidelines") return;
  const all = [
    ...(source.items || source.records || []),
    ...(v343Source.items || v343Source.records || []),
  ];
  state.guidelineRecords = all;
  const categoryOptions = yscCategoryOptions(all);
  let category = state.guidelineCategory || "all";
  if (category !== "all" && !categoryOptions.some((option) => option.value === category)) { category = "all"; state.guidelineCategory = category; }
  const items = category === "all" ? all : all.filter((item) => String(item.category || "").trim() === category);
  dataLayout({
    key: "guidelines",
    title: "临床指南",
    subtitle: "速诊引擎临床指南库 · 含医速查1.0.12与临床工具整合版 v3.43",
    items,
    searchPlaceholder: "搜索指南名称或分类",
    listMeta: (item) => item.category || "指南",
    nav: renderOrderSelect("症状分类", "guidelines-category", categoryOptions, category),
    bindNav: () => document.querySelector("#guidelines-category")?.addEventListener("change", (event) => { state.guidelineCategory = event.target.value; renderGuidelines(); }),
    detail: (item) => yscPaneBody(item),
  });
}

async function renderProcedures() {
  const source = await loadContent("procedures_ysc");
  if (state.currentModule !== "procedures") return;
  const items = source.items || source.records || [];
  state.procedureRecords = items;
  dataLayout({
    key: "procedures",
    title: "临床操作",
    subtitle: "内容取自医速查1.0.12 · 常用临床操作规范原文",
    items,
    searchPlaceholder: "搜索操作名称或分类",
    listMeta: (item) => item.category || "操作规范",
    detail: (item) => yscPaneBody(item),
  });
}

// 用药助手：去重后的药品库（drugs_dedup），个别条目沿用旧字段名，统一归一化后渲染
const DRUG_ALIAS_KEYS = { specification: "spec", indication: "indications", contraindication: "contraindications", adverse_reaction: "adverse_reactions", drug_interaction: "interactions" };
function normalizeDrugItem(item) {
  const out = { ...item };
  Object.entries(DRUG_ALIAS_KEYS).forEach(([alias, main]) => {
    const aliasValue = out[alias];
    if (!String(out[main] ?? "").trim() && String(aliasValue ?? "").trim()) out[main] = aliasValue;
    delete out[alias];
  });
  if (out.is_chronic === undefined) out.is_chronic = false;
  if (out.is_emergency === undefined) out.is_emergency = false;
  return out;
}
let DRUG_CACHE = null;
function drugRecords() {
  const raw = DATA.content_drugs_dedup || DATA.drugs || [];
  if (!DRUG_CACHE || DRUG_CACHE.raw !== raw) {
    // 同一药品同一剂型只保留内容最完整的一条，其余标记 superseded_by 不再展示
    DRUG_CACHE = { raw, items: raw.filter((item) => !item || !item.superseded_by).map(normalizeDrugItem) };
  }
  return DRUG_CACHE.items;
}

const DRUG_GROUP_ALIAS = { "中成药（口服类）": "中成药", "维生素与营养": "维生素及营养类", "神经科用药": "神经系统药物", "局部麻醉药": "麻醉用药", "电解质、酸碱平衡及营养药": "维生素及营养类", "抗肿瘤辅助用药及解毒药": "抗肿瘤药物", "中成药注射液": "中成药", "皮肤科外用药": "皮肤科用药", "眼科外用药": "眼科用药", "急救药品": "急救用药" };
const DRUG_GROUP_ORDER = ["抗感染药物", "心血管系统药物", "呼吸系统药物", "消化系统药物", "神经系统药物", "镇痛药", "麻醉用药", "内分泌系统药物", "降糖药", "解热镇痛抗炎药", "免疫系统药物", "血液系统药物", "泌尿系统药物", "妇科用药", "眼科用药", "耳鼻喉科用药", "皮肤科用药", "精神科用药", "骨科", "抗肿瘤药物", "维生素及营养类", "中成药", "急救用药", "生化药", "血液制品", "影像与核素用药", "罕见病用药", "其他", "待分类（2026目录新增）"];
const DRUG_PAGE_SIZE = 200;

function drugGroupOf(item) {
  const raw = String(item.group || item.category || "其他").trim() || "其他";
  return DRUG_GROUP_ALIAS[raw] || raw;
}

function drugGroups(items) {
  const map = new Map();
  items.forEach((item) => {
    const name = drugGroupOf(item);
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(item);
  });
  const names = [...map.keys()].sort((a, b) => {
    const ia = DRUG_GROUP_ORDER.indexOf(a);
    const ib = DRUG_GROUP_ORDER.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 9999 : ia) - (ib === -1 ? 9999 : ib);
    return a.localeCompare(b, "zh-CN");
  });
  return names.map((name) => ({ name, items: map.get(name) }));
}

function isSourceMarkdownDrug(item) {
  return Boolean(item?.markdown && (item.source_handbook_id || item.source_item_id));
}
function drugDetailHtml(item) {
  if (isSourceMarkdownDrug(item)) {
    const sourceCategory = String(item.source_category || "").replace(/^西药速查｜/, "");
    const meta = [item.category, sourceCategory].filter(Boolean);
    return `<h2 class="detail-title">${esc(item.name || "药品详情")}</h2><div class="detail-meta">${meta.map((value) => `<span class="detail-pill">${esc(value)}</span>`).join("")}</div><article class="drug-handbook-article">${yscMarkdown(item.markdown)}</article>`;
  }
  const safetyLabels = { antibioticLevels: "抗菌药物分级", allergies: "过敏与交叉过敏", highRisk: "高风险提示", pumpDrugs: "微量泵用药提示" };
  const safety = item.safety && Object.fromEntries(Object.entries(item.safety).map(([key, value]) => [safetyLabels[key] || key, value]));
  const references = Array.isArray(item.handbookReferences) ? item.handbookReferences.map((ref) => ref.title || ref.sourceCategory || ref.id).filter(Boolean) : [];
  if (Array.isArray(item.source_display_fields)) {
    const labels = {
      spec: "规格",
      dose: "用法用量",
      indication: "适应证",
      notes: "注意事项",
      category: "系统分类",
      adverse: "不良反应",
      contraindication: "禁忌证",
      interaction: "药物相互作用",
      pharmacology: "药理作用",
      pharmacokinetics: "药代动力学",
      special_population: "特殊人群用药",
      preg_class: "妊娠分级",
      guideline_rank: "指南推荐",
      insurance: "医保类别",
      compatibility: "配伍禁忌",
      is_essential_drug: "国家基本药物",
      essential_drug_category: "基药类别",
      dosage: "用法用量",
      side_effects: "不良反应",
    };
    const displayFields = item.source_display_fields;
    const sections = displayFields.map((key) => {
      const value = item[key];
      const label = key === "dosage" ? "补充剂量信息" : key === "side_effects" ? "补充不良反应" : labels[key] || key;
      return [label, typeof value === "boolean" ? (value ? "是" : "否") : value];
    });
    if (item.preg_class && !displayFields.includes("preg_class")) sections.push(["妊娠分级", item.preg_class]);
    if (safety && Object.keys(safety).length) sections.push(["用药安全提示", safety]);
    if (references.length) sections.push(["关联临床用药手册", references]);
    return detailFromObject({ name: item.name }, sections);
  }
  return detailFromObject(item, [
    ["规格", item.spec],
    ["药品分类", item.group || item.category],
    ["适应证", item.indications],
    ["用法用量", item.dosage],
    ["补充剂量信息", item.dose && item.dose !== item.dosage ? item.dose : undefined],
    ["禁忌证", item.contraindications],
    ["不良反应", item.adverse_reactions],
    ["补充不良反应", item.side_effects && item.side_effects !== item.adverse_reactions ? item.side_effects : undefined],
    ["注意事项", item.precautions],
    ["相互作用", item.interactions],
    ["妊娠哺乳", item.pregnancy],
    ["儿童用药", item.children],
    ["老年用药", item.elderly],
    ["药理作用", item.pharmacology],
    ["药代动力学", item.pharmacokinetics],
    ["特殊人群", item.special_population],
    ["妊娠分级", item.preg_class],
    ["配伍禁忌", item.compatibility],
    ["医保类别", item.insurance],
    ["指南推荐", item.guideline_rank],
    ["基药类别", item.essential_drug_category],
    ["关联适用场景", item.mentioned_in],
    ["来源数据标记", item.data_flags],
    ["用药安全提示", safety],
    ["关联临床用药手册", references],
  ]);
}

// ── 用药助手 v3.30 药品速查：左侧栏 = 全部药物 + 12 板块，中间栏系统分类筛选 ──
// 仅隐藏身份不可靠且正文明显串药的记录，底层原始药品记录不删除。
const DRUG_V330_HIDDEN_NAMES = new Set(["祛痘修护啫哩", "云南白药牙膏", "思可得", "地塞米松缓释微粒"]);
// 同一种药的不同规范写法；只在展示层归并，详情仍保留每条规格和来源。
const DRUG_V330_NAME_ALIASES = new Map([
  ["改成盐酸特比萘芬乳膏", "盐酸特比萘芬乳膏"],
  ["捷赐瑞", "赖诺普利片"],
  ["可力", "地高辛片"],
  ["乐息平", "拉西地平片"],
  ["灭滴灵", "甲硝唑氯化钠注射液"],
  ["司迈特", "蒙脱石散"],
  ["司敏乐", "亚叶酸钙氯化钠注射液"],
  ["优降糖片", "格列本脲片"],
  ["迪尔诺", "布洛芬混悬液"],
  ["诺尔彤", "复方甲氧那明胶囊"],
  ["核黄素四丁酸酯", "核黄素四丁酸酯片"],
  ["倍德汀", "聚维酮碘溶液"],
  ["依利康", "氟康唑氯化钠注射液"],
  ["扑尔敏片", "马来酸氯苯那敏片（扑尔敏）"],
  ["开迈", "克拉霉素颗粒"],
  ["法玛新", "注射用盐酸表柔比星"],
  ["利加隆", "水飞蓟素片"],
  ["抵克立得", "盐酸噻氯匹定片"],
  ["达菲", "磷酸奥司他韦颗粒"],
  ["罗力得", "罗红霉素片"],
  ["申捷", "单唾液酸四己糖神经节苷脂钠注射液"],
  ["威利宁", "利巴韦林片"],
  ["头孢氨苄胶嚢", "头孢氨苄胶囊"],
  ["五维他囗服溶液", "五维他口服溶液"],
  ["特非那丁片", "特非那定片"],
  ["烟酸肌醇酯片", "肌醇烟酸酯片"],
  ["藻酸双脂钠片", "藻酸双酯钠片"],
  ["依替磷膦二钠片", "依替膦酸二钠片"],
  ["注射用盐酸溴乙新", "注射用盐酸溴己新"],
  ["盐酸克伦特罗栓", "盐酸克仑特罗栓"],
  ["精氨洛芬颗粒", "精氨酸布洛芬颗粒"],
  ["氯屈膦酸二钠片", "氯膦酸二钠片"],
  ["氯屈膦酸二钠注射液", "氯膦酸二钠注射液"],
  ["植入用缓释氟尿嘧啶", "氟尿嘧啶植入剂"],
  ["戊四硝酯片", "硝酸戊四醇酯片"],
  ["匹律", "异福酰胺片"],
  ["乙酰吉他霉素口含片", "乙酰吉他霉素含片"],
  ["六甲密胺片", "六甲蜜胺片"],
  ["人参茎叶皂苷片", "人参茎叶总皂苷片（0.11g）"],
  ["人参茎叶总皂苷片（25mg）", "人参茎叶总皂苷片（0.11g）"],
  ["柳氮磺吡定片", "柳氮磺吡啶片"],
  ["柳氮磺胺吡啶", "柳氮磺吡啶片"],
  ["盐酸双氧异丙嗪片", "盐酸二氧丙嗪片"],
  ["盐酸二氧异丙嗪片", "盐酸二氧丙嗪片"],
  ["甲磺酸双氢麦角碱片", "甲磺酸二氢麦角碱片"],
  ["磺胺甲噁唑片", "复方磺胺甲噁唑片"],
  ["松节油", "松节油搽剂"],
  ["达芬霖盐酸羟甲唑啉喷雾剂", "盐酸羟甲唑啉喷雾剂"],
  ["氨苄青霉素/丙磺舒胶囊", "氨苄西林-丙磺舒胶囊"],
  ["卡巴西平片", "卡马西平片"],
  ["异烟胺片", "丙硫异烟胺片"],
  ["复方磺胺甲恶唑片", "复方磺胺甲噁唑片"],
  ["利福喷汀胶囊", "利福喷丁胶囊"],
  ["注射用硫酸多粘菌素B", "注射用硫酸多黏菌素B"],
  ["呋嘛滴鼻液", "呋麻滴鼻液"],
  ["美沙拉嗪肠溶片", "美沙拉秦肠溶片"],
  ["西吡氯胺含漱液", "西吡氯铵含漱液"],
  ["双氯芬酸钠盐酸利多卡因注射液", "双氯芬酸钠利多卡因注射液"],
  ["吡格列酮片", "盐酸吡格列酮片"],
  ["人血白蛋白注射液", "人血白蛋白"],
  ["静注人免疫球蛋白(pH4)", "静注人免疫球蛋白"],
  ["注射用盐酸乌拉地尔", "注射用乌拉地尔"],
  ["乳酸氟罗沙星片", "氟罗沙星片"],
  ["注射用利奈唑胺", "利奈唑胺注射液"],
  ["三氮唑核苷注射液", "利巴韦林注射液"],
  ["硼酸溶液", "硼酸洗液"],
  ["怡诺思盐酸文拉法辛缓释胶囊", "盐酸文拉法辛缓释胶囊"],
]);
const DRUG_V330_COMMON_REVIEWED_HIDDEN_IDS = new Set([
  "xzs38_chem_798",
  "xzs38_chem_965",
  "xzs38_chem_1071",
  "xzs38_chem_1350",
  "xzs38_chem_1472",
  "xzs38_chem_1785",
  "xzs38_chem_sync_乙酰吉他霉素口含片",
  "xzs38_chem_sync_人参茎叶总皂苷片",
  "xzs38_chem_917",
  "xzs38_chem_1227",
  "xzs38_chem_sync_达芬霖盐酸羟甲唑啉喷雾剂",
  "xzs38_chem_37",
  "xzs38_chem_903",
  "xzs38_chem_710",
  "xzs38_chem_1512",
  "xzs38_chem_sync_甲磺酸双氢麦角碱片",
  "xzs38_chem_812",
  "xzs38_chem_1593",
  "lzb9645_ui_197",
  "lzb9645_ui_207",
  "xzs38_chem_sync_注射用硫酸多粘菌素b",
  "xzs38_chem_346",
  "lzb9645_ui_1563",
  "xzs38_chem_1327",
  "xzs38_chem_sync_双氯芬酸钠盐酸利多卡因注射液",
  "lzb9645_ui_1251",
  "lzb9645_ui_1869",
  "xzs38_chem_1783",
  "xzs38_chem_sync_乳酸氟罗沙星片",
  "lzb9645_ui_1862",
  "xzs38_chem_1142",
  "xzs38_chem_876",
  "xzs38_chem_689",
  "xzs38_chem_sync_云南白药牙膏",
  "xzs38_chem_641",
  "xzs38_chem_926",
  "xzs38_chem_sync_单唾液酸四已糖神经节苷脂钠盐注射液",
]);
function drugV330CanonicalName(item) {
  const name = drugDisplayName(item).trim();
  return DRUG_V330_NAME_ALIASES.get(name) || name;
}
function drugV330DisplaySource(item) {
  return item.section === "常用药物" && DRUG_V330_COMMON_REVIEWED_HIDDEN_IDS.has(item.source_id) ? null : item;
}
function drugV330GroupKey(item) {
  return `${item.section}\u0000${drugV330CanonicalName(item)}`;
}
function drugV330GroupRecords(list) {
  const groups = new Map();
  list.forEach((item) => {
    if (DRUG_V330_HIDDEN_NAMES.has(drugDisplayName(item).trim())) return;
    // 同一药品（括号全/半角差异等）只保留内容最完整的一条
    if (item.superseded_by) return;
    const key = drugV330GroupKey(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  if (list.every((item) => item.section === "常用药物")) {
    const rowById = new Map(list.filter((item) => item.source_id).map((item) => [item.source_id, item]));
    const keepers = [
      "xzs38_chem_799", "xzs38_chem_sync_氯膦酸二钠片", "xzs38_chem_1589",
      "xzs38_chem_sync_戊四硝酯片", "xzs38_chem_sync_盐酸克仑特罗栓", "xzs38_chem_1784",
    ];
    for (const keeperId of keepers) {
      if (!rowById.has(keeperId)) throw new Error(`常用药物展示基线缺少 ${keeperId}`);
    }
  }
  return [...groups.values()];
}
function drugV330DisplayItem(variants, section = variants[0]?.section || "") {
  // Keep superseded names as searchable variants, but show only the reviewed record that remains.
  const reviewedKeeper = variants.find((row) => drugV330DisplaySource(row));
  const reviewed = variants.filter((row) => String(row.source_type || "").startsWith("临智宝9.64.5"));
  const candidates = reviewedKeeper && variants.some((row) => !drugV330DisplaySource(row))
    ? [reviewedKeeper]
    : reviewed.length ? reviewed : variants;
  const preferred = candidates.reduce((best, row) => {
    const score = [row.spec, row.form, row.indications, row.dosage, row.precautions, row.pregnancy, row.children, row.elderly].filter((value) => String(value || "").trim()).length;
    return !best || score > best.score ? { row, score } : best;
  }, null)?.row || variants[0];
  return {
    ...preferred,
    name: drugV330CanonicalName(preferred),
    section,
    drugVariants: variants,
    drugAliases: [...new Set(variants.map(drugDisplayName).filter((name) => name !== drugV330CanonicalName(preferred)))],
  };
}
const DRUG_V330_SECTIONS = ["常用药物", "皮试药物配置", "输液配伍禁忌", "急救药品", "抗菌药物指南", "特殊人群用药", "常见病用药指南", "中成药注射液", "皮肤科外用药", "眼科外用药", "中成药（口服类）", "常用方剂"];
let DRUG_V330_CACHE = null;
function drugV330Records() {
  const raw = DATA.drugs_v330 || {};
  if (!DRUG_V330_CACHE || DRUG_V330_CACHE.raw !== raw) {
    const bySection = new Map();
    const all = [];
    DRUG_V330_SECTIONS.forEach((section) => {
      const list = (raw[section] || []).map((item) => ({ ...item, section }));
      const display = drugV330GroupRecords(list).map((variants) => drugV330DisplayItem(variants, section));
      bySection.set(section, display);
      all.push(...display);
    });
    DRUG_V330_CACHE = { raw, bySection, all };
  }
  return DRUG_V330_CACHE;
}
let ALL_DRUG_CACHE = null;
function allDrugRecords() {
  const v = drugV330Records();
  if (ALL_DRUG_CACHE && ALL_DRUG_CACHE.vAll === v.all) return ALL_DRUG_CACHE.items;
  ALL_DRUG_CACHE = { vAll: v.all, items: v.all };
  return v.all;
}
function drugV330RecordCount() {
  return drugV330Records().all.length;
}
function drugV330DisplayRecords(list) {
  return drugV330GroupRecords(list).map((variants) => drugV330DisplayItem(variants, variants[0]?.section || ""));
}
function drugV330DisplayCount() {
  return drugV330DisplayRecords(allDrugRecords()).length;
}
function drugV330SearchHaystack(item) {
  const variants = item.drugVariants || [item];
  return [item.name].concat(variants.flatMap((row) => [row.name, row.generic_name, row.spec, row.form, row.category, row.group, row.indications]), item.drugAliases || []).filter(Boolean).join(" ").toLowerCase();
}
function drugV330Matches(item, query) {
  const text = String(query || "").trim().toLowerCase();
  if (!text) return true;
  return drugV330SearchHaystack(item).includes(text);
}
function drugV330VariantSummary(item) {
  const variants = item.drugVariants || [];
  if (variants.length < 2) return "";
  const specs = [...new Set(variants.map((row) => String(row.spec || "").trim()).filter(Boolean))];
  return `<div class="detail-section"><h3>同药规格与来源</h3><div class="detail-text">${variants.map((row) => `<div>${esc(row.name || "药品")}${row.spec ? ` · ${esc(row.spec)}` : ""}${row.form ? ` · ${esc(row.form)}` : ""}${row.source_type ? `<br><small>${esc(row.source_type)}</small>` : ""}</div>`).join("")}</div>${specs.length > 1 ? `<div class="detail-pill">共 ${specs.length} 个规格写法</div>` : ""}</div>`;
}
function drugDisplayName(item) {
  if (item.name) return item.name;
  if (item.drug1 && item.drug2) return `${item.drug1} + ${item.drug2}`;
  return item.drug1 || "条目";
}
function drugDisplayMeta(item) {
  if (item.spec) return item.spec;
  if (item.drug2) return "配伍禁忌";
  if (item.first_choice) return item.first_choice;
  if (item.principle) return item.principle;
  if (item.first_line) return item.first_line;
  if (item.concentration) return item.concentration;
  return item.category || item.group || "药品";
}
function drugSysCategoryOf(item) {
  // 系统分类统一取 group（含别名归一），避免 category 的剂型/来源细分污染筛选下拉
  return drugGroupOf(item);
}
function drugV330Detail(item) {
  if (item.drug1 && item.drug2 && !item.name) {
    return `<h2 class="detail-title">${esc(item.drug1)} + ${esc(item.drug2)}</h2><div class="detail-meta"><span class="detail-pill">输液配伍禁忌</span></div>` +
      [["配伍结果", item.result], ["原因分析", item.reason], ["注意事项", item.precautions]]
        .map(([label, value]) => value ? `<div class="detail-section"><h3>${esc(label)}</h3><div class="detail-text">${detailValue(value)}</div></div>` : "")
        .join("");
  }
  if (item.source && item.composition) {
    return detailFromObject(item, [["来源", item.source], ["组成", item.composition], ["功效", item.efficacy], ["方解", item.analysis], ["用法用量", item.usage], ["主治", item.indications], ["禁忌证", item.contraindications], ["注意事项", item.precautions]]);
  }
  if (item.concentration && item.method) {
    return detailFromObject(item, [["浓度", item.concentration], ["配制方法", item.method], ["用法用量", item.dosage || item.usage], ["观察", item.observe], ["注意事项", item.precautions]]);
  }
  if (item.pathogens) {
    return detailFromObject(item, [["常见病原体", item.pathogens], ["首选方案", item.first_choice], ["备选方案", item.alternative], ["疗程", item.duration], ["注意事项", item.precautions]]);
  }
  if (item.principle) {
    return detailFromObject(item, [["用药原则", item.principle], ["安全药物", item.safe], ["避免使用", item.avoid], ["剂量调整", item.adjustment], ["注意事项", item.precautions]]);
  }
  if (item.first_line) {
    return detailFromObject(item, [["适用情况", item.categories], ["一线用药", item.first_line], ["注意事项", item.precautions]]);
  }
  return drugDetailHtml(item);
}
function drugV330DetailWithVariants(item) {
  const html = drugV330Detail(item);
  const summary = drugV330VariantSummary(item);
  return summary ? `${html}${summary}` : html;
}
async function renderDrugs() {
  const content = document.querySelector("#content");
  if (!state.loadedDrugs) {
    content.innerHTML = `<div class="loading"><div><div class="spinner"></div>正在载入药品知识库</div></div>`;
    await Promise.all([loadContent("drugs_dedup"), loadData("drugs_v330")]);
    state.loadedDrugs = true;
  }
  if (state.currentModule !== "drugs") return;
  const v = drugV330Records();
  const items = allDrugRecords();
  const displayTotal = items.length;
  warmSearchCache(items, `drugs:${items.length}`);
  const sourceTotal = Object.values(DATA.drugs_v330 || {}).reduce((sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0), 0);
  const query = queryFor("drugs");
  const groupName = DRUG_V330_SECTIONS.includes(state.drugGroup) ? state.drugGroup : "all";
  state.drugGroup = groupName;
  const scope = groupName === "all" ? items : (v.bySection.get(groupName) || []);
  const sysCategoryOptions = [...new Set(scope.map(drugSysCategoryOf))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  const sysCat = sysCategoryOptions.includes(state.drugSysCategory) ? state.drugSysCategory : "all";
  state.drugSysCategory = sysCat;
  const scopeIndex = new Map(scope.map((item, index) => [item, index]));
  const showSysFilter = groupName === "all" || groupName === "常用药物";
  const sysFiltered = !showSysFilter || sysCat === "all" ? scope : scope.filter((item) => drugSysCategoryOf(item) === sysCat);
  const filtered = sysFiltered.filter((item) => drugV330Matches(item, query));

  let selectedIndex = Number.isInteger(state.selected.drugs) ? state.selected.drugs : 0;
  let selectedItem = scope[selectedIndex];
  if (!selectedItem || (query && !filtered.includes(selectedItem))) selectedItem = filtered[0] || scope[0] || items[0];
  selectedIndex = selectedItem ? (scopeIndex.get(selectedItem) ?? -1) : -1;
  state.selected.drugs = Math.max(0, selectedIndex);
  const listSig = `${groupName}|${sysCat}|${query}`;
  if (state.drugsListSig !== listSig) { state.drugsListSig = listSig; state.drugsShown = DRUG_PAGE_SIZE; }
  const shown = Math.min(filtered.length, Math.max(DRUG_PAGE_SIZE, Number(state.drugsShown) || DRUG_PAGE_SIZE));
  const rowsBody = filtered.slice(0, shown).map((item) => {
    const index = scopeIndex.get(item);
    return `<button class="list-row ${item === selectedItem ? "active" : ""}" data-drug-index="${index}"><div class="row-title"><span>${esc(drugDisplayName(item))}</span></div></button>`;
  }).join("");
  const moreHtml = filtered.length > shown ? `<button class="more-btn" data-action="drugs-more">显示更多（还有 ${filtered.length - shown} 种）</button>` : "";
  const rowsHtml = filtered.length ? rowsBody + moreHtml : '<div class="empty-list">没有匹配的药品</div>';
  const detailHtml = selectedItem ? drugV330DetailWithVariants(selectedItem) : '<div class="detail-placeholder">选择药品查看详情</div>';
  const bindDrugRows = (root = document) => {
    root.querySelectorAll("[data-drug-index]").forEach((button) => button.addEventListener("click", () => {
      const index = Number(button.dataset.drugIndex);
      state.selected.drugs = index;
      document.querySelectorAll("[data-drug-index]").forEach((item) => item.classList.toggle("active", item === button));
      const selected = scope[index];
      const pane = document.querySelector("#content .drugs-detail");
      if (pane) pane.innerHTML = selected ? drugV330DetailWithVariants(selected) : '<div class="detail-placeholder">选择药品查看详情</div>';
        if (window.innerWidth < 860) { const cc = document.querySelector("#content"); if (cc) cc.dataset.ordersMobile = "detail"; const li = document.querySelector("#content .drugs-items"); const de = document.querySelector("#content .drugs-detail"); if (li) li.style.setProperty("display", "none", "important"); if (de) de.style.setProperty("display", "block", "important"); window.scrollTo(0, 0); }
    }));
  };
  const bindMore = (root = document) => {
    root.querySelector("[data-action='drugs-more']")?.addEventListener("click", () => {
      state.drugsShown = shown + DRUG_PAGE_SIZE;
      renderModule();
    });
  };
  const sysOptions = `<option value="all">全部系统分类</option>${sysCategoryOptions.map((cat) => `<option value="${esc(cat)}" ${cat === sysCat ? "selected" : ""}>${esc(cat)}</option>`).join("")}`;
  const sysFilterHtml = showSysFilter ? `<div class="filter-row drug-filter-row"><label class="drug-sys-label">系统分类</label><select class="field-input drug-sys-filter" id="drug-sys-filter" data-shell-sys>${sysOptions}</select><span class="detail-pill" data-shell-count>${filtered.length} 种</span></div>` : `<div class="filter-row drug-filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 种</span></div>`;
  const shellSig = `drugs|${groupName}|${sysCat}`;
  const layoutSig = `drugs|${groupName}`;
  const shell = document.querySelector("#content [data-shell-sig]");
  const layoutMatches = shell?.dataset.drugLayout === layoutSig;
  if (layoutMatches && shell.dataset.shellSig === shellSig && document.querySelector("#drugs-search")) {
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml, detailHtml, countText: `${filtered.length} 种` });
    bindDrugRows(shell);
    bindMore(shell);
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("用药助手", `药品速查 · 全部药物 + ${DRUG_V330_SECTIONS.length} 个板块 · 共 ${displayTotal} 个展示项，适应证、剂量、禁忌、相互作用一站查看`, '<button class="outline-btn" data-action="copy-detail">复制当前</button>')}
    <div class="panel drugs-layout" data-shell-sig="${shellSig}" data-drug-layout="${layoutSig}">
      <aside class="labs-categories drugs-groups"><div class="panel-head"><div><div class="panel-title">药品分类</div><div class="panel-caption">全部药物 + ${DRUG_V330_SECTIONS.length} 个板块 · ${displayTotal} 项</div></div></div><div class="category-scroll"><select id="drug-group-select" class="field-select" style="width:100%"><option value="all" ${groupName === "all" ? "selected" : ""}>全部药物（${displayTotal}）</option>${DRUG_V330_SECTIONS.map((section) => { const count = (v.bySection.get(section) || []).length; return `<option value="${esc(section)}" ${groupName === section ? "selected" : ""}>${esc(section)}（${count}）</option>`; }).join("")}</select></div><div class="panel-caption" title="原始记录包含同药不同规格与来源，展示时已归并">原始记录 ${sourceTotal} 条 · 展示 ${displayTotal} 项</div></aside>
      <section class="labs-items drugs-items"><div class="panel-head"><div><div class="panel-title">药品列表</div><div class="panel-caption">${esc(groupName === "all" ? "全部药物" : groupName)}</div></div></div><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="drugs-search" value="${esc(query)}" placeholder="搜索药名、分类或适应证"></label>${sysFilterHtml}</div><div class="list-scroll">${rowsHtml}</div></section>
      <section class="detail-pane drugs-detail">${detailHtml}</section>
    </div>`;
  document.querySelector("#drugs-search")?.addEventListener("input", (event) => rerenderSearch("drugs", event));
document.querySelector("#drug-group-select")?.addEventListener("change", (event) => { state.drugGroup = event.currentTarget.value; state.drugSysCategory = "all"; state.selected.drugs = 0; state.drugsShown = DRUG_PAGE_SIZE; renderModule(); });
  document.querySelector("#drugs-search")?.addEventListener("keydown", (event) => submitLocalSearch("drugs", event));
  document.querySelector("#drug-sys-filter")?.addEventListener("change", (event) => {
    state.drugSysCategory = event.currentTarget.value;
    state.selected.drugs = 0;
    state.drugsShown = DRUG_PAGE_SIZE;
    // Rebuild the small drug layout so rapid category changes cannot overlap stale rows.
    document.querySelector("#content").innerHTML = "";
    renderModule();
  });
  document.querySelectorAll("[data-drug-group]").forEach((button) => button.addEventListener("click", () => {
    state.drugGroup = button.dataset.drugGroup;
    state.drugSysCategory = "all";
    state.selected.drugs = 0;
    state.drugsShown = DRUG_PAGE_SIZE;
    renderModule();
  }));
  bindDrugRows();
  bindMore();
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => {
    if (selectedItem) copyText(isSourceMarkdownDrug(selectedItem) ? selectedItem.markdown : detailPlainText(selectedItem), "当前内容已复制");
  });
  restoreSearchFocus("drugs");
}

function labGroups(source) {
  const groups = Object.entries(source.lab_exam_data || {})
    .filter(([, records]) => Array.isArray(records))
    .map(([name, records]) => ({
      name,
      items: records.map((item, index) => ({
        ...item,
        name: item.name || item.item || `${name} · 项目 ${index + 1}`,
        category: name,
        source_category: name,
        source_index: index,
      })),
    }));
  if (groups.length) return groups;
  const fallback = source.lab_exam_items || [];
  return [{ name: "全部", items: fallback }];
}

// 检验检查按 v3.30 分成「检验 / 检查」两类，分类顺序照抄 v3.30 清单
const LAB_MODES = [
  ["lab", "🧪 检验"],
  ["check", "🩺 检查"],
];

function labGroupsForMode(source, mode) {
  const all = labGroups(source);
  const byName = new Map(all.map((group) => [group.name, group]));
  const pick = (names) => (Array.isArray(names) ? names : []).map((name) => byName.get(name)).filter(Boolean);
  if (mode === "check") return pick(source.check_categories);
  const groups = pick(source.lab_categories);
  const known = new Set([...(source.lab_categories || []), ...(source.check_categories || [])]);
  all.forEach((group) => { if (!known.has(group.name)) groups.push(group); });
  return groups;
}

async function renderLabs() {
  const source = await loadContent("labs");
  const mode = LAB_MODES.some(([id]) => id === state.labMode) ? state.labMode : "lab";
  state.labMode = mode;
  const groups = labGroupsForMode(source, mode);
  const allItems = groups.flatMap((group) => group.items);
  const query = queryFor("labs");
  const selectedCategory = groups.some((group) => group.name === state.labCategory) ? state.labCategory : "all";
  state.labCategory = selectedCategory;
  const categoryItems = selectedCategory === "all" ? allItems : (groups.find((group) => group.name === selectedCategory)?.items || []);
  const filtered = searchable(categoryItems, query);
  let selectedIndex = Number.isInteger(state.selected.labs) ? state.selected.labs : 0;
  let selectedItem = categoryItems[selectedIndex];
  if (!selectedItem || (query && !filtered.includes(selectedItem))) selectedItem = filtered[0] || categoryItems[0] || allItems[0];
  selectedIndex = selectedItem ? categoryItems.indexOf(selectedItem) : -1;
  state.selected.labs = Math.max(0, selectedIndex);
  const categoryCount = groups.reduce((sum, group) => sum + group.items.length, 0);
  const page = pageSearchResults("labs", filtered);
  const rowsHtml = page.items.length ? page.items.map((item) => { const index = categoryItems.indexOf(item); return `<button class="list-row ${item === selectedItem ? "active" : ""}" data-lab-index="${index}"><div class="row-title">${esc(item.name)}</div><div class="row-meta">${esc(item.abbr || item.category || "检验检查")}</div></button>`; }).join("") + page.moreHtml : '<div class="empty-list">没有匹配的项目</div>';
  const detailHtml = selectedItem ? labDetail(selectedItem) : '<div class="detail-placeholder">选择检验项目查看详情</div>';
  const bindLabRows = (root = document) => {
    root.querySelectorAll("[data-lab-index]").forEach((button) => button.addEventListener("click", () => {
      const index = Number(button.dataset.labIndex);
      state.selected.labs = index;
      document.querySelectorAll("[data-lab-index]").forEach((item) => item.classList.toggle("active", item === button));
      const selected = categoryItems[index];
      const pane = document.querySelector("#content .labs-detail");
      if (pane) pane.innerHTML = selected ? labDetail(selected) : '<div class="detail-placeholder">选择检验项目查看详情</div>';
    }));
  };
  const modeLabel = (LAB_MODES.find(([id]) => id === mode) || LAB_MODES[0])[1];
  const modeSwitch = `<div class="labs-mode-switch">${LAB_MODES.map(([id, label]) => `<button class="seg-btn ${id === mode ? "active" : ""}" data-lab-mode="${id}">${label}</button>`).join("")}</div>`;
  const headActions = '<button class="outline-btn" data-action="copy-detail">复制当前</button>';
  const headLeading = '<button class="primary-btn lab-order-launch" data-action="lab-order-helper">📋 开单助手</button>';
  const shellSig = `labs|${mode}|${selectedCategory}`;
  const shell = document.querySelector("#content [data-shell-sig]");
  if (shell && shell.dataset.shellSig === shellSig && document.querySelector("#labs-search")) {
    // 输入过程中不重建搜索框
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml, detailHtml, countText: `${filtered.length} 项` });
    bindLabRows(shell);
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("检验检查", `${modeLabel.replace(/^\S+\s*/, "")}分类共 ${groups.length} 个板块 · ${categoryCount} 项，顶部可打开开单助手`, headActions, headLeading)}
    <div class="panel labs-layout" data-shell-sig="${shellSig}">
      <aside class="labs-categories"><div class="panel-head"><div><div class="panel-title">分类</div><div class="panel-caption">${groups.length} 个板块 · ${categoryCount} 项</div></div></div><div class="category-scroll"><select id="lab-category-select" class="field-select" style="width:100%"><option value="all" ${selectedCategory === "all" ? "selected" : ""}>全部（${categoryCount}）</option>${groups.map((group) => `<option value="${esc(group.name)}" ${selectedCategory === group.name ? "selected" : ""}>${esc(group.name)}（${group.items.length}）</option>`).join("")}</select></div></aside>
      <section class="labs-items"><div class="panel-head"><div><div class="panel-title">请选择分类</div><div class="panel-caption">${esc(selectedCategory === "all" ? `全部${modeLabel.replace(/^\S+\s*/, "")}` : selectedCategory)}</div></div>${modeSwitch}</div><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="labs-search" value="${esc(query)}" placeholder="搜索检验、检查或指标"></label><div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 项</span></div></div><div class="list-scroll">${rowsHtml}</div></section>
      <section class="detail-pane labs-detail">${detailHtml}</section>
    </div>`;
  document.querySelector("#labs-search")?.addEventListener("input", (event) => rerenderSearch("labs", event));
  document.querySelector("#labs-search")?.addEventListener("keydown", (event) => submitLocalSearch("labs", event));
  document.querySelectorAll("[data-lab-category]").forEach((button) => button.addEventListener("click", () => {
    state.labCategory = button.dataset.labCategory;
    state.selected.labs = 0;
    renderModule();
  }));
        document.querySelector("#lab-category-select")?.addEventListener("change", (event) => { state.labCategory = event.currentTarget.value; state.selected.labs = 0; renderModule(); });
  document.querySelectorAll("[data-lab-mode]").forEach((button) => button.addEventListener("click", () => {
    const next = button.dataset.labMode;
    if (next === state.labMode) return;
    state.labMode = next;
    state.labCategory = "all";
    state.selected.labs = 0;
    try { localStorage.setItem("speed-diagnosis-lab-mode", JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    renderModule();
  }));
  document.querySelector("[data-action='lab-order-helper']")?.addEventListener("click", openLabOrderHelper);
  bindLabRows();
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => { if (selectedItem) copyText(detailPlainText(selectedItem), "当前内容已复制"); });
  restoreSearchFocus("labs");
}

// ── 检查检验开单助手（内容同步自临床工具整合版 v3.30）──────────────────
function labOrderList() {
  const data = (DATA.content_labs || {}).order_assistant || {};
  const list = [];
  (data.diseases || []).forEach((entry) => list.push({ kind: "疾病", name: entry.name, entry }));
  (data.symptoms || []).forEach((entry) => list.push({ kind: "症状", name: entry.name, entry }));
  return list;
}

function labOrderCopyText(entry) {
  const blocks = [["必查项目", entry["必查"]], ["选查项目", entry["选查"]], ["鉴别诊断相关检查", entry["鉴别诊断相关"]]];
  const lines = [`【${entry.name}】检查检验清单`, ""];
  blocks.forEach(([label, items]) => {
    if (!Array.isArray(items) || !items.length) return;
    lines.push(`【${label}】`);
    items.forEach((item, index) => lines.push(`${index + 1}. ${item}`));
    lines.push("");
  });
  return lines.join("\n").trim();
}

function labOrderCopyMustText(entry) {
  const items = entry["必查"] || [];
  const lines = [`【${entry.name}】必查项目`, ""];
  items.forEach((item, index) => lines.push(`${index + 1}. ${item}`));
  return lines.join("\n").trim();
}

function labOrderDetailHtml(entry) {
  if (!entry) return '<div class="lab-order-empty">👈 请从左侧选择疾病/症状</div>';
  const blocks = [
    ["🔴 【必查项目】", entry["必查"], "must"],
    ["🟠 【选查项目】", entry["选查"], "optional"],
    ["🔵 【鉴别诊断相关检查】", entry["鉴别诊断相关"], "diff"],
  ];
  const body = blocks.map(([title, items, cls]) => {
    if (!Array.isArray(items) || !items.length) return "";
    return `<section class="lab-order-block ${cls}"><div class="lab-order-block-head">${title}</div><ol class="lab-order-list">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ol></section>`;
  }).join("");
  return `<div class="lab-order-detail-head">📋 ${esc(entry.name)} — 推荐检查清单</div><div class="lab-order-detail-body">${body || '<div class="lab-order-empty">该项目暂无推荐检查</div>'}<div class="lab-order-tip"> 提示：以上为常规推荐检查，具体请结合患者病情、医院条件和临床指南调整。</div></div>`;
}

function openLabOrderHelper() {
  const list = labOrderList();
  const rowsHtml = (items, current) => items.map((item) => `<button class="lab-order-row ${item.entry === current ? "active" : ""}" data-order-index="${list.indexOf(item)}"><span class="lab-order-kind">${item.kind}</span><span class="lab-order-name">${esc(item.name)}</span></button>`).join("");
  const backdrop = showModal("📋 检查检验开单助手", `
    <div class="lab-order-helper">
      <aside class="lab-order-side">
        <div class="lab-order-side-head"><div class="lab-order-side-title">疾病 / 症状列表</div><div class="lab-order-side-note">内置 ${list.length} 种常见情况，可搜索筛选</div></div>
        <label class="list-search"><span>⌕</span><input class="field-input" id="lab-order-search" placeholder="🔍 选择疾病/症状"></label>
        <div class="lab-order-scroll" id="lab-order-list">${rowsHtml(list, null)}</div>
      </aside>
      <section class="lab-order-main">
        <div class="lab-order-actions"><button class="primary-btn" data-action="lab-order-copy-all">📋 复制全部检查清单</button><button class="outline-btn" data-action="lab-order-copy-must">📝 复制必查项目</button></div>
        <div class="lab-order-detail" id="lab-order-detail">${labOrderDetailHtml(null)}</div>
      </section>
    </div>`);
  backdrop.querySelector(".modal")?.classList.add("modal-lg");
  let current = null;
  const detailBox = backdrop.querySelector("#lab-order-detail");
  const bindRows = () => {
    backdrop.querySelectorAll("[data-order-index]").forEach((button) => button.addEventListener("click", () => {
      backdrop.querySelectorAll("[data-order-index]").forEach((item) => item.classList.toggle("active", item === button));
      current = list[Number(button.dataset.orderIndex)]?.entry || null;
      if (detailBox) detailBox.innerHTML = labOrderDetailHtml(current);
    }));
  };
  bindRows();
  backdrop.querySelector("#lab-order-search")?.addEventListener("input", (event) => {
    const raw = event.currentTarget.value.trim();
    const q = raw.toLowerCase();
    const box = backdrop.querySelector("#lab-order-list");
    const matched = list.filter((item) => {
      if (!raw) return true;
      if (item.name.includes(raw)) return true;
      const initials = pinyinInitialsOf(item.name);
      return initials.startsWith(q) || initials.includes(q);
    });
    if (box) box.innerHTML = matched.length ? rowsHtml(matched, current) : '<div class="lab-order-empty">没有匹配的疾病/症状</div>';
    bindRows();
  });
  backdrop.querySelector("[data-action='lab-order-copy-all']")?.addEventListener("click", () => { if (current) copyText(labOrderCopyText(current), "检查清单已复制"); else showToast("请先选择疾病或症状"); });
  backdrop.querySelector("[data-action='lab-order-copy-must']")?.addEventListener("click", () => { if (current) copyText(labOrderCopyMustText(current), "必查项目已复制"); else showToast("请先选择疾病或症状"); });
  backdrop.querySelector("#lab-order-search")?.focus();
}

const LAB_FIELD_LABELS = {
  abbr: "缩写",
  normal: "正常参考",
  unit: "单位",
  high: "升高/阳性意义",
  low: "降低/阴性意义",
  next_step: "下一步处理",
  notes: "备注",
  scenario: "适用场景",
  presentation: "表现",
  logic: "判断逻辑",
  differential: "鉴别要点",
  next_steps: "后续步骤",
  warning: "警示",
  reference: "参考依据",
};

function labDetail(item) {
  const sections = Object.entries(item)
    .filter(([key]) => !["name", "category", "source_category", "source_index"].includes(key))
    .map(([key, value]) => [LAB_FIELD_LABELS[key] || key, value]);
  return detailFromObject(item, sections);
}

function publicHealthItems() {
  return ["PH_DATA_1", "PH_DATA_2", "PH_DATA_3"].flatMap((key) => (DATA.public_health[key] || []).map((item) => ({ ...item, source: key })));
}

function renderPublicHealth() {
  const items = publicHealthItems();
  dataLayout({ key: "public_health", title: "公共卫生", subtitle: "居民健康档案、重点人群管理、预防接种和突发公卫服务内容", items, searchPlaceholder: "搜索服务项目或分类", listMeta: (item) => item.category, detail: (item) => detailFromObject(item, [["服务内容", item.content]]) });
}

function toolData() {
  const source = DATA.tools;
  return {
    points: source.ACUPUNCTURE_POINTS || [],
    herbs: source.CHINESE_HERBS || [],
    formulas: source.CHINESE_FORMULAS || [],
    vaccines: [...(source.VACCINE_SCHEDULE || []), ...(source.NON_IMMUNIZATION_VACCINES || [])],
    skin: source.SKIN_DISEASES || [],
    abbreviations: source.ABBREVIATIONS || [],
    icd10: source.ICD10 || [],
    critical: source.CRITICAL_VALUES || [],
    pregnancy: source.PREGNANCY_DRUGS || [],
    allergy: source.DRUG_ALLERGY || [],
    skin_test: source.SKIN_TEST || [],
    infusion: source.INFUSION_CONFLICT || [],
    antibiotic_level: source.ANTIBIOTIC_LEVEL || [],
    first_aid: source.FIRST_AID || [],
    clinical_values: source.CLINICAL_VALUES || [],
    antibiotic_guide: source.ANTIBIOTIC_GUIDE || [],
    high_risk: source.HIGH_RISK_DRUGS || [],
    pharmacogenomics: source.PHARMACOGENOMICS || [],
    pump_drugs: source.PUMP_DRUGS || [],
  };
}

// v3.29 速查工具里这几项是带表头的表格，缩写/编码/危急值按列对齐
const TOOL_TABLES = {
  abbreviations: {
    columns: [["abbr", "缩写"], ["cn", "中文名称"]],
    template: "minmax(72px, 108px) minmax(0, 1fr)",
  },
  icd10: {
    columns: [["code", "编码"], ["cn", "中文名称"]],
    template: "minmax(72px, 104px) minmax(0, 1fr)",
  },
  critical: {
    columns: [["name", "项目"], ["value", "危急值范围"]],
    template: "minmax(90px, 132px) minmax(0, 1fr)",
  },
};

function toolTableMarkup(key, items) {
  const table = TOOL_TABLES[key];
  if (!table) return;
  const layout = document.querySelector("#content .tool-layout");
  const body = document.querySelector("#content .tool-items");
  if (!layout || !body) return;
  layout.classList.add("table-mode");
  body.insertAdjacentHTML(
    "afterbegin",
    `<div class="tool-table-head" style="grid-template-columns:${table.template}">${table.columns.map(([, label]) => `<span class="tool-cell">${esc(label)}</span>`).join("")}</div>`,
  );
  const primary = table.columns[0][0];
  document.querySelectorAll("[data-tool-index]").forEach((row) => {
    const entry = items[Number(row.dataset.toolIndex)];
    if (!entry) return;
    row.classList.add("tool-row");
    row.style.gridTemplateColumns = table.template;
    row.innerHTML = table.columns.map(([field, , wrap]) => {
      const classes = ["tool-cell"];
      if (field === primary) classes.push("primary");
      if (wrap) classes.push("wrap");
      return `<span class="${classes.join(" ")}">${esc(entry[field] ?? "")}</span>`;
    }).join("");
  });
}

// ── 慢病分层管理（同步自 临床工具整合版-v3.29「慢病分层管理」） ────────────
const RISK_DISEASES = [["htn", "高血压"], ["dm", "糖尿病"], ["lipid", "高脂血症"], ["ckd", "慢性肾脏病"]];
const RISK_BP_LEVELS = [
  ["normal", "血压正常（<120/80）"], ["highnormal", "正常高值（120-139/80-89）"],
  ["grade1", "1级（140-159/90-99）"], ["grade2", "2级（160-179/100-109）"], ["grade3", "3级（≥180/110）"],
];
const RISK_COMORBID = [
  ["ascvd", "ASCVD（心梗/冠脉病/外周动脉病）"], ["stroke", "脑卒中/短暂性脑缺血（TIA）"],
  ["ckd_dz", "慢性肾脏病（eGFR<60）"], ["hf", "心力衰竭"], ["af", "心房颤动"],
];
const RISK_FACTORS = [
  ["age", "年龄（男≥55/女≥65）"], ["smoke", "吸烟"], ["lipid_rf", "血脂异常"], ["obese", "肥胖/腹型肥胖"],
  ["family", "早发心脑血管病家族史"], ["dysgly", "糖调节受损（空腹血糖偏高）"],
  ["hcy", "高同型半胱氨酸（Hcy≥15μmol/L）"],
];
const RISK_TOD = [
  ["lvh", "左心室肥厚"], ["carotid", "颈动脉斑块/IMT增厚"], ["pro", "蛋白尿/微量白蛋白尿"],
  ["renal", "肾功能不全（肌酐升高/eGFR<60）"], ["eye", "眼底病变"],
];
const RISK_BP_LABEL = { normal: "血压正常", highnormal: "正常高值", grade1: "1级", grade2: "2级", grade3: "3级" };
const RISK_LEVEL_COLOR = { "低危": "#27ae60", "中危": "#f39c12", "高危": "#e74c3c", "很高危": "#8e2b1f" };
// 糖尿病 / 高脂血症的 LDL-C 分层目标（mmol/L）
const RISK_LDL_DM = { "低危": "<3.4", "中危": "<2.6", "高危": "<1.8", "很高危": "<1.4" };
const RISK_LDL_LIPID = { "低危": "<4.1", "中危": "<3.4", "高危": "<2.6", "很高危": "<2.2" };
const RISK_NON_HDL = { "低危": "<4.9", "中危": "<4.2", "高危": "<3.4", "很高危": "<3.0" };

const RISK_FORM = {
  dz: { htn: true },
  bp: "grade1",
  age: 60,
  com: {},
  rf: {},
  tod: {},
};
let RISK_RESULT = "";
let RISK_LEVEL_CACHE = "";

function riskChecked(map, list) { return list.filter(([key]) => map[key]).length; }

function riskLevelOf(form) {
  const rfCount = riskChecked(form.rf, RISK_FACTORS);
  const todCount = riskChecked(form.tod, RISK_TOD);
  const dm = !!form.dz.dm;
  const ckd = !!form.dz.ckd || !!form.com.ckd_dz;
  const clinical = !!(form.com.ascvd || form.com.stroke || form.com.hf || form.com.af);
  if (clinical) return { level: "很高危", reason: "存在临床疾病（ASCVD/脑卒中/心衰/房颤）", rfCount, todCount };
  if (dm && (todCount > 0 || rfCount >= 3 || ckd)) return { level: "很高危", reason: "糖尿病合并靶器官损害或≥3个危险因素或慢性肾脏病", rfCount, todCount };
  if (ckd && (form.tod.pro || form.tod.renal)) return { level: "很高危", reason: "慢性肾脏病合并蛋白尿/肾功能损害", rfCount, todCount };
  if (form.bp === "grade3") return { level: "高危", reason: `3级高血压${rfCount > 0 || todCount > 0 ? "，合并危险因素/靶器官损害" : "（无其他危险因素）"}`, rfCount, todCount };
  if (form.bp === "grade2") {
    if (todCount > 0 || dm || rfCount >= 3) return { level: "高危", reason: "2级高血压，合并≥3个危险因素/靶器官损害/糖尿病", rfCount, todCount };
    return { level: "中危", reason: `2级高血压，危险因素${rfCount}个`, rfCount, todCount };
  }
  if (form.bp === "grade1") {
    if (todCount > 0 || dm) return { level: "高危", reason: `1级高血压，危险因素${rfCount}个，合并靶器官损害/糖尿病`, rfCount, todCount };
    return { level: "低危", reason: `1级高血压，危险因素${rfCount}个`, rfCount, todCount };
  }
  if (dm || ckd || todCount > 0) return { level: "中危", reason: "血压正常但合并糖尿病/慢性肾脏病/靶器官损害", rfCount, todCount };
  if (rfCount >= 3) return { level: "中危", reason: "血压正常但危险因素≥3个", rfCount, todCount };
  return { level: "低危", reason: form.bp === "highnormal" ? `正常高值血压，危险因素${rfCount}个` : `血压正常，危险因素${rfCount}个`, rfCount, todCount };
}

// 依据 临床工具整合版-v3.29 的勾选项与输出文案，逐条生成控制目标
function riskStratifyText(form, risk) {
  const { level, reason, rfCount } = risk;
  const lines = [];
  lines.push("========================================================");
  lines.push("    危险分层判定结果");
  lines.push(`◎ 危险分层：${level}`);
  lines.push(`判定依据：${reason}`);
  lines.push(`危险因素个数：${rfCount} 个`);
  lines.push("");
  lines.push("分层说明（依据《中国高血压防治指南》危险分层表）：");
  lines.push("  低危   = 血压分级低、危险因素少，近期心脑血管事件风险较低");
  lines.push("  中危   = 存在高血压伴部分危险因素，需积极干预");
  lines.push("  高危   = 合并糖尿病/危险因素较多，需强化治疗");
  lines.push("  很高危 = 已患ASCVD或伴靶器官损害，需全面严格控制");

  if (form.dz.htn) {
    const strict = level === "高危" || level === "很高危";
    lines.push("────────────────────────────────────────────────────────");
    lines.push("【高血压】控制目标");
    lines.push(`  血压：${strict ? "<130/80 mmHg（如能耐受）" : "<140/90 mmHg（如能耐受可进一步降低）"}（当前分级：${RISK_BP_LABEL[form.bp] || "未填写"}）`);
    lines.push(`  备注：${strict ? "伴糖尿病/靶器官损害/肾病者目标更严格，首选ACEI/ARB类" : "若血压高于目标20/10 mmHg以上，可起始联合用药"}`);
    const age = Number(form.age) || 0;
    if (age >= 80) lines.push("  高龄（≥80岁）：可放宽至<150/90，避免过快降压");
    else if (age >= 65) lines.push("  老年（65-79岁）：可先降至<150/90，耐受后逐步降至<140/90");
    if (form.bp === "grade2" || form.bp === "grade3") lines.push("  起始治疗：血压≥160/100 mmHg建议起始联合用药（如ACEI/ARB+CCB）");
    if (level === "低危") lines.push("  药物治疗：先生活方式干预1-3个月，未达标再启动单药（CCB/ACEI/ARB/利尿剂任选其一）");
    else if (level === "中危") lines.push("  药物治疗：起始联合用药（ACEI/ARB+CCB 或 ACEI/ARB+利尿剂），优选单片复方制剂");
    else lines.push("  药物治疗：首选ACEI/ARB类（伴糖尿病/肾病/蛋白尿者优先）；未达标加CCB或利尿剂联合");
    if (form.com.hf) lines.push("  合并心衰：β受体阻滞剂+ACEI/ARB+醛固酮拮抗剂，限制钠水，心内科随访");
    if (form.com.af) lines.push("  合并房颤：控制心室率（β受体阻滞剂/非二氢吡啶类CCB），行CHA2DS2-VASc评分评估抗凝指征");
    lines.push("  复查：家庭自测血压每日1-2次；诊室血压每1-3个月；血脂/血糖/肾功能/尿常规/心电图每年至少1次");
  }

  if (form.dz.dm) {
    const age = Number(form.age) || 0;
    const hba1c = age >= 65
      ? "<8.0%（老年/并发症多/低血糖风险高者）"
      : (level === "高危" || level === "很高危" ? "<6.5%（严格目标，年轻/新诊断/无并发症，需评估低血糖风险）" : "<7.0%（一般目标）");
    lines.push("────────────────────────────────────────────────────────");
    lines.push("【糖尿病】控制目标");
    lines.push(`  糖化血红蛋白（HbA1c）：${hba1c}`);
    lines.push("  空腹血糖：4.4-7.0 mmol/L；餐后2小时血糖：<10.0 mmol/L");
    lines.push("  血压：<130/80 mmHg（合并高血压时）");
    lines.push(`  血脂：LDL-C ${RISK_LDL_DM[level]} mmol/L（按${level}分层）`);
    lines.push("  药物治疗：首选二甲双胍；合并ASCVD/心衰/慢性肾脏病者优先联合SGLT2i（如达格列净、恩格列净）或GLP-1RA（利拉鲁肽、司美格鲁肽）；");
    lines.push("            HbA1c持续不达标或出现明显高糖症状/酮症倾向时评估胰岛素治疗；注意低血糖风险（老年/肾功能不全者目标放宽）");
    lines.push("  复查：HbA1c每3-6个月；每年筛查眼底、尿白蛋白/肌酐比、足部、血脂、肾功能");
  }

  if (form.dz.lipid) {
    lines.push("────────────────────────────────────────────────────────");
    lines.push("【高脂血症】控制目标");
    lines.push(`  LDL-C：${RISK_LDL_LIPID[level]} mmol/L（按${level}分层）`);
    lines.push(`  非HDL-C：${RISK_NON_HDL[level]} mmol/L；甘油三酯：<1.7 mmol/L`);
    lines.push("  首选他汀类药物，按分层决定强度（低危必要时用，高危/很高危必须用）；");
    lines.push("  用药后4-8周复查血脂，评估疗效与安全性");
    if (level === "低危") lines.push("  用药医嘱：低危以生活方式干预为主，必要时中等强度他汀；TG≥5.6mmol/L伴胰腺炎风险者予贝特类降甘油三酯");
    else if (level === "中危") lines.push("  用药医嘱：中危首选中等强度他汀（如阿托伐他汀10-20mg 或 瑞舒伐他汀5-10mg），4-8周复查血脂评估");
    else {
      lines.push("  用药医嘱：高危/很高危推荐高强度他汀（阿托伐他汀20-40mg 或 瑞舒伐他汀10-20mg 睡前口服）；");
      lines.push("            LDL-C仍不达标加用依折麦布5-10mg，仍不达标可评估PCSK9抑制剂（依洛尤单抗/阿利西尤单抗）");
    }
  }

  if (form.dz.ckd) {
    lines.push("────────────────────────────────────────────────────────");
    lines.push("【慢性肾脏病】控制目标");
    lines.push(`  血压：${form.tod.pro ? "<130/80 mmHg" : "<140/90 mmHg"}（伴蛋白尿者更严格，首选ACEI/ARB）`);
    lines.push("  蛋白尿：尿白蛋白/肌酐比（UACR）<30 mg/g，尽量降至正常");
    lines.push("  血糖：HbA1c <7.0%（老年/低血糖风险高者可<8.0%）");
    lines.push("  复查：eGFR+肌酐+尿蛋白+电解质，CKD1-3期每6-12个月、4期每3-6个月；");
    lines.push("        eGFR<30或快速下降转肾脏专科；避免NSAIDs/氨基糖苷/造影剂等肾毒性药物");
    lines.push("  用药医嘱：伴蛋白尿者ACEI/ARB用至可耐受最大剂量；eGFR≥25且无禁忌推荐SGLT2i（如达格列净/恩格列净）延缓肾功能进展；");
    lines.push("            ACEI/ARB+利尿剂合用者监测血钾及肌酐，起始/加量后2-4周复查肾功能");
  }

  lines.push("────────────────────────────────────────────────────────");
  lines.push("【生活方式总则】");
  lines.push("  限盐<5g/天、戒烟限酒、控制体重（BMI 18.5-23.9，腰围男<90/女<85cm）、");
  lines.push("  每周≥150分钟中等强度运动、规律作息、保持情绪稳定、定期监测血压血糖血脂");
  lines.push("【治疗措施与用药医嘱】");
  if (level === "低危") {
    lines.push("  ① 用药原则：先强化生活方式1-3个月，血压仍不达标再启动降压单药；");
    lines.push("     血脂以生活方式为主，必要时中等强度他汀");
  } else if (level === "中危") {
    lines.push("  ① 用药原则：启动单药治疗（降压/降脂/降糖按各自目标），1-3个月未达标者联合用药；");
    lines.push("     他汀用中等强度，血压单药优选长效制剂每日1次");
  } else {
    lines.push("  ① 用药原则：尽早启动并强化治疗——联合降压（ACEI/ARB+CCB或利尿剂）、高强度他汀、");
    lines.push("     降糖者优先选择有心肾获益的SGLT2i/GLP-1RA；需长期规律服药，不可自行停药");
  }
  lines.push("  ② 抗栓抗凝：");
  lines.push("     · 心房颤动：行CHA2DS2-VASc评分，≥2分（男）/≥3分（女）推荐口服抗凝（NOAC优先如利伐沙班/达比加群），据HAS-BLED评估出血风险");
  lines.push("     · 确诊ASCVD/脑卒中/外周动脉病：推荐阿司匹林75-100mg/d（或氯吡格雷75mg/d）长期抗血小板，注意出血监测");
  lines.push("     · 心力衰竭：β受体阻滞剂+ACEI/ARB（或ARNI）+醛固酮拮抗剂+SGLT2i四联治疗，心内科随访调整");
  lines.push("  ③ 肾脏保护：伴蛋白尿者ACEI/ARB用至最大耐受剂量，联合SGLT2i延缓肾功能下降；");
  lines.push("     避免NSAIDs、氨基糖苷类、造影剂等肾毒性药物；eGFR<30转肾脏专科");
  lines.push("  ④ 降糖医嘱：二甲双胍为基础，合并ASCVD/CKD/心衰者联合SGLT2i或GLP-1RA；");
  lines.push("     老年及低血糖高风险者放宽目标（HbA1c<8%），随身备糖防低血糖，规律监测血糖");
  lines.push("  ⑤ 高同型半胱氨酸：Hcy≥15μmol/L可补充叶酸0.8mg/d，复查Hcy");
  lines.push("  ⑥ 转诊指征：血压持续≥180/110、新发胸痛/胸闷、言语不清或肢体无力、视物模糊、尿量骤减、");
  lines.push("     血糖持续>16.7mmol/L伴恶心呕吐或意识改变等，及时就医或转专科");
  lines.push("  ⑦ 随访节点：血压每周自测；血脂用药后4-8周复查；HbA1c每3-6个月；肾功能/尿蛋白每6-12个月；");
  lines.push("     每年行心电图、眼底及颈动脉超声筛查");
  lines.push("⚠ 以上目标依据中国高血压/血脂/糖尿病/CKD防治指南自动生成，");
  lines.push("  供临床参考，具体个体化目标请结合患者年龄、并发症与耐受性由医师确定。");
  return lines.join("\n");
}

function riskCheckboxGroup(legend, list, group, tone) {
  return `<fieldset class="risk-group ${tone}"><legend>${esc(legend)}</legend><div class="risk-options">${list.map(([key, label]) =>
    `<label class="risk-option"><input type="checkbox" data-risk-group="${group}" data-risk-key="${key}" ${RISK_FORM[group][key] ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div></fieldset>`;
}

function renderRiskStratification() {
  const risk = riskLevelOf(RISK_FORM);
  RISK_LEVEL_CACHE = risk.level;
  const output = RISK_RESULT
    ? `<pre class="risk-output" id="risk-output">${esc(RISK_RESULT)}</pre>`
    : `<div class="detail-placeholder" id="risk-output">👆 请在上方勾选病人的基础疾病、合并症与高危因素，点击【生成控制目标】\n将自动判定危险分层，并给出各疾病需要控制的范围与目标，以及复查随访建议。\n默认已勾选高血压，可直接点击【生成控制目标】查看示例。</div>`;
  document.querySelector("#content").innerHTML = `${pageHead("速查工具", "穴位、中药、方剂、疫苗、皮疾速查", "")}
    ${toolTabsMarkup()}
    <div class="panel risk-panel">
      <div class="risk-header"><span>🏥 慢病分层管理</span><small>勾选病情 → 自动危险分层 → 生成各疾病控制目标（依据中国防治指南）</small></div>
      <div class="risk-form">
        ${riskCheckboxGroup("① 需管理疾病（勾选后生成对应目标）", RISK_DISEASES, "dz", "warm")}
        <fieldset class="risk-group"><legend>② 血压水平（分级）</legend><div class="risk-options">${RISK_BP_LEVELS.map(([key, label]) =>
          `<label class="risk-option"><input type="radio" name="risk-bp" value="${key}" ${RISK_FORM.bp === key ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div></fieldset>
        <fieldset class="risk-group"><legend>③ 年龄</legend><div class="risk-options risk-age"><label class="risk-option"><span>年龄：</span><input class="field-input" id="risk-age" type="number" min="0" max="120" value="${Number(RISK_FORM.age) || 0}"><span>岁</span></label></div><div class="risk-hint">（年龄作为危险因素请在⑤勾选；此处用于老年降压目标）</div></fieldset>
        ${riskCheckboxGroup("④ 合并症/临床疾病", RISK_COMORBID, "com", "")}
        ${riskCheckboxGroup("⑤ 危险因素", RISK_FACTORS, "rf", "warn")}
        ${riskCheckboxGroup("⑥ 靶器官损害", RISK_TOD, "tod", "")}
      </div>
      <div class="risk-actions"><button class="primary-btn" data-action="risk-run">📋 生成控制目标</button><button class="outline-btn" data-action="risk-reset">↺ 重置</button><span class="risk-caption">依据：中国高血压防治指南 / 血脂管理指南 / 糖尿病防治指南 / CKD防治指南</span></div>
      <div class="risk-result-head"><span>📋 控制目标与复查建议</span><span class="detail-pill" style="background:${RISK_LEVEL_COLOR[risk.level]}1a;color:${RISK_LEVEL_COLOR[risk.level]}">当前判定：${risk.level}</span><button class="outline-btn" data-action="risk-copy">复制当前</button></div>
      <div class="risk-result">${output}</div>
      <div class="risk-hint">慢病分层管理：勾选基础疾病/合并症/高危因素，按危险分层生成各疾病控制目标</div>
    </div>`;

  bindToolTabs();
  document.querySelectorAll("[data-risk-group]").forEach((input) => input.addEventListener("change", () => {
    RISK_FORM[input.dataset.riskGroup][input.dataset.riskKey] = input.checked;
    riskSyncHeader();
  }));
  document.querySelectorAll("input[name='risk-bp']").forEach((input) => input.addEventListener("change", () => {
    RISK_FORM.bp = input.value;
    riskSyncHeader();
  }));
  document.querySelector("#risk-age")?.addEventListener("input", (event) => { RISK_FORM.age = Number(event.target.value) || 0; });
  document.querySelector("[data-action='risk-run']")?.addEventListener("click", () => {
    RISK_RESULT = riskStratifyText(RISK_FORM, riskLevelOf(RISK_FORM));
    const box = document.querySelector("#risk-output");
    if (box) {
      box.outerHTML = `<pre class="risk-output" id="risk-output">${esc(RISK_RESULT)}</pre>`;
      document.querySelector("#risk-output")?.scrollIntoView({ block: "nearest" });
    }
  });
  document.querySelector("[data-action='risk-reset']")?.addEventListener("click", () => {
    RISK_FORM.dz = { htn: true };
    RISK_FORM.bp = "grade1";
    RISK_FORM.age = 60;
    RISK_FORM.com = {};
    RISK_FORM.rf = {};
    RISK_FORM.tod = {};
    RISK_RESULT = "";
    renderModule();
    showToast("已重置，请重新勾选后点击【生成控制目标】");
  });
  document.querySelector("[data-action='risk-copy']")?.addEventListener("click", () => {
    if (!RISK_RESULT) { showToast("请先生成控制目标，再点击复制"); return; }
    copyText(RISK_RESULT, "控制目标已复制");
  });
}

function riskSyncHeader() {
  const pill = document.querySelector(".risk-result-head .detail-pill");
  if (!pill) return;
  const level = riskLevelOf(RISK_FORM).level;
  RISK_LEVEL_CACHE = level;
  pill.textContent = `当前判定：${level}`;
  pill.style.background = `${RISK_LEVEL_COLOR[level]}1a`;
  pill.style.color = RISK_LEVEL_COLOR[level];
}

// ── 速查工具各板块 ────────────────────────────────────────────────────────
const TOOL_TABS = [
  ["points", "穴位"], ["herbs", "中药"], ["formulas", "方剂"], ["vaccines", "疫苗"], ["skin", "皮疾"],
  ["critical", "检验危急值"], ["skin_test", "药物皮试"], ["infusion", "输液配伍"],
  ["first_aid", "急救流程"], ["pump_drugs", "微量泵药物"], ["risk_stratification", "慢病分层管理"],
];

function toolTabsMarkup() {
  const tools = toolData();
  return `<div class="tool-tabs">${TOOL_TABS.map(([id, label]) => {
    const count = id === "risk_stratification" ? "" : ` <small>${tools[id]?.length || 0}</small>`;
    return `<button class="tab ${state.currentTool === id ? "active" : ""}" data-tool-tab="${id}">${label}${count}</button>`;
  }).join("")}</div>`;
}

function bindToolTabs() {
  document.querySelectorAll("[data-tool-tab]").forEach((button) => button.addEventListener("click", () => {
    state.currentTool = button.dataset.toolTab;
    state.selected.tool = 0;
    state.query.tool = "";
    renderModule();
  }));
}


// ── 速查工具 · 本机编辑 ─────────────────────────────────
const TOOL_EDIT_STORAGE = "speed-diagnosis-tool-edits";
let toolEdits = readStorage(TOOL_EDIT_STORAGE, {});
if (!toolEdits || typeof toolEdits !== "object" || Array.isArray(toolEdits)) toolEdits = {};
function persistToolEdits() {
  try { localStorage.setItem(TOOL_EDIT_STORAGE, JSON.stringify(toolEdits)); } catch (e) { /* 本地存储不可用时仅当前会话生效 */ }
}
function toolEditKey(item) { return String(state.currentTool || "") + "|" + String(item && item.name || "").trim(); }
function mergeTool(item) {
  const patch = item ? toolEdits[toolEditKey(item)] : null;
  return patch ? Object.assign({}, item, patch) : item;
}
function toolEditFormHtml(item) {
  const merged = mergeTool(item);
  const labels = { meridian: "经络", locate: "定位", ind: "主治", op: "操作方法", taste: "性味", effect: "功效", cat: "分类", compose: "组成", vaccine: "疫苗", age: "接种年龄", note: "备注", location: "定位", indications: "主治", method: "操作方法", nature: "性味归经", efficacy: "功效", dosage: "用量", value: "数值", clinical: "临床意义", meaning: "含义" };
  if (state.currentTool === "critical") labels.value = "危急值范围";
  const keys = Object.keys(merged).filter((k) => k !== "name" && merged[k] !== undefined && merged[k] !== null && merged[k] !== "");
  const rows = keys.map((k) => {
    const text = Array.isArray(merged[k]) ? merged[k].join("\n") : String(merged[k]);
    return '<label class="edit-field"><span class="edit-label">' + esc(labels[k] || k) + '</span><textarea class="edit-input" data-tool-edit-key="' + esc(k) + '" rows="' + Math.min(12, Math.max(3, text.split("\n").length + 1)) + '">' + esc(text) + '</textarea></label>';
  }).join("");
  return '<h2 class="detail-title">✎ 编辑内容</h2>' +
    '<div class="detail-meta"><span class="detail-pill">修改只保存在本机</span><span class="detail-pill">每行一条，换行即分行</span></div>' +
    '<div class="detail-meta"><button class="primary-btn" data-action="tool-save">保存</button><button class="outline-btn" data-action="tool-cancel">取消</button></div>' +
    '<label class="edit-field"><span class="edit-label">名称</span><input class="edit-input" data-tool-edit-name="1" value="' + esc(merged.name || "") + '"></label>' +
    '<div class="order-edit-form">' + rows + '</div>';
}
function saveToolEdit() {
  const items = toolData()[state.currentTool] || [];
  const item = items[Number(state.selected.tool)];
  const pane = document.querySelector("#content .tool-detail");
  if (!item || !pane) return;
  const key = toolEditKey(item);
  const patch = {};
  const nameInput = pane.querySelector("[data-tool-edit-name]");
  if (nameInput && nameInput.value.trim() && nameInput.value.trim() !== String(item.name || "")) patch.name = nameInput.value.trim();
  pane.querySelectorAll("[data-tool-edit-key]").forEach((field) => {
    const k = field.dataset.toolEditKey;
    const val = field.value.replace(/\s+$/, "");
    if (val !== String(item[k] == null ? "" : item[k])) patch[k] = val;
  });
  const next = Object.assign({}, toolEdits[key] || {}, patch);
  if (Object.keys(next).length) toolEdits[key] = next; else delete toolEdits[key];
  persistToolEdits();
  state.toolEditing = false;
  showToast("已保存到本机");
  renderModule();
}
function renderToolLibrary() {
  if (state.currentTool === "risk_stratification") return renderRiskStratification();
  if (!TOOL_TABS.some(([id]) => id === state.currentTool)) state.currentTool = "points";
  const tools = toolData();
  const items = tools[state.currentTool] || [];
  warmSearchCache(items, `tool:${state.currentTool}:${items.length}`);
  const query = queryFor("tool");
  const filtered = searchable(items, query, ["name", "category", "indications", "efficacy", "clinical"]);
  let index = Number.isInteger(state.selected.tool) ? state.selected.tool : 0;
  if (!items[index]) index = 0;
  if (query && filtered.length && !filtered.includes(items[index])) index = items.indexOf(filtered[0]);
  const item = items[index];
  const page = pageSearchResults("tool", filtered);
  const rowsHtml = page.items.map((entry) => { const originalIndex = items.indexOf(entry); return `<button class="list-row ${originalIndex === index ? "active" : ""}" data-tool-index="${originalIndex}"><div class="row-title">${esc(entry.name)}</div><div class="row-meta">${esc(entry.category || entry.meridian || entry.cat || entry.age || entry.efficacy || "工具条目")}</div></button>`; }).join("") + page.moreHtml || '<div class="empty-list">没有匹配条目</div>';
  const detailHtml = item ? renderToolDetail(item, state.currentTool === "skin" ? index : null) : '<div class="detail-placeholder">选择工具条目查看详情</div>';
  const bindToolRows = (root = document) => {
    root.querySelectorAll("[data-tool-index]").forEach((button) => button.addEventListener("click", () => {
      const index = Number(button.dataset.toolIndex);
      state.toolEditing = false;
      state.selected.tool = index;
      document.querySelectorAll("[data-tool-index]").forEach((item) => item.classList.toggle("active", item === button));
      const selected = items[index];
      const pane = document.querySelector("#content .tool-detail");
      if (pane) pane.innerHTML = selected ? renderToolDetail(selected, state.currentTool === "skin" ? index : null) : '<div class="detail-placeholder">选择工具条目查看详情</div>';
        if (window.innerWidth < 860) { const cc = document.querySelector("#content"); if (cc) cc.dataset.ordersMobile = "detail"; window.scrollTo(0, 0); }
    }));
  };
  const shellSig = `tool|${state.currentTool}`;
  const shell = document.querySelector("#content [data-shell-sig]");
  if (shell && shell.dataset.shellSig === shellSig && document.querySelector("#tool-search")) {
    // 输入过程中不重建搜索框与标签页
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml, detailHtml, countText: `${filtered.length} 条结果` });
    toolTableMarkup(state.currentTool, items);
    bindToolRows(shell);
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("速查工具", "穴位、中药、方剂、疫苗、皮疾速查", '<button class="outline-btn" data-action="tool-edit">✎ 编辑</button>')}
    ${toolTabsMarkup()}
    <div class="panel tool-layout" data-shell-sig="${shellSig}"><div class="tool-list"><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="tool-search" value="${esc(query)}" placeholder="搜索工具条目"></label><div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 条结果</span></div></div><div class="tool-items">${rowsHtml}</div></div><div class="tool-detail">${detailHtml}</div></div>`;
  bindToolTabs();
  document.querySelector("#tool-search")?.addEventListener("input", (event) => rerenderSearch("tool", event));
  document.querySelector("#tool-search")?.addEventListener("keydown", (event) => submitLocalSearch("tool", event));
  bindToolRows();
  document.querySelector("[data-action='tool-edit']")?.addEventListener("click", () => { state.toolEditing = !state.toolEditing; renderModule(); });
  document.querySelector("[data-action='copy-detail']")?.addEventListener("click", () => { const current = items[state.selected.tool] || item; if (current) copyText(detailPlainText(current), "当前内容已复制"); });
  toolTableMarkup(state.currentTool, items);
  restoreSearchFocus("tool");
}

function renderToolDetail(item, imageIndex = null) {
  item = mergeTool(item);
  if (state.toolEditing) return toolEditFormHtml(item);
  const fields = Object.entries(item).filter(([key, value]) => value && !["name", "category"].includes(key));
  const image = Number.isInteger(imageIndex) ? `<img class="skin-preview" loading="lazy" src="assets/skin_images/${String(imageIndex + 1).padStart(2, "0")}.jpg" alt="${esc(item.name)} 临床图像">` : "";
  const labels = { meridian: "经络", locate: "定位", ind: "主治", op: "操作方法", taste: "性味", effect: "功效", cat: "分类", compose: "组成", vaccine: "疫苗", age: "接种年龄", note: "备注", location: "定位", indications: "主治", method: "操作方法", nature: "性味归经", efficacy: "功效", dosage: "用量", contraindications: "禁忌", composition: "组成", usage: "用法", notes: "备注", clinical: "临床表现", exam: "检查", treatment_oral: "口服治疗", treatment_topical: "外用治疗", nursing: "护理", lesion: "皮损", symptom: "症状", diagnosis: "诊断", treatment: "治疗", cause: "病因", population: "人群", image: "图像资源", image_credit: "图像署名", image_source: "图像来源", abbr: "缩写", full: "英文全称", cn: "中文名称", code: "编码", en: "英文名称", value: "参考值", meaning: "临床意义", action: "处置建议", level: "分级", reason: "依据/原因", cross: "交叉过敏", handle: "处理要点", prepare: "皮试液配制", observe: "观察与判定", comb: "配伍组合", identify: "识别要点", steps: "处置步骤", notice: "注意事项", dep: "药效特点", spectrum: "抗菌谱", right: "处方权限", cat: "分类", risk: "主要风险", point: "防范要点", substrate: "相关底物", gene: "相关基因", drug: "相关药物", device: "设备", config: "配置方式", adult_dose: "成人剂量", ped_dose: "儿童剂量", adult_rate: "成人泵速", ped_rate: "儿童泵速", incompatibility: "配伍注意" };
  if (state.currentTool === "critical") labels.value = "危急值范围";
  return `<h2 class="detail-title">${esc(item.name)}</h2><div class="detail-meta"><span class="detail-pill">${esc(item.category || "工具条目")}</span></div>${image}${fields.map(([key, value]) => `<div class="detail-section"><h3>${esc(labels[key] || key)}</h3><div class="detail-text">${detailValue(value)}</div></div>`).join("")}<div class="detail-actions"><button class="outline-btn" data-action="copy-detail">复制当前</button></div>`;
}

function templateContentSections(content) {
  const text = String(content ?? "");
  const matches = [...text.matchAll(/(?:^|\n)【([^】]+)】\s*/g)];
  if (!matches.length) return [["模板内容", text]];
  const sections = [];
  // 首个【】之前的正文（如出院记录主体）必须保留
  const head = text.slice(0, matches[0].index).trim();
  if (head) {
    const lines = head.split("\n");
    const firstLine = (lines[0] || "").trim();
    const rest = lines.slice(1).join("\n").trim();
    if (firstLine && firstLine.length <= 14 && rest) sections.push([firstLine, rest]);
    else sections.push(["模板内容", head]);
  }
  matches.forEach((match, index) => {
    const start = match.index + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index : text.length;
    const value = text.slice(start, end).trim();
    if (value) sections.push([match[1], value]);
  });
  return sections;
}

// ── 住院病历 · 病例 + 模板类型双层选择（内容 = 临床工具整合版 v3.30）──────
const INPATIENT_EDIT_STORAGE = "speed-diagnosis-inpatient-edits";
let inpatientEdits = readStorage(INPATIENT_EDIT_STORAGE, {});
if (!inpatientEdits || typeof inpatientEdits !== "object" || Array.isArray(inpatientEdits)) inpatientEdits = {};
function persistInpatientEdits() {
  try { localStorage.setItem(INPATIENT_EDIT_STORAGE, JSON.stringify(inpatientEdits)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
}
function inpatientTemplateList(item) {
  const templates = item?.templates || {};
  const types = (item?.template_types || []).filter((type) => templates[type]);
  return types.length ? types : Object.keys(templates);
}
function inpatientEditKey(item, type) {
  return `${item?.disease || ""}::${item?.case_name || ""}::${type || ""}`;
}
function inpatientCaseLabel(item, index) {
  return item?.case_name || String(item?.name || "").split(" · ").slice(1).join(" · ") || `病例${index + 1}`;
}
function inpatientCurrent() {
  const groups = state.inpatientGroups || [];
  const group = groups[Number(state.selected.inpatientGroup)] || null;
  const item = group?.cases[Number(state.selected.inpatientCase) || 0] || null;
  return { group, item };
}
function inpatientOfficeOptions(groups) {
  return officeOptionList(officeCounts(groups, (group) => group.category));
}
function inpatientDetailHtml(item, type) {
  const text = item?.templates?.[type] || "";
  const key = inpatientEditKey(item, type);
  const edited = inpatientEdits[key];
  if (state.inpatientEditing) {
    return `<div class="doc-editor-actions"><button class="primary-btn" data-action="save-inpatient">保存</button><button class="quiet-btn" data-action="cancel-inpatient">取消</button>${edited !== undefined ? '<button class="quiet-btn" data-action="reset-inpatient">还原原文</button>' : ""}<span class="tiny-note">本机保存，仅当前设备可见</span></div><textarea class="doc-editor" id="inpatient-editor" spellcheck="false">${esc(edited !== undefined ? edited : text)}</textarea>`;
  }
  const meta = `<div class="detail-meta"><span class="detail-pill">${esc(type || "病历内容")}</span>${item?.case_name ? `<span class="detail-pill">${esc(item.case_name)}</span>` : ""}${item?.office ? `<span class="detail-pill">${esc(item.office)}</span>` : ""}${edited !== undefined ? '<span class="detail-pill">已编辑</span>' : ""}</div>`;
  const sections = [...templateContentSections(edited !== undefined ? edited : text), ["说明", item?.notes]];
  return `<h2 class="detail-title">${esc(item?.disease || "住院病历")}</h2>${meta}${sections.map(([label, value]) => value !== undefined && value !== null && value !== "" ? `<div class="detail-section"><h3>${esc(label)}</h3><div class="detail-text${edited !== undefined ? " doc-edited-text" : ""}">${detailValue(value)}</div></div>` : "").join("")}`;
}
function inpatientPaneContent(group, caseIndex = 0) {
  if (!group) return '<div class="detail-placeholder">选择左侧疾病查看详情</div>';
  const safeCaseIndex = Math.min(Math.max(Number(caseIndex) || 0, 0), Math.max(0, group.cases.length - 1));
  const selectedItem = group.cases[safeCaseIndex];
  if (!selectedItem) return '<div class="detail-placeholder">选择左侧疾病查看详情</div>';
  const types = inpatientTemplateList(selectedItem);
  let type = state.selected.inpatientTemplate;
  if (!type || !types.includes(type)) type = types[0] || "";
  state.selected.inpatientTemplate = type;
  const caseSelector = group.cases.length > 1
    ? `<label class="inpatient-case-picker"><span>病例选择：</span><select class="field-select" id="inpatient-case-select" aria-label="选择病例">${group.cases.map((item, index) => `<option value="${index}" ${index === safeCaseIndex ? "selected" : ""}>${esc(inpatientCaseLabel(item, index))}</option>`).join("")}</select><span class="detail-pill">共 ${group.cases.length} 例</span></label>`
    : "";
  const typePicker = types.length
    ? `<label class="inpatient-template-picker"><span>模板类型：</span><select class="field-select" id="inpatient-template-type" aria-label="模板类型">${types.map((name) => `<option value="${esc(name)}" ${name === type ? "selected" : ""}>${esc(name)}</option>`).join("")}</select><span class="detail-pill">共 ${types.length} 类</span></label>`
    : "";
  const pickers = (caseSelector || typePicker) ? `<div class="inpatient-picker-row">${caseSelector}${typePicker}</div>` : "";
  return `${pickers}${inpatientDetailHtml(selectedItem, type)}`;
}

function bindInpatientCasePicker(group) {
  document.querySelector("#inpatient-case-select")?.addEventListener("change", (event) => {
    state.selected.inpatientCase = Number(event.target.value);
    state.selected.inpatientTemplate = "";
    state.inpatientEditing = false;
    const pane = document.querySelector("#content .detail-pane");
    if (pane) pane.innerHTML = inpatientPaneContent(group, state.selected.inpatientCase);
    bindInpatientPane(group);
  });
  document.querySelector("#inpatient-template-type")?.addEventListener("change", (event) => {
    state.selected.inpatientTemplate = event.target.value;
    state.inpatientEditing = false;
    const pane = document.querySelector("#content .detail-pane");
    if (pane) pane.innerHTML = inpatientPaneContent(group, state.selected.inpatientCase);
    bindInpatientPane(group);
  });
}

function bindInpatientEditors(root) {
  root.querySelector("[data-action='save-inpatient']")?.addEventListener("click", () => {
    const { item } = inpatientCurrent();
    if (!item) return;
    const type = state.selected.inpatientTemplate || inpatientTemplateList(item)[0] || "";
    inpatientEdits[inpatientEditKey(item, type)] = root.querySelector("#inpatient-editor")?.value ?? "";
    persistInpatientEdits();
    state.inpatientEditing = false;
    showToast("住院病历已保存到本机");
    refreshInpatientPane();
  });
  root.querySelector("[data-action='cancel-inpatient']")?.addEventListener("click", () => { state.inpatientEditing = false; refreshInpatientPane(); });
  root.querySelector("[data-action='reset-inpatient']")?.addEventListener("click", () => {
    const { item } = inpatientCurrent();
    if (item) { const type = state.selected.inpatientTemplate || inpatientTemplateList(item)[0] || ""; delete inpatientEdits[inpatientEditKey(item, type)]; persistInpatientEdits(); }
    state.inpatientEditing = false;
    showToast("已还原为原文");
    refreshInpatientPane();
  });
}

function bindInpatientPane(group) {
  bindInpatientCasePicker(group);
  bindInpatientEditors(document);
}

function refreshInpatientPane() {
  const pane = document.querySelector("#content .detail-pane");
  const { group } = inpatientCurrent();
  if (pane && group) {
    pane.innerHTML = inpatientPaneContent(group, state.selected.inpatientCase);
    bindInpatientPane(group);
  }
}

function bindInpatientHeadActions() {
  document.querySelector("[data-action='copy-inpatient']")?.addEventListener("click", () => {
    const { item } = inpatientCurrent();
    if (!item) return;
    const type = state.selected.inpatientTemplate || inpatientTemplateList(item)[0] || "";
    const edited = inpatientEdits[inpatientEditKey(item, type)];
    copyText(String(edited !== undefined ? edited : (item.templates?.[type] || "")), "当前病历已复制");
  });
  document.querySelector("[data-action='edit-inpatient']")?.addEventListener("click", () => {
    state.inpatientEditing = !state.inpatientEditing;
    refreshInpatientPane();
    showToast(state.inpatientEditing ? "编辑中，修改后点保存" : "已退出编辑");
  });
}

function templateItems(kind) {
  if (kind === "orders" && DATA.content_orders?.records?.length) return DATA.content_orders.records;
  if (kind === "outpatient" && DATA.content_outpatient?.items?.length) return DATA.content_outpatient.items;
  if (kind === "inpatient" && DATA.content_inpatient?.items?.length) return DATA.content_inpatient.items;
  if (kind === "docs" && DATA.content_documents?.documents?.length) return DATA.content_documents.documents;
  const tcm = DATA.tcm || {};
  const publicItems = publicHealthItems();
  const common = [
    { name: "门诊首诊病历", category: "通用门诊", content: "主诉：\n现病史：\n既往史：\n个人史/家族史：\n体格检查：\n辅助检查：\n初步诊断：\n处理意见与健康指导：\n医师签名：____ 日期：____" },
    { name: "门诊复诊病历", category: "通用门诊", content: "上次诊疗后症状变化：\n用药及依从性：\n重要检查结果：\n查体：\n评估：\n调整诊疗计划：\n复诊时间：____" },
  ];
  if (kind === "outpatient") return [...common, ...(tcm.TCM_OUTPATIENT_TEMPLATES || []).map((item) => ({ ...item, category: item.category || "中医门诊" }))];
  if (kind === "inpatient") return [...(tcm.TCM_INPATIENT_TEMPLATES || []), ...(tcm.REHAB_INPATIENT_TEMPLATES || []), { name: "入院记录", category: "住院通用", content: "一般资料：\n主诉：\n现病史：\n既往史：\n查体：\n辅助检查：\n初步诊断：\n诊疗计划：" }, { name: "出院记录", category: "住院通用", content: "入院日期：____ 出院日期：____\n入院诊断：\n出院诊断：\n住院经过：\n出院情况：\n出院医嘱：\n医师签名：____" }];
  if (kind === "docs") return [...publicItems.slice(0, 20), ...common];
  return [
    { name: "上呼吸道感染常用医嘱", category: "呼吸内科", content: "一般治疗：休息、补液、监测体温。\n对症处理：根据症状选择解热、止咳或鼻部护理。\n辅助检查：必要时血常规、CRP/PCT、胸片。\n复诊指征：高热不退、气促、胸痛或症状持续加重。" },
    { name: "高血压初诊评估", category: "心血管内科", content: "连续规范测量血压，评估心脑肾靶器官及危险因素。\n建议项目：血常规、尿常规、肾功能、电解质、血脂、血糖、心电图。\n生活方式：限盐、控制体重、规律运动、戒烟限酒。" },
    { name: "腹痛急诊评估", category: "急诊医学科", content: "优先评估生命体征、腹膜刺激征和休克表现。\n按病情完善血常规、CRP、肝肾功能、电解质、淀粉酶、尿检及腹部超声/CT。\n出现持续剧痛、呕血便血、腹膜征或血流动力学不稳时及时升级救治。" },
  ];
}

async function renderTemplateModule(title, subtitle, kind) {
  if (kind === "orders") await loadContent("orders");
  else if (kind === "outpatient" || kind === "inpatient") await loadContent(kind);
  else if (kind === "docs") { await renderMedicalDocs(); return; }
  const items = templateItems(kind);
  if (kind === "inpatient") {
    renderInpatientModule(items);
    return;
  }
  if (kind === "outpatient") {
    await renderOutpatientModule();
    return;
  }
  const listMeta = kind === "orders" ? (item) => [...new Set([item.department, item.order_group, item.path].filter(Boolean))].join(" · ") : (item) => item.category || item.department || item.system || "模板条目";
  const detail = kind === "orders"
    ? (item) => detailFromObject(item, [["医嘱内容", item.content], ["疾病/方案", item.treatment], ["执行要点", item.notes]])
    : (item) => detailFromObject(item, [...templateContentSections(item.content), ["说明", item.notes]]);
  const listTitle = kind === "outpatient"
    ? (item) => String(item.name || "").replace(/[\s·・•\-–—]*门诊病历[^\u4e00-\u9fa5]*[0-9０-９]*\s*$/, "").trim() || String(item.name || "")
    : undefined;
  dataLayout({ key: kind, title, subtitle, items, searchPlaceholder: "搜索模板名称或分类", listMeta, detail, listTitle });
}

function renderInpatientModule(items) {
  const groups = [];
  const byDisease = new Map();
  items.forEach((item) => {
    const disease = item.disease || String(item.name || "未分类病历").split(" · 病例")[0];
    let group = byDisease.get(disease);
    if (!group) {
      group = { name: disease, disease, category: item.category, cases: [] };
      byDisease.set(disease, group);
      groups.push(group);
    }
    group.cases.push(item);
  });

  state.inpatientGroups = groups;
  const officeOptions = inpatientOfficeOptions(groups);
  let office = state.inpatientOffice || "all";
  if (office !== "all" && !officeOptions.some((option) => option.value === office)) { office = "all"; state.inpatientOffice = office; }
  const officeGroups = office === "all" ? groups : groups.filter((group) => group.category === office);
  const query = queryFor("inpatient");
  const filtered = searchable(officeGroups, query);
  let groupIndex = Number.isInteger(state.selected.inpatientGroup) ? state.selected.inpatientGroup : 0;
  if (groupIndex < 0 || groupIndex >= groups.length || (filtered.length && !filtered.includes(groups[groupIndex]))) {
    groupIndex = filtered.length ? groups.indexOf(filtered[0]) : -1;
  }
  const group = groupIndex >= 0 ? groups[groupIndex] : null;
  let caseIndex = Number.isInteger(state.selected.inpatientCase) ? state.selected.inpatientCase : 0;
  if (!group || caseIndex < 0 || caseIndex >= group.cases.length) caseIndex = 0;
  if (group) {
    state.selected.inpatientGroup = groups.indexOf(group);
    state.selected.inpatientCase = caseIndex;
  } else {
    state.selected.inpatientGroup = -1;
  }
  const page = pageSearchResults("inpatient", filtered);
  const rowsHtml = page.items.length ? page.items.map((item) => { const originalIndex = groups.indexOf(item); return `<button class="list-row ${originalIndex === groupIndex ? "active" : ""}" data-inpatient-group="${originalIndex}"><div class="row-title"><span>${esc(item.name)}</span></div><div class="row-meta">${esc(item.category || "住院病历")} · ${item.cases.length} 例</div></button>`; }).join("") + page.moreHtml : '<div class="empty-list">没有匹配疾病</div>';
  const detailHtml = inpatientPaneContent(group, caseIndex);
  const bindInpatientGroups = (root = document) => {
    root.querySelectorAll("[data-inpatient-group]").forEach((button) => button.addEventListener("click", () => {
      const index = Number(button.dataset.inpatientGroup);
      state.selected.inpatientGroup = index;
      state.selected.inpatientCase = 0;
      state.selected.inpatientTemplate = "";
      state.inpatientEditing = false;
      document.querySelectorAll("[data-inpatient-group]").forEach((item) => item.classList.toggle("active", item === button));
      const selected = groups[index];
      const pane = document.querySelector("#content .detail-pane");
      if (pane) pane.innerHTML = inpatientPaneContent(selected, 0);
      bindInpatientPane(selected);
    }));
  };
  const shellSig = "inpatient";
  const shell = document.querySelector("#content [data-shell-sig]");
  if (shell && shell.dataset.shellSig === shellSig && document.querySelector("#inpatient-search")) {
    // 输入过程中不重建搜索框，组词不被打断
    state.searchFocus = null;
    updateDataShell(shell, { rowsHtml, detailHtml, countText: `${filtered.length} 个疾病` });
    bindInpatientGroups(shell);
    bindInpatientPane(group);
    return;
  }
  document.querySelector("#content").innerHTML = `${pageHead("住院病历", "按疾病查看住院病历，右栏可切换病例与模板类型", '<button class="outline-btn" data-action="copy-inpatient">复制当前</button><button class="outline-btn" data-action="edit-inpatient">编辑</button>')}
    <div class="panel data-layout" data-shell-sig="${shellSig}">
      <div class="data-list"><div class="list-toolbar"><label class="list-search"><span>⌕</span><input class="field-input" id="inpatient-search" value="${esc(query)}" placeholder="搜索疾病名称或病例内容"></label><div class="order-filter-stack">${renderOrderSelect("科室分类", "inpatient-office", officeOptions, office)}</div><div class="filter-row"><span class="detail-pill" data-shell-count>${filtered.length} 个疾病</span><span class="detail-pill">共 ${items.length} 个病例</span></div></div><div class="list-scroll">${rowsHtml}</div></div>
      <div class="detail-pane">${detailHtml}</div>
    </div>`;
  document.querySelector("#inpatient-search")?.addEventListener("input", (event) => rerenderSearch("inpatient", event));
  document.querySelector("#inpatient-search")?.addEventListener("keydown", (event) => submitLocalSearch("inpatient", event));
  document.querySelector("#inpatient-office")?.addEventListener("change", (event) => { state.inpatientOffice = event.target.value; state.selected.inpatientGroup = -1; renderInpatientModule(items); });
  bindInpatientGroups();
  bindInpatientPane(group);
  bindInpatientHeadActions();
  restoreSearchFocus("inpatient");
}

// ── 门诊病历 · 右侧「内容来源」两来源（临床工具整合版 / 临智宝）────────────
// 左侧列表 = 两来源按疾病名并集（同名只出现一次）；科室筛选来自并集，保持固定口径
const OUTPATIENT_SOURCES = [
  { id: "default", label: "临床工具整合版" },
  { id: "lzb9613", label: "临智宝", contentKey: "outpatient_lzb9613", sourceName: "临智宝9.61.3" },
];
const OUTPATIENT_SOURCE_STORAGE = "speed-diagnosis-outpatient-source";
const OUTPATIENT_EDIT_STORAGE = "speed-diagnosis-outpatient-edits";
const outpatientSourceData = {}; // id -> { loaded, loading, list, map }
let outpatientEdits = readStorage(OUTPATIENT_EDIT_STORAGE, {});
if (!outpatientEdits || typeof outpatientEdits !== "object" || Array.isArray(outpatientEdits)) outpatientEdits = {};
function persistOutpatientEdits() {
  try { localStorage.setItem(OUTPATIENT_EDIT_STORAGE, JSON.stringify(outpatientEdits)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
}
// 规范科室顺序（与数据侧 office_map 一致），筛选栏按此排序
const MED_OFFICE_ORDER = ["呼吸内科", "消化内科", "心血管内科", "神经内科", "肾内科", "内分泌科", "血液科", "风湿免疫科", "感染科", "外科", "骨科", "泌尿外科", "神经外科", "胸外科", "妇产科", "儿科", "皮肤科", "眼科", "耳鼻喉科", "口腔科", "中医科", "精神心理科", "肿瘤科", "急诊科", "康复科", "其他"];
function officeOptionList(counts) {
  const known = MED_OFFICE_ORDER.filter((name) => counts.has(name));
  const extra = [...counts.keys()].filter((name) => !MED_OFFICE_ORDER.includes(name)).sort();
  return [...known, ...extra].map((name) => ({ value: name, label: `${name}（${counts.get(name)}）` }));
}
function officeCounts(records, pick) {
  const counts = new Map();
  records.forEach((record) => {
    const name = String(pick(record) || "").trim();
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  });
  return counts;
}
function outpatientSourceMeta(id = state.outpatientSource) {
  return OUTPATIENT_SOURCES.find((entry) => entry.id === id) || null;
}
function ensureOutpatientSource(id) {
  const meta = outpatientSourceMeta(id);
  if (!meta || !meta.contentKey) return Promise.resolve(null);
  const entry = (outpatientSourceData[id] = outpatientSourceData[id] || { loaded: false, loading: null, list: null, map: null });
  if (entry.loaded) return Promise.resolve(entry.map);
  if (!entry.loading) {
    entry.loading = loadContent(meta.contentKey).then((data) => {
      const list = data.items || data.records || [];
      entry.list = list;
      entry.map = new Map(list.map((item) => [outpatientKey(item), item]));
      entry.loaded = true;
      return entry.map;
    }).catch(() => { entry.loading = null; return null; });
  }
  return entry.loading;
}
function outpatientKey(item) {
  return orderNameKey(String(item?.disease || item?.name || "").replace(/[\s·・•\-–—]*(门诊病历|门诊|病历)[^\u4e00-\u9fa5]*[0-9０-９]*\s*$/, ""));
}
function outpatientIndex() {
  const map = new Map();
  (DATA.content_outpatient?.items || []).forEach((item) => {
    const key = outpatientKey(item);
    if (!key) return;
    let entry = map.get(key);
    if (!entry) { entry = { name: item.disease || item.name, disease: item.disease || item.name, office: "", category: "", sources: {} }; map.set(key, entry); }
    entry.sources.default = item;
    if (!entry.office) entry.office = item.office || "";
    if (!entry.category) entry.category = item.category || "";
  });
  OUTPATIENT_SOURCES.forEach((meta) => {
    if (!meta.contentKey) return;
    (outpatientSourceData[meta.id]?.list || []).forEach((item) => {
      const key = outpatientKey(item);
      if (!key) return;
      let entry = map.get(key);
      if (!entry) { entry = { name: item.disease || item.name, disease: item.disease || item.name, office: "", category: "", sources: {} }; map.set(key, entry); }
      entry.sources[meta.id] = item;
      if (!entry.office) entry.office = item.office || "";
      if (!entry.category) entry.category = item.category || "";
    });
  });
  return [...map.values()];
}
function activeOutpatientSourceId(entry) {
  const meta = outpatientSourceMeta();
  if (meta && entry?.sources?.[meta.id]) return meta.id;
  return (OUTPATIENT_SOURCES.find((item) => entry?.sources?.[item.id]) || OUTPATIENT_SOURCES[0]).id;
}
function activeOutpatientView(entry) {
  if (!entry) return null;
  return entry.sources?.[activeOutpatientSourceId(entry)] || null;
}
function outpatientEditKey(entry, srcId) {
  return `${srcId}::${entry?.disease || ""}`;
}
function outpatientCurrentEntry() {
  return state.outpatientRecords?.[Number(state.selected.outpatient)] || null;
}
function outpatientSourceNote(entry) {
  const meta = outpatientSourceMeta() || OUTPATIENT_SOURCES[0];
  const self = outpatientSourceData[meta.id];
  const total = state.outpatientRecords ? state.outpatientRecords.length : 0;
  const srcTotal = meta.contentKey ? (self?.list?.length || 0) : (DATA.content_outpatient?.items?.length || 0);
  if (!entry) return `共 ${total} 条`;
  if (entry.sources?.[meta.id]) return `${meta.sourceName || meta.label} · 共 ${srcTotal} 条`;
  const fallback = OUTPATIENT_SOURCES.find((item) => entry.sources?.[item.id]);
  return fallback ? `${meta.label} 无同名疾病，显示${fallback.label}内容` : `共 ${total} 条`;
}
function outpatientSourceBar(entry) {
  const options = OUTPATIENT_SOURCES.map((item) => `<option value="${item.id}"${state.outpatientSource === item.id ? " selected" : ""}>${esc(item.label)}</option>`).join("");
  return `<div class="order-source-bar symptom-source-bar"><label class="order-source-field"><span class="order-source-label">内容来源</span><select class="field-select" id="outpatient-source" aria-label="内容来源">${options}</select></label><span class="detail-pill order-source-note" data-source-note>${esc(outpatientSourceNote(entry))}</span></div>`;
}
function outpatientDetailText(entry) {
  if (!entry) return "";
  const srcId = activeOutpatientSourceId(entry);
  const edited = outpatientEdits[outpatientEditKey(entry, srcId)];
  if (edited !== undefined) return String(edited);
  return String(activeOutpatientView(entry)?.content || "");
}
function outpatientPaneHtml(entry) {
  if (!entry) return '<div class="detail-placeholder">选择左侧疾病查看详情</div>';
  const srcId = activeOutpatientSourceId(entry);
  const view = activeOutpatientView(entry) || {};
  const key = outpatientEditKey(entry, srcId);
  const edited = outpatientEdits[key];
  let body;
  if (state.outpatientEditing) {
    body = `<div class="symptom-pane-body src-${srcId}"><div class="doc-editor-actions"><button class="primary-btn" data-action="save-outpatient">保存</button><button class="quiet-btn" data-action="cancel-outpatient">取消</button>${edited !== undefined ? '<button class="quiet-btn" data-action="reset-outpatient">还原原文</button>' : ""}<span class="tiny-note">本机保存，仅当前设备可见</span></div><textarea class="doc-editor" id="outpatient-editor" spellcheck="false">${esc(edited !== undefined ? edited : (view.content || ""))}</textarea></div>`;
  } else if (edited !== undefined) {
    body = `<div class="symptom-pane-body src-${srcId}"><h2 class="detail-title">${esc(entry.disease)}</h2><div class="detail-meta"><span class="detail-pill">${esc(view.category || "门诊病历")}</span>${entry.office ? `<span class="detail-pill">${esc(entry.office)}</span>` : ""}<span class="detail-pill">已编辑</span></div><div class="detail-section"><h3>病历内容</h3><div class="detail-text doc-edited-text">${detailValue(edited)}</div></div></div>`;
  } else {
    body = `<div class="symptom-pane-body src-${srcId}">${detailFromObject(view, [...templateContentSections(view.content), ["说明", view.notes]])}</div>`;
  }
  return `${outpatientSourceBar(entry)}${body}`;
}
function bindOutpatientEditors(root) {
  root.querySelector("[data-action='save-outpatient']")?.addEventListener("click", () => {
    const entry = outpatientCurrentEntry();
    if (!entry) return;
    outpatientEdits[outpatientEditKey(entry, activeOutpatientSourceId(entry))] = root.querySelector("#outpatient-editor")?.value ?? "";
    persistOutpatientEdits();
    state.outpatientEditing = false;
    showToast("门诊病历已保存到本机");
    refreshOutpatientPane();
  });
  root.querySelector("[data-action='cancel-outpatient']")?.addEventListener("click", () => { state.outpatientEditing = false; refreshOutpatientPane(); });
  root.querySelector("[data-action='reset-outpatient']")?.addEventListener("click", () => {
    const entry = outpatientCurrentEntry();
    if (entry) { delete outpatientEdits[outpatientEditKey(entry, activeOutpatientSourceId(entry))]; persistOutpatientEdits(); }
    state.outpatientEditing = false;
    showToast("已还原为原文");
    refreshOutpatientPane();
  });
}
function renderOutpatientPane(pane, entry) {
  if (!pane || !entry) return;
  pane.innerHTML = outpatientPaneHtml(entry);
  const body = pane.querySelector(".symptom-pane-body");
  if (body) body.scrollTop = 0;
  bindOutpatientSourceSelect(pane);
  bindOutpatientEditors(pane);
}
function refreshOutpatientPane() {
  const pane = document.querySelector("#content .detail-pane");
  const entry = outpatientCurrentEntry();
  if (pane && entry) renderOutpatientPane(pane, entry);
}
function bindOutpatientSourceSelect(root = document) {
  const select = (root.querySelector ? root.querySelector("#outpatient-source") : null) || document.querySelector("#outpatient-source");
  if (!select || select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  select.addEventListener("change", async (event) => {
    const next = event.target.value;
    const meta = outpatientSourceMeta(next);
    if (!meta || next === state.outpatientSource) return;
    state.outpatientSource = next;
    state.outpatientEditing = false;
    try { localStorage.setItem(OUTPATIENT_SOURCE_STORAGE, JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    if (meta.contentKey && !outpatientSourceData[next]?.loaded) await ensureOutpatientSource(next);
    refreshOutpatientPane();
    showToast(`已切换到${meta.label}内容`);
  });
}
function outpatientHeadActions() {
  return '<button class="outline-btn" data-action="copy-outpatient">复制当前</button><button class="outline-btn" data-action="edit-outpatient">编辑</button>';
}
function bindOutpatientHeadActions() {
  document.querySelector("[data-action='copy-outpatient']")?.addEventListener("click", () => {
    const entry = outpatientCurrentEntry();
    if (!entry) return;
    copyText(outpatientDetailText(entry), "当前门诊病历已复制");
  });
  document.querySelector("[data-action='edit-outpatient']")?.addEventListener("click", () => {
    state.outpatientEditing = !state.outpatientEditing;
    refreshOutpatientPane();
    showToast(state.outpatientEditing ? "编辑中，修改后点保存" : "已退出编辑");
  });
}
async function renderOutpatientModule() {
  await loadContent("outpatient");
  await ensureOutpatientSource("lzb9613");
  if (state.currentModule !== "outpatient") return;
  const all = outpatientIndex();
  const options = officeOptionList(officeCounts(all, (entry) => entry.office));
  let office = state.outpatientOffice || "all";
  if (office !== "all" && !options.some((option) => option.value === office)) { office = "all"; state.outpatientOffice = office; }
  const items = office === "all" ? all : all.filter((entry) => entry.office === office);
  state.outpatientRecords = items;
  dataLayout({
    key: "outpatient",
    title: "门诊病历",
    subtitle: "内容取自 临床工具整合版 / 临智宝 · 右侧顶部切换来源，左侧可按科室筛选",
    items,
    searchPlaceholder: "搜索疾病名称或病历内容",
    listTitle: (entry) => entry.disease,
    listMeta: (entry) => [entry.office, entry.category || "门诊病历"].filter(Boolean).join(" · "),
    nav: renderOrderSelect("科室分类", "outpatient-office", options, office),
    bindNav: () => document.querySelector("#outpatient-office")?.addEventListener("change", (event) => { state.outpatientOffice = event.target.value; state.selected.outpatient = 0; renderOutpatientModule(); }),
    detail: (entry) => outpatientPaneHtml(entry),
    afterDetail: (pane) => { bindOutpatientSourceSelect(pane); bindOutpatientEditors(pane); },
    actions: outpatientHeadActions(),
    bindActions: bindOutpatientHeadActions,
  });
}

// ── 医疗文书 · 右侧「内容来源」三来源（临床工具整合版 / 医速查 / 临智宝）────
// 原默认库内容已整体剔除；左侧列表 = 三来源按名称并集（同名只出现一次），分类归并成一套规范「文书分类」
const DOC_SOURCES = [
  { id: "v330", label: "临床工具整合版", contentKey: "documents_v330", sourceName: "临床工具整合版 v3.30" },
  { id: "ysc", label: "医速查", contentKey: "documents_ysc", sourceName: "医速查1.0.12" },
  { id: "lzb9613", label: "临智宝", contentKey: "documents_lzb9613", sourceName: "临智宝9.61.3" },
];
const DOC_SOURCE_STORAGE = "speed-diagnosis-docs-source";
const DOC_EDIT_STORAGE = "speed-diagnosis-doc-edits";
const docSourceData = {}; // id -> { loaded, loading, list, map }
let docEdits = readStorage(DOC_EDIT_STORAGE, {});
if (!docEdits || typeof docEdits !== "object" || Array.isArray(docEdits)) docEdits = {};
function persistDocEdits() {
  try { localStorage.setItem(DOC_EDIT_STORAGE, JSON.stringify(docEdits)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
}

// 文书分类：三来源口径不一（记录类 / 病历书写 / 申请与记录单 …），归并成 11 个规范分类
const DOC_CATEGORY_ORDER = ["记录类", "同意书类", "知情告知书", "证明类", "通知类", "转诊会诊类", "医保物价类", "妇产科文书", "护理文书", "精神与法律文书", "其他常用"];
const DOC_CATEGORY_EXACT = {
  "操作知情同意书": "同意书类",
  "知情同意书": "同意书类",
  "知情同意": "同意书类",
  "病情告知书": "知情告知书",
  "申请与记录单": "记录类",
  "病历书写": "记录类",
  "证明文书": "证明类",
  "其他医疗文书": "其他常用",
  "其他文书": "其他常用",
  "医保物价文书": "医保物价类",
  "医保告知书": "医保物价类",
  "医保自费告知书": "医保物价类",
  "自费告知书": "医保物价类",
  "妇产科文书": "妇产科文书",
  "护理文书": "护理文书",
  "精神与法律文书": "精神与法律文书",
};
function docCategoryOf(raw) {
  const text = String(raw || "").trim();
  if (!text) return "其他常用";
  if (DOC_CATEGORY_ORDER.includes(text)) return text;
  if (DOC_CATEGORY_EXACT[text]) return DOC_CATEGORY_EXACT[text];
  if (/记录|病历|病程|查房|申请单/.test(text)) return "记录类";
  if (/同意|授权|委托|知情同意/.test(text)) return "同意书类";
  if (/告知|病情|谈话/.test(text)) return "知情告知书";
  if (/证明/.test(text)) return "证明类";
  if (/通知/.test(text)) return "通知类";
  if (/转诊|转院|会诊|转科/.test(text)) return "转诊会诊类";
  if (/医保|自费|物价|收费/.test(text)) return "医保物价类";
  if (/护理/.test(text)) return "护理文书";
  if (/妇产|产科|妇科/.test(text)) return "妇产科文书";
  if (/精神|法律|鉴定/.test(text)) return "精神与法律文书";
  return "其他常用";
}

function docSourceMeta(id = state.docsSource) {
  return DOC_SOURCES.find((entry) => entry.id === id) || null;
}
function ensureDocSource(id) {
  const meta = docSourceMeta(id);
  if (!meta || !meta.contentKey) return Promise.resolve(null);
  const entry = (docSourceData[id] = docSourceData[id] || { loaded: false, loading: null, list: null, map: null });
  if (entry.loaded) return Promise.resolve(entry.map);
  if (!entry.loading) {
    entry.loading = loadContent(meta.contentKey).then((data) => {
      const list = data.items || data.records || data.documents || [];
      entry.list = list;
      entry.map = new Map(list.map((item) => [orderNameKey(item.name), item]));
      entry.loaded = true;
      return entry.map;
    }).catch(() => {
      entry.loading = null;
      return null;
    });
  }
  return entry.loading;
}
function docIndex() {
  const map = new Map();
  DOC_SOURCES.forEach((meta) => {
    (docSourceData[meta.id]?.list || []).forEach((item) => {
      const key = orderNameKey(item.name);
      if (!key) return;
      let entry = map.get(key);
      if (!entry) { entry = { name: item.name, category: "", sources: {} }; map.set(key, entry); }
      entry.sources[meta.id] = item;
      if (!entry.category) entry.category = docCategoryOf(item.category);
    });
  });
  return [...map.values()];
}
function docCategoryOptions(entries) {
  const counts = new Map();
  entries.forEach((entry) => counts.set(entry.category, (counts.get(entry.category) || 0) + 1));
  return DOC_CATEGORY_ORDER.filter((name) => counts.has(name)).map((name) => ({ value: name, label: `${name}（${counts.get(name)}）` }));
}
function activeDocSourceMeta() {
  return docSourceMeta(state.docsSource);
}
function activeDocSourceId(entry) {
  const meta = activeDocSourceMeta();
  if (meta && entry?.sources?.[meta.id]) return meta.id;
  return (DOC_SOURCES.find((item) => entry?.sources?.[item.id]) || DOC_SOURCES[0]).id;
}
function activeDocView(entry) {
  if (!entry) return entry;
  return entry.sources?.[activeDocSourceId(entry)] || entry;
}
function docEditKey(entry, srcId) {
  return `${srcId}::${entry?.name || ""}`;
}
function docSourceNote(entry) {
  const meta = activeDocSourceMeta() || DOC_SOURCES[0];
  const self = docSourceData[meta.id];
  const total = state.docsRecords ? state.docsRecords.length : 0;
  if (!entry) return `共 ${total} 份`;
  if (entry.sources?.[meta.id]) return `${meta.sourceName} · 共 ${self?.list?.length || 0} 份`;
  const fallback = DOC_SOURCES.find((item) => entry.sources?.[item.id]);
  return fallback ? `${meta.sourceName} 无同名文书，显示${fallback.label}内容` : `共 ${total} 份`;
}
function docSourceBar(entry) {
  const options = DOC_SOURCES.map((item) => `<option value="${item.id}"${state.docsSource === item.id ? " selected" : ""}>${esc(item.label)}</option>`).join("");
  return `<div class="order-source-bar symptom-source-bar"><label class="order-source-field"><span class="order-source-label">内容来源</span><select class="field-select" id="medical_docs-source" aria-label="内容来源">${options}</select></label><span class="detail-pill order-source-note" data-source-note>${esc(docSourceNote(entry))}</span></div>`;
}
function docPaneHtml(entry) {
  if (!entry) return '<div class="detail-placeholder">选择左侧条目查看详情</div>';
  const srcId = activeDocSourceId(entry);
  const view = activeDocView(entry);
  const key = docEditKey(entry, srcId);
  const edited = docEdits[key];
  let body;
  if (state.docsEditing) {
    body = `<div class="symptom-pane-body src-${srcId}"><div class="doc-editor-actions"><button class="primary-btn" data-action="save-doc">保存</button><button class="quiet-btn" data-action="cancel-doc">取消</button>${edited !== undefined ? '<button class="quiet-btn" data-action="reset-doc">还原原文</button>' : ""}<span class="tiny-note">本机保存，仅当前设备可见</span></div><textarea class="doc-editor" id="doc-editor" spellcheck="false">${esc(edited !== undefined ? edited : (view.content || ""))}</textarea></div>`;
  } else if (edited !== undefined) {
    body = `<div class="symptom-pane-body src-${srcId}"><h2 class="detail-title">${esc(entry.name)}</h2><div class="detail-meta"><span class="detail-pill">${esc(entry.category || "医疗文书")}</span><span class="detail-pill">已编辑</span></div><div class="detail-section"><h3>文书内容</h3><div class="detail-text doc-edited-text">${detailValue(edited)}</div></div></div>`;
  } else if (srcId === "ysc") {
    body = `<div class="symptom-pane-body src-ysc"><article class="med-article markdown-article disease-markdown-article">${yscMarkdown(view.content, orderRefBadges(view))}</article></div>`;
  } else {
    body = `<div class="symptom-pane-body src-${srcId}">${detailFromObject(view, [...templateContentSections(view.content), ["说明", view.notes]])}</div>`;
  }
  return `${docSourceBar(entry)}${body}`;
}
function bindDocEditors(root) {
  root.querySelector("[data-action='save-doc']")?.addEventListener("click", () => {
    const entry = state.docsRecords?.[Number(state.selected.medical_docs)];
    if (!entry) return;
    docEdits[docEditKey(entry, activeDocSourceId(entry))] = root.querySelector("#doc-editor")?.value ?? "";
    persistDocEdits();
    state.docsEditing = false;
    showToast("文书已保存到本机");
    refreshDocPane();
  });
  root.querySelector("[data-action='cancel-doc']")?.addEventListener("click", () => { state.docsEditing = false; refreshDocPane(); });
  root.querySelector("[data-action='reset-doc']")?.addEventListener("click", () => {
    const entry = state.docsRecords?.[Number(state.selected.medical_docs)];
    if (entry) { delete docEdits[docEditKey(entry, activeDocSourceId(entry))]; persistDocEdits(); }
    state.docsEditing = false;
    showToast("已还原为原文");
    refreshDocPane();
  });
}
// ── 医疗文书打印预览：版式对齐「临床工具整合版 v3.30」 ──────────────────
// v3.30 的打印是「生成一份 A4 预览页 + 打印/关闭/缩放按钮」，这里用全屏浮层还原同一版式
// 医速查等来源是 Markdown，打印前先轻量清成纯文本，保持与 v3.30 相同的纯文本排版
function docPrintPlain(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line
      .replace(/^\s{0,3}#{1,6}\s+/, "")
      .replace(/^\s*-{3,}\s*$/, "")
      .replace(/\*\*(.+?)\*\*/g, "$1"))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
// 换行 -> <br>，连续空格 -> &nbsp;（与 v3.30 生成的预览页逐字一致）
function docPrintTextHtml(text) {
  return esc(docPrintPlain(text))
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, (m) => "&nbsp;".repeat(m.length)))
    .join("<br>");
}
function docPrintEntry() {
  return state.docsRecords?.[Number(state.selected.medical_docs)];
}
function openDocPrintPreview() {
  const entry = docPrintEntry();
  const box = document.getElementById("doc-preview");
  if (!entry || !box) { window.print(); return; }
  const srcId = activeDocSourceId(entry);
  const view = activeDocView(entry) || {};
  const edited = docEdits[docEditKey(entry, srcId)];
  box.querySelector(".doc-title").textContent = entry.name || "医疗文书";
  box.querySelector(".doc-content").innerHTML = docPrintTextHtml(edited !== undefined ? edited : view.content);
  box.style.setProperty("--pv-zoom", "1.35");
  box.hidden = false;
  const stage = box.querySelector(".doc-preview-stage");
  if (stage) stage.scrollTop = 0;
  document.body.classList.add("doc-preview-open");
  bindDocPrintPreview();
  showToast("打印预览：点「🖨️ 点击打印（A4纸）」输出");
}
function closeDocPrintPreview() {
  const box = document.getElementById("doc-preview");
  if (box) {
    box.hidden = true;
    box.querySelector(".doc-title").textContent = "";
    box.querySelector(".doc-content").innerHTML = "";
  }
  document.body.classList.remove("doc-preview-open");
}
function bindDocPrintPreview() {
  const box = document.getElementById("doc-preview");
  if (!box || box.dataset.bound === "1") return;
  box.dataset.bound = "1";
  box.addEventListener("click", (event) => {
    const node = event.target && event.target.closest ? event.target : null;
    if (!node) return;
    const zoom = node.closest("[data-pv-zoom]");
    if (zoom) { box.style.setProperty("--pv-zoom", zoom.dataset.pvZoom); return; }
    const action = node.closest("[data-pv]");
    if (!action) return;
    if (action.dataset.pv === "print") window.print();
    else if (action.dataset.pv === "close") closeDocPrintPreview();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !box.hidden) closeDocPrintPreview();
  });
}
function renderDocsPane(pane, entry) {
  if (!pane || !entry) return;
  pane.innerHTML = docPaneHtml(entry);
  const body = pane.querySelector(".symptom-pane-body");
  if (body) body.scrollTop = 0;
  bindDocSourceSelect(pane);
  bindDocEditors(pane);
}
function refreshDocPane() {
  const pane = document.querySelector("#content .detail-pane");
  const entry = state.docsRecords?.[Number(state.selected.medical_docs)];
  if (pane && entry) renderDocsPane(pane, entry);
}
function bindDocSourceSelect(root = document) {
  const select = (root.querySelector ? root.querySelector("#medical_docs-source") : null) || document.querySelector("#medical_docs-source");
  if (!select || select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  select.addEventListener("change", async (event) => {
    const next = event.target.value;
    const meta = docSourceMeta(next);
    if (!meta || next === state.docsSource) return;
    state.docsSource = next;
    state.docsEditing = false;
    try { localStorage.setItem(DOC_SOURCE_STORAGE, JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    if (meta.contentKey && !docSourceData[next]?.loaded) await ensureDocSource(next);
    refreshDocPane();
    showToast(`已切换到${meta.label}内容`);
  });
}
function docHeadActions() {
  return '<button class="outline-btn" data-action="copy-doc">复制当前</button><button class="outline-btn" data-action="edit-doc">编辑</button><button class="outline-btn" data-action="print-doc">打印</button>';
}
function bindDocHeadActions() {
  document.querySelector("[data-action='copy-doc']")?.addEventListener("click", () => {
    const entry = state.docsRecords?.[Number(state.selected.medical_docs)];
    if (!entry) return;
    const edited = docEdits[docEditKey(entry, activeDocSourceId(entry))];
    copyText(String(edited !== undefined ? edited : (activeDocView(entry)?.content || "")), "当前文书已复制");
  });
  document.querySelector("[data-action='edit-doc']")?.addEventListener("click", () => {
    state.docsEditing = !state.docsEditing;
    refreshDocPane();
    showToast(state.docsEditing ? "编辑中，修改后点保存" : "已退出编辑");
  });
  document.querySelector("[data-action='print-doc']")?.addEventListener("click", () => openDocPrintPreview());
}
async function renderMedicalDocs() {
  await Promise.all(DOC_SOURCES.map((entry) => ensureDocSource(entry.id)));
  if (state.currentModule !== "medical_docs") return;
  const all = docIndex();
  const options = docCategoryOptions(all);
  let category = state.docsCategory || "all";
  if (category !== "all" && !options.some((option) => option.value === category)) { category = "all"; state.docsCategory = category; }
  const items = category === "all" ? all : all.filter((entry) => entry.category === category);
  state.docsRecords = items;
  dataLayout({
    key: "medical_docs",
    title: "医疗文书",
    subtitle: "内容取自 临床工具整合版 / 医速查 / 临智宝 · 右侧顶部切换来源",
    items,
    searchPlaceholder: "搜索文书名称或分类",
    listMeta: (entry) => entry.category || "医疗文书",
    nav: renderOrderSelect("文书分类", "medical_docs-category", options, category),
    bindNav: () => document.querySelector("#medical_docs-category")?.addEventListener("change", (event) => { state.docsCategory = event.target.value; renderMedicalDocs(); }),
    detail: (entry) => docPaneHtml(entry),
    afterDetail: (pane) => { bindDocSourceSelect(pane); bindDocEditors(pane); },
    actions: docHeadActions(),
    bindActions: bindDocHeadActions,
  });
}

// ── 急诊抢救 · 右侧「内容来源」三来源（临床工具整合版 / 医速查 / 临智宝）────
// 原默认库内容已整体剔除；左侧列表 = 三来源按名称并集（同名只出现一次）
const EMERGENCY_SOURCES = [
  { id: "v330", label: "临床工具整合版", contentKey: "emergency_v330", sourceName: "临床工具整合版 v3.30" },
  { id: "ysc", label: "医速查", contentKey: "emergency_ysc", sourceName: "医速查1.0.12" },
  { id: "lzb9613", label: "临智宝", contentKey: "emergency_lzb9613", sourceName: "临智宝9.61.3" },
];


// 跨来源同义条目映射：同一临床主题在不同来源中名称不同，合并为一行后可直接切换来源对照
const EMERGENCY_ALIAS_PAIRS = [
  ["成人心肺复苏（CPR）", "心脏骤停与心肺复苏（Cardiac Arrest & CPR）", "成人心脏骤停抢救流程"],
  ["儿童心肺复苏", "儿童心肺复苏（Pediatric Cardiopulmonary Resuscitation, CPR）", "儿童心脏骤停抢救流程"],
  ["气道异物梗阻（海姆立克）", "成人急性气道异物梗阻（院内抢救）"],
  ["过敏性休克", "过敏性休克与神经源性休克（Anaphylactic & Neurogenic Shock）", "过敏性休克抢救流程"],
  ["急性心肌梗死", "ST段抬高型急性心肌梗死（STEMI）", "急性心肌梗死抢救流程"],
  ["急性脑卒中（FAST）", "急性脑卒中抢救流程"],
  ["低血糖", "低血糖症与低血糖昏迷（Hypoglycemia）", "低血糖昏迷抢救流程"],
  ["糖尿病酮症酸中毒（DKA）", "糖尿病酮症酸中毒（Diabetic Ketoacidosis, DKA）", "糖尿病酮症酸中毒抢救流程"],
  ["癫痫持续状态", "癫痫持续状态（Status Epilepticus, SE）", "癫痫持续状态抢救流程"],
  ["小儿高热惊厥", "小儿热性惊厥抢救流程"],
  ["大面积烧伤", "烧烫伤（大面积烧伤）抢救流程"],
  ["中暑（热射病）", "中暑与热射病（Heat Stroke）", "中暑（热射病）抢救流程"],
  ["淹溺", "淹溺（Drowning）", "溺水抢救流程"],
  ["电击伤", "电击伤与雷击伤（Electrical Injury and Lightning Strike）", "电击伤抢救流程"],
  ["毒蛇咬伤", "毒蛇咬伤抢救流程"],
  ["哮喘急性发作", "支气管哮喘（Bronchial Asthma）", "重症支气管哮喘急性发作抢救流程"],
  ["张力性气胸", "张力性气胸（Tension Pneumothorax）", "张力性气胸抢救流程"],
  ["犬咬伤与狂犬病暴露", "狂犬病暴露后处置与发病抢救流程"],
  ["蜂蜇伤/昆虫蜇咬", "蜂蜇伤/严重虫咬过敏抢救流程"],
  ["一氧化碳中毒", "急性一氧化碳中毒（Acute Carbon Monoxide Poisoning, ACOP）", "急性一氧化碳中毒抢救流程"],
  ["急性酒精中毒", "急性乙醇中毒（Acute Ethanol Poisoning）", "急性酒精中毒抢救流程"],
  ["冻伤与低体温", "低体温（冻僵）抢救流程"],
  ["鼻出血（鼻衄）", "严重鼻出血（鼻腔大出血）抢救流程"],
  ["眼化学烧伤", "化学烧伤（Chemical Burn）"],
  ["头外伤（颅脑损伤观察）", "重型颅脑损伤抢救流程"],
  ["可疑脊柱损伤搬运", "脊髓损伤急救处理流程"],
  ["高血压急症（现场）", "高血压急症与高血压亚急症（Hypertensive Crisis）", "高血压急症抢救流程"],
  ["急性心力衰竭（现场）", "急性心力衰竭（Acute Heart Failure, AHF）", "急性左心衰竭抢救流程"],
  ["心源性休克（Cardiogenic Shock）", "心源性休克抢救流程"],
  ["感染性休克与脓毒症（Septic Shock）", "感染性休克（脓毒性休克）抢救流程"],
  ["创伤性休克（Traumatic Shock）", "创伤性休克抢救流程"],
  ["外科失血性休克（Hemorrhagic Shock）", "创伤性/失血性休克抢救流程"],
  ["急性呼吸窘迫综合征（Acute Respiratory Distress Syndrome, ARDS）", "急性呼吸窘迫综合征（ARDS）抢救流程"],
  ["上消化道大出血（Upper Gastrointestinal Bleeding, UGIB）", "上消化道大出血抢救流程"],
  ["甲状腺危象（Thyroid Storm）", "甲亢危象抢救流程"],
  ["产后出血（Postpartum Hemorrhage, PPH）", "产后出血抢救流程"],
  ["羊水栓塞（Amniotic Fluid Embolism, AFE）", "羊水栓塞抢救流程"],
  ["肾上腺危象（Adrenal Crisis）", "肾上腺危象抢救流程"],
  ["高渗高血糖综合征（Hyperosmolar Hyperglycemic State, HHS）", "高渗高血糖状态（HHS）抢救流程"],
  ["黏液性水肿昏迷（Myxedema Coma）", "黏液性水肿昏迷抢救"],
  ["急性有机磷农药中毒（Acute Organophosphorus Pesticide Poisoning, AOPP）", "有机磷农药中毒抢救流程"],
  ["急性镇静催眠药中毒（Sedative-Hypnotic Poisoning）", "镇静催眠药中毒抢救流程"],
  ["急性阿片类药物中毒（Acute Opioid Poisoning）", "阿片类药物（海洛因/吗啡）中毒抢救流程"],
  ["急性百草枯中毒（Acute Paraquat Poisoning）", "百草枯中毒抢救流程"],
  ["毒蕈中毒（Mushroom Poisoning）", "毒蘑菇（毒蕈）中毒抢救流程"],
  ["破伤风（Tetanus）", "破伤风抢救流程"],
  ["气性坏疽（Gas Gangrene）", "气性坏疽（梭状芽孢杆菌肌坏死）处理"],
  ["急性化脓性梗阻性胆管炎（Acute Obstructive Suppurative Cholangitis, AOSC）", "急性梗阻性化脓性胆管炎（AOSC）抢救流程"],
  ["急性弥漫性腹膜炎（Acute Diffuse Peritonitis）", "消化道穿孔（急性弥漫性腹膜炎）抢救流程"],
  ["机械性与动力性肠梗阻（Intestinal Obstruction）", "急性肠梗阻抢救流程"],
  ["新生儿窒息与复苏（Neonatal Asphyxia and Resuscitation）", "新生儿窒息复苏流程"],
  ["蛛网膜下腔出血（Subarachnoid Hemorrhage, SAH）", "蛛网膜下腔出血抢救流程"],
  ["脑出血（Intracerebral Hemorrhage, ICH）", "急性脑出血（高血压性脑出血）抢救流程"],
  ["脂肪栓塞综合征（Fat Embolism Syndrome）", "脂肪栓塞综合征处理"],
  ["心包积液与心脏压塞（Cardiac Tamponade）", "急性心包填塞抢救流程"],
  ["主动脉夹层（Aortic Dissection, AD）", "急性主动脉夹层抢救流程"],
  ["急性呼吸衰竭（Acute Respiratory Failure, ARF）", "急性呼吸衰竭抢救流程"],
];
const EMERGENCY_ALIAS = (() => {
  const map = Object.create(null);
  EMERGENCY_ALIAS_PAIRS.forEach(([canon, ...alts]) => {
    const key = orderNameKey(canon);
    alts.forEach((alt) => { map[orderNameKey(alt)] = key; });
  });
  return map;
})();
function emergencyKey(item) {
  const raw = orderNameKey(item?.name);
  return EMERGENCY_ALIAS[raw] || raw;
}
const EMERGENCY_SOURCE_STORAGE = "speed-diagnosis-emergency-source";
const emergencySourceData = {}; // id -> { loaded, loading, list, map }

function emergencySourceMeta(id = state.emergencySource) {
  return EMERGENCY_SOURCES.find((entry) => entry.id === id) || null;
}
function ensureEmergencySource(id) {
  const meta = emergencySourceMeta(id);
  if (!meta || !meta.contentKey) return Promise.resolve(null);
  const entry = (emergencySourceData[id] = emergencySourceData[id] || { loaded: false, loading: null, list: null, map: null });
  if (entry.loaded) return Promise.resolve(entry.map);
  if (!entry.loading) {
    entry.loading = loadContent(meta.contentKey).then((data) => {
      const list = data.items || data.records || [];
      entry.list = list;
      entry.map = new Map(list.map((item) => [orderNameKey(item.name), item]));
      entry.loaded = true;
      return entry.map;
    }).catch(() => {
      entry.loading = null;
      return null;
    });
  }
  return entry.loading;
}
function emergencyIndex() {
  const map = new Map();
  EMERGENCY_SOURCES.forEach((meta) => {
    (emergencySourceData[meta.id]?.list || []).forEach((item) => {
      const key = emergencyKey(item);
      if (!key) return;
      let entry = map.get(key);
      if (!entry) { entry = { name: item.name, category: item.category || "", sources: {} }; map.set(key, entry); }
      entry.sources[meta.id] = item;
      if (!entry.category) entry.category = item.category || "";
    });
  });
  return [...map.values()];
}
function activeEmergencySourceMeta() {
  return emergencySourceMeta(state.emergencySource);
}
// 当前来源有同名条目就用它，没有则回落到其他来源的原文（不显示空白）
function activeEmergencySourceId(item) {
  const meta = activeEmergencySourceMeta();
  if (meta && item?.sources?.[meta.id]) return meta.id;
  return (EMERGENCY_SOURCES.find((entry) => item?.sources?.[entry.id]) || EMERGENCY_SOURCES[0]).id;
}
function activeEmergencyView(item) {
  if (!item) return item;
  return item.sources?.[activeEmergencySourceId(item)] || item;
}
function emergencySourceNote(item) {
  const meta = activeEmergencySourceMeta() || EMERGENCY_SOURCES[0];
  const self = emergencySourceData[meta.id];
  const total = state.emergencyRecords ? state.emergencyRecords.length : 0;
  if (!item) return `共 ${total} 条`;
  if (item.sources?.[meta.id]) return `${meta.sourceName} · 共 ${self?.list?.length || 0} 条`;
  const fallback = EMERGENCY_SOURCES.find((entry) => item.sources?.[entry.id]);
  return fallback ? `${meta.sourceName} 无同名条目，显示${fallback.label}内容` : `共 ${total} 条`;
}
function emergencySourceBar(item) {
  const options = EMERGENCY_SOURCES.map((entry) => `<option value="${entry.id}"${state.emergencySource === entry.id ? " selected" : ""}>${esc(entry.label)}</option>`).join("");
  return `<div class="order-source-bar symptom-source-bar"><label class="order-source-field"><span class="order-source-label">内容来源</span><select class="field-select" id="emergency-source" aria-label="内容来源">${options}</select></label><span class="detail-pill order-source-note" data-source-note>${esc(emergencySourceNote(item))}</span></div>`;
}
function emergencyBodyHtml(item) {
  const view = activeEmergencyView(item);
  const srcId = activeEmergencySourceId(item);
  if (srcId === "ysc") {
    return `<div class="symptom-pane-body src-ysc"><article class="med-article markdown-article disease-markdown-article">${yscMarkdown(view.markdown, orderRefBadges(view))}</article></div>`;
  }
  if (srcId === "v330") {
    return `<div class="symptom-pane-body src-default">${detailFromObject(view, [["识别要点", view.identify], ["处置步骤", view.steps], ["注意事项", view.notice]])}</div>`;
  }
  return `<div class="symptom-pane-body src-lzb9613">${detailFromObject(view, [["典型表现", view.typical_manifestation], ["诊断要点", view.diagnostic_points], ["抢救步骤", view.rescue_steps || view.steps], ["常用药物", view.common_drugs || view.drugs], ["注意事项", view.precautions || view.notes], ["处置要点", view.content]])}</div>`;
}
function emergencyPaneHtml(item) {
  if (!item) return '<div class="detail-placeholder">选择左侧条目查看详情</div>';
  return `${emergencySourceBar(item)}${emergencyBodyHtml(item)}`;
}
function renderEmergencyPane(pane, item) {
  if (!pane || !item) return;
  pane.innerHTML = emergencyPaneHtml(item);
  const body = pane.querySelector(".symptom-pane-body");
  if (body) body.scrollTop = 0;
  bindEmergencySourceSelect(pane);
}
function refreshEmergencyPane() {
  const pane = document.querySelector("#content .detail-pane");
  const item = state.emergencyRecords?.[Number(state.selected.emergency)];
  if (pane && item) renderEmergencyPane(pane, item);
}
function ensureActiveEmergencySource() {
  const meta = activeEmergencySourceMeta();
  if (!meta || !meta.contentKey || emergencySourceData[meta.id]?.loaded) return null;
  return ensureEmergencySource(meta.id).then(refreshEmergencyPane);
}
function bindEmergencySourceSelect(root = document) {
  const select = (root.querySelector ? root.querySelector("#emergency-source") : null) || document.querySelector("#emergency-source");
  if (!select || select.dataset.bound === "1") return;
  select.dataset.bound = "1";
  select.addEventListener("change", async (event) => {
    const next = event.target.value;
    const meta = emergencySourceMeta(next);
    if (!meta || next === state.emergencySource) return;
    state.emergencySource = next;
    try { localStorage.setItem(EMERGENCY_SOURCE_STORAGE, JSON.stringify(next)); } catch { /* 本地存储不可用时仅当前会话生效 */ }
    if (meta.contentKey && !emergencySourceData[next]?.loaded) await ensureEmergencySource(next);
    refreshEmergencyPane();
    showToast(`已切换到${meta.label}内容`);
  });
}

async function renderEmergency() {
  await Promise.all(EMERGENCY_SOURCES.map((entry) => ensureEmergencySource(entry.id)));
  if (state.currentModule !== "emergency") return;
  const items = emergencyIndex();
  state.emergencyRecords = items;
  dataLayout({
    key: "emergency",
    title: "急诊抢救",
    subtitle: "内容取自 临床工具整合版 / 医速查 / 临智宝 · 右侧顶部切换来源",
    items,
    searchPlaceholder: "搜索抢救主题",
    listMeta: (item) => item.category || "急诊抢救",
    detail: (item) => emergencyPaneHtml(item),
    afterDetail: (pane) => bindEmergencySourceSelect(pane),
  });
}

async function renderHealthEducation() {
  const documentData = await loadContent("documents");
  const educationSource = documentData.health_education || [];
  const educationItems = Array.isArray(educationSource)
    ? educationSource.flatMap((item) => Array.isArray(item) && item.length >= 2 ? [{ name: item[0], content: item[1], category: "健康教育" }] : item && typeof item === "object" ? [item] : [])
    : Object.values(educationSource).flatMap((value) => Array.isArray(value) ? value.map((item) => Array.isArray(item) && item.length >= 2 ? { name: item[0], content: item[1], category: "健康教育" } : item).filter((item) => item && typeof item === "object") : []);
  const items = educationItems.length ? educationItems : publicHealthItems().filter((item) => String(item.category || "").includes("健康教育") || /健康|用药|饮食|预防/.test(item.name));
  const fallback = [
    { name: "高血压健康指导", category: "慢病管理", content: "低盐饮食，每日食盐不超过5克；规律服药，不自行停药；每日监测血压并记录；适量运动；戒烟限酒；定期复查。" },
    { name: "糖尿病健康指导", category: "慢病管理", content: "控制饮食、定时定量；规律运动；监测空腹及餐后血糖；每日足部护理；按计划检查眼底、肾功能和神经。" },
    { name: "用药安全指导", category: "合理用药", content: "遵医嘱服药，不自行增减；注意不良反应和相互作用；按时复诊；定期清理过期药品。" },
  ];
  dataLayout({ key: "health_education", title: "健康宣教", subtitle: "面向患者与居民的疾病预防、合理用药和生活方式指导", items: items.length ? items : fallback, searchPlaceholder: "搜索宣教主题", listMeta: () => "", detail: (item) => detailFromObject(item, [["宣教内容", item.content]]) });
}

function numericValue(values, key) {
  const value = Number(values[key]);
  return Number.isFinite(value) ? value : 0;
}

function binaryValue(values, key) {
  const value = String(values[key] ?? "").trim();
  return ["1", "是", "有", "阳性", "心动过速", "低血压", "轻度", "中重度"].includes(value) ? 1 : 0;
}

function sumFields(values, keys) {
  return keys.reduce((sum, key) => sum + numericValue(values, key), 0);
}

function stageForEgfr(egfr) {
  if (egfr >= 90) return "G1 正常或升高";
  if (egfr >= 60) return "G2 轻度下降";
  if (egfr >= 45) return "G3a 轻中度下降";
  if (egfr >= 30) return "G3b 中重度下降";
  if (egfr >= 15) return "G4 重度下降";
  return "G5 肾衰竭";
}

const DRUG_V330_INDEX_NAME_MAP = new Map([
  ["改成盐酸特比萘芬乳膏", "盐酸特比萘芬乳膏"],
  ["硝酸硫胺片", "维生素B1片"],
  ["头孢氨苄胶嚢", "头孢氨苄胶囊"],
  ["五维他囗服溶液", "五维他口服溶液"],
  ["盐酸林克霉素注射液", "盐酸林可霉素注射液"],
  ["注射用盐酸乌拉地", "注射用盐酸乌拉地尔"],
  ...DRUG_V330_NAME_ALIASES,
]);
function normalizeDrugSearchIndexRecord(record) {
  if (record?.module !== "drugs") return record;
  const section = record.section || record.fields?.section;
  const sourceId = record.source_id || record.fields?.source_id;
  if (section === "常用药物" && DRUG_V330_COMMON_REVIEWED_HIDDEN_IDS.has(sourceId)) return null;
  const rawName = String(record.name || "").trim();
  if (DRUG_V330_HIDDEN_NAMES.has(rawName)) return null;
  const name = DRUG_V330_INDEX_NAME_MAP.get(rawName) || rawName;
  const aliases = new Set(String(record.aliases || "").split("\u0001").filter(Boolean));
  if (name !== rawName) aliases.add(rawName);
  return { ...record, name, aliases: [...aliases].join("\u0001"), initials: pinyinInitialsOf(name).toLowerCase() };
}
function globalSearchRecords(useFullIndex = false) {
  const liteIndex = Array.isArray(DATA.search_index_lite) ? DATA.search_index_lite : [];
  const fullIndex = Array.isArray(DATA.search_index) ? DATA.search_index : [];
  const sourceIndex = useFullIndex ? fullIndex : (liteIndex.length ? liteIndex : fullIndex);
  const indexRecords = sourceIndex.filter((record) => !["clinical_orders", "symptom_differential", "drg"].includes(record.module)).map(normalizeDrugSearchIndexRecord).filter(Boolean);
  const records = [];
  const clinicalRecords = (DATA.content_orders?.diseases || DATA.content_orders?.records || []).filter((item) => !isHiddenOrderRecord(item));
  if (Array.isArray(state.orderGroups) && state.orderGroups.length) {
    state.orderGroups.forEach((group) => {
      const visibleIndexes = new Set(group.items.map((item) => item.index));
      const aliasesByKeeper = new Map();
      (group.searchItems || group.allItems || []).forEach((entry) => {
        if (visibleIndexes.has(entry.index)) return;
        let keeperIndex = group.duplicateRepresentatives?.get(entry.index);
        if (!visibleIndexes.has(keeperIndex)) {
          const entryBase = orderDiseaseLookupKey(entry.baseName || entry.name);
          const sameBase = group.items.find((item) => orderDiseaseLookupKey(item.baseName || item.name) === entryBase);
          keeperIndex = sameBase?.index ?? group.representativeIndex;
        }
        if (!visibleIndexes.has(keeperIndex)) return;
        if (!aliasesByKeeper.has(keeperIndex)) aliasesByKeeper.set(keeperIndex, []);
        aliasesByKeeper.get(keeperIndex).push(String(entry.name || "").trim());
      });
      group.items.forEach((item) => {
        const itemName = group.mergedDisplayLabels?.get(item.index) || item.name;
        const aliases = (aliasesByKeeper.get(item.index) || []).filter((name) => name && name !== itemName);
        records.push({
          module: "clinical_orders",
          type: "医嘱",
          name: itemName,
          note: item.record?.category || item.record?.summary || item.path || "",
          aliases: [...new Set(aliases)].join("\u0001"),
          fields: item.record,
        });
      });
    });
  } else {
    const clinicalByCanonical = new Map();
    const orderAliasItems = Array.isArray(DATA.order_search_aliases?.items) ? DATA.order_search_aliases.items : [];
    const orderAliasLookup = new Map(orderAliasItems
      .map((item) => [orderDiseaseExactLookupKey(item?.name), String(item?.target || "").trim()])
      .filter(([name, target]) => name && target));
    const addClinicalRecord = (name, note = "", fields = null, alias = "") => {
      const rawName = String(name || "").trim();
      if (!rawName) return;
      const rawKey = orderDiseaseExactLookupKey(rawName);
      const canonical = ORDER_GLOBAL_SEARCH_ALIAS_LOOKUP.get(rawKey) || orderAliasLookup.get(rawKey) || rawName;
      const key = orderDiseaseExactLookupKey(canonical);
      let entry = clinicalByCanonical.get(key);
      if (!entry) {
        entry = { module: "clinical_orders", type: "医嘱", name: canonical, note, aliases: "", fields };
        clinicalByCanonical.set(key, entry);
      }
      if (!entry.note && note) entry.note = note;
      if (fields && !entry.fields) entry.fields = fields;
      if (rawName !== canonical || alias) {
        const aliases = new Set(String(entry.aliases || "").split("\u0001").filter(Boolean));
        if (rawName !== canonical) aliases.add(rawName);
        if (alias && alias !== canonical) aliases.add(alias);
        entry.aliases = [...aliases].join("\u0001");
      }
    };
    sourceIndex.filter((record) => record.module === "clinical_orders").forEach((record) => {
      addClinicalRecord(record.name, record.note || "临床医嘱", null);
    });
    clinicalRecords.forEach((item) => {
      addClinicalRecord(item.name, item.category || item.summary || "临床医嘱", item);
    });
    ORDER_GLOBAL_SEARCH_ALIASES.forEach(([alias, label]) => {
      addClinicalRecord(label, "临床医嘱", null, alias);
    });
    orderAliasItems.forEach((item) => {
      addClinicalRecord(item?.target, "临床医嘱", null, item?.name);
    });
    records.push(...clinicalByCanonical.values());
  }
  (DATA.content_symptom_differential?.symptoms || DATA.content_symptom_differential?.records || []).forEach((item) => records.push({ module: "symptom_differential", type: "症状鉴别", name: item.name, note: item.category || item.common_causes, search: item.name, fields: item }));
  const indexedGuidelineNames = new Set(indexRecords
    .filter((record) => record.module === "guidelines")
    .map((record) => String(record.name || "").trim()));
  const extraGuidelines = flattenGuidelines()
    .filter((item) => item?.name && !indexedGuidelineNames.has(String(item.name).trim()))
    .map((item) => ({
      module: "guidelines",
      type: "指南",
      name: item.name,
      note: item.category || item.update_year,
      fields: item,
    }));
  if (sourceIndex.length) return records.concat(extraGuidelines, indexRecords);
  flattenGuidelines().forEach((item) => records.push({ module: "guidelines", type: "指南", name: item.name, note: item.category || item.update_year, fields: item }));
  (DATA.procedures || []).forEach((item) => records.push({ module: "procedures", type: "操作", name: item.name, note: item.category, fields: item }));
  Object.entries(DATA.exams || {}).forEach(([name, meaning]) => records.push({ module: "labs", type: "检查", name, note: meaning, fields: { name, meaning } }));
  publicHealthItems().forEach((item) => records.push({ module: "public_health", type: "公卫", name: item.name, note: item.category, fields: item }));
  const tools = toolData();
  Object.entries(tools).forEach(([key, items]) => items.forEach((item) => records.push({ module: "tool_library", type: "工具", name: item.name, note: item.category || item.efficacy, fields: item, tool: key })));
  drugRecords().forEach((item) => records.push({ module: "drugs", type: "药品", name: item.name, note: item.category || item.spec, fields: item }));
  return records;
}

// 已有数据的语料建一次就缓存，避免每敲一个字都重扫 80MB 索引
const GLOBAL_CORPUS_CACHE = new Map();
function globalCorpus(useFullIndex = false) {
  const key = [
    useFullIndex ? 1 : 0,
    Array.isArray(DATA.search_index_lite) ? DATA.search_index_lite.length : 0,
    Array.isArray(DATA.search_index) ? DATA.search_index.length : 0,
    (DATA.content_drugs_dedup || DATA.drugs || []).length,
    DATA.content_orders ? 1 : 0,
    DATA.content_symptom_differential ? 1 : 0,
    Array.isArray(state.orderGroups) ? state.orderGroups.length : 0,
    Array.isArray(DATA.order_search_aliases?.items) ? DATA.order_search_aliases.items.length : 0,
  ].join("|");
  if (!GLOBAL_CORPUS_CACHE.has(key)) GLOBAL_CORPUS_CACHE.set(key, globalSearchRecords(useFullIndex));
  return GLOBAL_CORPUS_CACHE.get(key);
}

const globalSearchMetaCache = new WeakMap();
function globalRecordMeta(record) {
  let meta = globalSearchMetaCache.get(record);
  if (meta) return meta;
  const name = String(record?.name || "").toLowerCase();
  const rawSearch = String(record?.search || "");
  const search = rawSearch && rawSearch === rawSearch.toLowerCase() ? rawSearch : rawSearch.toLowerCase();
  const note = String(record?.note || "").toLowerCase();
  const initials = pinyinInitialsOf(String(record?.name || "")).toLowerCase();
  const aliases = String(record?.aliases || "").toLowerCase();
  const aliasInitials = aliases
    ? aliases.split("\u0001").filter(Boolean).map((alias) => pinyinInitialsOf(alias).toLowerCase()).join("\u0001")
    : "";
  meta = {
    name,
    initials,
    note,
    search,
    aliases,
    aliasInitials,
    lightHay: `${name}\u0001${note}\u0001${initials}\u0001${aliases}\u0001${aliasInitials}`,
    lightCompactHay: null,
    compactSearch: null,
    compactNote: null,
  };
  globalSearchMetaCache.set(record, meta);
  return meta;
}

function matchGlobalRecords(query, limit = 60, options = {}) {
  const useFullIndex = Boolean(options.full);
  const { text: q, compact, needsCompact } = normalizeSearchQuery(query);
  if (!q) return [];
  const records = globalCorpus(useFullIndex);
  const matches = [];
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];
    const meta = globalRecordMeta(record);
    let hit = meta.lightHay.includes(q);
    if (!hit && needsCompact) {
      if (meta.lightCompactHay === null) meta.lightCompactHay = meta.lightHay.replace(/\s+/g, "");
      hit = meta.lightCompactHay.includes(compact);
    }
    if (hit) matches.push({ record, index, meta });
  }
  const rank = (entry) => {
    const { name, initials, note, aliases, aliasInitials } = entry.meta;
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.includes(q)) return 2;
    if (initials === compact) return 3;
    if (initials.startsWith(compact)) return 4;
    if (initials.includes(compact)) return 5;
    let aliasRank = -1;
    if (aliases) {
      for (const alias of aliases.split("\u0001")) {
        if (alias === q || alias === compact) { aliasRank = 3; break; }
        if (alias.startsWith(q) || (needsCompact && alias.startsWith(compact))) aliasRank = aliasRank < 0 ? 4 : Math.min(aliasRank, 4);
        if (alias.includes(q) || (needsCompact && alias.includes(compact))) aliasRank = aliasRank < 0 ? 5 : Math.min(aliasRank, 5);
      }
    }
    if (aliasRank >= 0) return aliasRank;
    if (aliasInitials) {
      for (const initialsValue of aliasInitials.split("\u0001")) {
        if (initialsValue === compact) return 4;
        if (initialsValue.startsWith(compact)) return 5;
      }
    }
    if (note.includes(q)) return 6;
    if (needsCompact) {
      if (entry.meta.compactNote === null) entry.meta.compactNote = note.replace(/\s+/g, "");
      if (entry.meta.compactNote.includes(compact)) return 6;
    }
    return 7;
  };
  matches.sort((a, b) => {
    return rank(a) - rank(b) || a.index - b.index;
  });
  const direct = matches.filter((entry) => rank(entry) <= 5);
  const notes = matches.filter((entry) => rank(entry) === 6);
  let relevant = direct.length ? direct : notes;
  if (!relevant.length && useFullIndex && compact.length >= 2) {
    const bodyMatches = [];
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      const meta = globalRecordMeta(record);
      const search = meta.search;
      if (!search) continue;
      let hit = search.includes(q);
      if (!hit && needsCompact) {
        if (meta.compactSearch === null) meta.compactSearch = search.replace(/\s+/g, "");
        hit = meta.compactSearch.includes(compact);
      }
      if (hit) bodyMatches.push({ record, index, meta });
    }
    relevant = bodyMatches;
  }
  const seen = new Set();
  return relevant.filter((entry) => {
    const key = `${entry.record.module || ""}\u0000${entry.meta.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, limit).map((entry) => entry.record);
}

function openSearchRecord(record, query) {
  if (!record) return;
  closeModal();
  if (record.module === "tool_library") { state.currentTool = record.tool || "points"; state.query.tool = query; }
  else if (record.module === "clinical_orders") state.query.orders = query;
  else if (record.module === "symptom_differential") state.query.symptom_differential = query;
  else if (record.module === "outpatient") state.query.outpatient = query;
  else if (record.module === "inpatient") state.query.inpatient = query;
  else if (record.module === "medical_docs") state.query.docs = query;
  else if (record.module === "emergency") state.query.emergency = query;
  else if (record.module === "labs") state.query.labs = query;
  else if (record.module === "drugs") state.query.drugs = query;
  else if (record.module === "guidelines") state.query.guidelines = query;
  else if (record.module === "procedures") state.query.procedures = query;
  else if (record.module === "public_health") state.query.public_health = query;
  switchModule(record.module);
}

// 输入即出候选：中文 / 拼音首字母都行，不必按回车
async function loadGlobalSearchIndexes() {
  await Promise.all([
    loadData("search_index_lite").catch(() => null),
    loadData("order_search_aliases").catch(() => null),
  ]);
}

async function renderGlobalSuggest(query, token = 0) {
  const text = String(query || "").trim();
  const panel = document.querySelector("#global-suggest");
  if (!panel) return;
  if (!text) { panel.hidden = true; panel.innerHTML = ""; return; }
  await loadGlobalSearchIndexes();
  const input = document.querySelector("#global-search");
  if (token && token !== globalSuggestToken) return;
  if (!input || input.value.trim() !== text) return;
  const matches = matchGlobalRecords(text, 8, { full: false });
  panel.innerHTML = matches.length
    ? `<div class="suggest-caption">${matches.length} 条匹配 · 回车查看全部</div>${matches.map((record, index) => `<button class="suggest-row" data-suggest-index="${index}"><span class="search-result-type">${esc(record.type)}</span><span class="suggest-name">${esc(record.name)}</span><span class="suggest-note">${esc(String(record.note || "").slice(0, 36))}</span></button>`).join("")}`
    : '<div class="suggest-caption">没有找到匹配内容 · 可试疾病 / 药品 / 首字母（如 gxy）</div>';
  panel.hidden = false;
  panel.querySelectorAll("[data-suggest-index]").forEach((button) => button.addEventListener("mousedown", (event) => {
    event.preventDefault();
    const record = matches[Number(button.dataset.suggestIndex)];
    panel.hidden = true;
    const input = document.querySelector("#global-search");
    if (input) input.value = "";
    openSearchRecord(record, text);
  }));
}

async function runGlobalSearch(query) {
  const text = String(query || "").trim();
  if (!text) { showToast("请输入搜索内容"); return; }
  const searchInput = document.querySelector("#global-search");
  if (searchInput) searchInput.value = text;
  await loadGlobalSearchIndexes();
  let matches = matchGlobalRecords(text, 60, { full: false });
  if (!matches.length) {
    try {
      showToast("名称未命中，正在检索正文");
      await loadData("search_index");
      matches = matchGlobalRecords(text, 60, { full: true });
    } catch {
      matches = [];
    }
  }
  const body = matches.length ? matches.map((record, index) => `<button class="search-result-row" data-search-index="${index}"><span class="search-result-type">${esc(record.type)}</span><span><span class="search-result-name">${esc(record.name)}</span><br><span class="search-result-note">${esc(String(record.note || "").slice(0, 100))}</span></span></button>`).join("") : '<div class="empty-result" style="height:220px"><div><div class="empty-mark">⌕</div><div>没有找到匹配内容</div><div style="font-size:11px;margin-top:5px">尝试疾病、药品、检查或指南名称</div></div></div>';
  const modal = showModal(`搜索结果 · ${text}`, `<div class="search-results"><div class="panel-caption" style="margin-bottom:7px">${matches.length} 条匹配结果</div>${body}</div>`);
  modal.querySelectorAll("[data-search-index]").forEach((button) => button.addEventListener("click", () => openSearchRecord(matches[Number(button.dataset.searchIndex)], text)));
}


async function startApp() {
  app.innerHTML = '<div class="loading" style="min-height:100vh"><div><div class="spinner"></div>正在准备速诊引擎</div></div>';
  try {
    await loadCore();
    applyDeepLink();
    renderShell();
  } catch (error) {
    app.innerHTML = `<div class="panel" style="margin:30px;padding:30px;color:#a34b36">启动失败：${esc(error.message)}<br><small>请通过本地 HTTP 服务打开此目录。</small></div>`;
  }
}

// 支持 ?m=模块id&t=速查工具板块 直接打开（例如 ?m=tool_library&t=risk_stratification）
function applyDeepLink() {
  let params;
  try { params = new URLSearchParams(location.search); } catch { return; }
  const moduleId = params.get("m");
  if (moduleId && MODULES.some((item) => item.id === moduleId)) state.currentModule = moduleId;
  const toolId = params.get("t");
  if (toolId && TOOL_TABS.some(([id]) => id === toolId)) {
    state.currentTool = toolId;
    state.currentModule = "tool_library";
  }
  // 悬浮球传过来的关键词：直接落到对应板块的搜索框里
  const q = params.get("q");
  if (q) {
    const queryKeyOf = {
      clinical_orders: "orders", symptom_differential: "symptom_differential", guidelines: "guidelines",
      procedures: "procedures", drugs: "drugs", outpatient: "outpatient", inpatient: "inpatient",
      medical_docs: "docs", emergency: "emergency", labs: "labs", public_health: "public_health",
      tool_library: "tool",
    };
    const key = queryKeyOf[state.currentModule];
    if (key) state.query[key] = q;
  }
}

startApp();
// 中文病名允许词序变化：'中危肺栓塞' 命中 '肺栓塞（中危）'，但不放宽到正文检索。
function searchReverseTokens(text, query) {
  const normalizedText = String(text ?? "").replace(/\s+/g, "");
  const normalizedQuery = String(query ?? "").replace(/\s+/g, "");
  if (!normalizedText || !normalizedQuery) return "";
  const queryBigrams = new Set();
  for (let index = 0; index < normalizedQuery.length - 1; index += 1) queryBigrams.add(normalizedQuery.slice(index, index + 2));
  const reverseBigrams = new Set();
  for (let index = 0; index < normalizedText.length - 1; index += 1) reverseBigrams.add(normalizedText.slice(index, index + 2));
  if (!queryBigrams.size || !reverseBigrams.size) return "";
  const overlap = [...queryBigrams].filter((gram) => reverseBigrams.has(gram)).length;
  return overlap / queryBigrams.size >= 0.6 ? normalizedQuery : "";
}

function searchTokenRank(value, query, compact) {
  const text = String(value ?? "").toLowerCase().replace(/\s+/g, "");
  const q = String(query ?? "").toLowerCase().replace(/\s+/g, "");
  if (!text || !q) return -1;
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  if (text.includes(q)) return 2;
  const reverse = searchReverseTokens(text, q);
  return reverse && text.includes(reverse) ? 4 : -1;
}

// ── 医学影像 · 权威 CT 教程 / 图谱笔记 / 表格笔记 ─────────────────
async function renderRadiology() {
  const content = document.querySelector("#content");
  if (!content) return;
  let data = null;
  try { data = await loadData("content_radiology"); } catch (e) { data = null; }
  const tutorials = (data && data.tutorials) || [];
  const books = (data && data.books) || [];

  const tabs = [];
  tutorials.forEach((t, i) => tabs.push({ kind: "tut", idx: i, label: t.title, count: t.pages.length, sub: t.sub || "" }));
  books.forEach((b, i) => tabs.push({ kind: "book", idx: i, label: b.short, count: b.pages.length, sub: b.title || "" }));

  if (!tabs.length) { content.innerHTML = '<div class="empty">医学影像板块暂无内容</div>'; return; }

  let tab = state.radiologyTab | 0;
  if (tab < 0 || tab >= tabs.length) tab = 0;
  const curTab = tabs[tab];
  let zoom = Number(state.radiologyZoom) || 1;
  if (zoom < 0.5) zoom = 1;
  if (zoom > 3) zoom = 3;

  const tabsHtml = tabs.map((t, i) =>
    `<button type="button" class="rad-tab${i === tab ? " active" : ""}" data-rad-tab="${i}">${esc(t.label)}<i>${t.count}</i></button>`
  ).join("");

  // ── 选择数据源 ──
  let doc, pages, isTut = curTab.kind === "tut";
  if (isTut) {
    doc = tutorials[curTab.idx];
    pages = doc.pages;
  } else {
    doc = books[curTab.idx];
    pages = doc.pages;
  }
  const total = pages.length;
  let pn = state.radiologyPage | 0;
  if (pn < 1 || pn > total) pn = 1;
  const page = pages[pn - 1];

  // ── 侧栏（教程=页列表；书=章节）──
  let sideHtml = "";
  if (isTut) {
    sideHtml = `<div class="rad-side-title">目录</div>` + pages.map((p) =>
      `<button type="button" class="rad-ch${p.n === pn ? " active" : ""}" data-rad-page="${p.n}">
        <span>${esc(p.titleZh || p.title)}</span><i>${p.n}</i></button>`).join("");
  } else {
    const chapters = doc.chapters || [];
    const curCh = chapters.find((c) => pn >= c.start && pn <= c.end) || null;
    sideHtml = `<div class="rad-side-title">章节</div>` + chapters.map((c) =>
      `<button type="button" class="rad-ch${curCh === c ? " active" : ""}" data-rad-ch="${c.start}">
        <span>${esc(c.name)}</span><i>${c.start}-${c.end}</i></button>`).join("");
  }

  const q = (state.radiologyQuery || "").trim();
  let hitsHtml = "";
  if (q) {
    const hits = [];
    for (const p of pages) {
      const t = p.text || "";
      const i = t.toLowerCase().indexOf(q.toLowerCase());
      if (i >= 0) hits.push({ n: p.n, snip: t.slice(Math.max(0, i - 18), i + 44).replace(/\n/g, " ") });
      if (hits.length >= 40) break;
    }
    hitsHtml = hits.length
      ? hits.map((h) => `<button type="button" class="rad-hit" data-rad-page="${h.n}"><b>第 ${h.n} 页</b>${esc(h.snip)}</button>`).join("")
      : '<div class="rad-no">未找到「' + esc(q) + '」</div>';
  }

  const head = `
    <div class="rad-toolbar">
      <div class="rad-head">
        <div class="rad-title">医学影像学</div>
        <div class="rad-tabs">${tabsHtml}</div>
      </div>
      <div class="rad-sub">${esc(isTut ? (doc.title + " · " + (doc.sub || "") + " · 来源 Radiology Masterclass") : doc.title)} · 共 ${total} 页</div>
    </div>`;

  const viewer = `
    <div class="rad-viewer">
      <button type="button" class="rad-nav" data-rad-page="${pn - 1}"${pn <= 1 ? " disabled" : ""}>‹ 上一页</button>
      <div class="rad-pos">第 ${pn} / ${total} 页</div>
      <div class="rad-zoom">
        <button type="button" class="rad-zbtn" data-rad-zoom="-1" title="缩小">－</button>
        <span class="rad-zlabel" id="radZoomLabel">${Math.round(zoom * 100)}%</span>
        <button type="button" class="rad-zbtn" data-rad-zoom="1" title="放大">＋</button>
        <button type="button" class="rad-zbtn" data-rad-zoom="0" title="适应宽度">适应</button>
      </div>
      <button type="button" class="rad-nav" data-rad-page="${pn + 1}"${pn >= total ? " disabled" : ""}>下一页 ›</button>
    </div>`;

  const pageNav = `
    <div class="rad-page-nav">
      <input type="number" class="rad-jump" id="radJump" min="1" max="${total}" value="${pn}">
      <button type="button" class="rad-nav" id="radGo">跳转</button>
      <span class="rad-hint">← → 翻页 · 点击图片放大</span>
    </div>`;

  let mainHtml;
  if (isTut) {
    const paras = String(page.text || "").split("\n").map((s) => s.trim()).filter(Boolean);
    const imgs = (page.images || []).map((src, k) =>
      `<figure class="rad-fig"><img src="${esc(src)}" class="rad-art-img" data-rad-zimg="${k}" alt="${esc(page.titleZh || page.title)} 图 ${k + 1}" loading="lazy"></figure>`).join("");
    mainHtml = `
      <div class="rad-main">
        ${viewer}
        <div class="rad-art" id="radArt">
          <h2 class="rad-art-title">${esc(page.titleZh || page.title)}<small>${esc(page.title)}</small></h2>
          ${paras.slice(0, 7).map((s) => `<p>${esc(s)}</p>`).join("")}
          ${imgs ? `<div class="rad-figs">${imgs}</div>` : ""}
          ${paras.slice(7).map((s) => `<p>${esc(s)}</p>`).join("")}
        </div>
        ${pageNav}
      </div>`;
  } else {
    mainHtml = `
      <div class="rad-main">
        ${viewer}
        <div class="rad-page" id="radPageBox">
          <img src="${esc(page.img)}" id="radPageImg" alt="${esc(doc.short)} 第 ${pn} 页" style="width:${Math.round(zoom * 100)}%" loading="lazy">
        </div>
        ${pageNav}
      </div>`;
  }

  content.innerHTML = `
    <div class="rad-wrap">
      ${head}
      <div class="rad-layout">
        <div class="rad-side">
          ${sideHtml}
          <div class="rad-side-title rad-side-title2">全文搜索</div>
          <input type="search" class="rad-search" id="radSearch" placeholder="输入关键词" value="${esc(q)}">
          <div class="rad-hits">${hitsHtml}</div>
        </div>
        ${mainHtml}
      </div>
      <div class="rad-mask" id="radMask"><img alt=""><span class="rad-mask-tip">点击图片可切换放大 · 点击空白处关闭</span></div>
    </div>`;

  // 页签
  content.querySelectorAll("[data-rad-tab]").forEach((b) => b.addEventListener("click", () => {
    state.radiologyTab = Number(b.dataset.radTab);
    state.radiologyPage = 1;
    state.radiologyQuery = "";
    renderModule();
  }));
  // 章节 / 页码
  content.querySelectorAll("[data-rad-ch]").forEach((b) => b.addEventListener("click", () => {
    state.radiologyPage = Number(b.dataset.radCh); renderModule();
  }));
  content.querySelectorAll("[data-rad-page]").forEach((b) => b.addEventListener("click", () => {
    const n = Number(b.dataset.radPage);
    if (n >= 1 && n <= total) { state.radiologyPage = n; renderModule(); }
  }));

  // 缩放
  const artImgs = Array.from(content.querySelectorAll(".rad-art-img"));
  const pageImg = content.querySelector("#radPageImg");
  const labelEl = content.querySelector("#radZoomLabel");
  const applyZoom = (z) => {
    zoom = Math.max(0.5, Math.min(3, Math.round(z * 10) / 10));
    state.radiologyZoom = zoom;
    if (labelEl) labelEl.textContent = Math.round(zoom * 100) + "%";
    if (pageImg) pageImg.style.width = Math.round(zoom * 100) + "%";
    artImgs.forEach((im) => { im.style.width = Math.round(zoom * 100) + "%"; });
  };
  content.querySelectorAll("[data-rad-zoom]").forEach((b) => b.addEventListener("click", () => {
    const d = Number(b.dataset.radZoom);
    applyZoom(d === 0 ? 1 : zoom + d * 0.1);
  }));
  artImgs.forEach((im) => { im.style.width = Math.round(zoom * 100) + "%"; });

  // 全屏
  const mask = content.querySelector("#radMask");
  const maskImg = mask && mask.querySelector("img");
  const openMask = (src) => {
    if (!mask || !maskImg) return;
    maskImg.src = src; mask.classList.remove("zoomed"); mask.classList.add("show");
  };
  if (mask && maskImg) {
    if (pageImg) pageImg.addEventListener("click", () => openMask(pageImg.src));
    artImgs.forEach((im) => im.addEventListener("click", () => openMask(im.src)));
    maskImg.addEventListener("click", (e) => { e.stopPropagation(); mask.classList.toggle("zoomed"); });
    mask.addEventListener("click", () => mask.classList.remove("show"));
  }

  const jump = content.querySelector("#radJump");
  const go = content.querySelector("#radGo");
  if (jump && go) go.addEventListener("click", () => {
    const n = Number(jump.value);
    if (n >= 1 && n <= total) { state.radiologyPage = n; renderModule(); }
  });
  const search = content.querySelector("#radSearch");
  if (search) {
    let timer = null;
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.radiologyQuery = search.value;
        const pos = search.selectionStart;
        renderModule();
        const s2 = document.querySelector("#radSearch");
        if (s2) { s2.focus(); s2.setSelectionRange(pos, pos); }
      }, 320);
    });
  }
  if (renderRadiology._key) document.removeEventListener("keydown", renderRadiology._key);
  renderRadiology._key = (e) => {
    const c = document.querySelector("#content");
    if (!c || c.dataset.module !== "radiology") return;
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if (e.key === "ArrowLeft" && pn > 1) { state.radiologyPage = pn - 1; renderModule(); }
    if (e.key === "ArrowRight" && pn < total) { state.radiologyPage = pn + 1; renderModule(); }
  };
  document.addEventListener("keydown", renderRadiology._key);
}

// ── 手机端：所有板块 列表→详情 单屏切换 ──────────────────
(function __mobileRowDelegate() {
  document.addEventListener("click", (e) => {
    if (window.innerWidth >= 860) return;
    const row = e.target && e.target.closest ? e.target.closest(".list-row, .tool-row, .guide-row") : null;
    if (!row) return;
    const c = document.querySelector("#content");
    if (!c) return;
    c.dataset.ordersMobile = "detail";

    window.scrollTo(0, 0);
  });
  // 切模块时重置为列表
  let __lastModule = null;
  setInterval(() => {
    const c = document.querySelector("#content");
    if (!c) return;
    const m = c.dataset.module || "";
    if (m !== __lastModule) { __lastModule = m; if (window.innerWidth < 860) c.dataset.ordersMobile = "list"; }
  }, 400);
})();

// ── 手机端：悬浮返回按钮（不被面板重绘影响） ─────────────
(function __mobileFloatBack() {
  let btn = null;
  function ensure() {
    if (btn) return btn;
    btn = document.createElement("button");
    btn.id = "mobileBackBtn";
    btn.textContent = "← 返回列表";
    btn.style.cssText = "padding:7px 12px;border-radius:8px;border:1px solid #cfdcd9;background:#fff;font-size:13px;display:none;margin-left:auto;";
    btn.addEventListener("click", () => {
      const c = document.querySelector("#content");
      if (c) c.dataset.ordersMobile = "list"; document.querySelectorAll(".drugs-items, .drugs-detail").forEach(function(el){ el.style.removeProperty("display"); });
      btn.style.display = "none";
      window.scrollTo(0, window.__listScrollY || 0);
    });
    return btn;
  }
  setInterval(() => {
    if (window.innerWidth >= 860) { if (btn) btn.style.display = "none"; return; }
    const c = document.querySelector("#content");
    const detail = c && c.dataset.ordersMobile === "detail";
    const b = ensure();
    const head = document.querySelector("#content .page-actions") || document.querySelector("#content .page-head");
    if (head && b.parentElement !== head) head.appendChild(b);
    b.style.display = detail ? "block" : "none";
  }, 300);
})();

// ── 底部悬浮「回到顶部」按钮 ────────────────────────────
(function __backTopBtn() {
  var btn = null;
  function ensure() {
    if (btn) return btn;
    btn = document.createElement("button");
    btn.id = "backTopBtn";
    btn.textContent = "\u2191 \u56de\u5230\u9876\u90e8";
    btn.style.cssText = "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:9998;padding:9px 18px;border-radius:999px;border:1px solid #cfdcd9;background:#fff;font-size:14px;box-shadow:0 2px 10px rgba(0,0,0,.18);display:none;";
    btn.addEventListener("click", function () {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
      var c = document.querySelector("#content");
      if (c && c.scrollTo) c.scrollTo({ top: 0, behavior: "smooth" });
      document.querySelectorAll(".detail-pane, .order-pane-body, .list-scroll, .tool-detail").forEach(function (el) {
        if (el.scrollTo) el.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    document.body.appendChild(btn);
    return btn;
  }
  setInterval(function () {
    var b = ensure();
    var c = document.querySelector("#content");
    var y = window.scrollY || 0;
    var scrolled = y > 120 || (c && c.scrollTop > 120);
    if (!scrolled) {
      document.querySelectorAll(".detail-pane, .order-pane-body, .list-scroll, .tool-detail").forEach(function (el) {
        if (el.scrollTop > 120) scrolled = true;
      });
    }
    b.style.display = scrolled ? "block" : "none";
  }, 400);
})();
// ── 手机端：左边缘右滑（详情→返回列表；列表→打开菜单）───
(function __edgeSwipeBack() {
  var startX = 0, startY = 0, dragging = false, curX = 0, W = 0;
  var pane = null, EDGE = 18, COMMIT = 0.35, navSwipe = false;
  function contentEl() { return document.querySelector("#content"); }
  function detailMode() { var c = contentEl(); return c && c.dataset.ordersMobile === "detail"; }
  function finishBack() {
    var c = contentEl();
    if (c) c.dataset.ordersMobile = "list";
    var b = document.getElementById("mobileBackBtn");
    if (b) b.style.display = "none";
    if (pane) { pane.style.cssText = ""; pane = null; }
    window.scrollTo(0, window.__listScrollY || 0);
  }
  function cancelDrag() {
    if (!pane) return;
    var p = pane;
    pane = null;
    p.style.transition = "transform .2s ease";
    p.style.transform = "";
    setTimeout(function () {
      p.style.cssText = "";
      var c = contentEl();
      if (c) c.dataset.ordersMobile = "detail";
    }, 220);
  }
  function setupDrag() {
    var c = contentEl();
    pane = document.querySelector("#content .detail-pane, #content .tool-detail");
    if (!c || !pane) return false;
    var holder = pane.parentElement;
    if (holder && (!holder.style.position || holder.style.position === "static")) holder.style.position = "relative";
    document.querySelectorAll("#content .drugs-items, #content .labs-items").forEach(function (x) { x.style.removeProperty("display"); });
    c.dataset.ordersMobile = "list";
    pane.style.setProperty("display", "block", "important");
    pane.style.position = "absolute";
    pane.style.top = "0";
    pane.style.left = "0";
    pane.style.width = "100%";
    pane.style.zIndex = "20";
    pane.style.background = "#fff";
    pane.style.transition = "";
    return true;
  }
  document.addEventListener("touchstart", function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    var t = e.touches[0];
    if (t.clientX > EDGE) return;
    if (detailMode()) {
      if (!setupDrag()) return;
      dragging = true; startX = t.clientX; startY = t.clientY; curX = 0;
      W = window.innerWidth || 375;
    } else {
      var ae = document.getElementById("app");
      if (ae && ae.classList.contains("nav-open")) return;
      navSwipe = true; startX = t.clientX; startY = t.clientY;
    }
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (navSwipe) {
      var t0 = e.touches[0];
      var ndx = t0.clientX - startX, ndy = t0.clientY - startY;
      if (ndx > 70 && Math.abs(ndy) < 50) {
        navSwipe = false;
        var ae = document.getElementById("app");
        if (ae) ae.classList.add("nav-open");
      }
      return;
    }
    if (!dragging || !pane) return;
    var t = e.touches[0];
    var dx = t.clientX - startX, dy = t.clientY - startY;
    if (Math.abs(dy) > 60 && Math.abs(dy) > dx) { dragging = false; cancelDrag(); return; }
    if (dx < 0) dx = 0;
    curX = dx;
    pane.style.transform = "translateX(" + dx + "px)";
  }, { passive: true });
  document.addEventListener("touchend", function () {
    if (navSwipe) { navSwipe = false; return; }
    if (!dragging) return;
    dragging = false;
    if (!pane) return;
    if (curX > W * COMMIT) {
      var p = pane;
      p.style.transition = "transform .18s ease";
      p.style.transform = "translateX(" + W + "px)";
      setTimeout(function () { finishBack(); }, 190);
    } else cancelDrag();
    curX = 0;
  }, { passive: true });
  document.addEventListener("touchcancel", function () { navSwipe = false; if (dragging) { dragging = false; cancelDrag(); } }, { passive: true });
})();
// ── 手机端：点击菜单外区域收起侧边菜单 ────────────────────
(function __closeNavOnOutsideClick() {
  document.addEventListener("click", function (e) {
    var a = document.getElementById("app");
    if (!a || !a.classList.contains("nav-open")) return;
    var t = e.target;
    if (t && t.closest && t.closest(".sidebar")) return;
    if (t && t.closest && t.closest("[data-action='toggle-nav']")) return;
    a.classList.remove("nav-open");
  }, true);
})();

// ── 手机端：记住列表滚动位置（右滑返回时恢复）──────────────
(function __rememberListScroll() {
  window.__listScrollY = 0;
  window.addEventListener("scroll", function () {
    var c = document.querySelector("#content");
    if (!c) return;
    if (c.dataset.ordersMobile === "detail") return;
    window.__listScrollY = window.scrollY || 0;
  }, { passive: true });
})();

// ── 手机端：双指内捏 → 恢复页面缩放 ──────────────────────
(function __pinchResetZoom() {
  var startDist = 0, busy = false;
  function dist(t) {
    var a = t[0], b = t[1];
    return Math.sqrt(Math.pow(a.clientX - b.clientX, 2) + Math.pow(a.clientY - b.clientY, 2));
  }
  function resetZoom() {
    var mv = document.querySelector('meta[name="viewport"]');
    var base = "width=device-width, initial-scale=1";
    if (mv) {
      mv.setAttribute("content", base + ", maximum-scale=1");
      setTimeout(function () { mv.setAttribute("content", base); }, 150);
    }
    try { window.scrollTo(window.scrollX || 0, window.scrollY || 0); } catch (e) {}
  }
  document.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 2) startDist = dist(e.touches);
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (busy || !e.touches || e.touches.length !== 2 || !startDist) return;
    var d = dist(e.touches);
    if (d < startDist * 0.78) {
      busy = true;
      resetZoom();
      setTimeout(function () { busy = false; }, 500);
    }
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (!e.touches || e.touches.length < 2) startDist = 0;
  }, { passive: true });
})();
// ── 症状鉴别：保存/取消 用事件委托（避免重渲染后按钮失效）──
document.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  if (t.closest("[data-action='symptom-save']")) { saveSymptomEdit(); return; }
  if (t.closest("[data-action='symptom-cancel']")) { state.symptomEditing = false; renderModule(); }
});

// ── 速查工具：保存/取消 用事件委托 ───────────────────────
document.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  if (t.closest("[data-action='tool-save']")) { saveToolEdit(); return; }
  if (t.closest("[data-action='tool-cancel']")) { state.toolEditing = false; renderModule(); }
});

// ── 悬浮球 → 主窗口导航（启动器通过 evaluate_js 调用）────────────
window.__navTo = function (moduleId, query) {
  const queryKeyOf = {
    clinical_orders: "orders", symptom_differential: "symptom_differential", guidelines: "guidelines",
    procedures: "procedures", drugs: "drugs", outpatient: "outpatient", inpatient: "inpatient",
    medical_docs: "docs", emergency: "emergency", labs: "labs", public_health: "public_health",
    tool_library: "tool",
  };
  try {
    if (moduleId && MODULES.some((m) => m.id === moduleId)) {
      const key = queryKeyOf[moduleId];
      if (key && query) state.query[key] = query;
      switchModule(moduleId);
      if (query) {
        setTimeout(() => {
          const input = document.querySelector("#content input[id$='-search']");
          if (input && !input.value) { input.value = query; input.dispatchEvent(new Event("input", { bubbles: true })); }
        }, 260);
      }
    }
  } catch (e) { /* 忽略 */ }
};

// ── 常用医嘱 · 泉州一院常用药医嘱汇总（16 单稿合并版）─────────────
function commonOrderRowsHtml(rows) {
  if (!rows || !rows.length) return "";
  return rows.map((r) => {
    if (!r) return "";
    // 结构化显示：主行 = 药名 + 剂量；次行 = 频次/途径/备注
    const name = r.name || r.raw || "";
    const dose = r.dose || "";
    const freq = r.freq || "";
    const route = r.route || "";
    const note = r.note || "";
    const extra = (r.extra || []).join(" · ");
    const tags = [];
    if (r.solvent) tags.push(`<span class="co-tag co-solvent">溶媒：${esc(r.solvent)}</span>`);
    if (freq) tags.push(`<span class="co-tag co-freq">${esc(freq)}</span>`);
    if (route) tags.push(`<span class="co-tag co-route">${esc(route)}</span>`);
    if (note) tags.push(`<span class="co-tag co-note">${esc(note)}</span>`);
    if (extra) tags.push(`<span class="co-tag co-extra">${esc(extra)}</span>`);
    const kids = Array.isArray(r.children) ? r.children : [];
    const kidSx = kids.map((c) => [c.name, c.dose, c.freq, c.route, c.note, (c.extra || []).join(" ")].join(" ")).join(" ");
    const sx = [name, dose, freq, route, note, extra, r.solvent || "", kidSx].join(" ").toLowerCase();
    const kidHtml = kids.length ? `<div class="co-children">${commonOrderRowsHtml(kids)}</div>` : "";
    return `<div class="co-row${kids.length ? " co-parent" : ""}" data-sx="${esc(sx)}"><div class="co-name">${esc(name)}${dose ? `<span class="co-dose">${esc(dose)}</span>` : ""}</div>${tags.length ? `<div class="co-meta">${tags.join("")}</div>` : ""}${kidHtml}</div>`;
  }).join("");
}

function commonOrderDetailHtml(data) {
  const overview = data.overview || [];
  const parts = data.parts || [];
  const totalRows = parts.reduce((sum, p) => sum + (p.groups || []).reduce((n, g) => n + (g.rows ? g.rows.length : 0), 0), 0);

  const introHtml = (data.intro || []).map((t) => `<div class="co-intro">${esc(t)}</div>`).join("");

  const overviewHtml = "";

  const tocHtml = `<div class="co-block"><h3 class="co-block-title">目录 · 16 个部分</h3>
    <div class="co-toc">${parts.map((p, pi) => `<button class="co-toc-item" data-co-part="${pi}">${esc(p.title)}</button>`).join("")}</div></div>`;

  const partsHtml = parts.map((p, pi) => `
    <div class="co-part" data-co-part-block="${pi}" id="co-part-${pi}" data-sx="${esc(String(p.title || "").toLowerCase())}">
      <h2 class="co-part-title"><span class="co-part-no">${pi + 1}</span>${esc(p.title)}</h2>
      ${(p.groups || []).map((g, gi, arr) => {
        const prevSec = gi > 0 ? (arr[gi - 1].section || "") : "";
        const sec = g.section || "";
        const showSec = sec && sec !== prevSec;
        return `${showSec ? `<div class="co-section">${esc(sec)}</div>` : ""}
        <div class="co-group" data-sx="${esc(String(g.title || "").toLowerCase())}">
          <div class="co-group-title">${esc(g.title)}${g.stars ? `<span class="co-stars">${"★".repeat(Math.min(5, g.stars))}</span>` : ""}</div>
          ${(g.prefix || []).length ? `<div class="co-prefix">${g.prefix.map((x) => esc(x)).join(" · ")}</div>` : ""}
          <div class="co-rows">${commonOrderRowsHtml(g.rows)}</div>
        </div>`;
      }).join("")}
    </div>`).join("");

  return `<div class="co-wrap">
    <div class="co-head">
      <h2 class="co-title">${esc(data.title || "常用医嘱")}</h2>
      <div class="co-sub">共 ${parts.length} 个部分 · ${parts.reduce((n, p) => n + (p.groups || []).length, 0)} 个类目 · ${totalRows} 条医嘱</div>
      ${introHtml}
    </div>
    ${tocHtml}
    ${overviewHtml}
    ${partsHtml}
  </div>`;
}

function renderCommonOrders() {
  const content = document.querySelector("#content");
  const data = DATA["content_common_orders"];
  if (!data) {
    content.innerHTML = `<div class="loading"><div><div class="spinner"></div>正在载入常用医嘱</div></div>`;
    loadContent("common_orders").then(() => {
      if (state.currentModule === "common_orders") renderModule();
    });
    return;
  }
  content.innerHTML = `${pageHead("常用医嘱", "泉州一院常用药医嘱汇总（16 单稿合并版）· 按部分 / 类目查阅，支持搜索", '<button class="outline-btn" data-action="copy-detail">复制当前</button>')}
  <div class="panel co-panel">
    <div class="co-searchbar"><span class="co-search-icon">⌕</span><input id="co-keyword" class="co-search-input" placeholder="搜索药名、类目或备注（如 头孢、乌拉地尔、静推）" autocomplete="off"><span class="co-search-count" id="co-keyword-count"></span></div>
    <div class="co-scroll" id="co-scroll">${commonOrderDetailHtml(data)}</div>
  </div>`;

  // 目录点击 → 滚动到对应部分
  content.querySelectorAll("[data-co-part]").forEach((button) => button.addEventListener("click", () => {
    const target = document.getElementById("co-part-" + button.dataset.coPart);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }));

  // 搜索
  const searchInput = document.querySelector("#co-keyword");
  const countEl = document.querySelector("#co-keyword-count");
  const applyFilter = () => {
    const q = String(searchInput.value || "").trim().toLowerCase();
    const compact = q.replace(/\s+/g, "");
    const rows = content.querySelectorAll(".co-row");
    const groups = content.querySelectorAll(".co-group");
    const parts = content.querySelectorAll(".co-part");
    if (!q) {
      content.querySelectorAll(".co-hide").forEach((el) => el.classList.remove("co-hide"));
      if (countEl) countEl.textContent = "";
      return;
    }
    let hits = 0;
    // 先按行匹配
    rows.forEach((row) => {
      const sx = row.getAttribute("data-sx") || "";
      const hit = sx.includes(q) || (compact && sx.replace(/\s+/g, "").includes(compact));
      row.classList.toggle("co-hide", !hit);
      if (hit) hits += 1;
    });
    // 父行：有可见子行时父行保留
    rows.forEach((row) => {
      if (!row.classList.contains("co-parent")) return;
      const anyKid = Array.from(row.querySelectorAll(".co-row")).some((k) => !k.classList.contains("co-hide"));
      if (anyKid) row.classList.remove("co-hide");
      else if (!row.getAttribute("data-sx").includes(q)) row.classList.add("co-hide");
    });
    // 组：类目名命中 → 组内全显示
    groups.forEach((group) => {
      const gsx = group.getAttribute("data-sx") || "";
      const groupHit = gsx.includes(q) || (compact && gsx.replace(/\s+/g, "").includes(compact));
      const anyRow = Array.from(group.querySelectorAll(".co-row")).some((r) => !r.classList.contains("co-hide"));
      const visible = groupHit || anyRow;
      group.classList.toggle("co-hide", !visible);
      if (groupHit) {
        group.querySelectorAll(".co-row").forEach((r) => r.classList.remove("co-hide"));
        hits += group.querySelectorAll(".co-row").length;
      }
    });
    // 部分：标题命中或组可见
    parts.forEach((part) => {
      const psx = part.getAttribute("data-sx") || "";
      const partHit = psx.includes(q) || (compact && psx.replace(/\s+/g, "").includes(compact));
      const anyGroup = Array.from(part.querySelectorAll(".co-group")).some((g) => !g.classList.contains("co-hide"));
      const visible = partHit || anyGroup;
      part.classList.toggle("co-hide", !visible);
      if (partHit && !anyGroup) {
        part.querySelectorAll(".co-group").forEach((g) => g.classList.remove("co-hide"));
        part.querySelectorAll(".co-row").forEach((r) => r.classList.remove("co-hide"));
        hits += part.querySelectorAll(".co-row").length;
      }
    });
    if (countEl) countEl.textContent = hits ? ("找到 " + hits + " 条") : "没有匹配内容";
  };
  searchInput?.addEventListener("input", applyFilter);
  searchInput?.addEventListener("keydown", (event) => { if (event.key === "Escape") { searchInput.value = ""; applyFilter(); } });
}

// ── 低分辨率自适应缩放：窗口变小时整体等比缩小，内容能装下 ──
function applyAutoZoom() {
  const el = document.getElementById("app");
  if (!el) return;
  const w = window.innerWidth || 1440;
  // 手机端（≤860）不缩放，按原尺寸显示
  const isMobile = w <= 860 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || "");
  let z = 1;
  if (!isMobile) {
    if (w < 900) z = 0.78;
    else if (w < 1050) z = 0.82;
    else if (w < 1200) z = 0.88;
    else if (w < 1340) z = 0.93;
  }
  if (z === 1) {
    el.style.zoom = "";
    el.style.height = "";
    el.style.width = "";
    document.documentElement.style.removeProperty("--app-vh");
    return;
  }
  el.style.zoom = String(z);
  // zoom 会把尺寸一起缩小：用窗口像素值除以 z，换算回正好铺满
  el.style.width = (window.innerWidth / z) + "px";
  el.style.height = (window.innerHeight / z) + "px";
  // 内部 .app-shell / .workspace 写的是 100vh，zoom 后会变小 → 用 --vh 变量让它等于缩放后的窗口高
  document.documentElement.style.setProperty("--app-vh", (window.innerHeight / z) + "px");
}
window.addEventListener("resize", applyAutoZoom);
window.addEventListener("DOMContentLoaded", applyAutoZoom);
applyAutoZoom();
