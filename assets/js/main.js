/* Zafcon Solutions — interactions & motion
   GSAP + ScrollTrigger + Lenis. Everything degrades to a plain, fully visible page. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var animate = !!(window.gsap && window.ScrollTrigger) && !reduce;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- word splitting (keeps inline markup & <br>) ---------- */
  function splitWords(el, mask) {
    if (el.dataset.done) return $$(mask ? ".wi" : ".fw", el);
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span");
            if (mask) {
              s.className = "w";
              var i = document.createElement("span");
              i.className = "wi"; i.textContent = part; s.appendChild(i);
            } else { s.className = "fw"; s.textContent = part; }
            frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") { walk(n); }
      });
    };
    walk(el);
    el.dataset.done = "1";
    return $$(mask ? ".wi" : ".fw", el);
  }

  /* ---------- small UI that never depends on GSAP ---------- */
  // mobile menu
  var menuBtn = $(".nav__menu"), menu = $("#menu");
  var lenis = null;
  var nav;
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); // 3-line icon turns into an X in CSS
    document.body.style.overflow = open ? "hidden" : "";
    document.body.classList.toggle("menu-open", open);
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(!menu.classList.contains("is-open")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  $$("#menu a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  // clean address: once the page has jumped to its section, drop the "#section" part
  function cleanHash() {
    if (location.hash && history.replaceState) history.replaceState(history.state, "", location.pathname + location.search);
  }
  window.addEventListener("load", function () { setTimeout(cleanHash, 300); });
  window.addEventListener("hashchange", function () { setTimeout(cleanHash, 0); });

  // accordions
  $$(".acc__item").forEach(function (item, i) {
    var q = $(".acc__q", item);
    q.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      // only one question stays open at a time
      if (open) $$(".acc__item.is-open", item.parentNode).forEach(function (other) {
        other.classList.remove("is-open");
        $(".acc__q", other).setAttribute("aria-expanded", "false");
      });
      item.classList.toggle("is-open", open);
      q.setAttribute("aria-expanded", open ? "true" : "false");
      // a long answer closing above can pull this question off the top: bring it back
      if (open) setTimeout(function () {
        var top = item.getBoundingClientRect().top;
        if (top >= 90 || !item.classList.contains("is-open")) return;
        var y = window.scrollY + top - 100;
        if (lenis) lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: "smooth" });
      }, 700);
      if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 650);
    });
  });

  // before / after
  $$(".ba").forEach(function (ba) {
    var input = $("input", ba);
    var set = function (v) { ba.style.setProperty("--x", v + "%"); };
    input.addEventListener("input", function () { set(input.value); ba.dataset.touched = "1"; });
    set(input.value);
  });

  // contact form -> prefilled email (no server backend on a static site)
  var form = $("#contact-form");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var body = "Name: " + d.get("Name") + "\nPhone: " + d.get("Phone") + "\nEmail: " + d.get("Email") + "\n\n" + d.get("Message");
    window.location.href = "mailto:info@zafconsolutions.com?subject=" + encodeURIComponent("Project enquiry from " + d.get("Name")) + "&body=" + encodeURIComponent(body);
    var note = $(".form__note", form);
    if (note) note.textContent = "Your email app should open with the message ready to send. Prefer WhatsApp? Use the button below.";
  });

  // services index highlight
  var idx = $$(".svc-index a");
  if (idx.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        idx.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("is-active", on);
          if (on && a.parentElement.scrollWidth > a.parentElement.clientWidth) a.parentElement.scrollTo({ left: a.offsetLeft - 20, behavior: "smooth" });
        });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    $$(".svc").forEach(function (s) { io.observe(s); });
  }

  /* ---------- nav: transparent over the hero, floating pills after ---------- */
  nav = $(".nav"); var totop = $(".totop"), wa = $(".wa");
  var darkHero = $("main > section[data-dark]:first-child"), lastY = 0;
  var darkSecs = $$("main > section[data-dark]").filter(function (s) { return s !== darkHero; });
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    nav && nav.classList.add("is-pill"); // glass pill from the first screen
    if (nav) {
      // phone/tablet (styled in motion.css): white logo over a dark hero photo; logo tucks away while reading, returns on scroll up
      var overDark = !!darkHero && y < darkHero.offsetHeight - 70;
      if (!overDark) darkSecs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < 60 && r.bottom > 60) overDark = true; });
      nav.classList.toggle("on-dark", overDark);
      nav.classList.toggle("is-down", y > 140); // logo shows only at the top of the page
      if (Math.abs(y - lastY) > 6) { nav.classList.toggle("is-tucked", y > 140 && y > lastY); lastY = y; }
    }
    totop && totop.classList.toggle("is-on", y > 700);
    wa && wa.classList.toggle("is-on", y > 400);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (totop) totop.addEventListener("click", function () { lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- light / dark switch (top right); dark is the default, choice is remembered ---------- */
  (function () {
    var btn = $(".theme-tg"), sheet = document.getElementById("theme-dark"), root = document.documentElement;
    if (!btn || !sheet) return;
    function isLight() { return sheet.media === "not all"; }
    function label() { btn.setAttribute("aria-label", isLight() ? "Switch to dark theme" : "Switch to light theme"); }
    label();
    btn.addEventListener("click", function () {
      var light = !isLight();
      root.classList.add("theme-anim");
      sheet.media = light ? "not all" : "all";
      root.classList.toggle("is-light", light);
      try { localStorage.setItem("zafcon-theme", light ? "light" : "dark"); } catch (e) {}
      label();
      if (window.gsap && !reduce) gsap.fromTo(btn.querySelectorAll("svg"), { rotate: -90, scale: 0.4 }, { rotate: 0, scale: 1, duration: 0.6, ease: "back.out(2)", clearProps: "transform" });
      setTimeout(function () { root.classList.remove("theme-anim"); }, 600);
      window.dispatchEvent(new Event("scroll"));
    });
  })();

  /* ---------- services carousel: centre slide in focus ---------- */
  $$(".car").forEach(function (car) {
    var view = $(".car__view", car), track = $(".car__track", car), slides = $$(".car__slide", car);
    if (!slides.length) return;
    var i = 0, timer = null, inView = false, N = slides.length;
    function go(n) {
      i = (n + N) % N;
      slides.forEach(function (s, k) { s.classList.toggle("is-on", k === i); s.tabIndex = k === i ? 0 : -1; });
      var s = slides[i];
      var x = s.offsetLeft - (view.clientWidth - s.offsetWidth) / 2;
      track.style.transform = "translate3d(" + (-x) + "px,0,0)";
    }
    // faster on phones (one card fills the screen), with a progress line on the card showing the next slide coming
    var phone = window.matchMedia("(max-width: 760px)");
    function wait() { return phone.matches ? 3200 : 5000; }
    function play() {
      clearInterval(timer);
      car.style.setProperty("--car-t", wait() + "ms");
      car.classList.remove("is-playing"); void car.offsetWidth;
      if (!inView) return;
      car.classList.add("is-playing");
      timer = setInterval(function () { go(i + 1); car.classList.remove("is-playing"); void car.offsetWidth; car.classList.add("is-playing"); }, wait());
    }
    var prev = $(".car__prev", car), next = $(".car__next", car);
    if (prev) prev.addEventListener("click", function () { go(i - 1); play(); });
    if (next) next.addEventListener("click", function () { go(i + 1); play(); });
    var swiped = false;
    slides.forEach(function (s, k) {
      s.addEventListener("click", function (e) {
        if (swiped) { e.preventDefault(); swiped = false; return; }
        if (k !== i) { e.preventDefault(); go(k); play(); }
      });
      s.addEventListener("dragstart", function (e) { e.preventDefault(); });
    });
    // swipe
    var sx = null;
    view.addEventListener("pointerdown", function (e) { sx = e.clientX; swiped = false; });
    view.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var d = e.clientX - sx; sx = null;
      if (Math.abs(d) > 40) { swiped = true; go(i + (d < 0 ? 1 : -1)); play(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; inView ? play() : clearInterval(timer); }, { threshold: 0.3 }).observe(view);
    }
    window.addEventListener("resize", function () { go(i); });
    go(slides.length > 2 ? 1 : 0);
  });

  /* ---------- reasons slider (quote-card style) ---------- */
  $$(".qs").forEach(function (qs) {
    var items = $$(".qs__item", qs), imgs = $$(".qs__img img", qs), count = $(".qs__count", qs), i = 0, timer;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function go(n) {
      i = (n + items.length) % items.length;
      items.forEach(function (e, k) { e.classList.toggle("is-on", k === i); e.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      imgs.forEach(function (e, k) { e.classList.toggle("is-on", k === i); });
      if (count) count.textContent = pad(i + 1) + " / " + pad(items.length);
    }
    function play() { clearInterval(timer); timer = setInterval(function () { go(i + 1); }, 6000); }
    $(".qs__prev", qs).addEventListener("click", function () { go(i - 1); play(); });
    $(".qs__next", qs).addEventListener("click", function () { go(i + 1); play(); });
    go(0); play();
  });

  /* ---------- curved photo strip: a concave wall of pictures ---------- */
  var arcRot = { r: 0, v: 0 };
  var arcs = $$(".arc:not(.arc--halo)").map(function (arc) {
    var items = $$(".arc__item", arc), st = { arc: arc, items: items, w: 0, gap: 16, R: 0 };
    function layout() { st.w = items[0].offsetWidth || 140; st.R = Math.max(arc.clientWidth * 0.75, 420); }
    layout();
    window.addEventListener("resize", layout);
    return st;
  });
  function arcTick() {
    arcs.forEach(function (st) {
      var step = st.w + st.gap, L = step * st.items.length, R = st.R;
      st.items.forEach(function (it, k) {
        var s = ((k * step + arcRot.r) % L + L) % L - L / 2;
        var a = s / R;
        if (Math.abs(a) > 1.25) { it.style.visibility = "hidden"; return; }
        it.style.visibility = "visible";
        var x = R * Math.sin(a), z = (R - R * Math.cos(a)) * 0.55;
        it.style.transform = "translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) rotateY(" + (-a * 57.3 * 0.8).toFixed(2) + "deg)";
      });
    });
  }
  arcTick();

  /* ---------- no animation: show everything ---------- */
  if (!animate) {
    root.classList.remove("anim");
    $$("[data-count]").forEach(function (b) { b.textContent = (+b.dataset.count < 10 ? "0" : "") + b.dataset.count; });
    if (arcs.length && !reduce) {
      (function spin() { arcRot.r -= 0.4; arcTick(); requestAnimationFrame(spin); })();
    }
    return;
  }
  window.__zafReady = true;

  try {
    gsap.registerPlugin(ScrollTrigger);

    /* ---------- smooth scroll ---------- */
    if (window.Lenis) {
      lenis = window.__lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href");
          if (id.length < 2) return;
          var t = document.querySelector(id);
          if (!t) return;
          e.preventDefault();
          lenis.scrollTo(t, { offset: -90, duration: 1.4 });
        });
      });
    }

    var ease = "expo.out";

    /* ---------- hero: frosted to sharp, headline rises ---------- */
    var hx = $(".hx");
    if (hx) {
      var hImg = $(".hx__media img", hx), hTitle = $("[data-hero]", hx);
      var hWords = hTitle ? splitWords(hTitle, true) : [];
      var hIntro = $$("[data-intro]", hx), hBlur = $(".hx__blur", hx);
      var tl = gsap.timeline({ delay: 0.1 });
      tl.fromTo(hImg, { scale: 1.18, filter: "brightness(1.15)" }, { scale: 1, filter: "brightness(1)", duration: 2.2, ease: "power3.out", clearProps: "filter" }, 0)
        .fromTo(hWords, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: ease, stagger: 0.06, clearProps: "filter" }, 0.55)
        .from(hIntro, { y: 24, opacity: 0, duration: 1.2, ease: ease, stagger: 0.1 }, 1.0)
        .from(nav, { y: -20, opacity: 0, duration: 1, ease: ease }, 0.9);

      // on scroll the picture settles into a rounded frame and drifts
      gsap.timeline({ scrollTrigger: { trigger: hx, start: "top top", end: "bottom top", scrub: true } })
        .fromTo($(".hx__frame", hx), { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: "inset(0% 2.5% 6% 2.5% round 22px)", ease: "none" }, 0)
        .to($(".hx__media", hx), { yPercent: 14, ease: "none" }, 0)
        .to($(".hx__in", hx), { yPercent: -30, opacity: 0, ease: "none" }, 0);
    }

    /* ---------- split headings: words rise out of a blur ---------- */
    $$("[data-split]").forEach(function (el) {
      var words = splitWords(el, true);
      gsap.set(el, { visibility: "visible" });
      gsap.set(words, { yPercent: 60, opacity: 0, filter: "blur(8px)" });
      ScrollTrigger.create({
        trigger: el, start: "top 88%", once: true,
        onEnter: function () { gsap.to(words, { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.2, ease: ease, stagger: 0.045, clearProps: "filter" }); }
      });
    });

    /* ---------- batch reveals ---------- */
    gsap.set("[data-r]", { opacity: 0, y: 24 });
    ScrollTrigger.batch("[data-r]", {
      start: "top 90%", once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: ease, stagger: 0.08, overwrite: true }); }
    });

    /* ---------- images grow into place ---------- */
    $$("[data-grow]").forEach(function (el) {
      gsap.fromTo(el, { clipPath: "inset(0% 9% 0% 9% round 14px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 14px)", ease: "none",
        scrollTrigger: { trigger: el, start: "top 95%", end: "top 35%", scrub: true }
      });
    });

    /* ---------- clip reveals (inner pages) ---------- */
    $$("[data-clip]").forEach(function (el) {
      gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0% round 14px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 14px)", duration: 1.4, ease: "expo.inOut",
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });

    /* ---------- image parallax ---------- */
    $$("[data-par]").forEach(function (img) {
      var amt = parseFloat(img.dataset.par) || 6;
      gsap.fromTo(img, { yPercent: -amt }, {
        yPercent: amt, ease: "none",
        scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    /* ---------- scroll-filled text ---------- */
    $$("[data-fill]").forEach(function (el) {
      var w = splitWords(el, false);
      gsap.fromTo(w, { opacity: 0.16 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: true }
      });
    });

    /* ---------- tilted stat cards: fan in from a stack ---------- */
    $$(".stats--tilt").forEach(function (f) {
      var cards = $$(".stat", f);
      var endRot = cards.map(function (c) { return parseFloat(getComputedStyle(c).getPropertyValue("--r")) || 0; });
      var mm = gsap.matchMedia();
      // desktop: cards rise from below, tilted and overlapping, and spread into place as you scroll
      mm.add("(min-width: 1025px)", function () {
        var w = cards[0].offsetWidth;
        gsap.fromTo(cards,
          { y: function (k) { return [170, 230, 195][k] || 190; },
            x: function (k) { return (1 - k) * w * 0.32; },
            rotate: function (k) { return [-14, -5, 9][k] || 0; } },
          { y: 0, x: 0, rotate: function (k) { return endRot[k]; }, ease: "none", stagger: 0.06,
            scrollTrigger: { trigger: f, start: "top 98%", end: "top 30%", scrub: 0.8 } });
      });
      // tablet/phone: a simple fan-in once
      mm.add("(max-width: 1024px)", function () {
        gsap.from(cards, { y: 90, x: function (k) { return (1 - k) * 60; }, rotate: function (k) { return [-12, 0, 12][k] || 0; },
          opacity: 0, duration: 1.3, ease: "expo.out", stagger: 0.13, clearProps: "transform,opacity",
          scrollTrigger: { trigger: f, start: "top 85%", once: true } });
      });
    });

    /* ---------- counters ---------- */
    $$("[data-count]").forEach(function (b) {
      var o = { v: 0 }, to = +b.dataset.count;
      ScrollTrigger.create({
        trigger: b, start: "top 90%", once: true,
        onEnter: function () {
          gsap.to(o, { v: to, duration: 1.8, ease: "power3.out", onUpdate: function () { var n = Math.round(o.v); b.textContent = (n < 10 ? "0" : "") + n; } });
          if (!b.closest(".stats--tilt")) gsap.fromTo(b, { color: "#111" }, { color: "#B9B9B9", duration: 1.8, delay: 0.6, ease: "power2.out" });
        }
      });
    });

    /* ---------- carousel and three cards: slide in ---------- */
    $$(".car__view").forEach(function (v) {
      gsap.from(v, { x: 160, opacity: 0, duration: 1.6, ease: ease, scrollTrigger: { trigger: v, start: "top 85%", once: true } });
    });

    /* ---------- curved strip: turns on its own, faster while scrolling ---------- */
    if (arcs.length) {
      var lastS = window.scrollY;
      gsap.ticker.add(function () {
        var s = window.scrollY, d = s - lastS; lastS = s;
        arcRot.v += (d * 0.6 - arcRot.v) * 0.1;
        arcRot.r -= 0.5 + arcRot.v;
        arcTick();
      });
      $$(".arc:not(.arc--halo)").forEach(function (a) {
        gsap.from($$(".arc__item", a), { opacity: 0, y: 60, duration: 1.2, ease: ease, stagger: 0.04, scrollTrigger: { trigger: a, start: "top 85%", once: true } });
      });
    }

    /* ---------- contact block: card slides up over the photo ---------- */
    $$(".split__box").forEach(function (box) {
      gsap.fromTo(box, { clipPath: "inset(6% 4% 0% 4% round 14px)" }, { clipPath: "inset(0% 0% 0% 0% round 14px)", ease: "none", scrollTrigger: { trigger: box, start: "top 95%", end: "top 40%", scrub: true } });
      gsap.from($(".split__panel", box), { y: 80, opacity: 0, duration: 1.3, ease: ease, scrollTrigger: { trigger: box, start: "top 70%", once: true } });
    });

    /* ---------- footer wordmark rises ---------- */
    var fw = $(".ft__word img");
    if (fw) gsap.from(fw, { yPercent: 40, opacity: 0, duration: 1.5, ease: ease, scrollTrigger: { trigger: ".ft", start: "top 80%", once: true } });

    /* ---------- marquee speeds up with scroll velocity ---------- */
    var tracks = $$(".logos__track, .marquee__track");
    if (tracks.length) {
      ScrollTrigger.create({
        start: 0, end: "max",
        onUpdate: function (self) {
          var v = Math.min(Math.abs(self.getVelocity()) / 600, 4);
          tracks.forEach(function (t) { t.getAnimations().forEach(function (a) { a.playbackRate = 1 + v; }); });
        }
      });
    }

    root.classList.remove("anim");
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  } catch (err) {
    root.classList.remove("anim");
    if (window.console) console.error(err);
  }
})();
