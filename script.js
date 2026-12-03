(function () {
  "use strict";

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Cartoon cars ---------- */
  var tpl = $("carTemplate");
  function mountCar(host) {
    var svg = tpl.content.firstElementChild.cloneNode(true);
    host.appendChild(svg);
    return svg;
  }
  var introCar = mountCar($("introCar"));
  var heroCar = mountCar($("heroCar"));
  var barCar = mountCar($("journeyCar"));
  introCar.classList.add("is-idle");
  heroCar.classList.add("is-idle");
  var allCars = [introCar, heroCar, barCar];

  /* ---------- Sound effects (Web Audio, only on button press) ---------- */
  var actx = null;
  function audio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(type, freq, start, dur, vol, ctx, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.02);
    g.gain.setValueAtTime(vol, start + dur - 0.05);
    g.gain.linearRampToValueAtTime(0, start + dur);
    o.connect(g); g.connect(dest || ctx.destination);
    o.start(start); o.stop(start + dur + 0.02);
    return o;
  }
  function playHonk() {
    var ctx = audio(); if (!ctx) return;
    var t = ctx.currentTime;
    [0, 0.28].forEach(function (d) { tone("square", 392, t + d, 0.2, 0.06, ctx); tone("square", 494, t + d, 0.2, 0.05, ctx); });
  }
  function playEngine() {
    var ctx = audio(); if (!ctx) return;
    var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(40, t); o.frequency.linearRampToValueAtTime(95, t + 1.1);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.5);
  }
  function playMaracas() {
    var ctx = audio(); if (!ctx) return;
    var len = Math.floor(ctx.sampleRate * 0.06), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3500; hp.connect(ctx.destination);
    for (var k = 0; k < 8; k++) {
      var s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buf; g.gain.value = 0.35; s.connect(g); g.connect(hp);
      s.start(ctx.currentTime + k * 0.12);
    }
  }
  var pipesPlaying = null;
  function playPipes(btn) {
    var ctx = audio(); if (!ctx) return;
    if (pipesPlaying) { pipesPlaying.stop(); return; }
    var master = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 2400; master.gain.value = 0.05;
    master.connect(lp); lp.connect(ctx.destination);
    var t = ctx.currentTime, end = t + 6.6, nodes = [];
    // Drones on A, an octave and two below the chanter.
    nodes.push(tone("sawtooth", 110, t, 6.6, 0.5, ctx, master));
    nodes.push(tone("sawtooth", 220, t, 6.6, 0.35, ctx, master));
    // A short, original pipe-style tune in A mixolydian.
    var A = 440, scale = { G: 392, a: A, b: 493.9, c: 554.4, d: 587.3, e: 659.3, f: 740, g: 784, h: 880 };
    var tune = "a.e c e a.e c e d f h f e c b a".split(" ");
    var at = t + 0.4;
    tune.forEach(function (n) {
      var long = n.indexOf(".") > -1, key = n.replace(".", ""), dur = long ? 0.6 : 0.36;
      nodes.push(tone("sawtooth", scale[key], at, dur, 0.55, ctx, master));
      at += dur;
    });
    btn.setAttribute("aria-pressed", "true");
    btn.textContent = "⏹ Stop the pipes";
    var timer = setTimeout(done, (end - t) * 1000);
    function done() {
      clearTimeout(timer);
      pipesPlaying = null;
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "🎶 Play the pipes";
    }
    pipesPlaying = { stop: function () { nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); done(); } };
  }

  /* ---------- Confetti (with feathers) ---------- */
  var cCanvas = $("confetti"), cctx = cCanvas.getContext("2d");
  var pieces = [], cRunning = false;
  var COLORS = ["#d7263d", "#2b59c3", "#ffd166", "#ff6fa3", "#1e7b4f", "#fffdf6"];
  function sizeConfetti() { cCanvas.width = innerWidth; cCanvas.height = innerHeight; }
  sizeConfetti();
  addEventListener("resize", sizeConfetti);
  function confetti(count, x, y, feathers) {
    if (reduceMotion) return;
    for (var i = 0; i < count; i++) {
      pieces.push({
        x: x !== undefined ? x : Math.random() * cCanvas.width, y: y !== undefined ? y : -20,
        vx: (Math.random() - 0.5) * (x !== undefined ? 12 : 3), vy: y !== undefined ? -Math.random() * 10 - 3 : Math.random() * 2 + 1.5,
        size: Math.random() * 7 + 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2,
        color: feathers ? "#fffdf6" : COLORS[(Math.random() * COLORS.length) | 0], feather: !!feathers
      });
    }
    if (!cRunning) { cRunning = true; requestAnimationFrame(drawConfetti); }
  }
  function drawConfetti() {
    cctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += p.feather ? 0.05 : 0.18; p.vx *= 0.99; p.x += p.vx + Math.sin(p.rot) * (p.feather ? 1.6 : 0.4); p.y += p.vy; p.rot += p.vr;
      if (p.feather && p.vy > 1.6) p.vy = 1.6;
      if (p.y > cCanvas.height + 30) { pieces.splice(i, 1); continue; }
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      if (p.feather) {
        cctx.fillStyle = "#fffdf6"; cctx.strokeStyle = "#b9b1a0"; cctx.lineWidth = 1;
        cctx.beginPath(); cctx.ellipse(0, 0, p.size * 0.5, p.size * 1.4, 0, 0, Math.PI * 2); cctx.fill(); cctx.stroke();
        cctx.beginPath(); cctx.moveTo(0, -p.size * 1.4); cctx.lineTo(0, p.size * 1.6); cctx.stroke();
      } else {
        cctx.fillStyle = p.color; cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      cctx.restore();
    }
    if (pieces.length) requestAnimationFrame(drawConfetti);
    else { cRunning = false; cctx.clearRect(0, 0, cCanvas.width, cCanvas.height); }
  }

  /* ---------- Intro: start the engine ---------- */
  var intro = $("intro"), started = false;
  var behind = document.querySelectorAll(".site-header, main, .site-footer, .journey");
  function setInert(on) { behind.forEach(function (el) { el.inert = on; }); }
  function startEngine(withSound) {
    if (started) return;
    started = true;
    if (withSound) playEngine();
    introCar.classList.remove("is-idle");
    introCar.classList.add("is-driving");
    introCar.querySelectorAll(".wheel__spin").forEach(function (w) { w.style.transition = "transform 1.2s linear"; w.style.setProperty("--spin", "720deg"); });
    intro.classList.add("is-off");
    setTimeout(function () {
      intro.classList.add("is-up");
      document.body.classList.remove("is-locked");
      setInert(false);
    }, reduceMotion ? 0 : 900);
    setTimeout(function () {
      intro.classList.add("is-gone");
      intro.dispatchEvent(new Event("intro:gone"));
      $("journey").classList.add("is-on");
      confetti(120);
    }, reduceMotion ? 0 : 1700);
  }
  $("startEngine").addEventListener("click", function () { startEngine(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") startEngine(false); });
  if (location.hash) {
    intro.classList.add("is-gone");
    document.body.classList.remove("is-locked");
    started = true;
    $("journey").classList.add("is-on");
  } else {
    setInert(true);
    $("startEngine").focus();
    setTimeout(function () { startEngine(false); }, 8000);
  }
  function afterIntro(fn) {
    if (intro.classList.contains("is-gone")) fn();
    else intro.addEventListener("intro:gone", fn, { once: true });
  }

  /* ---------- Honk ---------- */
  function honk(car) {
    playHonk();
    car.classList.remove("is-honking"); void car.getBoundingClientRect(); car.classList.add("is-honking");
    setTimeout(function () { car.classList.remove("is-honking"); }, 600);
  }
  $("honk").addEventListener("click", function () {
    honk(heroCar);
    var r = $("heroCar").getBoundingClientRect();
    confetti(30, r.left + r.width / 2, r.top);
  });
  $("toot").addEventListener("click", function (e) {
    honk(barCar); honk(heroCar);
    var r = e.currentTarget.getBoundingClientRect();
    confetti(30, r.left + r.width / 2, r.top);
  });

  /* ---------- Journey bar: the car drives as you scroll ---------- */
  var journey = $("journey"), road = journey.querySelector(".journey__road"), carHost = $("journeyCar");
  var stops = journey.querySelectorAll(".journey__stop");
  var main = $("main"), lastY = scrollY, spin = 0, driveTimer;
  function updateJourney() {
    var start = main.offsetTop, end = main.offsetTop + main.offsetHeight - innerHeight;
    var p = Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, end - start)));
    var maxX = road.clientWidth - carHost.offsetWidth;
    carHost.style.setProperty("--x", (p * maxX).toFixed(1) + "px");
    var carCentre = (p * maxX + carHost.offsetWidth / 2) / road.clientWidth * 100;
    stops.forEach(function (s) { s.classList.toggle("is-reached", parseFloat(s.style.getPropertyValue("--at")) <= carCentre + 2); });
    var dy = scrollY - lastY; lastY = scrollY;
    if (dy !== 0) {
      spin += dy * 0.6;
      barCar.querySelectorAll(".wheel__spin").forEach(function (w) { w.style.setProperty("--spin", spin.toFixed(1) + "deg"); });
      barCar.classList.add("is-driving");
      barCar.style.transform = dy < 0 ? "scaleX(-1)" : "";
      clearTimeout(driveTimer);
      driveTimer = setTimeout(function () { barCar.classList.remove("is-driving"); }, 260);
    }
  }
  addEventListener("scroll", updateJourney, { passive: true });
  addEventListener("resize", updateJourney);
  updateJourney();
  stops.forEach(function (s) {
    s.addEventListener("click", function () { $(s.getAttribute("data-target")).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); });
  });

  /* ---------- Reveal ---------- */
  var reveals = document.querySelectorAll(".card, .photo, .post, .polaroids, .favour, .doll-card, .postcard, .map");
  reveals.forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Departure board: runs down to zero once ---------- */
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
    var start = 5 * 86400 + 9 * 3600 + 33 * 60 + 17, dur = 2300, t0 = performance.now();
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

  /* ---------- Bish! Bash! Bosh! ---------- */
  var bursts = $("bursts");
  $("bishBash").addEventListener("click", function (e) {
    bursts.classList.remove("is-go"); void bursts.offsetWidth; bursts.classList.add("is-go");
    var r = e.currentTarget.getBoundingClientRect();
    confetti(50, r.left + r.width / 2, r.top);
  });

  /* ---------- Bagpipes ---------- */
  $("playPipes").addEventListener("click", function (e) { playPipes(e.currentTarget); });

  /* ---------- Getaway sign editor ---------- */
  var signInput = $("signInput");
  function setSign(text) {
    var t = text.trim() || "Just Married!";
    document.querySelectorAll(".car__sign-text").forEach(function (el) { el.textContent = t; });
  }
  signInput.addEventListener("input", function () { setSign(signInput.value); });
  document.querySelectorAll(".sign-presets button").forEach(function (b) {
    b.addEventListener("click", function () { signInput.value = b.getAttribute("data-sign"); setSign(signInput.value); });
  });

  /* ---------- Outfit change ---------- */
  var doll = $("doll");
  var looks = { gown: doll.querySelector(".doll__look--gown"), mini: doll.querySelector(".doll__look--mini") };
  var captions = {
    gown: ["Ivory, draped neckline, fairytale train.", "Cartoon bride: ivory gown with a long train"],
    mini: ["White feathers & pink platform heels!", "Cartoon bride: white feathered minidress and pink platform heels"]
  };
  document.querySelectorAll(".outfit-toggle button").forEach(function (b) {
    b.addEventListener("click", function () {
      var look = b.getAttribute("data-look");
      document.querySelectorAll(".outfit-toggle button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      Object.keys(looks).forEach(function (k) {
        if (k === look) { looks[k].removeAttribute("hidden"); looks[k].classList.remove("is-in"); void looks[k].getBoundingClientRect(); looks[k].classList.add("is-in"); }
        else looks[k].setAttribute("hidden", "");
      });
      $("dollCaption").textContent = captions[look][0];
      doll.setAttribute("aria-label", captions[look][1]);
      if (look === "mini") { var r = doll.getBoundingClientRect(); confetti(24, r.left + r.width / 2, r.top + r.height / 2, true); }
    });
  });

  /* ---------- Maracas ---------- */
  var maracas = $("maracas"), nameInput = $("maracaName");
  var maracaNames = maracas.querySelectorAll(".maraca__name");
  nameInput.addEventListener("input", function () {
    var n = nameInput.value.trim();
    maracaNames[0].textContent = n || "Lily";
    maracaNames[1].textContent = n || "Felix";
  });
  $("shake").addEventListener("click", function (e) {
    playMaracas();
    maracas.classList.remove("is-shaking"); void maracas.offsetWidth; maracas.classList.add("is-shaking");
    var r = e.currentTarget.getBoundingClientRect();
    confetti(26, r.left + r.width / 2, r.top);
  });

  /* ---------- "happy tears" embroidery ---------- */
  var napkin = $("napkin");
  function stitch() { napkin.classList.remove("is-stitching"); void napkin.offsetWidth; napkin.classList.add("is-stitching"); }
  if ("IntersectionObserver" in window) {
    var nIO = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) { nIO.disconnect(); stitch(); } }, { threshold: 0.6 });
    nIO.observe(napkin);
  } else { stitch(); }
  $("restitch").addEventListener("click", stitch);

  /* ---------- Fold-out map ---------- */
  var map = $("map"), unfold = $("unfold");
  unfold.addEventListener("click", function () {
    var open = map.classList.toggle("is-open");
    unfold.setAttribute("aria-expanded", open);
    unfold.textContent = open ? "🗺 Fold it back up" : "🗺 Unfold the map";
    if (open) { var r = map.getBoundingClientRect(); setTimeout(function () { confetti(80, r.left + r.width / 2, r.top + 40); }, reduceMotion ? 0 : 1100); }
  });

  /* ---------- RSVP ---------- */
  var form = $("rsvpForm"), thanks = $("rsvpThanks");
  var vehicles = { morris: ["🚗", "Morris Minor"], bus: ["🚌", "the top deck of a red bus"], cab: ["🚕", "a black cab"], bike: ["🚲", "a bicycle (brave!)"] };
  form.addEventListener("change", function (e) { if (e.target.name === "attend") $("vehicleField").hidden = e.target.value !== "yes"; });
  function setError(input, errEl, msg) {
    errEl.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !msg;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("name"), email = $("email");
    var okName = setError(name, $("nameError"), name.value.trim() ? "" : "Every passenger needs a name!");
    var okEmail = setError(email, $("emailError"), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "That email has taken a wrong turn — try again?");
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }
    var data = new FormData(form), coming = data.get("attend") === "yes", v = vehicles[data.get("vehicle")] || vehicles.morris;
    var song = (data.get("song") || "").trim();
    $("passName").textContent = name.value.trim();
    $("passVehicle").textContent = coming ? v[0] : "💌";
    $("passSeat").textContent = coming ? (1 + Math.floor(Math.random() * 9)) + "ABCD"[Math.floor(Math.random() * 4)] : "—";
    $("passMsg").textContent = coming
      ? "Travelling by " + v[1] + "." + (song ? " The DJ has “" + song + "” queued up." : " Maracas at the ready!")
      : "Sorry you can't make it — we'll wave a “happy tears” napkin for you.";
    form.hidden = true; thanks.hidden = false; thanks.focus();
    if (coming) { playHonk(); confetti(140); }
  });
  $("rsvpAgain").addEventListener("click", function () { thanks.hidden = true; form.hidden = false; $("name").focus(); });
})();
