/* Assignment 3 trainer (FENMS 0121, weeks 6-8): coding with an in-browser C++ compiler, algorithm
   tracing, and the LMS practice questions. All state lives in localStorage of this browser only. */
(function () {
"use strict";

/* ====================================================================== storage */
const KEY = "ibu-dsa-a3-trainer-v1";
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
saved.code = saved.code || {};
saved.trace = saved.trace || {};
saved.practice = saved.practice || {};
let persistTimer = null;
function persist() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }, 150);
}
window.addEventListener("pagehide", () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} });

/* ====================================================================== theme */
const root = document.documentElement;
try { const t = localStorage.getItem(KEY + "-theme"); if (t) root.dataset.theme = t; } catch (e) {}
document.getElementById("themeBtn").addEventListener("click", () => {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem(KEY + "-theme", root.dataset.theme); } catch (e) {}
  if (window.monaco && window.monaco.editor) window.monaco.editor.setTheme(root.dataset.theme === "dark" ? "a3-dark" : "a3-light");
});
const saverBtn = document.getElementById("battery-saver");
function paintSaver(on) { root.dataset.batterySaver = on ? "true" : "false"; saverBtn.setAttribute("aria-pressed", on); saverBtn.textContent = "Battery saver: " + (on ? "on" : "off"); }
try { paintSaver(localStorage.getItem(KEY + "-saver") === "1"); } catch (e) { paintSaver(false); }
saverBtn.addEventListener("click", () => {
  const on = root.dataset.batterySaver !== "true"; paintSaver(on);
  try { localStorage.setItem(KEY + "-saver", on ? "1" : "0"); } catch (e) {}
});

/* ====================================================================== helpers */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const newSeed = () => (Math.random() * 4294967295) >>> 0 || 7;
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const RI = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const ICON = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
};
function verdictHtml(ok, text) {
  return `<div class="verdict ${ok ? "ok" : "no"}">${ok ? ICON.ok : ICON.no}<span>${esc(text)}</span></div>`;
}
function setStateBadge(el, status) {
  el.className = "state" + (status ? " " + status : "");
  el.textContent = status === "correct" ? "Correct" : status === "incorrect" ? "Incorrect" : status === "answered" ? "Answer saved" : status === "seen" ? "Answer viewed" : "Not complete";
}

/* ====================================================================== tabs */
const tabs = [...document.querySelectorAll(".tab")];
const mounted = {};
function showTab(name) {
  tabs.forEach((t) => {
    const on = t.dataset.tab === name;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    document.getElementById("panel-" + t.dataset.tab).hidden = !on;
  });
  saved.tab = name; persist();
  if (!mounted[name]) { mounted[name] = true; ({ code: mountCodeTab, trace: mountTraceTab, practice: mountPracticeTab })[name](); }
  if (name === "code" || name === "practice") Cxx.maybeAutoWarm();
  if (name === "practice") refreshPracticeEditor();
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => showTab(t.dataset.tab));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    n.focus(); showTab(n.dataset.tab);
  });
});

/* ====================================================================== C++ compiler client */
const Cxx = (() => {
  // the Coding and the Practice tab each show a copy of the compiler box
  const boxes = [...document.querySelectorAll(".compiler[data-cxx]")];
  const part = (sel) => boxes.map((b) => $(sel, b));
  const stateEls = part(".cstate"), bars = part(".bar"), barFills = part(".bar i"), loadBtns = part(".cload"), notes = part(".cnote");
  const CACHED = KEY + "-compiler-loaded";
  let worker = null, ready = false, warming = null, job = null, seq = 0;
  const queue = [];

  function ui(state, text, pct) {
    boxes.forEach((box, i) => {
      box.classList.remove("loading", "ready", "failed");
      if (state) box.classList.add(state);
      stateEls[i].textContent = text;
      bars[i].hidden = pct === undefined;
      if (pct !== undefined) barFills[i].style.width = Math.max(2, pct) + "%";
      loadBtns[i].hidden = state === "ready" || state === "loading";
    });
  }
  function spawn() {
    worker = new Worker("cxx-worker.js", { type: "module" });
    worker.onmessage = onMessage;
    worker.onerror = (e) => { failAll("The compiler worker could not start" + (e && e.message ? ": " + e.message : ".")); };
  }
  function onMessage(e) {
    const m = e.data;
    if (m.type === "progress") {
      const pct = m.total ? Math.round((m.done / m.total) * 100) : 0;
      ui("loading", `Downloading the compiler… ${pct}%`, pct);
      return;
    }
    if (m.type === "ready") {
      ready = true; ui("ready", "Ready");
      try { localStorage.setItem(CACHED, "1"); } catch (err) {}
      if (warming) { warming.resolve(); warming = null; }
      pump();
      return;
    }
    if (m.type === "error" && !job) { failAll(m.message); return; }
    if (!job || m.id !== job.id) return;
    if (m.type === "compiled") {
      ready = true; ui("ready", "Ready");
      try { localStorage.setItem(CACHED, "1"); } catch (err) {}
      job.compile = { ok: m.ok, stderr: m.stderr, ms: m.ms };
      job.onUpdate && job.onUpdate({ phase: "running" });
      if (!m.ok) finish(); else arm();
    } else if (m.type === "test-start") { job.running = m.i; arm(); }
    else if (m.type === "test") { job.results[m.i] = m; }
    else if (m.type === "done") { finish(); }
    else if (m.type === "error") { const j = job; job = null; clearTimeout(j.timer); j.reject(new Error(m.message)); restart(); pump(); }
  }
  function arm() {
    clearTimeout(job.timer);
    job.timer = setTimeout(() => {
      const j = job; if (!j) return;
      if (j.running !== undefined) j.results[j.running] = { timeout: true };
      for (let i = 0; i < j.tests; i++) if (!j.results[i]) j.results[i] = { skipped: true };
      restart();
      finish();
    }, 4000);
  }
  function restart() {
    if (worker) worker.terminate();
    worker = null; ready = false;
    ui("", "Restarting after a stopped program…");
    // load a fresh worker right away (the compiler itself is cached), so the box does not stay on "Restarting"
    setTimeout(() => { if (!worker && !job && !queue.length) warm().catch(() => {}); }, 0);
  }
  function finish() {
    const j = job; job = null; clearTimeout(j.timer);
    j.resolve({ compile: j.compile, results: j.results });
    pump();
  }
  function failAll(msg) {
    ui("failed", "Could not load the compiler");
    notes.forEach((note) => { note.textContent = "The compiler is downloaded from cdn.jsdelivr.net (or unpkg.com) the first time, so an internet connection is needed once. " + (msg || ""); });
    if (worker) worker.terminate();
    worker = null; ready = false;
    if (warming) { warming.reject(new Error(msg)); warming = null; }
    if (job) { const j = job; job = null; clearTimeout(j.timer); j.reject(new Error(msg)); }
    while (queue.length) queue.shift().reject(new Error(msg));
  }
  function warm() {
    if (ready) return Promise.resolve();
    if (warming) return warming.promise;
    if (!worker) spawn();
    let resolve, reject;
    const promise = new Promise((a, b) => { resolve = a; reject = b; });
    warming = { promise, resolve, reject };
    ui("loading", "Loading the compiler…", 0);
    worker.postMessage({ type: "warm" });
    return promise;
  }
  function pump() {
    if (job || !queue.length) return;
    if (!worker) spawn();
    if (warming) return; // run after warm-up
    job = queue.shift();
    if (!ready) ui("loading", "Loading the compiler…", 0);
    worker.postMessage({ type: "run", id: job.id, source: job.source, tests: job.tests });
  }
  function run(source, tests, onUpdate) {
    return new Promise((resolve, reject) => {
      queue.push({ id: ++seq, source, tests, onUpdate, resolve, reject, results: new Array(tests).fill(null) });
      pump();
    });
  }
  loadBtns.forEach((b) => b.addEventListener("click", () => { warm().catch(() => {}); }));
  function maybeAutoWarm() {
    let cached = false;
    try { cached = localStorage.getItem(CACHED) === "1"; } catch (e) {}
    const saveData = navigator.connection && navigator.connection.saveData;
    if (cached && !saveData) warm().catch(() => {});
  }
  return { run, warm, maybeAutoWarm, isReady: () => ready };
})();


