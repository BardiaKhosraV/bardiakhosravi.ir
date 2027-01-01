/* ===== Shahnameh interactive edition — app ===== */
(function () {
  "use strict";

  var DATA = window.SH_DATA;
  var SECTIONS = DATA.sections;
  var N = SECTIONS.length;
  var main = document.getElementById("main");
  var tocEl = document.getElementById("toc");
  var qInput = document.getElementById("q");
  var resultsEl = document.getElementById("results");
  var crumbEl = document.getElementById("crumb");
  var progressBar = document.getElementById("progressBar");

  var BATCH = 6;               // sections rendered per batch
  var renderedTo = -1;         // last rendered section index
  var baseIndex = 0;           // first rendered section index
  var sentinel = null;
  var ended = false;           // finale+about appended
  var currentSec = -1;

  /* ---------- helpers ---------- */
  function faNum(n) { return Number(n).toLocaleString("fa-IR"); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  var normMap = { "\u064a": "\u06cc", "\u0643": "\u06a9", "\u0623": "\u0627", "\u0625": "\u0627", "\u0622": "\u0627", "\u0629": "\u0647", "\u0649": "\u06cc", "\u200c": "", "\u0640": "" };
  function normalize(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i], m = normMap[c];
      out += (m !== undefined ? m : c);
    }
    return out.replace(/[\s\u064b-\u065f]+/g, " ").trim();
  }

  /* ---------- storage ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- bookmarks ---------- */
  var bookmarks = store.get("sh-bm", []);
  function isMarked(s, b) {
    return bookmarks.some(function (m) { return m.s === s && m.b === b; });
  }
  function toggleMark(s, b) {
    var i = bookmarks.findIndex(function (m) { return m.s === s && m.b === b; });
    if (i >= 0) bookmarks.splice(i, 1); else bookmarks.push({ s: s, b: b });
    store.set("sh-bm", bookmarks);
    renderBmList();
  }
  function renderBmList() {
    var list = document.getElementById("bmList");
    if (!list) return;
    list.innerHTML = "";
    if (!bookmarks.length) {
      list.appendChild(el("div", "bm-empty", "هنوز بیتی نشان نشده است. با نشان کردم ابیات را از میان حرف‌های هر بیت انتخاب کنید."));
      return;
    }
    bookmarks.forEach(function (m) {
      var sec = SECTIONS[m.s]; if (!sec) return;
      var d = el("div", "bm-item", sec.t + " — " + sec.b[m.b][0].slice(0, 34) + "…");
      d.addEventListener("click", function () { jumpTo(m.s, m.b); });
      list.appendChild(d);
    });
  }

  /* ---------- rendering ---------- */
  function starSVG(cls) {
    return '<svg class="' + (cls || "star") + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1.6">' +
      '<rect x="21" y="21" width="58" height="58" transform="rotate(45 50 50)"/>' +
      '<rect x="21" y="21" width="58" height="58"/>' +
      '<circle cx="50" cy="50" r="13.5"/>' +
      '<circle cx="50" cy="50" r="28" stroke-dasharray="2.5 4"/>' +
      '</g>' +
      '<g fill="currentColor">' +
      '<circle cx="50" cy="7" r="2.6"/><circle cx="50" cy="93" r="2.6"/><circle cx="7" cy="50" r="2.6"/><circle cx="93" cy="50" r="2.6"/>' +
      '<circle cx="19.5" cy="19.5" r="2.2"/><circle cx="80.5" cy="19.5" r="2.2"/><circle cx="19.5" cy="80.5" r="2.2"/><circle cx="80.5" cy="80.5" r="2.2"/>' +
      '</g></svg>';
  }
  function medalSVG() {
    return '<svg class="cover-medal" viewBox="0 0 200 200" aria-hidden="true">' +
      '<g fill="none" stroke="var(--gold)" stroke-width="1.5">' +
      '<circle cx="100" cy="100" r="92" stroke-dasharray="3 5"/>' +
      '<circle cx="100" cy="100" r="84"/>' +
      '<g><path d="M100 22 L158 64 L136 136 L64 136 L42 64 Z"/>' +
      '<path d="M100 22 L158 64 L136 136 L64 136 L42 64 Z" transform="rotate(36 100 100)"/>' +
      '<path d="M100 22 L158 64 L136 136 L64 136 L42 64 Z" transform="rotate(72 100 100)"/>' +
      '<path d="M100 22 L158 64 L136 136 L64 136 L42 64 Z" transform="rotate(-36 100 100)"/>' +
      '<path d="M100 22 L158 64 L136 136 L64 136 L42 64 Z" transform="rotate(-72 100 100)"/>' +
      '<circle cx="100" cy="100" r="40"/></g>' +
      '<g stroke="var(--lapis)"><circle cx="100" cy="100" r="56" stroke-dasharray="2 4"/>' +
      '<path d="M100 40 L118 82 L162 82 L126 108 L140 152 L100 126 L60 152 L74 108 L38 82 L82 82 Z" stroke-width="1.2"/></g>' +
      '</g>' +
      '<g fill="var(--gold)">' +
      '<circle cx="100" cy="8" r="3"/><circle cx="100" cy="192" r="3"/><circle cx="8" cy="100" r="3"/><circle cx="192" cy="100" r="3"/>' +
      '</g>' +
      '<g fill="var(--lapis)">' +
      '<circle cx="100" cy="100" r="7"/>' +
      '<circle cx="100" cy="52" r="2.4"/><circle cx="100" cy="148" r="2.4"/><circle cx="52" cy="100" r="2.4"/><circle cx="148" cy="100" r="2.4"/>' +
      '</g></svg>';
  }

  function pageChip(bookPage) {
    return "صفحهٔ " + faNum(bookPage) + " نسخهٔ چاپی";
  }

  function renderSection(si) {
    var s = SECTIONS[si];
    var sec = el("section", "sec l" + s.l);
    sec.id = "s-" + si;
    sec.dataset.si = si;

    if (s.l === 1) {
      var chap = el("div", "chap");
      chap.innerHTML = starSVG() +
        '<h2>' + esc(s.t) + "</h2>" +
        '<div class="orn">❖ ❖ ❖</div>' +
        '<div class="chap-meta">داستان • ' + pageChip(s.p) + "</div>";
      sec.appendChild(chap);
      return sec;
    }

    var head = el("header", "sec-h");
    head.appendChild(el("h3", null, s.t));
    head.appendChild(el("span", "sec-pg", pageChip(s.p)));
    sec.appendChild(head);

    var wrap = el("div", "bayts");
    var pm = s.pm || [];
    var pmIdx = 0;
    for (var bi = 0; bi < s.b.length; bi++) {
      // page marker before this bayt if printed page changes
      while (pmIdx < pm.length && pm[pmIdx][0] === bi) {
        var mk = el("div", "pmark", pageChip(pm[pmIdx][1]));
        wrap.appendChild(mk);
        pmIdx++;
      }
      var bayt = s.b[bi];
      var row = el("div", "bayt");
      row.id = "b-" + si + "-" + bi;
      var num = el("span", "bnum", faNum(bi + 1));
      var h1 = el("span", "h1", bayt[0]);
      var h2 = el("span", "h2", bayt[1]);
      var bmB = el("button", "bm" + (isMarked(si, bi) ? " marked" : ""), "★");
      bmB.title = "نشان کردن این بیت";
      bmB.setAttribute("aria-label", "نشان کردن این بیت");
      (function (si2, bi2, btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          toggleMark(si2, bi2);
          btn.classList.toggle("marked");
        });
      })(si, bi, bmB);
      row.appendChild(num); row.appendChild(h1); row.appendChild(h2); row.appendChild(bmB);
      wrap.appendChild(row);
    }
    sec.appendChild(wrap);
    return sec;
  }

  function renderBatch() {
    var frag = document.createDocumentFragment();
    var end = Math.min(N, renderedTo + 1 + BATCH);
    for (var i = renderedTo + 1; i < end; i++) frag.appendChild(renderSection(i));
    renderedTo = end - 1;
    if (sentinel && sentinel.parentNode) main.insertBefore(frag, sentinel);
    else main.appendChild(frag);
    if (renderedTo >= N - 1) appendEnd();
  }

  function appendEnd() {
    if (ended) return;
    ended = true;
    if (sentinel) sentinel.remove();
    var fin = el("div", "finale");
    fin.innerHTML = '<div class="orn">✦ ❖ ✦</div><p>فرجام شاهنامه — به نام جهانداور کردگار<br>«هر آنکس که دارد هش و رای و دین، پس از مرگ بر من کند آفرین»</p>';
    main.appendChild(fin);
    main.appendChild(buildAbout());
  }

  function buildAbout() {
    var a = el("div", "about");
    a.id = "about";
    a.innerHTML =
      "<h2>دربارهٔ این نسخه</h2>" +
      '<div class="note">' +
      "<p><b>منبع اصلی این متن، نسخهٔ پی‌دی‌اف «شاهنامهٔ فردوسی»</b> است (۱٬۹۷۳ صفحه، مجموعهٔ takbook).</p>" +
      "<p>در این نسخهٔ دیجیتال، متن از هندسهٔ صفحات پی‌دی‌اف بیت‌به‌بیت بازخوانی شده است: هر بیت از ستون راست (مصراع اول) و ستون چپ (مصراع دوم) بازسازی شده، ساختار ۵۳ داستان و ۶۸۰ بخش از سرفصل‌های خود کتاب استخراج شده و شمارهٔ صفحات نسخهٔ چاپی در سراسر متن حفظ شده است.</p>" +
      "<p>در مواردی معدود (حدود ۱۱۵ مصراع)، نویسه‌هایی در چاپ اصلی به‌درستی نمایش داده نشده بود (مانند «آ» در «به‌آوردگه» یا واژه‌هایی مانند «اژدها» و «خورشید») که با کمک یک متن مرجع، مطابق همان ویرایش بازسازی شده‌اند. سایر تفاوت‌های احتمالی با متن‌های دیگر، از جمله املای خاص این چاپ (مانند «کیومرس» به‌جای «کیومرث») عمداً و به‌وفاداری به منبع اصلی، همان‌گونه که در چاپ آمده نگه داشته شده است.</p>" +
      '<p class="src">گردآوری نسخهٔ پی‌دی‌اف: پژمان پورحسین، شهریور ۱۳۹۱</p>' +
      "</div>" +
      '<div class="cols">' +
      '<div class="kv"><b>' + faNum(DATA.meta.bayts) + "</b><span>بیت</span></div>" +
      '<div class="kv"><b>' + faNum(DATA.meta.hemistichs) + "</b><span>مصراع</span></div>" +
      '<div class="kv"><b>' + faNum(DATA.meta.sections) + "</b><span>بخش و گفتار</span></div>" +
      '<div class="kv"><b>' + faNum(DATA.meta.chapters) + "</b><span>داستان اصلی</span></div>" +
      "</div>";
    return a;
  }

  /* ---------- sentinel / infinite scroll ---------- */
  function setupSentinel() {
    if (sentinel) sentinel.remove();
    sentinel = el("div");
    sentinel.id = "sentinel";
    sentinel.style.height = "10px";
    main.appendChild(sentinel);
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && renderedTo < N - 1) renderBatch();
    }, { rootMargin: "1400px 0px" });
    io.observe(sentinel);
  }

  function resetMain(fromIdx) {
    main.innerHTML = "";
    renderedTo = fromIdx - 1;
    baseIndex = fromIdx;
    ended = false;
    setupSentinel();
    renderBatch();
  }

  /* ---------- TOC ---------- */
  function buildTOC() {
    tocEl.innerHTML = "";
    var h = el("h4", null, "فهرست کتاب");
    var bmBtn = el("button", null, "نشان‌شده‌ها");
    h.appendChild(bmBtn);
    tocEl.appendChild(h);
    var panel = el("div", "bm-list");
    panel.id = "bmList";
    panel.style.display = "none";
    tocEl.appendChild(panel);
    renderBmList();
    bmBtn.addEventListener("click", function () {
      panel.style.display = panel.style.display === "none" ? "block" : "none";
    });

    var group = null, kids = null, kidsUl = null;
    for (var i = 0; i < N; i++) {
      var s = SECTIONS[i];
      if (s.l === 1) {
        group = el("div", "toc-group");
        var ch = el("button", "toc-ch");
        ch.appendChild(el("span", null, s.t));
        ch.appendChild(el("span", "tp", faNum(s.p)));
        (function (idx, g) {
          ch.addEventListener("click", function (ev) {
            if (ev.target.closest(".tp")) { g.classList.toggle("open"); return; }
            jumpTo(idx);
          });
        })(i, group);
        group.appendChild(ch);
        kidsUl = el("div", "toc-kids");
        group.appendChild(kidsUl);
        tocEl.appendChild(group);
      } else if (kidsUl) {
        var kid = el("button", "toc-kid");
        kid.dataset.si = i;
        kid.appendChild(el("span", null, s.t));
        kid.appendChild(el("span", "tp", faNum(s.p)));
        (function (idx) {
          kid.addEventListener("click", function () { jumpTo(idx); });
        })(i);
        kidsUl.appendChild(kid);
      }
    }
  }

  function tocGroupOf(si) {
    var kids = tocEl.querySelectorAll(".toc-kid");
    for (var k = 0; k < kids.length; k++) {
      if (kids[k].children.length && kids[k].dataset.si == si) return kids[k];
    }
    return null;
  }

  function setActiveTOC(si) {
    var kids = tocEl.querySelectorAll(".toc-kid");
    for (var k = 0; k < kids.length; k++) kids[k].classList.remove("active");
    var chs = tocEl.querySelectorAll(".toc-ch");
    for (var c = 0; c < chs.length; c++) chs[c].classList.remove("cur");
    // find kid with data index
    var target = null;
    for (var k2 = 0; k2 < kids.length; k2++) {
      if (kids[k2].dataset.si === String(si)) { target = kids[k2]; break; }
    }
    if (target) {
      target.classList.add("active");
      var g = target.closest(".toc-group");
      if (g) {
        g.classList.add("open");
        var chb = g.querySelector(".toc-ch");
        if (chb) chb.classList.add("cur");
      }
      var r = target.getBoundingClientRect();
      var tr = tocEl.getBoundingClientRect();
      if (r.top < tr.top + 40 || r.bottom > tr.bottom - 40) {
        tocEl.scrollTop += (r.top + r.bottom) / 2 - (tr.top + tr.bottom) / 2;
      }
    }
  }

  /* ---------- navigation ---------- */
  function jumpTo(si, bi, instant) {
    if (si < 0) si = 0;
    if (si > N - 1) si = N - 1;
    if (si < baseIndex || si > renderedTo) {
      resetMain(Math.max(0, si - 2));
    }
    var targetId = bi != null ? "b-" + si + "-" + bi : "s-" + si;
    var target = document.getElementById(targetId) || document.getElementById("s-" + si);
    if (!target) return;
    if (instant) window.scrollTo(0, target.getBoundingClientRect().top + window.pageYOffset - 85);
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - 85, behavior: "smooth" });
    if (bi != null) {
      target.classList.add("flash");
      setTimeout(function () { target.classList.remove("flash"); }, 2400);
    }
    currentSec = si;
    setActiveTOC(si);
    updateCrumb(si);
  }

  function currentSectionIdx() {
    var y = window.pageYOffset + 90;
    var secs = main.querySelectorAll(".sec");
    var cur = 0;
    for (var i = 0; i < secs.length; i++) {
      if (secs[i].offsetTop <= y) cur = parseInt(secs[i].dataset.si, 10); else break;
    }
    return cur;
  }

  function updateCrumb(si) {
    var s = SECTIONS[si]; if (!s) return;
    crumbEl.textContent = s.t;
  }

  function nearestSection(dir) {
    var cur = currentSectionIdx();
    var next = cur + dir;
    if (next < 0) next = 0;
    if (next > N - 1) { jumpToEndAbout(); return; }
    jumpTo(next);
  }
  function jumpToEndAbout() {
    resetMain(Math.max(0, N - 3));
    setTimeout(function () {
      var a = document.getElementById("about");
      if (a) window.scrollTo({ top: a.getBoundingClientRect().top + window.pageYOffset - 85, behavior: "smooth" });
    }, 60);
  }

  /* ---------- search ---------- */
  var searchTimer = null;
  function highlight(orig, query) {
    // build normalized string with index map
    var norm = "", map = [];
    for (var i = 0; i < orig.length; i++) {
      var c = normMap[orig[i]];
      if (c === undefined) c = orig[i];
      if (c === "\u200c" || c === "\u0640") { map[i] = -1; continue; }
      if (/[\u064b-\u065f]/.test(c)) { map[i] = -1; continue; }
      norm += c; map[i] = norm.length - 1;
    }
    var qn = normalize(query);
    if (!qn) return esc(orig);
    var out = esc(orig), ranges = [];
    var idx = norm.indexOf(qn);
    while (idx >= 0 && ranges.length < 8) {
      // map normalized idx back
      var sOrig = -1, eOrig = -1;
      for (var k = 0; k < map.length; k++) {
        if (map[k] === idx) { sOrig = k; break; }
      }
      for (var k2 = map.length - 1; k2 >= 0; k2--) {
        if (map[k2] === idx + qn.length - 1) { eOrig = k2 + 1; break; }
      }
      if (sOrig >= 0 && eOrig > sOrig) ranges.push([sOrig, eOrig]);
      idx = norm.indexOf(qn, idx + 1);
    }
    if (!ranges.length) return esc(orig);
    var res = "", pos = 0;
    for (var r = 0; r < ranges.length; r++) {
      res += esc(orig.slice(pos, ranges[r][0]));
      res += "<mark>" + esc(orig.slice(ranges[r][0], ranges[r][1])) + "</mark>";
      pos = ranges[r][1];
    }
    res += esc(orig.slice(pos));
    return res;
  }

  function doSearch(q) {
    var qn = normalize(q);
    resultsEl.innerHTML = "";
    if (qn.length < 2) { resultsEl.classList.remove("open"); return; }
    if (!window.SH_FULL) {
      resultsEl.appendChild(el("div", "res-head", "متن کامل در حال بارگذاری است؛ نتایج تا چند لحظهٔ دیگر می‌آید."));
      resultsEl.classList.add("open");
      return;
    }
    var matches = [];
    var LIMIT = 150;
    outer:
    for (var si = 0; si < N; si++) {
      var s = SECTIONS[si];
      for (var bi = 0; bi < s.b.length; bi++) {
        var b = s.b[bi];
        if (normalize(b[0] + " " + b[1]).indexOf(qn) >= 0) {
          matches.push({ s: si, b: bi });
          if (matches.length >= 600) break outer;
        }
      }
    }
    var head = el("div", "res-head");
    var count = el("span", null, faNum(matches.length) + " نتیجه" + (matches.length >= 600 ? "+" : ""));
    var close = el("button", "res-close", "✕");
    close.addEventListener("click", function () { resultsEl.classList.remove("open"); });
    head.appendChild(count); head.appendChild(close);
    resultsEl.appendChild(head);
    var shown = matches.slice(0, LIMIT);
    for (var i = 0; i < shown.length; i++) {
      var m = shown[i];
      var sec = SECTIONS[m.s];
      var bayt = sec.b[m.b];
      var item = el("div", "res-item");
      var rt = el("div", "rt", sec.t + " • بیت " + faNum(m.b + 1));
      var rx = el("div", "rx");
      rx.innerHTML = highlight(bayt[0] + "   " + bayt[1], qn);
      item.appendChild(rt); item.appendChild(rx);
      (function (mm) {
        item.addEventListener("click", function () {
          resultsEl.classList.remove("open");
          jumpTo(mm.s, mm.b);
        });
      })(m);
      resultsEl.appendChild(item);
    }
    if (matches.length > LIMIT) {
      resultsEl.appendChild(el("div", "res-head", "… برای دیدن نتایج دقیق‌تر، عبارت بلندتری بنویسید"));
    }
    resultsEl.classList.add("open");
  }

  qInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { doSearch(qInput.value); }, 220);
  });
  qInput.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      var first = resultsEl.querySelector(".res-item");
      if (first) first.click();
    } else if (ev.key === "Escape") {
      resultsEl.classList.remove("open");
      qInput.blur();
    }
  });
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest(".searchwrap")) resultsEl.classList.remove("open");
  });

  /* ---------- scroll: progress, position, active ---------- */
  var topbarEl = document.querySelector(".topbar");
  var coverEl = document.getElementById("cover");
  var scrollTimer = null;
  window.addEventListener("scroll", function () {
    if (progressBar) {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      progressBar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    }
    var coverH = coverEl ? coverEl.offsetHeight - 60 : 0;
    if (topbarEl) topbarEl.classList.toggle("show", window.pageYOffset > coverH);
    var toTop = document.getElementById("toTopBtn");
    if (toTop) toTopBtn.style.display = window.pageYOffset > 900 ? "block" : "none";
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(onScrollIdle, 350);
  }, { passive: true });

  function onScrollIdle() {
    var si = currentSectionIdx();
    if (si !== currentSec) {
      currentSec = si;
      setActiveTOC(si);
      updateCrumb(si);
    }
    // save reading position: find first visible bayt
    var secs = main.querySelectorAll(".sec");
    var y = window.pageYOffset + 100;
    var secEl = null;
    for (var i = 0; i < secs.length; i++) {
      if (secs[i].offsetTop <= y && secs[i].offsetTop + secs[i].offsetHeight > y) { secEl = secs[i]; break; }
      if (secs[i].offsetTop > y) break;
    }
    if (secEl) {
      var sIdx = parseInt(secEl.dataset.si, 10);
      var bIdx = 0;
      var rows = secEl.querySelectorAll(".bayt");
      for (var r = 0; r < rows.length; r++) {
        if (rows[r].offsetTop + secEl.offsetTop > y - 40) { bIdx = r; break; }
        bIdx = r;
      }
      store.set("sh-pos", { s: sIdx, b: bIdx, t: SECTIONS[sIdx].t });
    }
  }

  /* ---------- controls ---------- */
  var nightBtn = document.getElementById("nightBtn");
  var fontBtn = document.getElementById("fontBtn");
  function applyNight(on) {
    document.documentElement.classList.toggle("night", on);
    nightBtn.classList.toggle("on", on);
    nightBtn.textContent = on ? "☀" : "☾";
    store.set("sh-night", on);
  }
  nightBtn.addEventListener("click", function () {
    applyNight(!document.documentElement.classList.contains("night"));
  });

  var FS = ["1", "2", "3", "4"];
  function applyFs(lvl) {
    document.documentElement.dataset.fs = FS[lvl];
    fontBtn.classList.toggle("on", lvl > 1);
    fontBtn.textContent = ["ا-", "ا", "ا+", "ا++"][lvl];
    store.set("sh-fs", lvl);
  }
  fontBtn.addEventListener("click", function () {
    var cur = parseInt(store.get("sh-fs", 1), 10) || 0;
    applyFs((cur + 1) % 4);
  });

  var menuBtn = document.getElementById("menuBtn");
  if (menuBtn) menuBtn.addEventListener("click", function () { tocEl.classList.toggle("open"); });
  document.addEventListener("click", function (ev) {
    if (window.innerWidth <= 980 && tocEl.classList.contains("open") &&
        !ev.target.closest("#toc") && !ev.target.closest("#menuBtn")) {
      tocEl.classList.remove("open");
    }
  });

  document.getElementById("prevBtn").addEventListener("click", function () { nearestSection(-1); });
  document.getElementById("nextBtn").addEventListener("click", function () { nearestSection(1); });
  var toTopBtn = document.getElementById("toTopBtn");
  toTopBtn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  toTopBtn.style.display = "none";

  document.addEventListener("keydown", function (ev) {
    if (ev.target.tagName === "INPUT") return;
    if (ev.key === "/") { ev.preventDefault(); qInput.focus(); qInput.select(); }
    else if (ev.key === "ArrowLeft") nearestSection(1);
    else if (ev.key === "ArrowRight") nearestSection(-1);
  });

  /* ---------- cover actions ---------- */
  document.getElementById("startBtn").addEventListener("click", function () { jumpTo(0, null); });
  var aboutBtn = document.getElementById("aboutBtn");
  if (aboutBtn) aboutBtn.addEventListener("click", jumpToEndAbout);
  var contWrap = document.getElementById("continueWrap");
  var pos = store.get("sh-pos", null);
  if (pos && pos.s > 0) {
    contWrap.style.display = "block";
    var lbl = document.getElementById("continueLabel");
    lbl.textContent = "ادامهٔ خواندن: " + (pos.t || "") + " (بیت " + faNum((pos.b || 0) + 1) + ")";
    document.getElementById("continueBtn").addEventListener("click", function () {
      jumpTo(pos.s, pos.b);
    });
  }

  /* ---------- full text arrived: fill placeholders in place ---------- */
  window.shFilled = function () {
    main.querySelectorAll(".bayt").forEach(function (row) {
      var p = row.id.split("-"), bayt = SECTIONS[+p[1]].b[+p[2]];
      row.querySelector(".h1").textContent = bayt[0];
      row.querySelector(".h2").textContent = bayt[1];
    });
    renderBmList();
    if (qInput.value) doSearch(qInput.value);
  };
  window.shHash = function () {
    var h = location.hash.match(/^#s=(\d+)$/);
    if (!h) return;
    var si = Math.min(+h[1], N - 1), tries = 0;
    jumpTo(si, null, true);
    // layout above the target settles late, so re-align a few times
    var timer = setInterval(function () {
      var t = document.getElementById("s-" + si);
      if (t) t.scrollIntoView({ block: "start", behavior: "instant" });
      if (++tries >= 8) clearInterval(timer);
    }, 250);
  };

  /* ---------- boot ---------- */
  applyNight(!!store.get("sh-night", false));
  applyFs(parseInt(store.get("sh-fs", 1), 10) || 1);
  buildTOC();
  resetMain(0);
  currentSec = 0;
  setActiveTOC(0);
  updateCrumb(0);

  // expose medal svg into cover
  var med = document.getElementById("medal");
  if (med) med.innerHTML = medalSVG();
})();

