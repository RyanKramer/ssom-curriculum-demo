/* MECC Digital Curriculum Database — concept demo logic (client-side only, illustrative data) */
(function () {
  "use strict";
  const D = window.MECC;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => { if (!iso || iso === "—") return iso || ""; const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };

  const ROLES = {
    educator: { label: "Authorized MECC Educator", desc: "Search, view, access, and download permitted resources. Bookmark favorites." },
    district: { label: "District Admin (view)", desc: "Educator access plus a read-only view of your district's members and district-shared resources. Membership changes stay with the SSoM Curriculum Director." },
    editor: { label: "MECC Consortium Editor (SSoM Content Manager)", desc: "Upload, attach, edit, organize, replace, and remove curriculum resources; build bundles and move standards." },
    sysadmin: { label: "SSoM System Administrator", desc: "Full administrative and ownership-level control: memberships, roles, classifications, standards imports, backups, and audit log." }
  };

  const state = {
    role: "educator",
    tab: "library",
    q: "",
    grades: new Set(),
    subjects: new Set(),
    types: new Set(),
    std: "",
    district: "",
    priorityOnly: false,
    includeArchived: false,
    sort: "relevance",
    view: "cards",
    bookmarks: new Set(JSON.parse(localStorage.getItem("mecc-bm") || "[]")),
    bookmarksOnly: false,
    stdSubject: "ELA", stdGrade: "K", selectedStd: "MT.K.RFO.1.c",
    mxSubject: "ELA", mxGrade: "K",
    mgSubject: "ELA", mgGrade: "K",
    staging: [],
    adminTab: "members"
  };

  const stdByCode = (c) => D.standards.find((s) => s.code === c);
  const headingById = (id) => D.headings.find((h) => h.id === id);
  const bundleById = (id) => D.bundles.find((b) => b.id === id);
  const subjectName = (id) => (D.SUBJECTS.find((s) => s.id === id) || {}).name || id;
  const stdSubject = (s) => headingById(s.heading).subject;
  const stdGrade = (s) => headingById(s.heading).grade;
  const resourcesFor = (code) => D.resources.filter((r) => r.standards.includes(code));
  const isEditor = () => state.role === "editor" || state.role === "sysadmin";

  const FORMAT_COLORS = { PDF: "#9E2F2F", "Google Doc": "#2B5FB3", "Google Sheet": "#1E7A46", "Google Slides": "#7A5608", Word: "#234E8C", Excel: "#1D6B3E", PowerPoint: "#B5502A", Image: "#6B4C9A", "Video link": "#7A2E5C", "Web link": "#3E6B7A" };
  const FORMAT_SHORT = { PDF: "PDF", "Google Doc": "DOC", "Google Sheet": "SHT", "Google Slides": "SLD", Word: "DOC", Excel: "XLS", PowerPoint: "PPT", Image: "IMG", "Video link": "VID", "Web link": "WEB" };
  const fmtBadge = (f) => '<span class="fmt-badge" style="background:' + (FORMAT_COLORS[f] || "#555") + '" aria-hidden="true">' + esc(FORMAT_SHORT[f] || "FILE") + "</span>";

  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2800); }

  /* ---------- Role ---------- */
  function applyRole() {
    const r = ROLES[state.role];
    $("#roleStrip").innerHTML = "Signed in as <strong>" + esc(r.label) + "</strong> · " + esc(r.desc) + (state.role === "district" ? " Showing <strong>Sample District A</strong>." : "");
    $("#tab-manage").hidden = !isEditor();
    $("#tab-admin").hidden = !(state.role === "sysadmin" || state.role === "district");
    $("#tab-admin").textContent = state.role === "district" ? "My District" : "Administration";
    const cur = $("#tab-" + state.tab);
    if (cur && cur.hidden) setTab("library");
    renderAll();
  }

  /* ---------- Tabs ---------- */
  function setTab(name) {
    state.tab = name;
    $$(".tabs [role=tab]").forEach((b) => {
      const on = b.dataset.tab === name;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    $$("main > [role=tabpanel]").forEach((p) => { p.hidden = p.id !== "panel-" + name; });
    renderAll();
  }
  $(".tabs [role=tablist]").addEventListener("keydown", (e) => {
    const tabs = $$(".tabs [role=tab]").filter((t) => !t.hidden);
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    if (e.key === "Home") j = 0;
    if (e.key === "End") j = tabs.length - 1;
    if (j !== null) { e.preventDefault(); tabs[j].focus(); setTab(tabs[j].dataset.tab); }
  });
  $$(".tabs [role=tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

  /* ---------- Facets ---------- */
  function buildFacets() {
    $("#gradeFacet").innerHTML = D.GRADES.map((g) => '<label><input type="checkbox" value="' + g + '" name="grade"><span>' + g + "</span></label>").join("");
    $("#subjectFacet").innerHTML = D.SUBJECTS.map((s) => '<label class="check"><input type="checkbox" value="' + s.id + '" name="subject"> ' + esc(s.name) + (s.launch ? ' <span class="lead-tag">Launch focus</span>' : "") + '<span class="n" data-count-subject="' + s.id + '"></span></label>').join("");
    $("#typeFacet").innerHTML = D.TYPES.map((t) => '<label class="check"><input type="checkbox" value="' + t + '" name="type"> ' + esc(t) + '<span class="n" data-count-type="' + esc(t) + '"></span></label>').join("");
    $("#districtFilter").innerHTML = '<option value="">All districts &amp; consortium</option>' + D.DISTRICTS.map((d) => '<option>' + esc(d) + "</option>").join("");
    const opts = D.standards.map((s) => '<option value="' + esc(s.code) + '">' + esc(s.code) + (s.priority ? " ★" : "") + (s.status === "archived" ? " (archived)" : "") + "</option>").join("");
    $("#stdFilter").innerHTML = '<option value="">All standards</option>' + opts;
    $("#subStd").innerHTML = D.standards.filter((s) => s.status !== "archived").map((s) => '<option>' + esc(s.code) + "</option>").join("");
    const subjOpts = D.SUBJECTS.map((s) => '<option value="' + s.id + '">' + esc(s.name) + "</option>").join("");
    const gradeOpts = D.GRADES.map((g) => '<option value="' + g + '">' + g + "</option>").join("");
    ["std", "mx", "mg"].forEach((p) => { $("#" + p + "Subject").innerHTML = subjOpts; $("#" + p + "Grade").innerHTML = gradeOpts; $("#" + p + "Subject").value = state[p + "Subject"]; $("#" + p + "Grade").value = state[p + "Grade"]; });
  }

  function syncFacetControls() {
    $$('#gradeFacet input').forEach((i) => { i.checked = state.grades.has(i.value); });
    $$('#subjectFacet input').forEach((i) => { i.checked = state.subjects.has(i.value); });
    $$('#typeFacet input').forEach((i) => { i.checked = state.types.has(i.value); });
    $("#stdFilter").value = state.std;
    $("#districtFilter").value = state.district;
    $("#priorityOnly").checked = state.priorityOnly;
    $("#includeArchived").checked = state.includeArchived;
    $("#q").value = state.q;
  }

  $("#gradeFacet").addEventListener("change", (e) => { toggleSet(state.grades, e.target.value); renderLibrary(); });
  $("#subjectFacet").addEventListener("change", (e) => { toggleSet(state.subjects, e.target.value); renderLibrary(); });
  $("#typeFacet").addEventListener("change", (e) => { toggleSet(state.types, e.target.value); renderLibrary(); });
  function toggleSet(set, v) { set.has(v) ? set.delete(v) : set.add(v); }
  $("#stdFilter").addEventListener("change", (e) => { state.std = e.target.value; renderLibrary(); });
  $("#districtFilter").addEventListener("change", (e) => { state.district = e.target.value; renderLibrary(); });
  $("#priorityOnly").addEventListener("change", (e) => { state.priorityOnly = e.target.checked; renderLibrary(); });
  $("#includeArchived").addEventListener("change", (e) => { state.includeArchived = e.target.checked; renderLibrary(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderLibrary(); });
  $("#clearFilters").addEventListener("click", () => { clearFilters(); renderLibrary(); toast("Filters cleared"); });
  function clearFilters() { state.q = ""; state.grades.clear(); state.subjects.clear(); state.types.clear(); state.std = ""; state.district = ""; state.priorityOnly = false; state.bookmarksOnly = false; }
  $$(".view-toggle button").forEach((b) => b.addEventListener("click", () => { state.view = b.dataset.view; $$(".view-toggle button").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false")); renderLibrary(); }));

  let qTimer;
  $("#q").addEventListener("input", (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { state.q = e.target.value.trim(); if (state.tab !== "library") setTab("library"); else renderLibrary(); }, 120); });
  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); state.q = $("#q").value.trim(); setTab("library"); $("#resultsTitle").focus?.(); });

  /* ---------- Search ---------- */
  function score(r, terms) {
    if (!terms.length) return 1;
    const stdText = r.standards.map((c) => { const s = stdByCode(c); return c + " " + (s ? s.text : ""); }).join(" ");
    const hay = { title: r.title.toLowerCase(), std: stdText.toLowerCase(), tags: r.tags.join(" ").toLowerCase(), desc: (r.description + " " + r.type + " " + subjectName(r.subject)).toLowerCase() };
    let total = 0;
    for (const t of terms) {
      let s = 0;
      if (hay.std.includes(t)) s += hay.std.split(/\s+/).includes(t) ? 8 : 5;
      if (hay.title.includes(t)) s += 4;
      if (hay.tags.includes(t)) s += 2;
      if (hay.desc.includes(t)) s += 1;
      if (!s) return 0;
      total += s;
    }
    return total;
  }
  function matches(r, ignore) {
    const stds = r.standards.map(stdByCode).filter(Boolean);
    if (!state.includeArchived && !state.std && stds.length && stds.every((s) => s.status === "archived")) return false;
    if (ignore !== "grade" && state.grades.size && !state.grades.has(r.grade)) return false;
    if (ignore !== "subject" && state.subjects.size && !state.subjects.has(r.subject)) return false;
    if (ignore !== "type" && state.types.size && !state.types.has(r.type)) return false;
    if (state.std && !r.standards.includes(state.std)) return false;
    if (state.district && r.district !== state.district) return false;
    if (state.priorityOnly && !stds.some((s) => s.priority)) return false;
    if (state.bookmarksOnly && !state.bookmarks.has(r.id)) return false;
    return true;
  }
  function search() {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const res = D.resources.map((r) => ({ r, s: matches(r) ? score(r, terms) : 0 })).filter((x) => x.s > 0);
    const gi = (g) => D.GRADES.indexOf(g);
    res.sort((a, b) => {
      if (state.sort === "title") return a.r.title.localeCompare(b.r.title);
      if (state.sort === "updated") return b.r.updated.localeCompare(a.r.updated);
      if (state.sort === "grade") return gi(a.r.grade) - gi(b.r.grade) || a.r.title.localeCompare(b.r.title);
      return b.s - a.s || b.r.updated.localeCompare(a.r.updated);
    });
    return res.map((x) => x.r);
  }

  function stdBadge(code, clickable = true) {
    const s = stdByCode(code);
    const cls = "std-badge" + (s && s.priority ? " priority" : "") + (s && s.status === "archived" ? " archived" : "");
    const label = esc(code) + (s && s.priority ? " ★" : "");
    const title = s ? esc(s.text) + (s.priority ? " (priority / lead standard)" : "") : "";
    return clickable ? '<button type="button" class="' + cls + '" data-std="' + esc(code) + '" title="' + title + '">' + label + "</button>" : '<span class="' + cls + '" title="' + title + '">' + label + "</span>";
  }

  function renderChips() {
    const chips = [];
    if (state.q) chips.push(["q", "Keyword: “" + state.q + "”"]);
    state.grades.forEach((g) => chips.push(["grade:" + g, "Grade " + g]));
    state.subjects.forEach((s) => chips.push(["subject:" + s, subjectName(s)]));
    state.types.forEach((t) => chips.push(["type:" + t, t]));
    if (state.std) chips.push(["std", "Standard " + state.std]);
    if (state.district) chips.push(["district", state.district]);
    if (state.priorityOnly) chips.push(["priority", "Priority standards only"]);
    if (state.bookmarksOnly) chips.push(["bookmarks", "My bookmarks"]);
    $("#chips").innerHTML = chips.map(([k, l]) => '<span class="chip">' + esc(l) + '<button type="button" data-chip="' + esc(k) + '" aria-label="Remove filter ' + esc(l) + '">×</button></span>').join("");
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-chip]"); if (!b) return;
    const k = b.dataset.chip;
    if (k === "q") state.q = "";
    else if (k.startsWith("grade:")) state.grades.delete(k.slice(6));
    else if (k.startsWith("subject:")) state.subjects.delete(k.slice(8));
    else if (k.startsWith("type:")) state.types.delete(k.slice(5));
    else if (k === "std") state.std = "";
    else if (k === "district") state.district = "";
    else if (k === "priority") state.priorityOnly = false;
    else if (k === "bookmarks") state.bookmarksOnly = false;
    renderLibrary();
  });

  function renderLibrary() {
    syncFacetControls();
    const list = search();
    $("#resultsTitle").textContent = state.bookmarksOnly ? "My Bookmarks" : "Curriculum Resource Library";
    $("#resultsCount").textContent = list.length + (list.length === 1 ? " resource" : " resources") + " found" + (state.q ? " for “" + state.q + "”" : "") + " · filters combine instantly, no page reloads";
    renderChips();
    // facet counts (respecting other filters)
    D.SUBJECTS.forEach((s) => { const n = D.resources.filter((r) => r.subject === s.id && matches(r, "subject")).length; const el = $('[data-count-subject="' + s.id + '"]'); if (el) el.textContent = n; });
    D.TYPES.forEach((t) => { const n = D.resources.filter((r) => r.type === t && matches(r, "type")).length; const el = $$("[data-count-type]").find((x) => x.dataset.countType === t); if (el) el.textContent = n; });
    const box = $("#resultsList");
    box.className = "cards" + (state.view === "list" ? " list" : "");
    if (!list.length) { box.innerHTML = '<div class="empty"><p><strong>No resources match these filters.</strong></p><p class="muted">Try removing a filter or searching for a standard code.</p><button class="btn btn-outline" type="button" data-clear>Clear all filters</button></div>'; return; }
    box.innerHTML = list.map((r) => cardHTML(r)).join("");
  }

  function cardHTML(r) {
    const bm = state.bookmarks.has(r.id);
    return '<article class="card" aria-labelledby="t-' + r.id + '">' +
      '<div class="card-top"><span class="fmt">' + fmtBadge(r.format) + esc(r.format) + '</span><span class="type-pill">' + esc(r.type) + "</span></div>" +
      '<h2 class="res-card-title" id="t-' + r.id + '"><button type="button" data-open="' + r.id + '">' + esc(r.title) + "</button></h2>" +
      '<p class="desc">' + esc(r.description) + "</p>" +
      '<div class="std-badges">' + r.standards.map((c) => stdBadge(c)).join("") + "</div>" +
      '<div class="card-meta"><span>Grade ' + esc(r.grade) + "</span><span>" + esc(subjectName(r.subject)) + "</span><span>" + esc(r.district) + "</span><span>Updated " + esc(fmtDate(r.updated)) + "</span></div>" +
      '<div class="card-actions"><button type="button" class="btn btn-sm btn-primary" data-open="' + r.id + '">Details</button>' +
      '<button type="button" class="btn btn-sm btn-outline" data-download="' + r.id + '">Download</button>' +
      '<button type="button" class="btn btn-sm btn-outline" data-bm="' + r.id + '" aria-pressed="' + bm + '">' + (bm ? "★ Bookmarked" : "☆ Bookmark") + "</button>" +
      (isEditor() ? '<button type="button" class="btn btn-sm btn-ghost" data-open="' + r.id + '">Edit</button>' : "") +
      "</div></article>";
  }

  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]"); if (open) { openDrawer(open.dataset.open, open); return; }
    const dl = e.target.closest("[data-download]"); if (dl) { downloadResource(dl.dataset.download); return; }
    const bm = e.target.closest("[data-bm]"); if (bm) { toggleBookmark(bm.dataset.bm); return; }
    const sb = e.target.closest("[data-std]"); if (sb) { state.std = sb.dataset.std; state.bookmarksOnly = false; setTab("library"); return; }
    const clr = e.target.closest("[data-clear]"); if (clr) { clearFilters(); renderLibrary(); return; }
  });

  function toggleBookmark(id) {
    state.bookmarks.has(id) ? state.bookmarks.delete(id) : state.bookmarks.add(id);
    localStorage.setItem("mecc-bm", JSON.stringify([...state.bookmarks]));
    updateBmCount();
    toast(state.bookmarks.has(id) ? "Saved to My Bookmarks" : "Removed from My Bookmarks");
    renderAll();
    const again = $('[data-bm="' + id + '"]'); if (again && !drawer.hidden) again.focus();
  }
  function updateBmCount() { $("#bmCount").textContent = state.bookmarks.size; $("#bmBtn .sr-only").textContent = "Open my bookmarks"; }
  $("#bmBtn").addEventListener("click", () => { state.bookmarksOnly = true; setTab("library"); });

  function downloadResource(id) {
    const r = D.resources.find((x) => x.id === id); if (!r) return;
    const body = "MECC Digital Curriculum Database — concept demo\n\n" + r.title + "\nType: " + r.type + "\nFormat: " + r.format + "\nStandards: " + r.standards.join(", ") + "\nGrade: " + r.grade + "\n\nIllustrative sample file generated by the demo. In production this downloads the stored file or opens the approved Google Workspace link.\n";
    const blob = new Blob([body], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = r.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() + "-demo.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Download started (demo sample file)");
  }

  /* ---------- Drawer ---------- */
  const drawer = $("#drawer"), backdrop = $("#drawerBackdrop");
  let lastFocus = null;
  function openDrawer(id, trigger) {
    const r = D.resources.find((x) => x.id === id); if (!r) return;
    lastFocus = trigger || document.activeElement;
    $("#drawerTitle").textContent = r.title;
    const bm = state.bookmarks.has(r.id);
    const stds = r.standards.map(stdByCode).filter(Boolean);
    const bundles = [...new Set(stds.map((s) => s.bundle).filter(Boolean))].map(bundleById);
    $("#drawerBody").innerHTML =
      '<div class="preview" aria-label="Preview of ' + esc(r.format) + ' resource"><span class="fmt-badge" style="background:' + (FORMAT_COLORS[r.format] || "#555") + '">' + esc(FORMAT_SHORT[r.format] || "FILE") + '</span><div class="doc"><strong>' + esc(r.format) + ' preview</strong><div class="ln"></div><div class="ln"></div><div class="ln short"></div><div class="ln"></div></div><span class="muted small">In-browser preview for PDF, Office, images, and embedded Google files</span></div>' +
      '<div class="drawer-actions">' +
      '<button type="button" class="btn btn-primary" data-download="' + r.id + '">Download</button>' +
      '<button type="button" class="btn btn-outline" data-bm="' + r.id + '" aria-pressed="' + bm + '">' + (bm ? "★ Bookmarked" : "☆ Bookmark") + "</button>" +
      (/Google|link/.test(r.format) ? '<button type="button" class="btn btn-outline" data-ext>Open linked ' + esc(r.format.replace(" link", "")) + "</button>" : "") +
      (isEditor() ? '<button type="button" class="btn btn-outline" data-replace="' + r.id + '">Replace file (archive current)</button><button type="button" class="btn btn-danger" data-delete="' + r.id + '">Delete</button>' : "") +
      "</div>" +
      "<p>" + esc(r.description) + "</p>" +
      '<table class="meta-table"><tbody>' +
      "<tr><th scope=\"row\">Resource type</th><td>" + esc(r.type) + "</td></tr>" +
      "<tr><th scope=\"row\">Format</th><td>" + esc(r.format) + "</td></tr>" +
      "<tr><th scope=\"row\">Grade · Subject</th><td>Grade " + esc(r.grade) + " · " + esc(subjectName(r.subject)) + "</td></tr>" +
      "<tr><th scope=\"row\">Aligned standards</th><td><div class=\"std-badges\">" + r.standards.map((c) => stdBadge(c, false)).join("") + "</div></td></tr>" +
      "<tr><th scope=\"row\">MECC bundle</th><td>" + (bundles.length ? bundles.map((b) => esc(b.name)).join("<br>") : "—") + "</td></tr>" +
      "<tr><th scope=\"row\">District / Consortium</th><td>" + esc(r.district) + "</td></tr>" +
      "<tr><th scope=\"row\">Tags</th><td>" + (r.tags.map((t) => '<span class="type-pill">' + esc(t) + "</span> ").join("") || "—") + "</td></tr>" +
      "<tr><th scope=\"row\">Last updated</th><td>" + esc(fmtDate(r.updated)) + "</td></tr>" +
      "</tbody></table>" +
      "<h3>Version history</h2><p class=\"muted small\">Replacing a file archives the previous version with its date, so educators can return to it.</p>" +
      '<ol class="versions">' + r.versions.map((v, i) => '<li class="' + (i ? "old" : "") + '"><strong>' + esc(v[0]) + "</strong> · " + esc(fmtDate(v[1])) + (i ? " · archived" : " · current") + "<br><span class=\"muted\">" + esc(v[2]) + "</span>" + (i ? ' <button type="button" class="link-btn" data-download="' + r.id + '">Download</button>' : "") + "</li>").join("") + "</ol>" +
      '<h3>Comments <span class="opt-tag">Optional</span></h2>' +
      (D.comments.filter((c) => c.res === r.title).map((c) => '<div class="comment-item"><strong>' + esc(c.by) + '</strong> <span class="muted small">' + esc(c.when) + "</span><br>" + esc(c.text) + "</div>").join("") || '<p class="muted small">No comments yet.</p>');
    drawer.hidden = false; backdrop.hidden = false;
    $("#drawerClose").focus();
  }
  function closeDrawer() { if (drawer.hidden) return; drawer.hidden = true; backdrop.hidden = true; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  $("#drawerClose").addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => {
    if (drawer.hidden) return;
    if (e.key === "Escape") { closeDrawer(); return; }
    if (e.key === "Tab") {
      const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', drawer).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  drawer.addEventListener("click", (e) => {
    if (e.target.closest("[data-ext]")) { toast("Opens the approved Google Workspace or web link in a new tab (demo)"); }
    const rep = e.target.closest("[data-replace]");
    if (rep) {
      const r = D.resources.find((x) => x.id === rep.dataset.replace);
      const n = r.versions.length + 1; const today = "2026-12-23";
      r.versions[0] = [r.versions[0][0], r.versions[0][1], r.versions[0][2]];
      r.versions.unshift(["v" + n, today, "Replaced by MECC Editor; previous version archived"]);
      r.updated = today;
      D.audit.unshift([today + " " + new Date().toTimeString().slice(0, 5), "MECC Editor", "Replaced file", r.title + " (" + r.versions[1][0] + " archived)"]);
      openDrawer(r.id, lastFocus); renderAll(); toast("File replaced. Previous version archived with today's date.");
    }
    const del = e.target.closest("[data-delete]");
    if (del) {
      const i = D.resources.findIndex((x) => x.id === del.dataset.delete);
      if (i >= 0 && confirm("Delete “" + D.resources[i].title + "” from the demo library? (Demo only)")) { const t = D.resources[i].title; D.resources.splice(i, 1); closeDrawer(); renderAll(); toast("Deleted “" + t + "” (demo)"); }
    }
  });

  /* ---------- Standards & Bundles ---------- */
  ["std", "mx", "mg"].forEach((p) => {
    $("#" + p + "Subject").addEventListener("change", (e) => { state[p + "Subject"] = e.target.value; renderAll(); });
    $("#" + p + "Grade").addEventListener("change", (e) => { state[p + "Grade"] = e.target.value; renderAll(); });
  });

  function standardsIn(subject, grade, includeArchived) {
    const hs = D.headings.filter((h) => h.subject === subject && h.grade === grade);
    return hs.map((h) => ({ heading: h, stds: D.standards.filter((s) => s.heading === h.id && (includeArchived || s.status !== "archived")) }));
  }

  function stdRowHTML(s, lead, editor) {
    const n = resourcesFor(s.code).length;
    return '<div class="std-row ' + (lead ? "lead" : s.bundle ? "sub" : "") + '">' +
      '<div class="std-text"><button type="button" class="std-open" data-select-std="' + esc(s.code) + '"><span class="std-badge' + (s.priority ? " priority" : "") + '">' + esc(s.code) + "</span> " + (lead ? "<strong>" : "") + esc(s.text) + (lead ? "</strong>" : "") + (lead ? '<span class="lead-tag">Priority · lead standard</span>' : "") + "</button></div>" +
      '<span class="res-count">' + n + (n === 1 ? " resource" : " resources") + "</span></div>";
  }

  function renderStandards() {
    const groups = standardsIn(state.stdSubject, state.stdGrade, false);
    const box = $("#standardsTree");
    if (!groups.length || groups.every((g) => !g.stds.length)) {
      box.innerHTML = '<div class="empty"><p><strong>No sample standards loaded for ' + esc(subjectName(state.stdSubject)) + " · Grade " + esc(state.stdGrade) + ".</strong></p><p class=\"muted\">In production, every OPI content standard for all content areas is loaded, worded and coded exactly as OPI publishes it. This demo includes sample standards for ELA (K, 3, 7, 9–10), Math (3), Science (5), and Social Studies (8).</p></div>";
    } else {
      box.innerHTML = groups.filter((g) => g.stds.length).map((g) => {
        const bundleIds = [...new Set(g.stds.map((s) => s.bundle).filter(Boolean))];
        const unb = g.stds.filter((s) => !s.bundle);
        return '<div class="heading-block"><div class="heading-title"><span>' + esc(g.heading.title) + '</span><small>Heading · organizes standards only</small></div>' +
          bundleIds.map((bid) => { const b = bundleById(bid); const inB = g.stds.filter((s) => s.bundle === bid); const lead = inB.find((s) => s.code === b.lead) || inB[0]; const subs = inB.filter((s) => s !== lead);
            return '<div class="bundle"><div class="bundle-head"><span class="bundle-name">' + esc(b.name) + '</span><span class="res-count">' + inB.reduce((a, s) => a + resourcesFor(s.code).length, 0) + " resources in bundle</span></div>" + stdRowHTML(lead, true) + subs.map((s) => stdRowHTML(s, false)).join("") + "</div>"; }).join("") +
          (unb.length ? '<div class="unbundled">' + unb.map((s) => stdRowHTML(s, false)).join("") + "</div>" : "") +
          "</div>";
      }).join("");
    }
    renderStandardDetail();
    const arch = D.standards.filter((s) => s.status === "archived");
    $("#archiveList").innerHTML = arch.map((s) => '<div class="std-row"><div class="std-text">' + stdBadge(s.code, false) + " " + esc(s.text) + ' <span class="muted small">Archived ' + esc(fmtDate(s.archivedOn)) + "</span></div><span class=\"res-count\">" + resourcesFor(s.code).length + " resources kept</span></div>").join("");
  }

  function renderStandardDetail() {
    const s = stdByCode(state.selectedStd);
    const box = $("#standardDetail");
    if (!s) { box.innerHTML = "<p>Select a standard.</p>"; return; }
    const b = s.bundle ? bundleById(s.bundle) : null;
    const rs = resourcesFor(s.code);
    const bundleStds = b ? D.standards.filter((x) => x.bundle === b.id) : [];
    const bundleRes = b ? [...new Map(bundleStds.flatMap((x) => resourcesFor(x.code)).map((r) => [r.id, r])).values()] : [];
    box.innerHTML = '<p class="muted small" style="margin:0">Standard location · all resources in one place</p>' +
      "<h2>" + stdBadge(s.code, false) + " " + esc(s.text) + "</h2>" +
      '<p class="muted small">' + esc(subjectName(stdSubject(s))) + " · Grade " + esc(stdGrade(s)) + " · " + esc(headingById(s.heading).title) + (b ? " · " + esc(b.name) + (b.lead === s.code ? " (lead)" : " (nested sub-standard)") : "") + (s.priority ? ' · <span class="lead-tag">Priority</span>' : "") + "</p>" +
      "<h3 style=\"font-size:1rem\">Resources attached to this standard (" + rs.length + ")</h2>" + miniList(rs) +
      (b ? "<h3 style=\"font-size:1rem;margin-top:14px\">All resources across this bundle (" + bundleRes.length + ")</h2>" + miniList(bundleRes) : "") +
      (isEditor() ? '<div class="drawer-actions"><button type="button" class="btn btn-outline btn-sm" data-goto-manage>Attach resources in Manage Library</button></div>' : "");
  }
  function miniList(rs) {
    if (!rs.length) return '<p class="muted small">No resources attached yet.</p>';
    return '<ul class="res-mini">' + rs.map((r) => "<li>" + fmtBadge(r.format) + '<button type="button" class="link-title" data-open="' + r.id + '">' + esc(r.title) + '</button><span class="type-pill">' + esc(r.type) + "</span></li>").join("") + "</ul>";
  }
  $("#standardsTree").addEventListener("click", (e) => { const b = e.target.closest("[data-select-std]"); if (b) { state.selectedStd = b.dataset.selectStd; renderStandardDetail(); } });
  $("#standardDetail").addEventListener("click", (e) => { if (e.target.closest("[data-goto-manage]")) { state.mgSubject = state.stdSubject; state.mgGrade = state.stdGrade; $("#mgSubject").value = state.mgSubject; $("#mgGrade").value = state.mgGrade; setTab("manage"); } });

  /* ---------- Matrix ---------- */
  const MX_TYPES = ["Proficiency Scale", "Assessment", "Lesson Plan", "Unit Map", "Pacing Guide", "Context Map"];
  function renderMatrix() {
    const groups = standardsIn(state.mxSubject, state.mxGrade, false).filter((g) => g.stds.length);
    const t = $("#matrixTable");
    if (!groups.length) { t.innerHTML = '<tbody><tr><td class="muted">No sample standards loaded for this subject and grade in the demo. Production loads all OPI content areas.</td></tr></tbody>'; return; }
    let html = '<thead><tr><th scope="col">Standard</th>' + MX_TYPES.map((x) => '<th scope="col" class="num">' + esc(x) + '</th><th scope="col" hidden></th>').join("").replace(/<th scope="col" hidden><\/th>/g, "") + '<th scope="col" class="num">Total</th><th scope="col">Coverage</th></tr></thead><tbody>';
    groups.forEach((g) => {
      const ordered = [];
      const bids = [...new Set(g.stds.map((s) => s.bundle).filter(Boolean))];
      bids.forEach((bid) => { const b = bundleById(bid); const inB = g.stds.filter((s) => s.bundle === bid); const lead = inB.find((s) => s.code === b.lead) || inB[0]; ordered.push({ b, s: lead, lead: true }); inB.filter((s) => s !== lead).forEach((s) => ordered.push({ s, sub: true })); });
      g.stds.filter((s) => !s.bundle).forEach((s) => ordered.push({ s }));
      let lastB = null;
      ordered.forEach((o) => {
        if (o.b && o.b !== lastB) { html += '<tr class="bundle-row"><th scope="rowgroup" colspan="' + (MX_TYPES.length + 3) + '">' + esc(o.b.name) + "</th></tr>"; lastB = o.b; }
        const rs = resourcesFor(o.s.code);
        const counts = MX_TYPES.map((ty) => rs.filter((r) => r.type === ty).length);
        const hasScale = counts[0] > 0, hasAssess = counts[1] > 0;
        html += '<tr class="' + (o.sub ? "sub" : "") + '"><td>' + stdBadge(o.s.code, false) + " " + (o.lead ? "<strong>" + esc(o.s.text) + "</strong>" : esc(o.s.text)) + "</td>" +
          counts.map((c, i) => '<td class="num">' + (c ? '<button type="button" class="mx-cell ' + (c > 1 ? "many" : "has") + '" data-mx-std="' + esc(o.s.code) + '" data-mx-type="' + esc(MX_TYPES[i]) + '" aria-label="' + c + " " + esc(MX_TYPES[i]) + " for " + esc(o.s.code) + '">' + c + "</button>" : '<span class="mx-cell zero" aria-label="None">·</span>') + "</td>").join("") +
          '<td class="num"><strong>' + rs.length + "</strong></td><td>" + (rs.length === 0 ? '<span class="gap-tag">No resources</span>' : hasScale && hasAssess ? '<span class="ok-tag">Scale + assessment</span>' : '<span class="gap-tag">Missing ' + (!hasScale ? "proficiency scale" : "assessment") + "</span>") + "</td></tr>";
      });
    });
    t.innerHTML = html + "</tbody>";
    $("#matrixLegend").innerHTML = '<span><span class="legend-swatch" style="background:var(--spruce-soft)"></span>1 resource</span><span><span class="legend-swatch" style="background:var(--spruce)"></span>2+ resources</span><span>★ gold badge = priority (lead) standard</span><span>Indented rows = nested sub-standards in the bundle</span>';
  }
  $("#matrixTable").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mx-std]"); if (!b) return;
    clearFilters(); state.std = b.dataset.mxStd; state.types.add(b.dataset.mxType); setTab("library");
  });

  /* ---------- Manage (editor) ---------- */
  const dz = $("#dropzone");
  function addStaging(items) { items.forEach((it) => state.staging.push(it)); renderStaging(); toast(items.length + (items.length === 1 ? " item" : " items") + " added to the staging tray"); }
  function guessFormat(name) { const e = (name.split(".").pop() || "").toLowerCase(); return { pdf: "PDF", doc: "Word", docx: "Word", xls: "Excel", xlsx: "Excel", ppt: "PowerPoint", pptx: "PowerPoint", png: "Image", jpg: "Image", jpeg: "Image", gif: "Image", mov: "Video link", mp4: "Video link" }[e] || "PDF"; }
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
  dz.addEventListener("drop", (e) => { const files = Array.from(e.dataTransfer.files || []); if (files.length) addStaging(files.map((f) => ({ name: f.name, format: guessFormat(f.name) }))); });
  dz.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#fileInput").click(); } });
  $("#fileInput").addEventListener("change", (e) => { const files = Array.from(e.target.files || []); if (files.length) addStaging(files.map((f) => ({ name: f.name, format: guessFormat(f.name) }))); e.target.value = ""; });
  $("#linkForm").addEventListener("submit", (e) => {
    e.preventDefault(); const u = $("#linkUrl").value.trim(); if (!u) return;
    const format = /document/.test(u) ? "Google Doc" : /spreadsheets/.test(u) ? "Google Sheet" : /presentation/.test(u) ? "Google Slides" : "Web link";
    addStaging([{ name: u.replace(/^https?:\/\//, "").slice(0, 60), format }]); $("#linkUrl").value = "";
  });
  function renderStaging() {
    const ul = $("#staging");
    if (!state.staging.length) {
      state.staging.push({ name: "Sample upload · Kindergarten print-concepts lesson.pdf", format: "PDF" }, { name: "Sample upload · Text features anchor chart.png", format: "Image" });
    }
    ul.innerHTML = state.staging.map((it, i) => '<li draggable="true" data-stage="' + i + '">' + fmtBadge(it.format) + '<span class="name">' + esc(it.name) + '</span><button type="button" class="btn btn-sm btn-outline" data-attach-menu="' + i + '">Attach to…</button><button type="button" class="btn btn-sm btn-ghost" data-unstage="' + i + '" aria-label="Remove ' + esc(it.name) + ' from tray">✕</button></li>').join("");
  }
  $("#staging").addEventListener("dragstart", (e) => { const li = e.target.closest("[data-stage]"); if (li) { e.dataTransfer.setData("text/plain", li.dataset.stage); e.dataTransfer.effectAllowed = "copy"; } });
  $("#staging").addEventListener("click", (e) => {
    const rm = e.target.closest("[data-unstage]"); if (rm) { state.staging.splice(+rm.dataset.unstage, 1); renderStaging(); return; }
    const at = e.target.closest("[data-attach-menu]");
    if (at) {
      const code = prompt("Attach to which standard? Enter a Montana standard code, e.g. MT.K.RFO.1.c", state.selectedStd);
      if (code && stdByCode(code.trim())) attach(+at.dataset.attachMenu, code.trim()); else if (code) toast("Standard code not found in demo data");
    }
  });
  function attach(stageIdx, code) {
    const it = state.staging[stageIdx]; const s = stdByCode(code); if (!it || !s) return;
    const existing = D.resources.find((r) => r.title === it.name);
    if (existing) { if (!existing.standards.includes(code)) existing.standards.push(code); }
    else {
      D.resources.push({ id: "r" + Date.now() + Math.floor(Math.random() * 1000), title: it.name, type: it.format === "Image" ? "Lesson Plan" : "Lesson Plan", format: it.format, standards: [code], grade: stdGrade(s), subject: stdSubject(s), district: "MECC Consortium (shared)", description: "Uploaded in the demo and attached by drag-and-drop.", tags: ["new upload"], updated: "2026-12-23", versions: [["v1", "2026-12-23", "Uploaded by MECC Editor"]] });
    }
    D.audit.unshift(["2026-12-23 " + new Date().toTimeString().slice(0, 5), "MECC Editor", "Attached resource", it.name + " → " + code]);
    toast("Attached “" + it.name + "” to " + code);
    renderAll();
  }
  function renderManage() {
    if (!isEditor()) return;
    renderStaging();
    const groups = standardsIn(state.mgSubject, state.mgGrade, false).filter((g) => g.stds.length);
    const box = $("#bundleEditor");
    if (!groups.length) { box.innerHTML = '<div class="empty"><p>No sample standards for this subject and grade in the demo.</p></div>'; return; }
    const bundleOpts = (sel) => '<option value="">— No bundle —</option>' + D.bundles.map((b) => '<option value="' + b.id + '"' + (b.id === sel ? " selected" : "") + ">" + esc(b.name) + "</option>").join("");
    box.innerHTML = groups.map((g) => '<div class="heading-block"><div class="heading-title"><span>' + esc(g.heading.title) + '</span><small>Heading · resources attach to standards below</small></div>' +
      g.stds.map((s) => { const rs = resourcesFor(s.code); const b = s.bundle ? bundleById(s.bundle) : null;
        return '<div style="margin:10px 12px" class="drop-target" data-drop-std="' + esc(s.code) + '"><div class="drop-head"><span class="grow">' + stdBadge(s.code, false) + " " + (s.priority ? "<strong>" + esc(s.text) + '</strong><span class="lead-tag">Priority · lead</span>' : esc(s.text)) + (b && b.lead !== s.code ? ' <span class="muted small">nested under ' + esc(b.lead) + "</span>" : "") + '</span><span class="res-count">' + rs.length + " attached</span></div>" +
          '<div class="attached">' + (rs.map((r) => '<span class="att">' + esc(r.title) + "</span>").join("") || '<span class="muted small">Drop files here to attach</span>') + "</div>" +
          '<div class="move-row"><label for="mv-' + esc(s.code) + '">Bundle</label><select id="mv-' + esc(s.code) + '" data-move-std="' + esc(s.code) + '">' + bundleOpts(s.bundle) + '</select><label class="check"><input type="checkbox" data-priority-std="' + esc(s.code) + '"' + (s.priority ? " checked" : "") + "> Priority</label>" + (state.role === "sysadmin" || state.role === "editor" ? '<button type="button" class="btn btn-sm btn-ghost" data-archive-std="' + esc(s.code) + '">Archive standard</button>' : "") + "</div></div>";
      }).join("") + "</div>").join("");
  }
  const be = $("#bundleEditor");
  be.addEventListener("dragover", (e) => { const t = e.target.closest("[data-drop-std]"); if (t) { e.preventDefault(); t.classList.add("over"); } });
  be.addEventListener("dragleave", (e) => { const t = e.target.closest("[data-drop-std]"); if (t) t.classList.remove("over"); });
  be.addEventListener("drop", (e) => { const t = e.target.closest("[data-drop-std]"); if (!t) return; e.preventDefault(); t.classList.remove("over"); const idx = e.dataTransfer.getData("text/plain"); if (idx !== "") attach(+idx, t.dataset.dropStd); });
  be.addEventListener("change", (e) => {
    const mv = e.target.closest("[data-move-std]");
    if (mv) { const s = stdByCode(mv.dataset.moveStd); s.bundle = mv.value || null; if (s.bundle) { const b = bundleById(s.bundle); if (b.lead === s.code) s.priority = true; } toast(s.code + " moved" + (s.bundle ? " to " + bundleById(s.bundle).name : " out of its bundle")); renderAll(); return; }
    const pr = e.target.closest("[data-priority-std]");
    if (pr) { const s = stdByCode(pr.dataset.priorityStd); s.priority = pr.checked; toast(s.code + (pr.checked ? " marked as priority" : " unmarked as priority")); renderAll(); }
  });
  be.addEventListener("click", (e) => {
    const a = e.target.closest("[data-archive-std]");
    if (a) { const s = stdByCode(a.dataset.archiveStd); if (confirm("Archive " + s.code + "? The standard and its resources stay available for reference.")) { s.status = "archived"; s.archivedOn = "2026-12-23"; toast(s.code + " archived with its resources"); renderAll(); } }
  });

  /* ---------- Submissions (optional) ---------- */
  $("#subFile").addEventListener("change", (e) => { $("#subFileName").textContent = e.target.files[0] ? e.target.files[0].name : ""; });
  $("#submitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    D.submissions.unshift({ id: "s" + Date.now(), title: $("#subTitle").value.trim(), by: "You (demo educator)", std: $("#subStd").value, status: "Pending", note: $("#subNote").value.trim() });
    e.target.reset(); $("#subFileName").textContent = ""; renderSubmit(); toast("Submitted for SSoM review (demo)");
  });
  function renderSubmit() {
    const reviewer = isEditor();
    $("#queueTitle").textContent = reviewer ? "Review queue · approve, modify, publish, or hold" : "Your submissions & status";
    $("#reviewQueue").innerHTML = D.submissions.map((s) => '<div class="review-item"><div class="row"><strong>' + esc(s.title) + '</strong><span class="status ' + (s.status === "Held for later" ? "held" : s.status) + '">' + esc(s.status) + "</span></div><div class=\"muted small\">" + esc(s.by) + " · " + stdBadge(s.std, false) + "</div>" + (s.note ? "<p style=\"margin:4px 0\">" + esc(s.note) + "</p>" : "") +
      (reviewer && s.status === "Pending" ? '<div class="card-actions"><button type="button" class="btn btn-sm btn-primary" data-approve="' + s.id + '">Approve &amp; publish</button><button type="button" class="btn btn-sm btn-outline" data-hold="' + s.id + '">Hold for later</button></div>' : "") + "</div>").join("");
    $("#commentFeed").innerHTML = D.comments.map((c) => '<div class="comment-item"><strong>' + esc(c.by) + '</strong> on <em>' + esc(c.res) + '</em> <span class="muted small">' + esc(c.when) + "</span><br>" + esc(c.text) + "</div>").join("");
  }
  $("#reviewQueue").addEventListener("click", (e) => {
    const ap = e.target.closest("[data-approve]"), hd = e.target.closest("[data-hold]");
    const s = D.submissions.find((x) => x.id === (ap ? ap.dataset.approve : hd ? hd.dataset.hold : ""));
    if (!s) return;
    if (ap) { s.status = "Approved"; const st = stdByCode(s.std); D.resources.push({ id: "r" + Date.now(), title: s.title, type: "Lesson Plan", format: "PDF", standards: [s.std], grade: stdGrade(st), subject: stdSubject(st), district: "MECC Consortium (shared)", description: "Educator submission approved by SSoM.", tags: ["educator submission"], updated: "2026-12-23", versions: [["v1", "2026-12-23", "Approved educator submission"]] }); toast("Approved and published to " + s.std); }
    if (hd) { s.status = "Held for later"; toast("Held for later"); }
    renderAll();
  });

  /* ---------- Admin ---------- */
  const ADMIN_TABS = { sysadmin: [["members", "Memberships & Roles"], ["standards", "Standards Import"], ["class", "Classifications"], ["security", "Security, Backups & Audit"], ["ownership", "Ownership & Export"]], district: [["members", "District Members"], ["usage", "District Resources"]] };
  function renderAdmin() {
    if (!(state.role === "sysadmin" || state.role === "district")) return;
    const tabs = ADMIN_TABS[state.role];
    if (!tabs.some((t) => t[0] === state.adminTab)) state.adminTab = tabs[0][0];
    $("#adminTitle").textContent = state.role === "district" ? "My District · Sample District A" : "SSoM Administration";
    $("#adminIntro").textContent = state.role === "district" ? "Read-only view for district administrators. The SSoM Director of Curriculum adds, removes, and changes educator access." : "Tools that let SSoM staff run and expand the database without routine developer help.";
    $("#adminTabs").innerHTML = tabs.map(([k, l]) => '<button type="button" role="tab" data-admin="' + k + '" aria-selected="' + (k === state.adminTab) + '">' + esc(l) + "</button>").join("");
    const body = $("#adminBody");
    const k = state.adminTab;
    if (k === "members" && state.role === "sysadmin") {
      body.innerHTML = '<div class="admin-grid"><div class="kpi"><div class="v">~1,100</div><div class="k">Educators across 40 member districts</div></div><div class="kpi"><div class="v">4</div><div class="k">Permission roles</div></div><div class="kpi"><div class="v">2</div><div class="k">District sign-in options: Google &amp; Microsoft 365</div></div></div>' +
        '<div class="admin-card"><div class="toolbar"><button type="button" class="btn btn-primary btn-sm" data-demo="Add member">+ Add member</button><button type="button" class="btn btn-outline btn-sm" data-demo="Import roster CSV">Import district roster (CSV)</button><button type="button" class="btn btn-outline btn-sm" data-demo="Export members">Export members</button></div>' +
        '<div class="table-scroll"><table class="data"><thead><tr><th>Member</th><th>District</th><th>Role</th><th>District sign-in</th><th>Status</th><th>Last sign-in</th><th>Actions</th></tr></thead><tbody>' +
        D.members.map((m) => "<tr><td>" + esc(m[0]) + "</td><td>" + esc(m[1]) + "</td><td>" + esc(m[2]) + "</td><td>" + esc(m[3]) + "</td><td>" + esc(m[4]) + "</td><td>" + esc(m[5]) + '</td><td><button type="button" class="btn btn-sm btn-ghost" data-demo="Change role">Change role</button><button type="button" class="btn btn-sm btn-ghost" data-demo="Deactivate">Deactivate</button></td></tr>').join("") + "</tbody></table></div><p class=\"muted small\">Illustrative member records. Only educators with accounts in a member district can sign in; personal accounts are not accepted.</p></div>";
    } else if (k === "members") {
      body.innerHTML = '<div class="admin-card"><div class="table-scroll"><table class="data"><thead><tr><th>Member</th><th>Role</th><th>District sign-in</th><th>Status</th><th>Last sign-in</th></tr></thead><tbody>' + D.members.filter((m) => m[1] === "Sample District A").map((m) => "<tr><td>" + esc(m[0]) + "</td><td>" + esc(m[2]) + "</td><td>" + esc(m[3]) + "</td><td>" + esc(m[4]) + "</td><td>" + esc(m[5]) + "</td></tr>").join("") + '</tbody></table></div><p class="muted small">To add or remove an educator, contact the SSoM Director of Curriculum.</p></div>';
    } else if (k === "usage") {
      const rs = D.resources.filter((r) => r.district === "Sample District A");
      body.innerHTML = '<div class="admin-card"><h2>Resources shared by Sample District A</h2>' + miniList(rs) + "</div>";
    } else if (k === "standards") {
      body.innerHTML = '<div class="admin-card"><h2>OPI standards import</h2><p>Import the approved Montana content standards from OPI (Satchel) so wording and codes match exactly. Each import is previewed as a difference report: new, changed, and retired codes. Retired standards move to the archive with their resources.</p><div class="toolbar"><button type="button" class="btn btn-primary btn-sm" data-demo="Upload OPI standards file">Upload OPI standards file (CSV/XLSX)</button><button type="button" class="btn btn-outline btn-sm" data-demo="Preview differences">Preview differences</button></div><p class="note-box">OPI permission to include and upload the standards is obtained by the contractor, working with OPI’s content division (Q&amp;A #7, #25).</p></div>' +
        '<div class="admin-card"><h2>Standards currently loaded (demo sample)</h2><p>' + D.standards.filter((s) => s.status !== "archived").length + " current sample standards · " + D.standards.filter((s) => s.status === "archived").length + " archived · " + D.bundles.length + " MECC bundles</p></div>";
    } else if (k === "class") {
      body.innerHTML = '<div class="admin-card"><h2>Classifications SSoM can revise</h2><div class="table-scroll"><table class="data"><thead><tr><th>Classification</th><th>Values</th><th></th></tr></thead><tbody>' +
        [["Subject areas", D.SUBJECTS.map((s) => s.name).join(", ")], ["Grade levels", D.GRADES.join(", ")], ["Resource types", D.TYPES.join(", ")], ["Districts / consortium", D.DISTRICTS.join(", ")], ["Tags", "Free-form, managed by editors"]].map((r) => "<tr><td><strong>" + esc(r[0]) + "</strong></td><td>" + esc(r[1]) + '</td><td><button type="button" class="btn btn-sm btn-outline" data-demo="Edit ' + esc(r[0]) + '">Edit</button></td></tr>').join("") + "</tbody></table></div></div>";
    } else if (k === "security") {
      body.innerHTML = '<div class="admin-grid"><div class="kpi"><div class="v">Nightly</div><div class="k">Encrypted database &amp; file backups, 35-day retention</div></div><div class="kpi"><div class="v">TLS + AES-256</div><div class="k">Encryption in transit and at rest</div></div><div class="kpi"><div class="v">SSO + MFA</div><div class="k">District Google / Microsoft sign-in; MFA for admins</div></div></div>' +
        '<div class="admin-card"><h2>Access &amp; change log</h2><div class="table-scroll"><table class="data"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead><tbody>' + D.audit.map((a) => "<tr><td>" + esc(a[0]) + "</td><td>" + esc(a[1]) + "</td><td>" + esc(a[2]) + "</td><td>" + esc(a[3]) + "</td></tr>").join("") + '</tbody></table></div><div class="toolbar" style="margin-top:10px"><button type="button" class="btn btn-outline btn-sm" data-demo="Run backup now">Run backup now</button><button type="button" class="btn btn-outline btn-sm" data-demo="Restore test">Test restore to staging</button></div></div>';
    } else if (k === "ownership") {
      body.innerHTML = '<div class="admin-card"><h2>Ownership &amp; portability</h2><p>SSoM owns the platform, code, and content. Export everything at any time.</p><div class="toolbar"><button type="button" class="btn btn-outline btn-sm" data-demo="Export database">Export database (SQL + CSV)</button><button type="button" class="btn btn-outline btn-sm" data-demo="Export files">Export all resource files (ZIP)</button><button type="button" class="btn btn-outline btn-sm" data-demo="Download source">Download source code &amp; documentation</button></div></div>';
    }
  }
  $("#adminTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-admin]"); if (b) { state.adminTab = b.dataset.admin; renderAdmin(); } });
  $("#adminBody").addEventListener("click", (e) => { const b = e.target.closest("[data-demo]"); if (b) toast(b.dataset.demo + " (demo action)"); });

  /* ---------- Role select ---------- */
  $("#role").addEventListener("change", (e) => { state.role = e.target.value; applyRole(); toast("Now viewing as " + ROLES[state.role].label); });

  function renderAll() {
    if (state.tab === "library") renderLibrary();
    if (state.tab === "standards") renderStandards();
    if (state.tab === "matrix") renderMatrix();
    if (state.tab === "manage") renderManage();
    if (state.tab === "submit") renderSubmit();
    if (state.tab === "admin") renderAdmin();
    if (!drawer.hidden) { const open = $("#drawerTitle").textContent; const r = D.resources.find((x) => x.title === open); if (r) { const lf = lastFocus; openDrawer(r.id, lf); } }
  }

  // Deep links for sharing a view, e.g. #standards or #library?q=MT.K.RFO.3.a&role=editor
  (function deepLink() {
    const h = location.hash.replace(/^#/, ""); if (!h) return;
    const [tab, qs] = h.split("?"); const p = new URLSearchParams(qs || "");
    if (p.get("role") && ROLES[p.get("role")]) { state.role = p.get("role"); $("#role").value = state.role; }
    if (p.get("q")) state.q = p.get("q");
    if (p.get("std")) state.std = p.get("std");
    if (p.get("grade")) { state.stdGrade = state.mxGrade = p.get("grade"); }
    if (p.get("subject")) { state.stdSubject = state.mxSubject = p.get("subject"); }
    applyRole();
    ["std", "mx"].forEach((k) => { $("#" + k + "Grade").value = state[k + "Grade"]; $("#" + k + "Subject").value = state[k + "Subject"]; });
    if (tab && $("#tab-" + tab) && !$("#tab-" + tab).hidden) setTab(tab);
    if (p.get("open")) { const r = D.resources.find((x) => x.id === p.get("open")); if (r) openDrawer(r.id); }
  })();

  buildFacets();
  updateBmCount();
  applyRole();
})();