/* ====================================================================== CODING (shared) */
const BANK = window.CODE_BANK;
const LAB_TASKS = BANK.tasks.filter((t) => t.kind === "lab");
const TASK_BY_ID = Object.fromEntries(BANK.tasks.map((t) => [t.id, t]));
const GAP = "// ??? missing line";

function makeGaps(solution, seed) {
  const lines = solution.replace(/\n+$/, "").split("\n");
  const firstBrace = lines.findIndex((l) => l.includes("{"));
  const cands = [];
  lines.forEach((l, i) => {
    const t = l.trim();
    if (i <= firstBrace) return;
    if (!t || /^[{}]+;?$/.test(t) || t === "} else {" || t === "else {" || t.startsWith("//") || t === "};") return;
    cands.push(i);
  });
  const r = rng(seed);
  const want = Math.min(cands.length, r() < 0.45 ? 1 : r() < 0.6 ? 2 : 3);
  const chosen = new Set();
  while (chosen.size < want) chosen.add(cands[Math.floor(r() * cands.length)]);
  const text = lines.map((l, i) => chosen.has(i) ? l.match(/^\s*/)[0] + GAP : l).join("\n") + "\n";
  return { text, gaps: [...chosen].sort((a, b) => a - b) };
}
function demangle(out) {
  return out.replace(/@@THROW@@([^@]*)@@\n?/g, (m, name) => {
    const mm = name.match(/^St(\d+)(\w+)$/);
    if (mm) name = "std::" + mm[2].slice(0, +mm[1]);
    return `[throws ${name}]`;
  });
}
const norm = (s) => s.replace(/[ \t]+$/gm, "").replace(/\n+$/, "");
function buildSource(task, user) {
  const prefix = task.lib.map((n) => BANK.snippets[n]).join("\n") + "\n";
  const userStart = prefix.split("\n").length; // 1-based line where user code starts
  const userLines = user.split("\n").length;
  let main = "\nint main(int argc, char** argv) {\n    int t = argc > 1 ? std::atoi(argv[1]) : -1;\n    switch (t) {\n";
  task.tests.forEach((t, i) => {
    main += `    case ${i}: {\n${t.code.split("\n").map((l) => "        " + l).join("\n")}\n        break;\n    }\n`;
  });
  main += "    }\n    std::cout << std::flush;\n    return 0;\n}\n";
  return { source: prefix + user + "\n" + main, userStart, userLines };
}
function mapDiagnostics(stderr, userStart, userLines) {
  let txt = stderr.replace(/main\.cpp:(\d+):(\d+)/g, (m, l, c) => {
    l = +l;
    if (l >= userStart && l < userStart + userLines) return `your code, line ${l - userStart + 1}:${c}`;
    if (l < userStart) return `given code (line ${l})`;
    return "test code";
  });
  txt = txt.replace(/^(\s*)(\d+)( \| )/gm, (m, sp, l, bar) => {
    l = +l;
    const shown = l >= userStart && l < userStart + userLines ? String(l - userStart + 1) : "";
    return sp + shown.padStart(l.toString().length, " ") + bar;
  });
  const lines = txt.split("\n");
  if (lines.length > 80) txt = lines.slice(0, 80).join("\n") + "\n…";
  return txt.trim();
}
function friendlyTrap(t) {
  if (/out of bounds/i.test(t)) return "memory access out of bounds (for example an index past the end of an array, or a nullptr was followed).";
  if (/unreachable/i.test(t)) return "the program aborted (for example a function that must return a value reached its end without return).";
  if (/call stack|stack overflow|too much recursion/i.test(t)) return "stack overflow (endless recursion?).";
  return t;
}
const smooth = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/* Renders one coding question into `host` and wires it up.
   slot: "code" | "practice" (each tab keeps its own editor)
   st: saved state object of this question; chrome: { head (html of the .info box), lms (bool) }
   onStatus(): called after the state changed (list dots, counters). */
