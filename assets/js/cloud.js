/* Zafcon — floating 3D photo cloud around a headline, with drag-to-turn and a lightbox.
   Without the script the photos are a plain grid; each opens large either way. */
(function () {
  "use strict";
  var sec = document.querySelector(".cloud");
  if (!sec) return;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var stage = sec.querySelector(".cloud__stage");
  var items = $$(".cloud__item", sec);
  var title = sec.querySelector(".cloud__t");
  var G = window.gsap;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lenis = function () { return window.__lenis; };

  /* ---------- lightbox ---------- */
  var lb = null, cur = -1;
  function fit(img) {
    var r = (img.naturalWidth / img.naturalHeight) || 1.33;
    var mw = window.innerWidth * 0.86, mh = window.innerHeight * 0.8;
    var w = Math.min(mw, mh * r), h = w / r;
    return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
  function open(i) {
    if (lb) return;
    cur = i;
    var src = items[i].querySelector("img");
    lb = document.createElement("div");
    lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Project photo");
    lb.innerHTML = '<div class="lb__bg"></div><img class="lb__img" alt=""><button class="lb__nav lb__prev" type="button" aria-label="Previous photo">←</button><button class="lb__nav lb__next" type="button" aria-label="Next photo">→</button><button class="lb__x" type="button">Close</button>';
    var big = lb.querySelector(".lb__img");
    big.src = src.currentSrc || src.src; big.alt = src.alt;
    document.body.appendChild(lb);
    if (lenis()) lenis().stop();
    var to = fit(src);
    if (G && !reduce) {
      G.set(big, rectOf(items[i]));
      G.fromTo(lb.querySelector(".lb__bg"), { opacity: 0 }, { opacity: 1, duration: 0.5 });
      G.to(big, Object.assign({ duration: 0.8, ease: "expo.out" }, to));
      G.from(lb.querySelectorAll("button"), { opacity: 0, duration: 0.4, delay: 0.3 });
    } else { Object.keys(to).forEach(function (k) { big.style[k] = to[k] + "px"; }); }
    lb.querySelector(".lb__bg").addEventListener("click", close);
    lb.querySelector(".lb__x").addEventListener("click", close);
    lb.querySelector(".lb__prev").addEventListener("click", function () { swap(-1); });
    lb.querySelector(".lb__next").addEventListener("click", function () { swap(1); });
    lb.querySelector(".lb__x").focus();
  }
  function swap(d) {
    if (!lb) return;
    cur = (cur + d + items.length) % items.length;
    var src = items[cur].querySelector("img"), big = lb.querySelector(".lb__img");
    var go = function () {
      big.src = src.currentSrc || src.src;
      var set = function () { var to = fit(big); if (G && !reduce) { G.set(big, to); G.fromTo(big, { opacity: 0, x: d * 40 }, { opacity: 1, x: 0, duration: 0.5, ease: "expo.out" }); } else { Object.keys(to).forEach(function (k) { big.style[k] = to[k] + "px"; }); } };
      big.complete ? set() : (big.onload = set);
    };
    if (G && !reduce) G.to(big, { opacity: 0, x: -d * 40, duration: 0.2, onComplete: go }); else go();
  }
  function close() {
    if (!lb) return;
    var box = lb, item = items[cur];
    lb = null;
    var done = function () { box.remove(); if (lenis()) lenis().start(); item.focus({ preventScroll: true }); };
    if (G && !reduce) {
      G.to(box.querySelectorAll("button"), { opacity: 0, duration: 0.2 });
      G.to(box.querySelector(".lb__bg"), { opacity: 0, duration: 0.5 });
      G.to(box.querySelector(".lb__img"), Object.assign({ x: 0, duration: 0.6, ease: "expo.inOut", onComplete: done }, rectOf(item)));
    } else done();
  }
  document.addEventListener("keydown", function (e) {
    if (!lb) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") swap(1);
    if (e.key === "ArrowLeft") swap(-1);
  });

  var dragged = false;
  items.forEach(function (el, i) {
    el.addEventListener("click", function (e) { if (dragged) { e.preventDefault(); return; } open(i); });
  });

  if (reduce) return; // plain grid, lightbox still works

  /* ---------- 3D cloud ---------- */
  sec.classList.add("is-3d");
  var n = items.length;
  var sizes = [1, 0.8, 1.15, 0.9, 1.05, 0.75];
  var ratios = ["4 / 3", "3 / 4", "1 / 1", "4 / 3", "3 / 4", "16 / 10"];
  var pts = items.map(function (el, i) {
    var y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    el.style.setProperty("--ar", ratios[i % ratios.length]);
    return { el: el, x: Math.cos(th) * r, y: y, z: Math.sin(th) * r, k: sizes[i % sizes.length], blur: -1, z_: -1 };
  });

  var W = 0, H = 0, R = 0, RY = 0, base = 150, tw = 0, th = 0, mobile = false;
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    mobile = W < 700;
    R = Math.min(W * (mobile ? 0.62 : 0.44), 640);
    RY = H * (mobile ? 0.4 : 0.36);
    base = Math.max(76, Math.min(W * 0.11, 170));
    pts.forEach(function (p) { p.el.style.setProperty("--w", Math.round(base * p.k) + "px"); });
    // the whole text block (label, headline, line, link) stays clear of solid photos
    var sr = stage.getBoundingClientRect(), cx0 = sr.left + sr.width / 2, cy0 = sr.top + sr.height / 2;
    tw = 0; th = 0;
    $$(".cloud__copy > *", sec).forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (!r.width) return;
      tw = Math.max(tw, Math.abs(r.left - cx0), Math.abs(r.right - cx0));
      th = Math.max(th, Math.abs(r.top - cy0), Math.abs(r.bottom - cy0));
    });
    tw += 20; th += 20;
  }
  layout();
  window.addEventListener("resize", layout);
  window.addEventListener("load", layout);

  var st = { yaw: 0, pitch: -0.14, vel: 0, s: G ? 0 : 1, mx: 0, my: 0, tx: 0, ty: 0 };
  var auto = 0.0022;

  function frame() {
    st.vel *= 0.94;
    st.yaw += auto + st.vel;
    st.mx += (st.tx - st.mx) * 0.05; st.my += (st.ty - st.my) * 0.05;
    var a = st.yaw + st.mx * 0.5, b = st.pitch + st.my * 0.35;
    var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var P = 1200, s = st.s;
    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var x1 = p.x * ca + p.z * sa, z1 = -p.x * sa + p.z * ca;
      var y2 = p.y * cb - z1 * sb, z2 = p.y * sb + z1 * cb;
      var X = x1 * R * s, Y = y2 * RY * s, Z = z2 * R * 0.8 * s;
      var k = P / (P - Z);
      var sx = X * k, sy = Y * k;
      var d = (z2 + 1) / 2;                       // 0 = far back, 1 = front
      var op = 0.3 + 0.7 * d;
      // fade photos while they pass behind the headline so it stays readable
      var ox = Math.max(0, Math.abs(sx) - tw) / 80, oy = Math.max(0, Math.abs(sy) - th) / 80;
      var clear = Math.min(1, Math.max(ox, oy));
      op *= 0.18 + 0.82 * clear;
      p.el.style.transform = "translate(-50%,-50%) translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0) scale(" + (k * (0.5 + 0.5 * s)).toFixed(3) + ")";
      p.el.style.opacity = (op * Math.min(1, s * 1.4)).toFixed(3);
      var bl = Math.round((1 - d) * 5);
      if (bl !== p.blur) { p.blur = bl; p.el.style.filter = bl > 1 ? "blur(" + (bl - 1) + "px)" : ""; }
      var zi = Math.round(d * 400);
      if (zi !== p.z_) { p.z_ = zi; p.el.style.zIndex = zi; }
    }
  }

  var running = false, visible = false;
  function loop() { if (!visible) { running = false; return; } frame(); requestAnimationFrame(loop); }
  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { rootMargin: "100px" }).observe(stage);
  } else { visible = true; start(); }
  frame();
  sec.classList.add("is-on"); // photos are placed, safe to show

  // photos fly out from behind the headline when the section arrives
  if (G && window.ScrollTrigger) {
    window.ScrollTrigger.create({ trigger: stage, start: "top 75%", once: true, onEnter: function () {
      G.to(st, { s: 1, duration: 2.2, ease: "expo.out" });
      st.vel = 0.06; // a spin as it opens
    } });
  } else if (G) { st.s = 1; }

  // scrolling turns the cloud a little
  var lastY = window.scrollY;
  window.addEventListener("scroll", function () { var y = window.scrollY; if (visible) st.vel += (y - lastY) * 0.00012; lastY = y; }, { passive: true });

  // mouse leans the cloud
  stage.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var r = stage.getBoundingClientRect();
    st.tx = (e.clientX - r.left) / r.width - 0.5;
    st.ty = (e.clientY - r.top) / r.height - 0.5;
  });
  stage.addEventListener("pointerleave", function () { st.tx = 0; st.ty = 0; });

  // drag to turn (horizontal drags only, so phones can still scroll the page)
  var down = null;
  stage.addEventListener("pointerdown", function (e) {
    if (e.target.closest("a")) return;
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, id: e.pointerId, h: null };
    dragged = false;
  });
  window.addEventListener("pointermove", function (e) {
    if (!down || e.pointerId !== down.id) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (down.h === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) down.h = Math.abs(dx) > Math.abs(dy);
    if (!down.h) return;
    dragged = true;
    stage.classList.add("is-drag");
    var step = (e.clientX - down.lx) * 0.005;
    st.yaw += step; st.vel = step * 0.6;
    down.lx = e.clientX;
  });
  window.addEventListener("pointerup", function () {
    if (!down) return;
    down = null;
    stage.classList.remove("is-drag");
    setTimeout(function () { dragged = false; }, 0);
  });
})();
