(function () {
  "use strict";

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Language (EN / ES) ---------- */
  var lang = "en";
  try { lang = localStorage.getItem("cj-lang") || "en"; } catch (e) {}
  var T = {
    en: { lift: "Lift the tissue", lower: "Lower the tissue", add: "+ Add to my plan", added: "✓ In my plan", empty: "No places chosen yet.",
      yesTitle: "Gracias, ", noTitle: "Gracias, ", yesMsg: "Your acceptance has been noted. We look forward to welcoming you at the hacienda.", noMsg: "Thank you for letting us know — you will be missed.",
      party: function (n) { return " Party of " + n + "."; }, errName: "Please enter your full name.", errEmail: "Please enter a valid email address." },
    es: { lift: "Levantar el papel de seda", lower: "Bajar el papel de seda", add: "+ Añadir a mi plan", added: "✓ En mi plan", empty: "Aún no ha elegido ningún lugar.",
      yesTitle: "Gracias, ", noTitle: "Gracias, ", yesMsg: "Hemos recibido su confirmación. Será un placer recibirle en la hacienda.", noMsg: "Gracias por avisarnos — le echaremos de menos.",
      party: function (n) { return " Asistentes: " + n + "."; }, errName: "Por favor, escriba su nombre completo.", errEmail: "Por favor, escriba un correo válido." }
  };
  var translatable = document.querySelectorAll("[data-es]");
  translatable.forEach(function (el) { el.setAttribute("data-en", el.innerHTML); });
  function applyLang(l) {
    lang = l;
    document.documentElement.lang = l;
    translatable.forEach(function (el) { el.innerHTML = el.getAttribute(l === "es" ? "data-es" : "data-en"); });
    document.querySelectorAll(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-lang") === l); });
    try { localStorage.setItem("cj-lang", l); } catch (e) {}
    updateTissueBtn();
    renderPlan();
  }
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { applyLang(b.getAttribute("data-lang")); });
  });

  /* ---------- Confetti: gold, emerald and white petals ---------- */
  var cCanvas = $("confetti"), cctx = cCanvas.getContext("2d");
  var pieces = [], cRunning = false;
  var COLORS = ["#b8913a", "#e7c97a", "#2e8a63", "#0f3d31", "#fbf7ef", "#1f4e9c"];
  function sizeConfetti() { cCanvas.width = innerWidth; cCanvas.height = innerHeight; }
  sizeConfetti();
  addEventListener("resize", sizeConfetti);
  function confetti(count, x, y) {
    if (reduceMotion) return;
    for (var i = 0; i < count; i++) {
      pieces.push({
        x: x !== undefined ? x : Math.random() * cCanvas.width, y: y !== undefined ? y : -20,
        vx: (Math.random() - 0.5) * (x !== undefined ? 10 : 2.5), vy: y !== undefined ? -Math.random() * 9 - 3 : Math.random() * 1.6 + 1.2,
        size: Math.random() * 6 + 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.15,
        color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!cRunning) { cRunning = true; requestAnimationFrame(drawConfetti); }
  }
  function drawConfetti() {
    cctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += 0.12; p.vx *= 0.99; p.x += p.vx + Math.sin(p.rot) * 0.7; p.y += p.vy; p.rot += p.vr;
      if (p.y > cCanvas.height + 30) { pieces.splice(i, 1); continue; }
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot); cctx.fillStyle = p.color;
      cctx.beginPath(); cctx.ellipse(0, 0, p.size * 0.4, p.size * 0.75, 0, 0, Math.PI * 2); cctx.fill();
      cctx.restore();
    }
    if (pieces.length) requestAnimationFrame(drawConfetti);
    else { cRunning = false; cctx.clearRect(0, 0, cCanvas.width, cCanvas.height); }
  }

  /* ---------- Gate intro ---------- */
  var intro = $("gateIntro"), opened = false;
  var behind = document.querySelectorAll(".site-header, main, .site-footer");
  function setInert(on) { behind.forEach(function (el) { el.inert = on; }); }
  function openGate() {
    if (opened) return;
    opened = true;
    intro.classList.add("is-open");
    document.body.classList.remove("is-locked");
    setInert(false);
    setTimeout(function () {
      intro.classList.add("is-gone");
      intro.dispatchEvent(new Event("intro:gone"));
      confetti(110);
    }, reduceMotion ? 0 : 1700);
  }
  $("openGate").addEventListener("click", openGate);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openGate(); });
  if (location.hash) {
    intro.classList.add("is-open", "is-gone");
    document.body.classList.remove("is-locked");
    opened = true;
  } else {
    setInert(true);
    $("openGate").focus();
    setTimeout(openGate, 7000);
  }
  function afterIntro(fn) {
    if (intro.classList.contains("is-gone")) fn();
    else intro.addEventListener("intro:gone", fn, { once: true });
  }

  /* ---------- Reveal ---------- */
  var reveals = document.querySelectorAll(".order__item, .place, .info__card, .views figure, .invite, .lunares");
  reveals.forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 0.12 + "s"; io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Countdown: runs down to zero once ---------- */
  var cd = { d: $("cdDays"), h: $("cdHours"), m: $("cdMins"), s: $("cdSecs") };
  function pad(n, len) { n = String(n); while (n.length < len) n = "0" + n; return n; }
  function show(total) {
    var s = Math.max(0, Math.round(total));
    cd.d.textContent = pad(Math.floor(s / 86400), 3);
    cd.h.textContent = pad(Math.floor((s % 86400) / 3600), 2);
    cd.m.textContent = pad(Math.floor((s % 3600) / 60), 2);
    cd.s.textContent = pad(s % 60, 2);
  }
  function finish() { show(0); $("cdDone").classList.add("is-shown"); }
  function runCountdown() {
    if (reduceMotion) { finish(); return; }
    var start = 8 * 86400 + 4 * 3600 + 27 * 60 + 51, dur = 2400, t0 = performance.now();
    (function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      show(start * Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(frame);
      else { finish(); var r = $("countdown").getBoundingClientRect(); confetti(70, r.left + r.width / 2, r.top); }
    })(t0);
  }
  show(0);
  afterIntro(function () {
    if (!("IntersectionObserver" in window)) { finish(); return; }
    var cdIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cdIO.disconnect(); runCountdown(); }
    }, { threshold: 0.6 });
    cdIO.observe($("countdown"));
  });

  /* ---------- Invitation tissue ---------- */
  var invite = $("invite"), tissueBtn = $("liftTissue");
  function updateTissueBtn() {
    var open = invite.classList.contains("is-open");
    tissueBtn.textContent = open ? T[lang].lower : T[lang].lift;
    tissueBtn.setAttribute("aria-expanded", open);
  }
  tissueBtn.addEventListener("click", function () {
    var open = invite.classList.toggle("is-open");
    updateTissueBtn();
    if (open) { var r = invite.getBoundingClientRect(); setTimeout(function () { confetti(60, r.left + r.width / 2, r.top + 30); }, reduceMotion ? 0 : 700); }
  });

  /* ---------- Tiara timeline: each chapter lights an emerald ---------- */
  var steps = document.querySelectorAll(".tl");
  var gems = document.querySelectorAll(".gem");
  function lightTo(n) {
    gems.forEach(function (g) { g.classList.toggle("is-lit", +g.getAttribute("data-step") <= n); });
    steps.forEach(function (s) { s.classList.toggle("is-active", +s.getAttribute("data-step") === n); });
  }
  if ("IntersectionObserver" in window && !reduceMotion) {
    var tlIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) lightTo(+e.target.getAttribute("data-step")); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(function (s) { tlIO.observe(s); });
  } else {
    lightTo(4);
    steps.forEach(function (s) { s.classList.add("is-active"); });
  }

  /* ---------- Lunares fabric ---------- */
  var fabric = $("lunares");
  fabric.addEventListener("pointermove", function (e) {
    var r = fabric.getBoundingClientRect();
    var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    fabric.style.setProperty("--dx", (px * 28).toFixed(1) + "px");
    fabric.style.setProperty("--dy", (py * 28).toFixed(1) + "px");
    fabric.style.setProperty("--dot", (4 + px * 6).toFixed(1) + "px");
  });
  fabric.addEventListener("pointerleave", function () {
    fabric.style.removeProperty("--dx"); fabric.style.removeProperty("--dy"); fabric.style.removeProperty("--dot");
  });

  /* ---------- Seville plan builder ---------- */
  var plan = [];
  var planList = $("planList");
  var addBtns = document.querySelectorAll(".place__add");
  function renderPlan() {
    addBtns.forEach(function (b) {
      var on = plan.indexOf(b.getAttribute("data-place")) > -1;
      b.setAttribute("aria-pressed", on);
      b.textContent = on ? T[lang].added : T[lang].add;
    });
    planList.innerHTML = "";
    if (!plan.length) {
      var li = document.createElement("li"); li.className = "plan-card__empty"; li.textContent = T[lang].empty; planList.appendChild(li); return;
    }
    plan.forEach(function (p) { var li = document.createElement("li"); li.innerHTML = p; planList.appendChild(li); });
  }
  addBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-place"), i = plan.indexOf(name);
      if (i > -1) plan.splice(i, 1); else plan.push(name);
      renderPlan();
    });
  });

  /* ---------- RSVP ---------- */
  var form = $("rsvpForm"), thanks = $("rsvpThanks");
  form.addEventListener("change", function (e) { if (e.target.name === "attend") $("guestsField").hidden = e.target.value !== "yes"; });
  function setError(input, errEl, msg) {
    errEl.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !msg;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("name"), email = $("email");
    var okName = setError(name, $("nameError"), name.value.trim() ? "" : T[lang].errName);
    var okEmail = setError(email, $("emailError"), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : T[lang].errEmail);
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }
    var data = new FormData(form), coming = data.get("attend") === "yes";
    $("thanksTitle").textContent = (coming ? T[lang].yesTitle : T[lang].noTitle) + name.value.trim().split(/\s+/)[0];
    $("thanksMsg").textContent = coming ? T[lang].yesMsg + T[lang].party(data.get("guests")) : T[lang].noMsg;
    form.hidden = true; thanks.hidden = false; thanks.focus();
    if (coming) confetti(130);
  });
  $("rsvpAgain").addEventListener("click", function () { thanks.hidden = true; form.hidden = false; $("name").focus(); });

  applyLang(lang);
})();