function mountCode(host, task, st, slot, chrome, onStatus) {
  const myView = ++viewTokens[slot];
  if (editors[slot] && editors[slot].dispose) { editors[slot].dispose(); editors[slot] = null; }
  if (!task.linemodes) st.mode = "method";
  st.mode = st.mode || (task.linemodes ? "lines" : "method");
  st.text = st.text || {};
  st.res = st.res || {};
  if (st.status && !st.res[st.mode]) st.res[st.mode] = st.status;
  st.status = st.res[st.mode] || null;
  st.solved = Object.values(st.res).includes("correct");
  if (task.linemodes && !st.seed) st.seed = newSeed();
  const setResult = (r) => { st.status = r; if (r) st.res[st.mode] = r; else delete st.res[st.mode]; st.solved = Object.values(st.res).includes("correct"); };
  const lms = !!chrome.lms;
  const desc = (task.descHtml || `<p>${esc(task.desc)}</p>`) + (task.descNote ? `<p class="small">${task.descNote.trim()}</p>` : "");
  host.innerHTML = `
  <section class="que${lms ? " lmsq" : ""}">
    ${chrome.head}
    <div class="content">
      <div class="formulation">
        ${desc}
        ${!lms ? '<p class="modehint"></p>' : ""}
        <div class="prompt"><span>Answer:</span><span class="regime">${lms ? "(penalty regime: 0 %)" : task.tests.length + " tests"}</span></div>
      </div>
      ${lms && task.practiceNote ? `<div class="tnote"><b>Trainer note</b>${task.practiceNote}</div>` : ""}
      ${task.show ? `<details class="given"><summary>Given code (already part of the program)</summary><p>This is the course code from the lab. Every other method is already implemented exactly as in the lab, so you can call them.</p><pre><code>${esc(task.show)}</code></pre></details>` : ""}
      ${task.linemodes ? `<div class="modes" role="group" aria-label="Mode"><span class="label">Mode:</span>
        <button class="mode" type="button" data-mode="lines">Missing lines</button>
        <button class="mode" type="button" data-mode="method">Whole method</button></div>` : ""}
      <div class="answer"><div class="editor"><textarea spellcheck="false" aria-label="Your answer"></textarea></div></div>
      <p class="editor-hint">Suggestions pop up while you type: <span class="kbd">↑</span> <span class="kbd">↓</span> to choose, <span class="kbd">Tab</span> or <span class="kbd">Enter</span> to insert, <span class="kbd">Ctrl</span>+<span class="kbd">Space</span> to open them. Type <code>for</code>, <code>while</code>, <code>if</code> or <code>swap</code> for a ready-made template.</p>
      <div class="actions">
        <button class="btn primary check" type="button">Check</button>
        <button class="btn ghost reset" type="button">Reset answer</button>
        <button class="btn ghost newgaps" type="button" hidden>New gaps</button>
      </div>
      <div class="outcome" hidden></div>
      <details class="sol"><summary>Show solution</summary><div class="solbody"></div></details>
    </div>
  </section>`;
  const sec = $(".que", host), out = $(".outcome", sec), stateEl = $(".state", sec);
  const badge = () => setStateBadge(stateEl, st.status || (typeof st.text[st.mode] === "string" ? "answered" : ""));
  badge();

  const starterFor = (mode) => mode === "lines" ? makeGaps(task.solution, st.seed).text : task.starter;
  let revision = 0, warmed = false;
  const ta = $("textarea", sec), edBox = $(".editor", sec);
  let ed = null, decos = null, quiet = false;
  const context = contextWords(task);
  editorContext = context;
  ta.addEventListener("keydown", (e) => { if (e.key === "Tab") { e.preventDefault(); ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); } });
  ta.addEventListener("input", () => onChange());
  ta.addEventListener("focus", () => { editorContext = context; });
  const getVal = () => ed ? ed.getValue() : ta.value;
  function setVal(v) {
    quiet = true;
    if (ed) ed.setValue(v); else ta.value = v;
    quiet = false;
    markGaps();
  }
  function markGaps() {
    if (!ed || !window.monaco) return;
    const model = ed.getModel(), ranges = [];
    for (let i = 1; i <= model.getLineCount(); i++) {
      if (model.getLineContent(i).includes(GAP)) ranges.push({ range: new monaco.Range(i, 1, i, 1), options: { isWholeLine: true, className: "monaco-gap" } });
    }
    if (decos) decos.set(ranges); else decos = ed.createDecorationsCollection(ranges);
  }
  loadMonaco().then((m) => {
    if (myView !== viewTokens[slot]) return; // the user already moved on
    const value = ta.value;
    edBox.innerHTML = '<div class="monaco-host"></div>';
    const mhost = $(".monaco-host", edBox);
    // Suggestions/hovers go in a node on <body>: the glass card's backdrop-filter would make
    // their position:fixed relative to the card, so they jumped once the page was scrolled.
    let overflow = document.getElementById("monaco-overflow");
    if (!overflow) {
      overflow = document.createElement("div");
      overflow.id = "monaco-overflow"; overflow.className = "monaco-editor";
      overflow.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;z-index:60";
      document.body.appendChild(overflow);
    }
    ed = m.editor.create(mhost, {
      value, language: "cpp", theme: monacoTheme(), automaticLayout: true,
      fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace", fontSize: 14, lineHeight: 21,
      tabSize: 4, insertSpaces: true, detectIndentation: false, minimap: { enabled: false },
      scrollBeyondLastLine: false, scrollbar: { alwaysConsumeMouseWheel: false, verticalScrollbarSize: 10 },
      padding: { top: 10, bottom: 10 }, renderLineHighlight: "line", roundedSelection: true,
      quickSuggestions: { other: true, comments: false, strings: false }, suggestOnTriggerCharacters: true,
      wordBasedSuggestions: "off", snippetSuggestions: "top", tabCompletion: "on", acceptSuggestionOnEnter: "on",
      suggest: { showWords: true, preview: true }, autoClosingBrackets: "always", autoClosingQuotes: "always",
      autoIndent: "full", bracketPairColorization: { enabled: true }, fixedOverflowWidgets: true, overflowWidgetsDomNode: overflow,
      ariaLabel: "Your answer (C++ editor)",
    });
    editors[slot] = ed;
    const fit = () => { mhost.style.height = Math.max(240, Math.min(ed.getContentHeight(), 680)) + "px"; ed.layout(); };
    ed.onDidContentSizeChange(fit); fit();
    ed.onDidChangeModelContent(() => { if (!quiet) onChange(); });
    ed.onDidFocusEditorText(() => { editorContext = context; });
    markGaps();
  }).catch(() => { /* keep the plain textarea */ });

  function onChange() {
    revision++;
    st.text[st.mode] = getVal(); st.touched = true;
    setResult(null); out.hidden = true;
    setStateBadge(stateEl, "answered");
    persist(); onStatus(); markGaps();
    if (!warmed) { warmed = true; Cxx.warm().catch(() => {}); }
  }
  function applyMode() {
    revision++;
    const mode = st.mode;
    sec.querySelectorAll(".mode").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    $(".newgaps", sec).hidden = mode !== "lines";
    const hint = $(".modehint", sec);
    if (hint) {
      hint.innerHTML = mode === "lines"
        ? `Some lines were removed and replaced with <code>${esc(GAP)}</code>. Write the missing code in their place.`
        : "Write the whole body so that it behaves exactly like the lab version.";
    }
    setVal(typeof st.text[mode] === "string" ? st.text[mode] : starterFor(mode));
    renderSolution();
  }
  sec.querySelectorAll(".mode").forEach((b) => b.addEventListener("click", () => {
    if (st.mode === b.dataset.mode) return;
    st.mode = b.dataset.mode; st.status = st.res[st.mode] || null; out.hidden = true; persist(); applyMode();
    badge(); onStatus();
  }));
  $(".newgaps", sec).addEventListener("click", () => {
    st.seed = newSeed(); delete st.text.lines; setResult(null); out.hidden = true; persist(); applyMode();
    badge(); onStatus();
  });
  $(".reset", sec).addEventListener("click", () => {
    delete st.text[st.mode]; setResult(null); st.touched = Object.keys(st.text).length > 0; out.hidden = true; persist(); applyMode();
    badge(); onStatus();
  });
  function renderSolution() {
    const gaps = st.mode === "lines" ? new Set(makeGaps(task.solution, st.seed).gaps) : new Set();
    const lines = task.solution.replace(/\n+$/, "").split("\n");
    const code = lines.map((l, i) => gaps.has(i) ? `<span class="gapline">${esc(l)}</span>` : esc(l)).join("\n");
    $(".solbody", sec).innerHTML = `<pre><code>${code}</code></pre>` +
      (gaps.size ? "<p>The highlighted lines are the ones that were removed.</p>" : "") +
      (task.solutionNote || (task.kind === "lab" ? "<p>This is the implementation from the lab.</p>" : "<p>One possible solution (written for this trainer, not the official one).</p>"));
  }

  const btn = $(".check", sec);
  btn.addEventListener("click", async () => {
    const user = getVal();
    if (user.includes(GAP)) {
      out.hidden = false;
      out.innerHTML = verdictHtml(false, "Some missing lines are still empty") + "<div>Replace every <code>" + esc(GAP) + "</code> line with code first.</div>";
      return;
    }
    const checkedRevision = revision;
    const { source, userStart, userLines } = buildSource(task, user);
    btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span>Checking…';
    out.hidden = false;
    out.innerHTML = `<div class="marks">${Cxx.isReady() ? "Compiling and running your code…" : "Loading the compiler (the first time takes a while), then compiling…"}</div>`;
    try {
      const current = () => checkedRevision === revision && myView === viewTokens[slot];
      const r = await Cxx.run(source, task.tests.length, () => { if (current()) out.innerHTML = '<div class="marks">Running the tests…</div>'; });
      if (!current()) return;
      if (!r.compile.ok) {
        out.innerHTML = verdictHtml(false, "Compilation failed") + `<pre>${esc(mapDiagnostics(r.compile.stderr, userStart, userLines))}</pre>`;
        setResult("incorrect");
      } else {
        let pass = 0;
        const rows = task.tests.map((t, i) => {
          const res = r.results[i] || { skipped: true };
          let got, note = "";
          if (res.timeout) { got = ""; note = "Stopped: ran for more than 4 seconds (endless loop?)"; }
          else if (res.skipped) { got = ""; note = "Not run"; }
          else {
            got = demangle(res.stdout || "");
            if (res.trap) note = "Crashed: " + friendlyTrap(res.trap);
            else if (res.code && res.code !== 0) note = `Exit code ${res.code}`;
          }
          const ok = !note && norm(got) === norm(t.expected);
          if (ok) pass++;
          return `<tr class="${ok ? "pass" : "fail"}"><td class="mark">${ok ? "✓" : "✗"}</td><td><pre>${esc(t.code)}</pre></td><td><pre>${esc(t.expected)}</pre></td><td><pre>${esc(norm(got))}</pre>${note ? `<div class="ex">${esc(note)}</div>` : ""}</td></tr>`;
        }).join("");
        const all = pass === task.tests.length;
        out.innerHTML = verdictHtml(all, all ? "Passed all tests!" : `Passed ${pass} of ${task.tests.length} tests`) +
          `<div class="results"><table><thead><tr><th></th><th>Test</th><th>Expected</th><th>Got</th></tr></thead><tbody>${rows}</tbody></table></div>` +
          (lms ? `<div class="marks">Marks for this submission: ${all ? "1.00" : "0.00"}/1.00.</div>` : `<div class="marks">Compiled in ${(r.compile.ms / 1000).toFixed(1)} s.</div>`);
        setResult(all ? "correct" : "incorrect");
      }
      persist(); setStateBadge(stateEl, st.status); onStatus();
    } catch (err) {
      out.innerHTML = verdictHtml(false, "Could not run the compiler") + `<div class="marks">${esc(err.message || err)}</div>`;
    } finally {
      btn.disabled = false; btn.textContent = "Check";
    }
  });
  applyMode();
  return sec;
}