/* Banner desktop/mobile visibility handled purely in CSS to prevent CLS */


// --- Quality-bar polish: keyboard tabs, accessible form validation, dialog focus trap ---
(function initRfpQualityPolish() {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tablist"] [role="tab"]'));
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); next.click(); next.focus(); }
    });
  });

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  document.querySelectorAll('form').forEach(function (form) {
    if (form.querySelector('[required]') && !form.hasAttribute('data-qb-bound')) {
      form.setAttribute('novalidate', '');
      form.setAttribute('data-qb-bound', '1');
      var sum = document.createElement('div');
      sum.className = 'form-error-summary';
      sum.setAttribute('role', 'alert');
      sum.setAttribute('tabindex', '-1');
      sum.hidden = true;
      form.insertBefore(sum, form.firstChild);
      form.addEventListener('submit', function (e) {
        var isEs = document.documentElement.lang === 'es';
        var req = Array.prototype.slice.call(form.querySelectorAll('[required]'));
        var errs = [];
        form.querySelectorAll('.field-error-msg').forEach(function (el) { el.remove(); });
        req.forEach(function (field) {
          field.removeAttribute('aria-invalid');
          var val = (field.value || '').trim();
          var invalid = !val || (field.type === 'email' && !emailRe.test(val));
          if (invalid) {
            field.setAttribute('aria-invalid', 'true');
            var errId = (field.id || 'f') + '-err';
            var lbl = field.id ? form.querySelector('label[for="' + field.id + '"]') : null;
            var name = lbl ? lbl.textContent.replace(/\*/g, '').trim() : (field.name || (isEs ? 'Este campo' : 'This field'));
            var msg = isEs ? (name + ' es obligatorio.') : (name + ' is required.');
            var sp = document.createElement('span');
            sp.id = errId; sp.className = 'field-error-msg'; sp.textContent = msg;
            field.setAttribute('aria-describedby', errId);
            field.insertAdjacentElement('afterend', sp);
            errs.push({ id: field.id, msg: msg });
          }
        });
        if (errs.length) {
          e.preventDefault(); e.stopImmediatePropagation();
          var head = isEs ? ('Por favor complete ' + errs.length + ' campo(s) obligatorio(s):') : ('Please fix ' + errs.length + ' required field(s):');
          sum.innerHTML = '<strong>' + head + '</strong><ul>' + errs.map(function (er) { return '<li><a href="#' + er.id + '">' + er.msg + '</a></li>'; }).join('') + '</ul>';
          sum.hidden = false; sum.focus();
        } else { sum.hidden = true; sum.innerHTML = ''; }
      }, true);
    }
  });

  document.addEventListener('keydown', function (e) {
    var dlg = document.querySelector('[role="dialog"]:not([hidden])');
    if (!dlg || getComputedStyle(dlg).display === 'none') return;
    if (e.key === 'Tab') {
      var focusables = Array.prototype.slice.call(dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();


// === Deepened Standards Alignment Matrix Extension (KPIs, Gap Filter, Search, CSV Export, Quick Gap Action) ===
(function initDeepAlignmentMatrix() {
  var table = document.getElementById("matrixTable");
  var kpiStrip = document.getElementById("mxKpiStrip");
  var searchEl = document.getElementById("mxSearch");
  var gapsOnlyEl = document.getElementById("mxGapsOnly");
  var exportBtn = document.getElementById("mxExportCsv");
  var gapModal = document.getElementById("mxGapModal");
  var gapClose = document.getElementById("mxGapClose");
  var gapTitle = document.getElementById("mxGapTitle");
  var gapDesc = document.getElementById("mxGapDesc");
  var gapMsg = document.getElementById("mxGapMsg");
  var gapAddBtn = document.getElementById("mxGapAddSample");
  var gapManageBtn = document.getElementById("mxGapGoManage");
  if (!table || !kpiStrip) return;

  var activeGapCtx = null;
  var lastGapTrigger = null;
  var sampleDrafts = {}; // key: code||type -> count

  function openGapModal(code, stdText, resType, trigger) {
    activeGapCtx = { code: code, stdText: stdText, resType: resType };
    lastGapTrigger = trigger || document.activeElement;
    if (gapTitle) gapTitle.textContent = "Fill Gap: " + resType + " for " + code;
    if (gapDesc) gapDesc.textContent = code + " — " + stdText + " currently has 0 attached " + resType + " resources.";
    if (gapMsg) { gapMsg.hidden = true; gapMsg.textContent = ""; }
    if (gapModal) { gapModal.removeAttribute("hidden"); if (gapClose) gapClose.focus(); }
  }
  function closeGapModal() {
    if (!gapModal || gapModal.hasAttribute("hidden")) return;
    gapModal.setAttribute("hidden", "");
    if (lastGapTrigger && typeof lastGapTrigger.focus === "function") lastGapTrigger.focus();
  }
  if (gapClose) gapClose.addEventListener("click", closeGapModal);
  if (gapModal) gapModal.addEventListener("click", function (e) { if (e.target === gapModal) closeGapModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeGapModal(); });

  if (gapManageBtn) {
    gapManageBtn.addEventListener("click", function () {
      closeGapModal();
      var tabManage = document.getElementById("tab-manage");
      if (tabManage) tabManage.click();
    });
  }

  if (gapAddBtn) {
    gapAddBtn.addEventListener("click", function () {
      if (!activeGapCtx) return;
      var k = activeGapCtx.code + "||" + activeGapCtx.resType;
      sampleDrafts[k] = (sampleDrafts[k] || 0) + 1;
      if (gapMsg) {
        gapMsg.textContent = "Attached Sample Draft " + activeGapCtx.resType + " to " + activeGapCtx.code + ". Matrix coverage updated!";
        gapMsg.hidden = false;
      }
      enhanceMatrixRows();
    });
  }

  function enhanceMatrixRows() {
    var headers = Array.prototype.slice.call(table.querySelectorAll("thead th")).map(function (th) { return th.textContent.trim(); });
    var typeCols = headers.slice(1, -2);
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr:not(.bundle-row)"));
    var q = (searchEl && searchEl.value || "").trim().toLowerCase();
    var gapsOnly = !!(gapsOnlyEl && gapsOnlyEl.checked);

    var totalStds = 0, fullCov = 0, partialCov = 0, zeroCov = 0;

    rows.forEach(function (tr) {
      var cells = tr.querySelectorAll("td");
      if (cells.length < 3) return;
      totalStds += 1;
      var stdCellText = cells[0].textContent.trim();
      var codeMatch = stdCellText.match(/MT\.[A-Z0-9\.-]+/);
      var code = codeMatch ? codeMatch[0] : stdCellText.slice(0, 16);

      // Upgrade zero cells to interactive "+" gap buttons & reflect sample drafts
      var addedHere = 0;
      for (var i = 0; i < typeCols.length; i++) {
        var td = cells[i + 1];
        if (!td) continue;
        var tName = typeCols[i];
        var draftCount = sampleDrafts[code + "||" + tName] || 0;
        var zeroSpan = td.querySelector(".mx-cell.zero");
        if (zeroSpan && draftCount === 0) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mx-cell-add";
          btn.textContent = "+";
          btn.setAttribute("aria-label", "Attach sample " + tName + " to " + code);
          (function (c, txt, tn, b) {
            b.addEventListener("click", function () { openGapModal(c, txt, tn, b); });
          })(code, stdCellText.replace(code, "").trim(), tName, btn);
          td.innerHTML = "";
          td.appendChild(btn);
        } else if (draftCount > 0) {
          addedHere += draftCount;
          if (!td.querySelector(".mx-draft-pill")) {
            td.innerHTML = '<span class="mx-cell has mx-draft-pill" title="Sample Draft Attached">' + draftCount + '*</span>';
          }
        }
      }

      var covText = cells[cells.length - 1].textContent.trim();
      var isFull = covText.indexOf("Scale + assessment") !== -1;
      var isZero = covText.indexOf("No resources") !== -1 && addedHere === 0;
      if (isFull) fullCov += 1;
      else if (isZero) zeroCov += 1;
      else partialCov += 1;

      var matchesQ = !q || stdCellText.toLowerCase().indexOf(q) !== -1 || covText.toLowerCase().indexOf(q) !== -1;
      var matchesGap = !gapsOnly || !isFull;
      tr.hidden = !(matchesQ && matchesGap);
    });

    var pct = totalStds ? Math.round((fullCov / totalStds) * 100) : 0;
    kpiStrip.innerHTML =
      '<button type="button" class="mx-kpi-card" data-kpi="all"><strong>' + totalStds + '</strong><span>Standards Shown (Sample)</span></button>' +
      '<button type="button" class="mx-kpi-card is-ok" data-kpi="all"><strong>' + fullCov + ' (' + pct + '%)</strong><span>Scale + Assessment Covered</span></button>' +
      '<button type="button" class="mx-kpi-card is-gap" data-kpi="gaps"><strong>' + partialCov + '</strong><span>Partial Coverage (Needs Scale/Assess)</span></button>' +
      '<button type="button" class="mx-kpi-card is-gap" data-kpi="gaps"><strong>' + zeroCov + '</strong><span>Uncovered Gaps (0 Resources)</span></button>';

    kpiStrip.querySelectorAll(".mx-kpi-card").forEach(function (card) {
      card.addEventListener("click", function () {
        if (!gapsOnlyEl) return;
        gapsOnlyEl.checked = card.getAttribute("data-kpi") === "gaps";
        enhanceMatrixRows();
      });
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", function () {
      var headers = Array.prototype.slice.call(table.querySelectorAll("thead th")).map(function (th) { return th.textContent.trim(); });
      var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr:not(.bundle-row)")).filter(function (tr) { return !tr.hidden; });
      var csvLines = [headers.map(function (h) { return '"' + h.replace(/"/g, '""') + '"'; }).join(",")];
      rows.forEach(function (tr) {
        var vals = Array.prototype.slice.call(tr.querySelectorAll("td")).map(function (td) {
          var v = td.textContent.trim().replace(/^\+$/, "0").replace(/·/g, "0");
          return '"' + v.replace(/"/g, '""') + '"';
        });
        csvLines.push(vals.join(","));
      });
      var blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "ssom-standards-alignment-matrix-sample.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  if (searchEl) searchEl.addEventListener("input", enhanceMatrixRows);
  if (gapsOnlyEl) gapsOnlyEl.addEventListener("change", enhanceMatrixRows);

  // Observe re-renders when Subject/Grade dropdowns change
  var obs = new MutationObserver(function () {
    obs.disconnect();
    enhanceMatrixRows();
    obs.observe(table, { childList: true, subtree: true });
  });
  obs.observe(table, { childList: true, subtree: true });
  enhanceMatrixRows();
})();
