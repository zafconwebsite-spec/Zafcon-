/* Zafcon — Glass Décor photo arch.
   Photos sit on a big circle around the heading and turn slowly. They fan out from the top when the
   section scrolls in, turn faster while you scroll, and can be dragged/swiped to spin.
   Tapping a photo (without dragging) opens it large via gallery.js. */
(function () {
  "use strict";
  var ring = document.querySelector(".halo__ring"), arc = ring && ring.querySelector(".arc--halo");
  if (!arc) return;
  var halo = ring.parentNode, items = Array.prototype.slice.call(arc.querySelectorAll(".arc__item"));
  var N = items.length, step = 360 / N;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var rot = -step * 0.5, spin = 0, R = 500, hover = false, visible = true, f0 = 92, f1 = 118;
  var spread = items.map(function () { return { s: (G && ST && !reduce) ? 0 : 1 }; });

  function layout() {
    var W = halo.clientWidth, phone = W < 760;
    var h = items[0].offsetHeight || 230;
    R = phone ? Math.max(W * 0.6, 200) : Math.min(Math.max(W * 0.4, 400), 640);
    f0 = phone ? 66 : 92; f1 = phone ? 88 : 118;
    var cy = R + h * 0.55 + (phone ? 18 : 34);
    ring.style.setProperty("--cy", cy + "px");
    ring.style.setProperty("--ringH", (phone ? cy + h * 0.25 : cy + h * 0.2) + "px");
  }

  function norm(a) { return ((a % 360) + 540) % 360 - 180; }
  function tick() {
    for (var k = 0; k < N; k++) {
      var it = items[k], s = spread[k].s;
      var a = norm(k * step + rot), d = Math.abs(a);
      var fade = d > f1 ? 0 : d > f0 ? (f1 - d) / (f1 - f0) : 1;
      var ang = a * s, rr = R * (0.25 + 0.75 * s), rad = ang * Math.PI / 180;
      var x = rr * Math.sin(rad), y = -rr * Math.cos(rad);
      it.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + ang.toFixed(2) + "deg) scale(" + (0.55 + 0.45 * s).toFixed(3) + ")";
      var op = fade * Math.min(1, s * 1.4);
      it.style.opacity = op.toFixed(3);
      it.style.zIndex = String(200 - Math.round(d));
      it.style.pointerEvents = op > 0.4 ? "auto" : "none";
    }
  }

  /* auto-turn + scroll speed */
  var last = performance.now(), lastY = window.scrollY;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var y = window.scrollY, dy = y - lastY; lastY = y;
    if (visible) {
      if (!dragging) {
        var base = reduce ? 0 : (hover ? 1.5 : 5.5);           // degrees per second
        spin += (dy * 0.35 - spin) * 0.08;                       // scrolling adds speed
        rot += base * dt + spin * dt * 10;
      }
      tick();
    }
    requestAnimationFrame(frame);
  }

  /* drag / swipe to spin */
  var dragging = false, moved = 0, sx = 0, lastX = 0, vel = 0;
  ring.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true; moved = 0; sx = lastX = e.clientX; vel = 0;
    ring.classList.add("is-drag");
  });
  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX; lastX = e.clientX; moved = Math.max(moved, Math.abs(e.clientX - sx));
    var deg = dx / (R * Math.PI / 180);
    rot += deg; vel = deg;
  });
  window.addEventListener("pointerup", function () {
    if (!dragging) return;
    dragging = false; ring.classList.remove("is-drag");
    spin = vel * 6;                                             // fling keeps it turning, then eases off
  });
  // a drag should not open the photo
  ring.addEventListener("click", function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  ring.addEventListener("dragstart", function (e) { e.preventDefault(); });
  ring.addEventListener("mouseenter", function () { hover = true; });
  ring.addEventListener("mouseleave", function () { hover = false; });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { rootMargin: "200px" }).observe(ring);
  }

  layout(); tick();
  window.addEventListener("resize", function () { layout(); tick(); });
  requestAnimationFrame(frame);

  /* entrance: photos fan out from the top centre, nearest first */
  if (G && ST && !reduce) {
    ST.create({
      trigger: ring, start: "top 78%", once: true,
      onEnter: function () {
        var order = items.map(function (_, k) { return k; }).sort(function (p, q) {
          return Math.abs(norm(p * step + rot)) - Math.abs(norm(q * step + rot));
        });
        order.forEach(function (k, i) { G.to(spread[k], { s: 1, duration: 1.6, ease: "expo.out", delay: i * 0.06 }); });
      }
    });
  }
})();