/* ====================================================================== CODING tab */
function codeStatus(id) {
  const s = saved.code[id];
  if (!s) return null;
  if (s.solved || s.status === "correct" || (s.res && Object.values(s.res).includes("correct"))) return "correct";
  return s.status;
}
function updateCodeCounts() {
  const solved = LAB_TASKS.filter((t) => codeStatus(t.id) === "correct").length;
  document.getElementById("count-code").textContent = `${solved}/${LAB_TASKS.length}`;
  const sc = document.getElementById("codeScore"); if (sc) sc.textContent = `${solved} / ${LAB_TASKS.length}`;
}
function mountCodeTab() {
  const list = document.getElementById("codeList");
  let html = "", lastGroup = null;
  LAB_TASKS.forEach((t, i) => {
    if (t.group !== lastGroup) { html += `<h3>${esc(t.group)}</h3>`; lastGroup = t.group; }
    html += `<button class="titem" type="button" data-id="${t.id}"><span class="dot" aria-hidden="true"></span><span class="t">${esc(t.title)}</span><span class="tag">${i + 1}</span></button>`;
  });
  list.innerHTML = html;
  list.addEventListener("click", (e) => { const b = e.target.closest(".titem"); if (b) openTask(b.dataset.id, true); });
  const first = LAB_TASKS.find((t) => t.id === saved.codeSel) || LAB_TASKS[0];
  openTask(first.id, false);
}
function paintCodeList() {
  document.querySelectorAll("#codeList .titem").forEach((b) => {
    const s = saved.code[b.dataset.id], status = codeStatus(b.dataset.id);
    b.classList.remove("correct", "incorrect", "answered");
    if (status) b.classList.add(status);
    else if (s && s.touched) b.classList.add("answered");
    b.setAttribute("aria-current", b.dataset.id === saved.codeSel);
    const label = status === "correct" ? ", solved" : status === "incorrect" ? ", not passing yet" : "";
    b.setAttribute("aria-label", $(".t", b).textContent + label);
  });
  updateCodeCounts();
}
function openTask(id, scroll) {
  const idx = LAB_TASKS.findIndex((t) => t.id === id), task = LAB_TASKS[idx];
  saved.codeSel = id; persist();
  const st = saved.code[id] = saved.code[id] || {};
  const main = document.getElementById("codeMain");
  main.innerHTML = '<div class="qhost"></div><div class="pager"></div>';
  const head = `<div class="info"><h3 id="codeTitle">Task <b>${idx + 1}</b> of ${LAB_TASKS.length}: ${esc(task.title)}</h3><div class="state">Not complete</div><div class="grade">${esc(`Week ${task.week} · ${task.group.split(" · ")[0]}`)}</div></div>`;
  const sec = mountCode($(".qhost", main), task, st, "code", { head }, paintCodeList);
  const pager = $(".pager", main);
  pager.innerHTML = `<button class="btn ghost prev" type="button" ${idx === 0 ? "disabled" : ""}>← Previous task</button>
    <button class="btn ghost next" type="button" ${idx === LAB_TASKS.length - 1 ? "disabled" : ""}>Next task →</button>`;
  $(".prev", pager).addEventListener("click", () => openTask(LAB_TASKS[idx - 1].id, true));
  $(".next", pager).addEventListener("click", () => openTask(LAB_TASKS[idx + 1].id, true));
  paintCodeList();
  if (scroll) sec.scrollIntoView({ behavior: smooth(), block: "start" });
}
const MONACO = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs";
let monacoPromise = null;
function monacoTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  return dark ? "a3-dark" : "a3-light";
}
function loadMonaco() {
  if (window.monaco && window.monaco.editor) return Promise.resolve(window.monaco);
  if (monacoPromise) return monacoPromise;
  monacoPromise = new Promise((resolve, reject) => {
    window.MonacoEnvironment = {
      getWorkerUrl: () => URL.createObjectURL(new Blob([`self.MonacoEnvironment={baseUrl:"${MONACO}/../"};importScripts("${MONACO}/base/worker/workerMain.js");`], { type: "text/javascript" })),
    };
    const s = document.createElement("script");
    s.src = MONACO + "/loader.js";
    s.onerror = () => reject(new Error("editor did not load"));
    s.onload = () => {
      window.require.config({ paths: { vs: MONACO } });
      window.require(["vs/editor/editor.main"], () => { setupMonaco(window.monaco); resolve(window.monaco); }, reject);
    };
    document.head.appendChild(s);
  });
  monacoPromise.catch(() => { monacoPromise = null; });
  return monacoPromise;
}
const CPP_KEYWORDS = ("auto bool break case catch char class const continue default delete do double else enum explicit false float for friend " +
  "if inline int long namespace new noexcept nullptr operator private protected public return short signed sizeof static struct switch " +
  "template this throw true try typename unsigned using virtual void while").split(" ");
const STD_NAMES = ["std::swap", "std::move", "std::out_of_range", "std::string", "std::cout", "std::endl", "std::stod", "std::stol", "std::stoi",
  "std::min", "std::max", "std::tolower", "std::lround", "std::sort", "std::fmod", "std::pow", "std::initializer_list"];
const SNIPS = [
  ["for", "for (int ${1:i} = ${2:0}; ${1:i} < ${3:len}; ${1:i}++) {\n\t$0\n}", "for loop"],
  ["forj", "for (int ${1:j} = ${2:i}; ${1:j} > ${3:0}; ${1:j}--) {\n\t$0\n}", "for loop counting down"],
  ["while", "while (${1:condition}) {\n\t$0\n}", "while loop"],
  ["if", "if (${1:condition}) {\n\t$0\n}", "if statement"],
  ["ifelse", "if (${1:condition}) {\n\t$2\n} else {\n\t$0\n}", "if / else"],
  ["else", "else {\n\t$0\n}", "else block"],
  ["newnode", "Node<Data>* ${1:new_node} = new Node<Data>();\n${1:new_node}->data = ${2:data};", "create a node"],
  ["swap", "Data temp = ${1:arr}[${2:i}];\n${1:arr}[${2:i}] = ${1:arr}[${3:j}];\n${1:arr}[${3:j}] = temp;", "swap two array elements"],
  ["newarr", "Data* ${1:aux} = new Data[${2:len}];", "new array"],
  ["templ", "template<typename Data>", "template header"],
];
function contextWords(task) {
  const text = [task.show || "", ...task.lib.filter((n) => !["head", "counted", "key", "use_std"].includes(n)).map((n) => BANK.snippets[n] || "")].join("\n");
  const words = new Map();
  for (const m of text.matchAll(/\b([A-Za-z_][A-Za-z0-9_]{2,})\b(\s*\()?/g)) {
    const w = m[1];
    if (CPP_KEYWORDS.includes(w) || w === "std") continue;
    const kind = m[2] ? "method" : /^[A-Z]/.test(w) ? "class" : "field";
    if (!words.has(w) || kind === "method") words.set(w, kind);
  }
  return [...words.entries()];
}
function setupMonaco(m) {
  m.editor.defineTheme("a3-light", { base: "vs", inherit: true, rules: [], colors: {
    "editor.background": "#fbfbff", "editor.lineHighlightBackground": "#eef0ff", "editorLineNumber.foreground": "#9aa0c0",
    "editorLineNumber.activeForeground": "#5a46f0", "editorCursor.foreground": "#5a46f0" } });
  m.editor.defineTheme("a3-dark", { base: "vs-dark", inherit: true, rules: [], colors: {
    "editor.background": "#0b0f22", "editor.lineHighlightBackground": "#141a38", "editorLineNumber.foreground": "#4f5878",
    "editorLineNumber.activeForeground": "#a191ff", "editorCursor.foreground": "#a191ff" } });
  m.editor.setTheme(monacoTheme());
  const K = m.languages.CompletionItemKind, R = m.languages.CompletionItemInsertTextRule;
  m.languages.registerCompletionItemProvider("cpp", {
    triggerCharacters: [":", ">", "."],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      const before = model.getLineContent(position.lineNumber).slice(0, word.startColumn - 1);
      const member = /(->|\.)\s*$/.test(before), scoped = /std::$/.test(before);
      const out = [], seen = new Set();
      const add = (label, kind, insertText, detail, snippet, sort) => {
        if (seen.has(label)) return; seen.add(label);
        out.push({ label, kind, insertText: insertText || label, detail, range, sortText: sort || "5" + label, insertTextRules: snippet ? R.InsertAsSnippet : undefined });
      };
      if (scoped) {
        STD_NAMES.forEach((n) => add(n.slice(5), K.Class, null, "std", false, "1"));
        return { suggestions: out };
      }
      editorContext.forEach(([w, kind]) => add(w, kind === "method" ? K.Method : kind === "class" ? K.Class : K.Field, null, "from the lab code", false, member ? "1" + w : "3" + w));
      if (!member) {
        SNIPS.forEach(([label, body, detail]) => add(label, K.Snippet, body, detail, true, "2" + label));
        CPP_KEYWORDS.forEach((w) => add(w, K.Keyword, null, "keyword", false, "4" + w));
        STD_NAMES.forEach((n) => add(n, K.Class, null, "standard library", false, "6" + n));
      }
      const mine = new Set(model.getValue().match(/\b[A-Za-z_][A-Za-z0-9_]{2,}\b/g) || []);
      mine.delete(word.word);
      mine.forEach((w) => add(w, K.Variable, null, "in your code", false, "3" + w));
      return { suggestions: out };
    },
  });
}
const editors = { code: null, practice: null }, viewTokens = { code: 0, practice: 0 };
let editorContext = [];

