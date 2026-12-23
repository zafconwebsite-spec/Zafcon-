/* Zafcon Solutions v6 "Panel" — interactions & motion
   GSAP + ScrollTrigger + Lenis. Without them every part is plain and visible. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var animate = !!(window.gsap && window.ScrollTrigger) && !reduce;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lenis = null;
  var mqDesk = window.matchMedia("(min-width: 861px)");

  /* ---------- word splitting (keeps inline markup & <br>) ---------- */
  function splitWords(el) {
    if (el.dataset.done) return $$(".wi", el);
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span"); s.className = "w";
            var i = document.createElement("span"); i.className = "wi"; i.textContent = part;
            s.appendChild(i); frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") { walk(n); }
      });
    };
    walk(el); el.dataset.done = "1";
    return $$(".wi", el);
  }

  /* ---------- header: solid after scroll, dropdowns ---------- */
  var mh = $(".mh");
  var dds = $$(".mh__dd");
  function closeDD(except) { dds.forEach(function (d) { if (d !== except) { d.classList.remove("is-open"); $("button", d).setAttribute("aria-expanded", "false"); } }); }
  dds.forEach(function (d) {
    var b = $("button", d), t;
    var open = function () { clearTimeout(t); closeDD(d); d.classList.add("is-open"); b.setAttribute("aria-expanded", "true"); };
    var close = function () { t = setTimeout(function () { d.classList.remove("is-open"); b.setAttribute("aria-expanded", "false"); }, 160); };
    b.addEventListener("click", function (e) { e.stopPropagation(); d.classList.contains("is-open") ? close() : open(); });
    if (window.matchMedia("(hover: hover)").matches) { d.addEventListener("mouseenter", open); d.addEventListener("mouseleave", close); }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".mh__dd")) closeDD(); });

  // mobile menu
  var menuBtn = $(".mh__menu"), menu = $("#mm");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    if (typeof navTone === "function") navTone();
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(!menu.classList.contains("is-open")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); closeDD(); } });
  $$("#mm a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  // location switch (bottom right)
  var loc = $(".loc");
  function placeKnob(knob, on) { if (!knob || !on) return; knob.style.width = on.offsetWidth + "px"; knob.style.transform = "translateX(" + (on.offsetLeft - 4) + "px)"; }
  if (loc) {
    var isK = /kerala/.test(location.pathname);
    var cur = $('[data-loc="' + (isK ? "kerala" : "dubai") + '"]', loc);
    cur.classList.add("is-on");
    var knob = $(".loc__knob", loc);
    placeKnob(knob, cur);
    window.addEventListener("load", function () { placeKnob(knob, cur); });
    $$("a", loc).forEach(function (a) {
      a.addEventListener("mouseenter", function () { placeKnob(knob, a); $$("a", loc).forEach(function (x) { x.classList.toggle("is-on", x === a); }); });
    });
    loc.addEventListener("mouseleave", function () { placeKnob(knob, cur); $$("a", loc).forEach(function (x) { x.classList.toggle("is-on", x === cur); }); });
  }

  // contact panel toggle Dubai / Kerala
  $$(".cpanel").forEach(function (p) {
    var tg = $(".toggle", p); if (!tg) return;
    var k = $("i", tg), bs = $$("button", tg);
    var set = function (b) {
      bs.forEach(function (x) { x.classList.toggle("is-on", x === b); });
      placeKnob(k, b);
      $$(".cset", p).forEach(function (s) { s.classList.toggle("is-on", s.dataset.set === b.dataset.set); });
      if (animate) gsap.fromTo($$('.cset.is-on .plan', p), { y: 24, opacity: 0, filter: "blur(6px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: .7, stagger: .07, ease: "power3.out" });
    };
    bs.forEach(function (b) { b.addEventListener("click", function () { set(b); }); });
    placeKnob(k, $(".is-on", tg));
    window.addEventListener("load", function () { placeKnob(k, $(".is-on", tg)); });
  });

  // accordions
  $$(".acc__item").forEach(function (item) {
    var q = $(".acc__q", item);
    q.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      item.classList.toggle("is-open", open);
      q.setAttribute("aria-expanded", open ? "true" : "false");
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 650);
    });
  });

  // before / after
  $$(".ba").forEach(function (ba) {
    var input = $("input", ba);
    var set = function (v) { ba.style.setProperty("--x", v + "%"); };
    input.addEventListener("input", function () { set(input.value); });
    set(input.value);
  });

  // site-visit request -> WhatsApp with the message filled in
  var visit = $("#visit");
  if (visit) visit.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = new FormData(visit), btn = $(".send", visit);
    var msg = "Hello Zafcon, I would like to book a free site visit.\nService: " + d.get("service") + "\nProject location: " + d.get("area");
    var num = d.get("area") === "Kerala" ? "918891390770" : "971508749770";
    window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    btn.classList.add("is-ok"); btn.textContent = "Opening WhatsApp…";
    setTimeout(function () { btn.classList.remove("is-ok"); btn.textContent = "Book free site visit"; }, 3200);
  });

  // contact page form -> prefilled email
  var form = $("#contact-form");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var body = "Name: " + d.get("Name") + "\nPhone: " + d.get("Phone") + "\nEmail: " + d.get("Email") + "\n\n" + d.get("Message");
    window.location.href = "mailto:info@zafconsolutions.com?subject=" + encodeURIComponent("Project enquiry from " + d.get("Name")) + "&body=" + encodeURIComponent(body);
    var note = $(".form__note", form);
    if (note) note.textContent = "Your email app should open with the message ready to send. Prefer WhatsApp? Use the button below.";
  });

  // services page index highlight
  var idx = $$(".svc-index a");
  if (idx.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        idx.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    $$(".svc").forEach(function (s) { io.observe(s); });
  }

  /* ---------- service tabs (autoplay while in view) ---------- */
  $$(".svtabs").forEach(function (box) {
    var btns = $$(".tabs button", box), pans = $$(".tp", box), line = $(".tabs__line", box), bar = $(".tbar", box), tabs = $(".tabs", box);
    var i = 0, timer = null, inView = false, hover = false, DUR = 5200, t0 = 0, raf;
    function go(n, user) {
      i = (n + btns.length) % btns.length;
      btns.forEach(function (b, k) { b.classList.toggle("is-on", k === i); b.setAttribute("aria-selected", k === i ? "true" : "false"); });
      pans.forEach(function (p, k) { p.classList.toggle("is-on", k === i); });
      var b = btns[i];
      line.style.width = b.offsetWidth + "px"; line.style.transform = "translateX(" + b.offsetLeft + "px)";
      if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 40, behavior: "smooth" });
      t0 = performance.now();
      if (user) hover = false;
    }
    function tick(now) {
      if (inView && !hover && !reduce) {
        var p = Math.min((now - t0) / DUR, 1);
        bar.style.transform = "scaleX(" + p + ")";
        if (p >= 1) go(i + 1);
      } else { t0 = now - (parseFloat((bar.style.transform.match(/[\d.]+/) || [0])[0]) * DUR); }
      raf = requestAnimationFrame(tick);
    }
    btns.forEach(function (b, k) { b.addEventListener("click", function () { go(k, true); }); });
    box.addEventListener("mouseenter", function () { hover = true; });
    box.addEventListener("mouseleave", function () { hover = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: .35 }).observe(box);
    go(0); window.addEventListener("load", function () { go(i); });
    window.addEventListener("resize", function () { go(i); });
    raf = requestAnimationFrame(tick);
  });

  /* ---------- décor tiles: slow cross-fade, one tile at a time ---------- */
  var tiles = $$(".c22 > a");
  if (tiles.length && !reduce) {
    var tk = 0;
    setInterval(function () {
      var t = tiles[tk % tiles.length], im = $$("img", t), on = im.findIndex(function (x) { return x.classList.contains("is-on"); });
      im[on].classList.remove("is-on"); im[(on + 1) % im.length].classList.add("is-on"); tk++;
    }, 2200);
  }

  /* ---------- floating discs follow the pointer a little ---------- */
  var fl = $(".float");
  if (fl && !reduce && window.matchMedia("(hover: hover)").matches) {
    fl.addEventListener("mousemove", function (e) {
      var r = fl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      $$(".disc", fl).forEach(function (d) { var k = parseFloat(d.dataset.depth || 1) * 18; d.style.translate = (x * k) + "px " + (y * k) + "px"; });
    });
    fl.addEventListener("mouseleave", function () { $$(".disc", fl).forEach(function (d) { d.style.translate = "0 0"; }); });
  }

  /* ---------- sticky "How We Work" steps ---------- */
  var steps = $(".steps");
  function setStep(n) {
    if (!steps) return;
    $$(".steps__nav button", steps).forEach(function (b, k) { b.classList.toggle("is-on", k === n); });
    $$(".step", steps).forEach(function (s, k) { s.classList.toggle("is-on", k === n); });
    var b = $$(".steps__nav button", steps)[n], bar = $(".steps__bar", steps);
    if (b && bar) bar.style.transform = "translateY(" + b.offsetTop + "px)";
    steps.dataset.cur = n;
  }
  if (steps) {
    var stepCount = $$(".step", steps).length;
    var onStepScroll = function () {
      if (!mqDesk.matches) return;
      var r = steps.getBoundingClientRect(), total = steps.offsetHeight - window.innerHeight;
      var p = Math.min(Math.max(-r.top / total, 0), .999);
      var n = Math.floor(p * stepCount);
      if (String(n) !== steps.dataset.cur) setStep(n);
    };
    window.addEventListener("scroll", onStepScroll, { passive: true });
    $$(".steps__nav button", steps).forEach(function (b, k) {
      b.addEventListener("click", function () {
        var top = steps.getBoundingClientRect().top + window.scrollY + (steps.offsetHeight - window.innerHeight) * ((k + .5) / stepCount);
        lenis ? lenis.scrollTo(top, { duration: 1.2 }) : window.scrollTo({ top: top, behavior: "smooth" });
      });
    });
    setStep(0);
    window.addEventListener("load", function () { setStep(+steps.dataset.cur || 0); });
  }

  /* ---------- cursor label on duo cards ---------- */
  var cur = $(".cur");
  if (cur && window.matchMedia("(hover: hover)").matches) {
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
    function curLoop() { cx += (tx - cx) * .2; cy += (ty - cy) * .2; cur.style.left = cx + "px"; cur.style.top = cy + "px"; raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .3 ? requestAnimationFrame(curLoop) : 0; }
    $$("[data-cur]").forEach(function (c) {
      c.addEventListener("mouseenter", function (e) { cx = tx = e.clientX; cy = ty = e.clientY; cur.style.left = cx + "px"; cur.style.top = cy + "px"; cur.classList.add("is-on"); });
      c.addEventListener("mousemove", function (e) { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(curLoop); });
      c.addEventListener("mouseleave", function () { cur.classList.remove("is-on"); });
    });
  }

  /* ---------- theme toggle (light / dark) ---------- */
  function setTheme(th, save) {
    if (th === "dark") root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    $$("[data-set-theme]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.setTheme === th ? "true" : "false"); });
    if (save) { try { localStorage.setItem("zafTheme", th); } catch (e) {} }
    navTone();
  }
  $$("[data-set-theme]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.dataset.setTheme, true); }); });

  /* ---------- header: glass over dark panels, frosted over light ---------- */
  var bar = $(".mh__bar");
  function navTone() {
    if (!mh || !bar) return;
    var r = bar.getBoundingClientRect(), y = r.top + r.height / 2, dark = false;
    if (!(menu && menu.classList.contains("is-open"))) {
      [r.left + 24, r.left + r.width / 2, r.right - 24].forEach(function (x) {
        var els = document.elementsFromPoint(x, y);
        for (var k = 0; k < els.length; k++) {
          if (mh.contains(els[k])) continue;
          if (els[k].closest(".mhero__panel, .shero, .sboard__panel, .dpanel, .band__bg, [data-dark]")) dark = true;
          break;
        }
      });
    }
    mh.classList.toggle("on-light", !dark);
  }
  setTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light", false);
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    var wa = $(".wa"); if (wa) wa.classList.toggle("is-on", y > 400);
    if (!ticking) { ticking = true; requestAnimationFrame(function () { navTone(); ticking = false; }); }
    lastY = y;
  }
  window.addEventListener("resize", navTone);
  window.addEventListener("load", navTone);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- counters & rings (plain fallback) ---------- */
  function setCounts() { $$("[data-count]").forEach(function (b) { b.textContent = b.dataset.count; }); $$(".ring").forEach(function (r) { r.style.setProperty("--p", r.dataset.ring || 100); }); }

  if (!animate) { root.classList.remove("anim"); setCounts(); return; }
  window.__zafReady = true;

  try {
    gsap.registerPlugin(ScrollTrigger);

    /* smooth scroll */
    if (window.Lenis) {
      lenis = window.__lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href"); if (id.length < 2) return;
          var t = document.querySelector(id); if (!t) return;
          e.preventDefault(); lenis.scrollTo(t, { offset: -90, duration: 1.4 });
        });
      });
    }

    var E = "power3.out", E4 = "power4.out";

    /* ---- HERO ---- */
    var hero = $('[data-m="hero"]');
    if (hero) {
      var title = $("[data-hero]", hero), words = splitWords(title);
      var intro = $$("[data-intro]", hero), board = $('[data-m="board"]', hero);
      gsap.set(title, { visibility: "visible" });
      gsap.set(intro, { visibility: "visible", opacity: 0, y: 18, filter: "blur(8px)" });
      gsap.set(words, { opacity: 0, y: 40, filter: "blur(16px)", scale: 1.08 });
      if (board) gsap.set(board, { y: 160, rotateX: 22, opacity: 0, transformPerspective: 1400 });
      var tl = gsap.timeline({ delay: .1 });
      tl.from(hero, { scale: .965, borderRadius: 48, duration: 1.4, ease: E4 }, 0)
        .from($$(".glow", hero), { opacity: 0, duration: 2.2, ease: "power2.out" }, .1)
        .to(words, { opacity: 1, y: 0, filter: "blur(0px)", scale: 1, duration: 1.3, stagger: .09, ease: E4 }, .25)
        .to(intro, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: .1, ease: E }, .8);
      if (board) {
        tl.to(board, { y: 0, rotateX: 0, opacity: 1, duration: 1.6, ease: E4 }, .9)
          .from($$(".bcard, .board__side a", board), { opacity: 0, y: 20, duration: .8, stagger: .05, ease: E }, 1.3);
        // board drifts as the page scrolls
        gsap.to(board, { yPercent: -6, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      }
      var heroImg = $(".board > img", hero);
      if (heroImg) gsap.fromTo(heroImg, { yPercent: -8 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(hero, { scale: .97, ease: "none", scrollTrigger: { trigger: hero, start: "60% top", end: "bottom top", scrub: true } });
    }
    /* ---- HOME PHOTO HERO ---- */
    var sh = $('[data-m="shero"]');
    if (sh) {
      var st = $("[data-hero]", sh), sw = splitWords(st), simg = $(".shero__img", sh);
      var sIntro = $$("[data-intro]", sh), sBtn = $(".shero__btn", sh), sCols = $$(".shero__cols p", sh);
      gsap.set(st, { visibility: "visible" });
      gsap.set(sIntro, { visibility: "visible" });
      gsap.set(sw, { opacity: 0, yPercent: 60, filter: "blur(14px)" });
      gsap.set(sBtn, { opacity: 0, y: 20 });
      gsap.set(sCols, { opacity: 0, y: 26 });
      var stl = gsap.timeline({ delay: .05 });
      stl.fromTo(simg, { scale: 1.22, filter: "brightness(.55)" }, { scale: 1, filter: "brightness(1)", duration: 2.4, ease: "power3.out" }, 0)
        .to(sw, { opacity: 1, yPercent: 0, filter: "blur(0px)", duration: 1.3, stagger: .08, ease: E4 }, .35)
        .to(sBtn, { opacity: 1, y: 0, duration: .9, ease: E }, 1.0)
        .to(sCols, { opacity: 1, y: 0, duration: 1, stagger: .12, ease: E }, 1.15);
      // photo moves slower than the page, text moves with it
      gsap.to($(".shero__media", sh), { yPercent: 14, ease: "none", scrollTrigger: { trigger: sh, start: "top top", end: "bottom top", scrub: true } });
      gsap.to($(".shero__in", sh), { yPercent: -18, opacity: .15, ease: "none", scrollTrigger: { trigger: sh, start: "18% top", end: "75% top", scrub: true } });
    }
    var sbBoard = $('.sboard [data-m="board"]');
    if (sbBoard) {
      gsap.from(sbBoard, { y: 140, rotateX: 18, opacity: 0, transformPerspective: 1400, transformOrigin: "50% 100%", duration: 1.5, ease: E4,
        scrollTrigger: { trigger: ".sboard", start: "top 88%", once: true } });
      gsap.from($$(".bcard, .board__side a", sbBoard), { opacity: 0, y: 20, duration: .8, stagger: .05, ease: E, delay: .4,
        scrollTrigger: { trigger: ".sboard", start: "top 88%", once: true } });
      gsap.from($(".sboard .glow"), { opacity: 0, duration: 2, scrollTrigger: { trigger: ".sboard", start: "top 88%", once: true } });
    }
    /* ---- DUO cards: reveal + parallax + cursor label ---- */
    $$(".duo__card").forEach(function (card, i) {
      var im = $(".duo__img", card), img = $("img", card);
      gsap.fromTo(im, { clipPath: "inset(18% 0 0 0)", y: 80 }, { clipPath: "inset(0% 0 0 0)", y: 0, duration: 1.5, delay: i * .12, ease: E4, scrollTrigger: { trigger: ".duo", start: "top 85%", once: true } });
      gsap.from($$(".duo__cap > *", card), { opacity: 0, y: 24, duration: 1, stagger: .08, delay: .35 + i * .12, ease: E, scrollTrigger: { trigger: ".duo", start: "top 85%", once: true } });
      gsap.fromTo(img, { yPercent: -12 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.from(".mh__bar", { y: -24, opacity: 0, scale: .96, duration: 1.1, delay: .2, ease: E4 });
    gsap.from(".loc", { y: 40, opacity: 0, duration: 1, delay: 1.1, ease: E });

    /* ---- split headings: words blur in and settle ---- */
    $$("[data-split]").forEach(function (h) {
      var w = splitWords(h);
      gsap.set(h, { visibility: "visible" });
      gsap.from(w, { opacity: 0, y: 26, scale: 1.12, filter: "blur(12px)", duration: 1.1, stagger: .06, ease: E4, transformOrigin: "50% 80%",
        scrollTrigger: { trigger: h, start: "top 86%", once: true } });
    });

    /* ---- generic rise-ins (new + legacy markers) ---- */
    var ups = $$('[data-m="up"], [data-r]');
    gsap.set(ups, { opacity: 0, y: 24, filter: "blur(6px)" });
    ScrollTrigger.batch(ups, { start: "top 90%", once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: .08, ease: E, overwrite: true }); } });

    /* ---- cards: rise with a slight scale ---- */
    var cards = $$('[data-m="card"]');
    gsap.set(cards, { opacity: 0, y: 60, scale: .97 });
    ScrollTrigger.batch(cards, { start: "top 88%", once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, scale: 1, duration: 1.2, stagger: .12, ease: E4, overwrite: true }); } });

    /* ---- mini UI rows and bars inside cards ---- */
    $$(".c3 > article, .c2 > article, .pcard").forEach(function (c) {
      var rows = $$(".mrow, .big", c), bars = $$(".bar", c);
      gsap.from(rows, { opacity: 0, x: -14, duration: .8, stagger: .07, ease: E, scrollTrigger: { trigger: c, start: "top 80%", once: true } });
      bars.forEach(function (b) { b.style.setProperty("--w", b.style.getPropertyValue("--w")); });
      gsap.from(bars, { "--w": "0%", duration: 1.4, ease: E4, scrollTrigger: { trigger: c, start: "top 80%", once: true } });
    });

    /* ---- site-visit card: form fields cascade ---- */
    var fu = $(".form-ui");
    if (fu) gsap.from($$("h4, label, .send", fu), { opacity: 0, y: 18, duration: .9, stagger: .1, ease: E, scrollTrigger: { trigger: fu, start: "top 80%", once: true } });

    /* ---- counters & rings ---- */
    $$("[data-count]").forEach(function (b) {
      var n = +b.dataset.count, o = { v: 0 };
      gsap.to(o, { v: n, duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: b, start: "top 92%", once: true }, onUpdate: function () { b.textContent = Math.round(o.v); } });
    });
    $$(".ring").forEach(function (r) {
      gsap.fromTo(r, { "--p": 0 }, { "--p": +(r.dataset.ring || 100), duration: 2, ease: "power2.inOut", delay: 1.4 });
    });

    /* ---- dark panels open from an inset ---- */
    $$('[data-m="panel"]').forEach(function (p) {
      gsap.fromTo(p, { clipPath: "inset(6% 4% 6% 4% round 48px)" }, { clipPath: "inset(0% 0% 0% 0% round 30px)", ease: "none",
        scrollTrigger: { trigger: p, start: "top 95%", end: "top 35%", scrub: true } });
      var g = $$(".glow", p);
      if (g.length) gsap.fromTo(g, { opacity: 0, xPercent: -20 }, { opacity: 1, xPercent: 0, duration: 2, ease: "power2.out", scrollTrigger: { trigger: p, start: "top 70%", once: true } });
    });
    var dcs = $$('[data-m="dcard"]');
    if (dcs.length) gsap.from(dcs, { opacity: 0, y: 50, rotateX: -14, transformPerspective: 900, duration: 1.1, stagger: .1, ease: E4, scrollTrigger: { trigger: dcs[0], start: "top 85%", once: true } });
    $$(".plans").forEach(function (pl) {
      gsap.from($$(".cset.is-on .plan", pl), { opacity: 0, y: 40, filter: "blur(8px)", duration: 1, stagger: .09, ease: E4, scrollTrigger: { trigger: pl, start: "top 85%", once: true } });
    });

    /* ---- team photo slides in from the right ---- */
    var slide = $('[data-m="slide"]');
    if (slide) {
      gsap.from(slide, { xPercent: 60, rotate: 6, opacity: 0, duration: 1.6, ease: E4, scrollTrigger: { trigger: slide, start: "top 80%", once: true } });
      gsap.from($('[data-m="pop"]'), { scale: .6, opacity: 0, y: 20, duration: .9, delay: .6, ease: "back.out(1.6)", scrollTrigger: { trigger: slide, start: "top 80%", once: true } });
      gsap.fromTo($("img", slide), { scale: 1.15 }, { scale: 1, ease: "none", scrollTrigger: { trigger: slide, start: "top bottom", end: "bottom top", scrub: true } });
    }

    /* ---- client chips scatter in ---- */
    var chipsEl = $$('[data-m="chip"]');
    if (chipsEl.length) gsap.from(chipsEl, { opacity: 0, scale: .6, x: function () { return gsap.utils.random(-80, 80); }, y: function () { return gsap.utils.random(-40, 40); },
      duration: 1, stagger: { each: .05, from: "random" }, ease: "back.out(1.4)", scrollTrigger: { trigger: chipsEl[0], start: "top 85%", once: true } });

    /* ---- floating discs ---- */
    var flo = $('[data-m="float"]');
    if (flo) {
      gsap.from($$(".disc", flo), { scale: 0, rotate: -30, opacity: 0, duration: 1.4, stagger: .15, ease: "back.out(1.5)", scrollTrigger: { trigger: flo, start: "top 80%", once: true } });
      gsap.from($(".float__orbit", flo), { opacity: 0, scale: .6, duration: 1.6, ease: E4, scrollTrigger: { trigger: flo, start: "top 80%", once: true } });
      gsap.to($$(".disc", flo), { y: function (i) { return [-40, 30, -60][i] || 0; }, ease: "none", scrollTrigger: { trigger: flo, start: "top bottom", end: "bottom top", scrub: true } });
    }

    /* ---- décor tiles ---- */
    var tl2 = $$('[data-m="tile"]');
    if (tl2.length) gsap.from(tl2, { opacity: 0, y: 40, scale: .94, duration: 1.1, stagger: .1, ease: E4, scrollTrigger: { trigger: tl2[0], start: "top 85%", once: true } });

    /* ---- footer ---- */
    var ft = $('[data-m="foot"]');
    if (ft) gsap.from(ft, { y: 80, opacity: 0, scale: .97, duration: 1.3, ease: E4, scrollTrigger: { trigger: ft, start: "top 95%", once: true } });

    /* ---- legacy inner-page effects ---- */
    $$("[data-grow]").forEach(function (el) {
      gsap.fromTo(el, { clipPath: "inset(10% 8% 10% 8% round 30px)" }, { clipPath: "inset(0% 0% 0% 0% round 22px)", ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 30%", scrub: true } });
    });
    $$("[data-clip]").forEach(function (el) {
      gsap.fromTo(el, { clipPath: "inset(100% 0 0 0 round 22px)" }, { clipPath: "inset(0% 0 0 0 round 22px)", duration: 1.4, ease: E4, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    $$("[data-par]").forEach(function (img) {
      if (img.closest(".mhero")) return;
      var k = +img.dataset.par || 5;
      gsap.fromTo(img, { yPercent: -k }, { yPercent: k, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$("[data-fill]").forEach(function (p) {
      var w = (function () { var t = p.textContent; p.textContent = ""; return t.split(/\s+/).map(function (x) { var s = document.createElement("span"); s.className = "fw"; s.textContent = x + " "; p.appendChild(s); return s; }); })();
      var cs = getComputedStyle(root); gsap.fromTo(w, { color: function () { return cs.getPropertyValue("--faint").trim() || "#C4C4C4"; } }, { color: function () { return cs.getPropertyValue("--ink").trim() || "#0B0B0B"; }, stagger: .05, ease: "none", scrollTrigger: { trigger: p, start: "top 80%", end: "bottom 45%", scrub: true } });
    });

    root.classList.remove("anim");
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  } catch (err) {
    root.classList.remove("anim");
    gsap.set("[data-hero], [data-intro], [data-split]", { clearProps: "all", visibility: "visible" });
    setCounts();
    if (window.console) console.error(err);
  }
})();
