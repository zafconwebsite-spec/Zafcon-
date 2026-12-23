/* Zafcon — extra motion layer. Loads after main.js; every part is optional. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var ok = !!(G && ST) && !reduce;
  var ease = "expo.out";

  if (!ok) return;

  try {
    /* ---------- images zoom out as they come into view ---------- */
    $$("main img, .split img").forEach(function (img) {
      if (img.hasAttribute("data-par") || img.closest(".arc, .car, .logos, .hx, .cloud, [data-clip], [data-grow], .qs__img, .ft")) return;
      G.fromTo(img, { scale: 1.22 }, {
        scale: 1, duration: 1.8, ease: ease, clearProps: "transform",
        scrollTrigger: { trigger: img, start: "top 92%", once: true }
      });
    });

    /* ---------- pills and tags pop in, group by group ---------- */
    var groups = [];
    $$(".pill").forEach(function (p) { if (groups.indexOf(p.parentElement) < 0) groups.push(p.parentElement); });
    groups.forEach(function (g) {
      var ps = $$(":scope > .pill", g);
      G.from(ps, { scale: 0.5, opacity: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.05, scrollTrigger: { trigger: g, start: "top 92%", once: true } });
    });

    /* ---------- section labels slide in from the left ---------- */
    $$(".lbl:not([data-r])").forEach(function (l) {
      G.from(l, { x: -24, opacity: 0, duration: 1, ease: ease, scrollTrigger: { trigger: l, start: "top 92%", once: true } });
    });

    /* ---------- buttons rise in rows ---------- */
    $$(".btn-row").forEach(function (row) {
      if (row.closest(".hx")) return;
      G.from(row.children, { yPercent: 50, opacity: 0, duration: 1, ease: ease, stagger: 0.08, clearProps: "opacity,transform", scrollTrigger: { trigger: row, start: "top 94%", once: true } });
    });

    /* ---------- accordion and list rows slide up one by one ---------- */
    $$(".nlist, .info-list").forEach(function (list) {
      var rows = list.children;
      if (!rows.length || list.hasAttribute("data-r")) return;
      G.from(rows, { y: 30, opacity: 0, duration: 1, ease: ease, stagger: 0.07, scrollTrigger: { trigger: list, start: "top 88%", once: true } });
    });

    /* ---------- marquee leans with scroll speed ---------- */
    var lean = $$(".logos, .marquee");
    if (lean.length) {
      var skewTo = lean.map(function (el) { return G.quickTo(el, "skewX", { duration: 0.5, ease: "power3" }); });
      ST.create({ start: 0, end: "max", onUpdate: function (s) {
        var v = G.utils.clamp(-8, 8, s.getVelocity() / -300);
        skewTo.forEach(function (f) { f(v); });
      } });
    }

    /* ---------- footer columns rise ---------- */
    var fg = $(".ft2") || $(".ft__grid");
    if (fg) G.from(fg.children, { y: 40, opacity: 0, duration: 1.1, ease: ease, stagger: 0.08, scrollTrigger: { trigger: fg, start: "top 92%", once: true } });
    // the giant wordmark slides up out of the bottom edge as you reach the end
    var fword = $(".ft2__word");
    if (fword) G.fromTo(fword, { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: ".ft", start: "bottom 130%", end: "bottom bottom", scrub: true } });

    if (fine) {
      /* ---------- magnetic buttons ---------- */
      $$(".btn, .nav__cta, .circ, .totop, .wa, .qs__prev, .qs__next, .car__prev, .car__next, .ft__soc a, .socials a").forEach(function (b) {
        b.setAttribute("data-mag", "");
        // created on first hover, not at load: making them up front cancelled the buttons' fade-in, leaving them invisible
        var xTo = function (v) { mk(); xTo(v); }, yTo = function (v) { mk(); yTo(v); };
        function mk() {
          xTo = G.quickTo(b, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
          yTo = G.quickTo(b, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
        }
        b.addEventListener("pointermove", function (e) {
          var r = b.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.3);
          yTo((e.clientY - r.top - r.height / 2) * 0.4);
        });
        b.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
      });

      /* ---------- 3D tilt on cards ---------- */
      $$(".feat__card, .tile, .kitem, .stat").forEach(function (c) {
        c.classList.add("tilt");
        var rx = G.quickTo(c, "rotationX", { duration: 0.6, ease: "power3" });
        var ry = G.quickTo(c, "rotationY", { duration: 0.6, ease: "power3" });
        G.set(c, { transformPerspective: 900 });
        c.addEventListener("pointermove", function (e) {
          var r = c.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 8);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
        });
        c.addEventListener("pointerleave", function () { rx(0); ry(0); });
      });
    }

    window.addEventListener("load", function () { ST.refresh(); });
  } catch (err) {
    if (window.console) console.error(err);
  }
})();