/* ====================================================================== TRACE widget (shared) */
const AL = window.Algos;
const sameCell = (v, want) => {
  const s = String(v ?? "").trim();
  if (want === "" || want === null || want === undefined) return s === "";
  return s !== "" && Number(s) === Number(want);
};
/* q: question ({kind, data, ...}); cur: saved state {steps, graded, revealed, mine};
   opts.onGraded(all, firstTime) after Check; opts.onReveal() when the answer is shown */
function mountTrace(sec, q, cur, opts) {
  const K = AL.KINDS[q.kind], L = K.layout(q);
  const host = $(".answer", sec), out = $(".outcome", sec), stateEl = $(".state", sec);
  const fixed = Array.isArray(q.ask);
  const ptrs = L.ptrs, fields = L.fields, rows = L.rows;
  const mainRow = rows[0].key;
  const blank = (prev) => {
    const s = {};
    rows.forEach((r) => { s[r.key] = (prev ? prev[r.key] : r.init).slice(); });
    fields.forEach((f) => { s[f] = ""; });
    ptrs.forEach((p) => { s[p] = null; });
    return s;
  };
  let steps = Array.isArray(cur.steps) ? cur.steps : (fixed ? q.ask.map(() => blank()) : []);
  let undo = [], redo = [], marks = null, selected = null, revealed = false;
  const label = (i) => AL.stepLabel(q, i);
  const help = "Click “Add step” to add a step: it starts as a copy of the step above. Click a cell and type a value" +
    (rows.some((r) => r.key === "arr") ? ", or drag a cell onto another cell to swap the two values" : "") + "." +
    (fields.length ? ` Type ${fields.map((f) => "<code>" + f + "</code>").join(" and ")} in the box${fields.length > 1 ? "es" : ""} under the cells.` : "") +
    (ptrs.length ? ` Drag the ${ptrs.join(", ")} markers onto a cell (or click a marker, then click a cell). Drop a marker back on the tray to remove it. With a marker focused, Left/Right move it, Enter confirms, Escape cancels, Delete removes it.` : "") +
    (rows.some((r) => r.key === "output") ? " Leave a cell of <code>output</code> empty if nothing has been written there yet." : "");
  host.innerHTML = `<div class="trace">
    <div class="t-toolbar" role="toolbar" aria-label="Trace tools">
      <div class="t-group">
        ${fixed ? "" : `<button class="tool add" type="button">${ICON.plus}<span>Add step</span></button>`}
        <button class="tool undo" type="button" disabled>${ICON.undo}<span>Undo</span></button>
        <button class="tool redo" type="button" disabled>${ICON.redo}<span>Redo</span></button>
      </div>
      <div class="t-group"><button class="tool helpbtn" type="button" aria-expanded="false">${ICON.help}<span>Help</span></button></div>
    </div>
    <p class="t-help" hidden>${help}</p>
    <div class="t-body"></div>
  </div>`;
  const body = $(".t-body", host);

  function commit(mutator) {
    if (revealed) return;
    undo.push(JSON.stringify(steps)); if (undo.length > 100) undo.shift(); redo = [];
    mutator(); changed();
  }
  function changed() {
    cur.steps = steps; cur.touched = true; marks = null; persist(); out.hidden = true;
    setStateBadge(stateEl, "answered"); render();
    if (opts.onChange) opts.onChange();
  }
  function chip(si, p) {
    const sel = selected && selected.step === si && selected.ptr === p;
    const wrong = marks && marks[si] && marks[si].ptrs && marks[si].ptrs[p];
    return `<button class="chip ${p}${sel ? " selected" : ""}${wrong ? " wrongchip" : ""}" type="button" data-step="${si}" data-ptr="${p}" aria-pressed="${sel}" ${revealed ? "disabled" : ""}>${p}</button>`;
  }
  function rowHtml(s, si, r, m) {
    const vals = s[r.key];
    const badCells = m && m.cells ? m.cells[r.key] : null;
    let h = `<div class="trow">${r.label ? `<span class="rlabel">${r.label}</span>` : ""}<div class="cols">`;
    h += vals.map((v, i) => {
      const lane = r.key === mainRow && ptrs.length ? `<div class="lane">${ptrs.filter((p) => s[p] === i).map((p) => chip(si, p)).join("")}</div>` : "";
      const bad = badCells && badCells[i] ? " wrongcell" : "";
      return `<div class="col${r.key === mainRow && ptrs.length && selected && selected.step === si ? " target-ready" : ""}" ${r.key === mainRow ? `data-i="${i}"` : ""}><span class="idx">${i}</span><span class="cell sortcell${bad}" data-row="${r.key}" data-i="${i}"><input inputmode="numeric" value="${esc(v ?? "")}" aria-label="${label(si)}, ${r.label || "array"} position ${i}" ${revealed ? "readonly" : ""}></span>${lane}</div>`;
    }).join("");
    return h + `</div></div>`;
  }
  function render() {
    let h = `<div class="step initial"><div class="stephead"><span class="steplabel">${q.kind === "counting" ? "arr (input)" : "Initial"}</span></div><div class="cols">` +
      q.data.map((v, i) => `<div class="col"><span class="idx">${i}</span><span class="cell locked">${v}</span></div>`).join("") + `</div></div>`;
    if (!steps.length) h += `<div class="t-empty">No steps yet. Click <b>Add step</b> to add the first one.</div>`;
    steps.forEach((s, si) => {
      const m = marks ? marks[si] : null;
      h += `<div class="step ${m && m.ok ? "ok" : m ? "bad" : ""}" data-step="${si}">
        <div class="stephead"><span class="steplabel">${label(si)}${m && m.ok ? '<span class="tag ok">correct</span>' : m ? '<span class="tag bad">wrong</span>' : ""}</span>
          ${revealed ? "" : `<div class="stepactions">
            <button class="iconbtn copyprev" type="button" title="Make this step the same as the one before it">${ICON.copy}<span>Copy previous</span></button>
            ${fixed ? "" : `<button class="iconbtn remove" type="button" title="Remove ${label(si)}">${ICON.trash}<span>Remove</span></button>`}
          </div>`}</div>`;
      rows.forEach((r) => { h += rowHtml(s, si, r, m); });
      if (fields.length) {
        h += `<div class="tfields">` + fields.map((f) => `<label class="tfield${m && m.fields && m.fields[f] ? " wrongcell" : ""}"><span>${f}</span><input inputmode="numeric" data-field="${f}" value="${esc(s[f] ?? "")}" ${revealed ? "readonly" : ""}></label>`).join("") + `</div>`;
      }
      if (ptrs.length) {
        const loose = ptrs.filter((p) => s[p] === null || s[p] === undefined);
        h += `<div class="tray" data-tray="1">${loose.length ? loose.map((p) => chip(si, p)).join("") : "<span>Drop a marker here to remove it</span>"}</div>`;
      }
      h += `</div>`;
    });
    body.innerHTML = h;
    $(".undo", host).disabled = !undo.length || revealed; $(".redo", host).disabled = !redo.length || revealed;
    const add = $(".add", host); if (add) add.disabled = revealed;
  }

  const addBtn = $(".add", host);
  if (addBtn) addBtn.addEventListener("click", () => commit(() => steps.push(blank(steps.length ? steps[steps.length - 1] : null))));
  $(".undo", host).addEventListener("click", () => { if (!undo.length) return; redo.push(JSON.stringify(steps)); steps = JSON.parse(undo.pop()); changed(); });
  $(".redo", host).addEventListener("click", () => { if (!redo.length) return; undo.push(JSON.stringify(steps)); steps = JSON.parse(redo.pop()); changed(); });
  $(".helpbtn", host).addEventListener("click", (e) => { const p = $(".t-help", host); p.hidden = !p.hidden; e.currentTarget.setAttribute("aria-expanded", !p.hidden); });

  let suppressClick = false;
  body.addEventListener("click", (e) => {
    const stepEl = e.target.closest(".step[data-step]"); if (!stepEl || revealed) return;
    const si = +stepEl.dataset.step;
    if (e.target.closest(".copyprev")) { commit(() => { steps[si] = si === 0 ? blank() : JSON.parse(JSON.stringify(steps[si - 1])); }); return; }
    if (e.target.closest(".remove")) { selected = null; commit(() => steps.splice(si, 1)); return; }
    if (!ptrs.length) return;
    const c = e.target.closest(".chip");
    if (c) {
      if (suppressClick) return;
      selected = (selected && selected.step === si && selected.ptr === c.dataset.ptr) ? null : { step: si, ptr: c.dataset.ptr, index: steps[si][c.dataset.ptr] ?? 0 };
      render(); const again = body.querySelector(`.chip[data-step="${si}"][data-ptr="${c.dataset.ptr}"]`); if (again) again.focus();
      return;
    }
    if (selected && selected.step === si) {
      const col = e.target.closest(".col[data-i]"), tray = e.target.closest(".tray");
      if (col) { const p = selected.ptr; selected = null; commit(() => { steps[si][p] = +col.dataset.i; }); }
      else if (tray) { const p = selected.ptr; selected = null; commit(() => { steps[si][p] = null; }); }
    }
  });
  body.addEventListener("keydown", (e) => {
    const c = e.target.closest(".chip");
    if (!c || revealed) return;
    const si = +c.dataset.step, p = c.dataset.ptr, n = steps[si][mainRow].length;
    const focusMarker = () => { const el = body.querySelector(`.chip[data-step="${si}"][data-ptr="${p}"]`); if (el) el.focus(); };
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (!selected || selected.step !== si || selected.ptr !== p)
        selected = { step: si, ptr: p, index: steps[si][p] ?? (e.key === "ArrowRight" ? -1 : n) };
      selected.index = Math.max(0, Math.min(n - 1, selected.index + (e.key === "ArrowRight" ? 1 : -1)));
      render();
      body.querySelector(`.step[data-step="${si}"] .col[data-i="${selected.index}"]`).classList.add("drop-hover");
      focusMarker();
    } else if (e.key === "Enter" && selected && selected.step === si && selected.ptr === p) {
      e.preventDefault(); const index = selected.index; selected = null;
      commit(() => { steps[si][p] = index; }); focusMarker();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault(); selected = null; commit(() => { steps[si][p] = null; }); focusMarker();
    } else if (e.key === "Escape" && selected) {
      e.preventDefault(); selected = null; render(); focusMarker();
    }
  });
  // typing updates the model without re-rendering, so Tab moves on to the next cell normally
  body.addEventListener("change", (e) => {
    const inp = e.target.closest("input"); if (!inp || revealed) return;
    const si = +inp.closest(".step").dataset.step;
    undo.push(JSON.stringify(steps)); if (undo.length > 100) undo.shift(); redo = [];
    const v = inp.value.trim(), num = Number(v), val = v === "" ? "" : (Number.isFinite(num) ? num : v);
    if (inp.dataset.field) steps[si][inp.dataset.field] = val;
    else { const cell = inp.closest(".cell"); steps[si][cell.dataset.row][+cell.dataset.i] = val; }
    cur.steps = steps; cur.touched = true; persist(); out.hidden = true; setStateBadge(stateEl, "answered");
    if (marks) {
      marks = null;
      body.querySelectorAll(".step.ok, .step.bad").forEach((el) => el.classList.remove("ok", "bad"));
      body.querySelectorAll(".steplabel .tag").forEach((t) => t.remove());
      body.querySelectorAll(".wrongcell").forEach((t) => t.classList.remove("wrongcell"));
      body.querySelectorAll(".wrongchip").forEach((t) => t.classList.remove("wrongchip"));
    }
    $(".undo", host).disabled = false; $(".redo", host).disabled = true;
    if (opts.onChange) opts.onChange();
  });

  let drag = null;
  body.addEventListener("pointerdown", (e) => {
    if (revealed || e.button !== 0) return;
    const c = e.target.closest(".chip"), sc = e.target.closest('.sortcell[data-row="arr"]');
    if (!c && !sc) return;
    const stepEl = e.target.closest(".step[data-step]"); if (!stepEl) return;
    drag = { el: c || sc, kind: c ? "chip" : "cell", step: +stepEl.dataset.step, ptr: c ? c.dataset.ptr : null, i: sc ? +sc.dataset.i : null, x: e.clientX, y: e.clientY, active: false, ghost: null, over: null };
  });
  const onMove = (e) => {
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.active = true;
      const g = drag.el.cloneNode(true); g.classList.add("drag-ghost"); g.classList.remove("selected");
      if (drag.kind === "cell") { const inp = drag.el.querySelector("input"); g.innerHTML = esc(inp ? inp.value : ""); if (inp) inp.blur(); }
      document.body.appendChild(g); drag.ghost = g;
    }
    e.preventDefault();
    drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
    const under = document.elementFromPoint(e.clientX, e.clientY);
    let over = null;
    if (under) {
      const st = under.closest(`.step[data-step="${drag.step}"]`);
      if (st && host.contains(st)) over = drag.kind === "chip" ? (under.closest(".col[data-i]") || under.closest(".tray")) : under.closest('.sortcell[data-row="arr"]');
    }
    if (over !== drag.over) { if (drag.over) drag.over.classList.remove("drop-hover"); if (over) over.classList.add("drop-hover"); drag.over = over; }
  };
  const onUp = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.active) return;
    d.ghost.remove(); if (d.over) d.over.classList.remove("drop-hover");
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    if (!d.over) return;
    if (d.kind === "chip") {
      const to = d.over.classList.contains("tray") ? null : +d.over.dataset.i;
      selected = null;
      commit(() => { steps[d.step][d.ptr] = to; });
    } else {
      const j = +d.over.dataset.i; if (j === d.i) return;
      commit(() => { const a = steps[d.step].arr; [a[d.i], a[j]] = [a[j], a[d.i]]; });
    }
  };
  const onCancel = () => { if (drag && drag.ghost) drag.ghost.remove(); if (drag && drag.over) drag.over.classList.remove("drop-hover"); drag = null; };
  const offKey = "__traceDragOff_" + (opts.slot || "x");
  if (window[offKey]) window[offKey]();
  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window[offKey] = () => {
    window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onCancel);
  };

  function compare(s, x) {
    const m = { ok: true, cells: {}, fields: {}, ptrs: {} };
    rows.forEach((r) => {
      m.cells[r.key] = s[r.key].map((v, i) => !sameCell(v, x[r.key][i]));
      if (s[r.key].length !== x[r.key].length || m.cells[r.key].some(Boolean)) m.ok = false;
    });
    fields.forEach((f) => { m.fields[f] = !sameCell(s[f], x[f]); if (m.fields[f]) m.ok = false; });
    ptrs.forEach((p) => { m.ptrs[p] = s[p] !== x[p]; if (m.ptrs[p]) m.ok = false; });
    return m;
  }
  function grade(silent) {
    const exp = K.expected(q);
    marks = steps.map((s, i) => i < exp.length ? compare(s, exp[i]) : { ok: false, cells: {}, fields: {} });
    const right = marks.filter((m) => m.ok).length;
    const all = right === exp.length && steps.length === exp.length;
    const lines = [];
    if (!all) {
      if (steps.length < exp.length) lines.push(`Some steps are missing: you have ${steps.length}.`);
      else if (steps.length > exp.length) lines.push(`There are too many steps: you have ${steps.length}.`);
      const wrong = marks.map((m, i) => m.ok ? null : label(i)).filter(Boolean);
      if (wrong.length) lines.push(`Not correct: ${wrong.join(", ")}. Wrong cells${ptrs.length ? " and markers" : ""}${fields.length ? " and boxes" : ""} are outlined in red.`);
      if (ptrs.length && steps.some((s) => ptrs.some((p) => s[p] === null || s[p] === undefined))) lines.push("Some markers are still on the tray.");
    }
    out.hidden = false;
    out.innerHTML = verdictHtml(all, all ? "Correct trace!" : "Not quite right") + (lines.length ? `<div>${lines.map(esc).join("<br>")}</div>` : "") +
      (opts.lms ? `<div class="marks">Marks for this submission: ${all ? "1.00" : "0.00"}/1.00.</div>` : "") +
      (cur.revealed ? '<div class="marks">You viewed the answer for this question, so it is not counted as solved.</div>' : "");
    render();
    setStateBadge(stateEl, cur.revealed ? "seen" : all ? "correct" : "incorrect");
    const first = typeof cur.graded !== "number";
    cur.graded = all ? 1 : 0;
    persist();
    if (!silent && opts.onGraded) opts.onGraded(all, first);
  }
  $(".check", sec).addEventListener("click", () => grade(false));
  $(".reveal", sec).addEventListener("click", (e) => {
    if (!revealed) {
      revealed = true; cur.revealed = true; cur.mine = steps;
      const L2 = K.expected(q);
      steps = L2.map((x) => { const s = blank(); rows.forEach((r) => { s[r.key] = x[r.key].slice(); }); fields.forEach((f) => { s[f] = x[f]; }); ptrs.forEach((p) => { s[p] = x[p]; }); return s; });
      marks = null; selected = null;
      $(".check", sec).disabled = true; setStateBadge(stateEl, "seen"); persist();
      out.hidden = false; out.innerHTML = `<div class="marks">This is the correct trace. Press <b>Hide answer</b> to go back to yours.</div>`;
      e.currentTarget.textContent = "Hide answer";
      if (opts.onReveal) opts.onReveal();
    } else {
      revealed = false; steps = cur.mine || steps; out.hidden = true; e.currentTarget.textContent = "Show answer";
      $(".check", sec).disabled = false;
    }
    render();
  });
  // Reset answer: a fresh start, so a viewed answer no longer blocks the question
  const reset = $(".resetTrace", sec);
  if (reset) reset.addEventListener("click", () => {
    if (revealed) { revealed = false; $(".reveal", sec).textContent = "Show answer"; $(".check", sec).disabled = false; }
    undo.push(JSON.stringify(cur.mine || steps)); redo = [];
    steps = fixed ? q.ask.map(() => blank()) : [];
    cur.steps = steps; cur.graded = null; cur.revealed = false; cur.mine = null; cur.touched = false;
    marks = null; selected = null; out.hidden = true;
    setStateBadge(stateEl, ""); persist(); render();
    if (opts.onChange) opts.onChange();
  });
  render();
  if (typeof cur.graded === "number") grade(true);
  else if (cur.revealed) setStateBadge(stateEl, "seen");
  else if (steps.length && !fixed) setStateBadge(stateEl, "answered");
}

