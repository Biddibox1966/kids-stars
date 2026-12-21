/* Kids Stars — gold stars for Rachel, Charlie and Harvey. 10 gold stars = 1 big red star. */
(function () {
  "use strict";

  const KEY = "kidsstars:v1:state";
  const GOAL = 10;
  const KIDS = [
    { id: "rachel", name: "Rachel" },
    { id: "charlie", name: "Charlie" },
    { id: "harvey", name: "Harvey" }
  ];

  const kidsEl = document.getElementById("kids");
  const announce = document.getElementById("announce");
  const celebrateEl = document.getElementById("celebrate");
  const confirmEl = document.getElementById("confirm");
  const confirmText = document.getElementById("confirmText");
  const confirmOk = document.getElementById("confirmOk");
  const confirmCancel = document.getElementById("confirmCancel");

  // ---------- state ----------
  function blankKid() { return { gold: 0, red: 0, done: false, history: [] }; }

  function cleanKid(k) {
    const out = blankKid();
    if (!k || typeof k !== "object") return out;
    out.gold = Math.max(0, Math.min(GOAL, Math.floor(Number(k.gold) || 0)));
    out.red = Math.max(0, Math.floor(Number(k.red) || 0));
    out.done = k.done === true && out.gold === GOAL;
    if (Array.isArray(k.history)) {
      out.history = k.history.filter((h) => h && typeof h === "object").slice(-50).map((h) => ({
        t: h.t === "next" ? "next" : "star",
        gold: Math.max(0, Math.min(GOAL, Math.floor(Number(h.gold) || 0))),
        red: Math.max(0, Math.floor(Number(h.red) || 0)),
        done: h.done === true
      }));
    }
    return out;
  }

  function load() {
    const s = { kids: {} };
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { raw = null; }
    for (const k of KIDS) s.kids[k.id] = cleanKid(raw && raw.kids ? raw.kids[k.id] : null);
    return s;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  }

  let state = load();

  function snapshot(k) { return { t: "star", gold: k.gold, red: k.red, done: k.done }; }

  // ---------- actions ----------
  function addStar(id) {
    const k = state.kids[id];
    if (!k || k.done || k.gold >= GOAL) return;
    k.history.push(snapshot(k));
    k.gold += 1;
    let won = false;
    if (k.gold === GOAL) {
      k.done = true;
      k.red += 1;
      won = true;
    }
    save();
    render(id, { popped: k.gold, won });
    if (won) celebrate(id);
    say(nameOf(id) + ": " + k.gold + " of 10 gold stars" + (won ? ". 10 gold stars! Big red star earned!" : ""));
  }

  function startNext(id) {
    const k = state.kids[id];
    if (!k || !k.done) return;
    k.history.push({ t: "next", gold: k.gold, red: k.red, done: k.done });
    k.gold = 0;
    k.done = false;
    save();
    render(id);
    say(nameOf(id) + ": new round started, 0 of 10 gold stars");
  }

  function undo(id) {
    const k = state.kids[id];
    if (!k || !k.history.length) return;
    const prev = k.history.pop();
    k.gold = prev.gold;
    k.red = prev.red;
    k.done = prev.done && prev.gold === GOAL;
    save();
    render(id);
    say(nameOf(id) + ": undone, " + k.gold + " of 10 gold stars");
  }

  function resetKid(id) {
    state.kids[id] = blankKid();
    save();
    render(id);
    say(nameOf(id) + ": stars reset");
  }

  function nameOf(id) { return (KIDS.find((k) => k.id === id) || {}).name || id; }
  function say(msg) { announce.textContent = msg; }

  // ---------- rendering ----------
  function starSvg(cls) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" class="' + (cls || "") + '">' +
      '<path class="outline" d="M50 4 61.8 36.2 96 37.2 68.8 58 78.8 91 50 71.4 21.2 91 31.2 58 4 37.2 38.2 36.2Z"/>' +
      '<use class="fill" href="#goldStar"/></svg>';
  }

  function buildCard(kid) {
    const sec = document.createElement("section");
    sec.className = "kid";
    sec.dataset.kid = kid.id;
    sec.setAttribute("aria-labelledby", "name-" + kid.id);
    let slots = "";
    for (let i = 1; i <= GOAL; i++) {
      slots += '<button type="button" class="slot empty" data-slot="' + i + '" tabindex="-1" aria-label="Star ' + i + '">' +
        starSvg() + '<span class="num" aria-hidden="true">' + i + "</span></button>";
    }
    sec.innerHTML =
      '<div class="kid-head">' +
        '<h2 class="kid-name" id="name-' + kid.id + '">' + kid.name + "</h2>" +
        '<span class="red-badge none" data-role="badge"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#redStar"/></svg><span data-role="badgeText">0 red stars</span></span>' +
      "</div>" +
      '<div class="kid-body">' +
        '<div class="chart">' +
          '<div class="slots" role="img" data-role="slots" aria-label="">' + slots + "</div>" +
          '<span class="arrow" aria-hidden="true">›</span>' +
          '<div class="big-red off" data-role="bigRed"><svg class="fill-red" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M50 4 61.8 36.2 96 37.2 68.8 58 78.8 91 50 71.4 21.2 91 31.2 58 4 37.2 38.2 36.2Z" stroke-linejoin="round" stroke-width="6" fill="#E0312B" stroke="#A81E19"/></svg><span class="lbl">Big red<br>star</span></div>' +
        "</div>" +
        '<p class="progress" data-role="progress">0 of 10 gold stars</p>' +
        '<p class="won" data-role="won" hidden>10 gold stars! Big red star earned!</p>' +
        '<button type="button" class="add-btn" data-role="add"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#goldStar"/></svg><span>+ Gold star</span></button>' +
        '<button type="button" class="next-btn" data-role="next" hidden>Start next 10 stars</button>' +
        '<div class="minor">' +
          '<button type="button" data-role="undo" disabled>Undo</button>' +
          '<button type="button" class="reset" data-role="reset">Reset</button>' +
        "</div>" +
      "</div>";
    sec.querySelector('[data-role="add"]').addEventListener("click", () => addStar(kid.id));
    sec.querySelector('[data-role="next"]').addEventListener("click", () => startNext(kid.id));
    sec.querySelector('[data-role="undo"]').addEventListener("click", () => undo(kid.id));
    sec.querySelector('[data-role="reset"]').addEventListener("click", () => askReset(kid.id));
    sec.querySelectorAll(".slot").forEach((b) => b.addEventListener("click", () => {
      // only the next empty star awards a gold star
      if (b.classList.contains("next")) addStar(kid.id);
    }));
    return sec;
  }

  function render(onlyId, fx) {
    for (const kid of KIDS) {
      if (onlyId && kid.id !== onlyId) continue;
      const sec = kidsEl.querySelector('[data-kid="' + kid.id + '"]');
      const k = state.kids[kid.id];
      const q = (r) => sec.querySelector('[data-role="' + r + '"]');

      sec.querySelectorAll(".slot").forEach((b) => {
        const n = Number(b.dataset.slot);
        const filled = n <= k.gold;
        b.classList.toggle("filled", filled);
        b.classList.toggle("empty", !filled);
        const isNext = !k.done && n === k.gold + 1;
        b.classList.toggle("next", isNext);
        b.tabIndex = isNext ? 0 : -1;
        b.setAttribute("aria-label", "Star " + n + (filled ? ", earned" : isNext ? ", tap to give a gold star" : ""));
        if (fx && fx.popped === n && filled) {
          b.classList.remove("pop");
          void b.offsetWidth;
          b.classList.add("pop");
        }
      });
      q("slots").setAttribute("aria-label", kid.name + " has " + k.gold + " of 10 gold stars");

      const big = q("bigRed");
      big.classList.toggle("lit", k.done);
      big.classList.toggle("off", !k.done);
      if (fx && fx.won) {
        big.classList.remove("just-lit");
        void big.offsetWidth;
        big.classList.add("just-lit");
      } else if (!k.done) {
        big.classList.remove("just-lit");
      }

      const badge = q("badge");
      badge.classList.toggle("none", k.red === 0);
      q("badgeText").textContent = k.red + (k.red === 1 ? " red star" : " red stars");

      q("progress").textContent = k.gold + " of 10 gold stars";
      q("progress").hidden = k.done;
      q("won").hidden = !k.done;
      q("add").hidden = k.done;
      q("next").hidden = !k.done;
      q("undo").disabled = k.history.length === 0;
    }
  }

  // ---------- celebration ----------
  function celebrate(id) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    celebrateEl.innerHTML = "";
    celebrateEl.hidden = false;
    const colours = ["#FFC72C", "#E0312B", "#2E8B57", "#1F6FB2", "#F2C230"];
    for (let i = 0; i < 36; i++) {
      const b = document.createElement("span");
      b.className = "bit";
      const size = 8 + Math.random() * 10;
      b.style.left = Math.random() * 100 + "vw";
      b.style.width = size + "px";
      b.style.height = size + "px";
      b.style.background = colours[i % colours.length];
      b.style.borderRadius = i % 3 === 0 ? "50%" : "2px";
      b.style.animationDuration = 1.6 + Math.random() * 1.4 + "s";
      b.style.animationDelay = Math.random() * 0.4 + "s";
      celebrateEl.appendChild(b);
    }
    clearTimeout(celebrateEl._t);
    celebrateEl._t = setTimeout(() => { celebrateEl.hidden = true; celebrateEl.innerHTML = ""; }, 3600);
  }

  // ---------- reset confirmation ----------
  let pendingReset = null;
  let lastFocus = null;
  function askReset(id) {
    pendingReset = id;
    lastFocus = document.activeElement;
    const k = state.kids[id];
    confirmText.textContent = "This will clear all of " + nameOf(id) + "'s stars (" + k.gold + " gold, " + k.red + (k.red === 1 ? " red star" : " red stars") + "). Are you sure?";
    document.getElementById("confirmTitle").textContent = "Reset " + nameOf(id) + "'s stars?";
    confirmEl.hidden = false;
    confirmCancel.focus();
  }
  function closeConfirm() {
    confirmEl.hidden = true;
    pendingReset = null;
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch { /* ignore */ }
  }
  confirmCancel.addEventListener("click", closeConfirm);
  confirmOk.addEventListener("click", () => {
    const id = pendingReset;
    closeConfirm();
    if (id) resetKid(id);
  });
  confirmEl.addEventListener("click", (e) => { if (e.target === confirmEl) closeConfirm(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !confirmEl.hidden) closeConfirm(); });

  // ---------- start ----------
  for (const kid of KIDS) kidsEl.appendChild(buildCard(kid));
  render();

  // keep in step if another tab/window changed the stars
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) { state = load(); render(); }
  });
  // if iOS restores the page from its back/forward cache, re-read saved stars
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { state = load(); render(); }
  });

  // ---------- service worker ----------
  if ("serviceWorker" in navigator) {
    // When an updated version takes over, reload once so the page and its code always match.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloaded) return;
      if (!confirmEl.hidden) return;
      try {
        if (sessionStorage.getItem("kidsstars:swreload") === "1") return;
        sessionStorage.setItem("kidsstars:swreload", "1");
      } catch { /* ignore */ }
      reloaded = true;
      location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        try { reg.update(); } catch { /* ignore */ }
      }).catch(() => {});
    });
    setTimeout(() => { try { sessionStorage.removeItem("kidsstars:swreload"); } catch { /* ignore */ } }, 15000);
  }

  // small hook for tests / debugging
  window.__kidsStars = { KEY, get state() { return JSON.parse(JSON.stringify(state)); } };
})();