/* the question text of a trace question (LMS wording) */
function traceFormulation(q) {
  const K = AL.KINDS[q.kind];
  const code = K.codes.map((c) => `<pre><code>${esc(AL.CODE[c])}</code></pre>`).join("");
  return `<p>${K.intro(q)}</p>${code}<p>${K.call(q)}</p><p>${K.ask(q)}</p>`;
}

/* ====================================================================== TRACING tab */
const TRACE_KINDS = ["merge_calls", "merge_bu_pass", "merge_bu_calls", "timsort", "quick_calls", "quick_swaps", "radix", "counting"];
const TRACE_GROUPS = [["Lab 06", ["merge_calls", "merge_bu_pass", "merge_bu_calls", "timsort"]], ["Lab 07", ["quick_calls", "quick_swaps"]], ["Lab 08", ["radix", "counting"]]];
function updateTraceCounts() {
  const s = saved.trace.score || { ok: 0, total: 0 };
  document.getElementById("traceScore").textContent = `${s.ok} / ${s.total}`;
  document.getElementById("count-trace").textContent = s.ok;
}
function mountTraceTab() {
  const chips = document.getElementById("traceAlgos");
  chips.innerHTML = `<button class="mode" type="button" data-algo="any">Any</button>` +
    TRACE_GROUPS.map(([g, ks]) => `<span class="chipgroup">${g}</span>` + ks.map((k) => `<button class="mode" type="button" data-algo="${k}">${esc(AL.KINDS[k].label)}</button>`).join("")).join("");
  const paint = () => chips.querySelectorAll(".mode").forEach((b) => b.setAttribute("aria-pressed", b.dataset.algo === (saved.trace.algoSel || "any")));
  chips.addEventListener("click", (e) => { const b = e.target.closest(".mode"); if (!b) return; saved.trace.algoSel = b.dataset.algo; persist(); paint(); newTraceQuestion(true); });
  paint();
  document.getElementById("traceNew").addEventListener("click", () => newTraceQuestion(true));
  updateTraceCounts();
  if (saved.trace.cur && AL.KINDS[saved.trace.cur.q.kind]) renderTrace(false); else newTraceQuestion(false);
}
function newTraceQuestion(scroll) {
  const sel = saved.trace.algoSel || "any";
  const kind = sel === "any" ? TRACE_KINDS[Math.floor(Math.random() * TRACE_KINDS.length)] : sel;
  saved.trace.cur = { q: AL.generate(kind, newSeed()), steps: null, graded: null, counted: false };
  persist();
  renderTrace(scroll);
}
function renderTrace(scroll) {
  const cur = saved.trace.cur, q = cur.q, K = AL.KINDS[q.kind];
  const main = document.getElementById("traceMain");
  main.innerHTML = `
  <section class="que">
    <div class="info">
      <h3>Question: <b>${esc(K.label)}</b></h3>
      <div class="state">Not complete</div>
      <div class="grade">${K.lab}</div>
    </div>
    <div class="content">
      <div class="formulation">${traceFormulation(q)}<div class="prompt"><span>Answer:</span></div></div>
      <div class="answer"></div>
      <div class="actions">
        <button class="btn primary check" type="button">Check</button>
        <button class="btn ghost reveal" type="button">Show answer</button>
        <button class="btn ghost again" type="button">New question</button>
      </div>
      <div class="outcome" hidden></div>
    </div>
  </section>`;
  const sec = $(".que", main);
  $(".again", sec).addEventListener("click", () => newTraceQuestion(true));
  const count = (ok) => {
    if (cur.counted) return;
    cur.counted = true;
    const s = saved.trace.score = saved.trace.score || { ok: 0, total: 0 };
    s.total++; if (ok && !cur.revealed) s.ok++;
    persist(); updateTraceCounts();
  };
  mountTrace(sec, q, cur, { slot: "trace", onGraded: (all) => count(all), onReveal: () => count(false) });
  if (scroll) sec.scrollIntoView({ behavior: smooth(), block: "start" });
}

/* ====================================================================== PRACTICE tab (looks like the LMS quiz) */
const PQ = window.PRACTICE;
function pstate(quiz) { return saved.practice[quiz] = saved.practice[quiz] || { page: 0, q: {} }; }
function pq(quiz, n) { const s = pstate(quiz); return s.q[n] = s.q[n] || {}; }
function practiceStatus(quiz, n) {
  const item = PQ.quizzes[quiz].questions[n - 1], s = pq(quiz, n);
  if (item.type === "code") return s.status || (s.touched ? "answered" : "");
  if (s.revealed) return "seen";
  if (typeof s.graded === "number") return s.graded ? "correct" : "incorrect";
  return s.touched ? "answered" : "";
}
function updatePracticeCounts() {
  let ok = 0, total = 0;
  Object.keys(PQ.quizzes).forEach((quiz) => PQ.quizzes[quiz].questions.forEach((x, i) => { total++; if (practiceStatus(quiz, i + 1) === "correct") ok++; }));
  document.getElementById("count-practice").textContent = `${ok}/${total}`;
}
function mountPracticeTab() {
  const pick = document.getElementById("pqPick");
  pick.innerHTML = Object.keys(PQ.quizzes).map((k) => `<button class="mode" type="button" data-quiz="${k}">${esc(PQ.quizzes[k].short)}</button>`).join("");
  pick.addEventListener("click", (e) => { const b = e.target.closest(".mode"); if (!b) return; saved.pquiz = b.dataset.quiz; persist(); renderPractice(true); });
  renderPractice(false);
}
function paintQnav() {
  const quiz = saved.pquiz, st = pstate(quiz);
  document.querySelectorAll("#pqNav .qbtn").forEach((b) => {
    const n = +b.dataset.n, s = practiceStatus(quiz, n);
    b.className = "qbtn" + (s ? " " + s : "") + (pq(quiz, n).flagged ? " flagged" : "") + (st.page === n - 1 && !st.summary ? " current" : "");
    b.setAttribute("aria-current", st.page === n - 1 && !st.summary);
    b.title = `Question ${n}: ` + ({ correct: "Correct", incorrect: "Incorrect", answered: "Answer saved", seen: "Answer viewed" }[s] || "Not yet answered");
  });
  updatePracticeCounts();
}
function renderPractice(scroll) {
  if (!PQ.quizzes[saved.pquiz]) saved.pquiz = Object.keys(PQ.quizzes)[0];
  const quiz = saved.pquiz, Z = PQ.quizzes[quiz], st = pstate(quiz);
  document.querySelectorAll("#pqPick .mode").forEach((b) => b.setAttribute("aria-pressed", b.dataset.quiz === quiz));
  document.getElementById("pqCrumb").textContent = `FENMS 0121 › Week ${+quiz} › ${Z.title}`;
  document.getElementById("pqTitle").textContent = `FENMS 0121: ${Z.title}`;
  const nav = document.getElementById("pqNav");
  nav.innerHTML = Z.questions.map((x, i) => `<button class="qbtn" type="button" data-n="${i + 1}"><span class="num">${i + 1}</span><span class="fl" aria-hidden="true"></span></button>`).join("");
  nav.onclick = (e) => { const b = e.target.closest(".qbtn"); if (!b) return; st.summary = false; st.page = +b.dataset.n - 1; persist(); showPracticePage(true); };
  document.getElementById("pqFinish").onclick = () => { st.summary = true; persist(); showPracticePage(true); };
  document.getElementById("pqRestart").onclick = () => {
    if (!confirm(`Start this practice again? Your answers to ${Z.title} on this page are cleared.`)) return;
    saved.practice[quiz] = { page: 0, q: {} }; persist(); renderPractice(true);
  };
  showPracticePage(scroll);
}
function refreshPracticeEditor() { /* Monaco lays itself out again when its tab is shown (automaticLayout) */ }
function showPracticePage(scroll) {
  const quiz = saved.pquiz, Z = PQ.quizzes[quiz], st = pstate(quiz);
  const main = document.getElementById("pqMain");
  if (window.__traceDragOff_practice) window.__traceDragOff_practice();
  if (st.summary) {
    viewTokens.practice++;
    if (editors.practice && editors.practice.dispose) { editors.practice.dispose(); editors.practice = null; }
    const label = { correct: "Correct", incorrect: "Incorrect", answered: "Answer saved", seen: "Answer viewed" };
    const rows = Z.questions.map((x, i) => { const s = practiceStatus(quiz, i + 1); return `<tr><td><button class="linkbtn" type="button" data-n="${i + 1}">${i + 1}</button></td><td>${label[s] || "Not yet answered"}</td><td>${s === "correct" ? "1.00" : s ? "0.00" : "–"}</td></tr>`; }).join("");
    const done = Z.questions.filter((x, i) => practiceStatus(quiz, i + 1) === "correct").length;
    main.innerHTML = `<section class="que lmsq summary"><div class="info"><h3>Summary of attempt</h3></div><div class="content">
      <table class="summary-table"><thead><tr><th>Question</th><th>Status</th><th>Marks</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="sumline">Correct: <b>${done}</b> of ${Z.questions.length}. Practice questions are not graded; nothing is sent anywhere.</p>
      <div class="actions"><button class="btn primary back" type="button">Return to attempt</button></div></div></section>`;
    $(".back", main).addEventListener("click", () => { st.summary = false; persist(); showPracticePage(true); });
    main.querySelectorAll(".linkbtn").forEach((b) => b.addEventListener("click", () => { st.summary = false; st.page = +b.dataset.n - 1; persist(); showPracticePage(true); }));
    paintQnav();
    if (scroll) main.scrollIntoView({ behavior: smooth(), block: "start" });
    return;
  }
  const n = st.page + 1, item = Z.questions[n - 1], s = pq(quiz, n);
  main.innerHTML = `<div class="pq-page">Page ${n} of ${Z.questions.length}</div><div class="qhost"></div>
    <div class="pager lmspager">
      <button class="btn ghost prev" type="button" ${n === 1 ? "disabled" : ""}>Previous page</button>
      ${n === Z.questions.length ? '<button class="btn primary next finish" type="button">Finish attempt …</button>' : '<button class="btn primary next" type="button">Next page</button>'}
    </div>`;
  const head = `<div class="info"><h3>Question <b>${n}</b></h3><div class="state">Not complete</div><div class="grade">Marked out of 1.00</div>
    <button class="flag" type="button" aria-pressed="${!!s.flagged}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22V4c4-2 8 2 12 0v10c-4 2-8-2-12 0"/></svg><span>${s.flagged ? "Remove flag" : "Flag question"}</span></button></div>`;
  const qhost = $(".qhost", main);
  let sec;
  if (item.type === "code") {
    sec = mountCode(qhost, TASK_BY_ID[item.task], s, "practice", { head, lms: true }, paintQnav);
  } else {
    viewTokens.practice++;
    if (editors.practice && editors.practice.dispose) { editors.practice.dispose(); editors.practice = null; }
    qhost.innerHTML = `<section class="que lmsq">${head}<div class="content">
      <div class="formulation">${item.html}<div class="prompt"><span>Answer:</span><span class="regime">(penalty regime: 0 %)</span></div></div>
      <div class="answer"></div>
      <div class="actions">
        <button class="btn primary check" type="button">Check</button>
        <button class="btn ghost resetTrace" type="button">Reset answer</button>
        <button class="btn ghost reveal" type="button">Show answer</button>
      </div>
      <div class="outcome" hidden></div></div></section>`;
    sec = $(".que", qhost);
    mountTrace(sec, item.q, s, { slot: "practice", lms: true, onGraded: paintQnav, onReveal: paintQnav, onChange: paintQnav });
  }
  const flag = $(".flag", sec);
  flag.addEventListener("click", () => {
    s.flagged = !s.flagged; persist();
    flag.setAttribute("aria-pressed", s.flagged); $("span", flag).textContent = s.flagged ? "Remove flag" : "Flag question";
    paintQnav();
  });
  $(".prev", main).addEventListener("click", () => { st.page--; persist(); showPracticePage(true); });
  $(".next", main).addEventListener("click", () => { if (n === Z.questions.length) st.summary = true; else st.page++; persist(); showPracticePage(true); });
  paintQnav();
  if (scroll) main.scrollIntoView({ behavior: smooth(), block: "start" });
}

/* ====================================================================== boot */
document.getElementById("resetAll").addEventListener("click", () => {
  if (!confirm("Clear all your answers and scores on this page?")) return;
  saved = { code: {}, trace: {}, practice: {}, tab: saved.tab };
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
  location.reload();
});
updateCodeCounts(); updateTraceCounts(); updatePracticeCounts();
showTab(["code", "trace", "practice"].includes(saved.tab) ? saved.tab : "code");
})();
