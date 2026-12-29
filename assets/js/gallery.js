/* Zafcon — the "Timeless Glass Décor" photo strip (.arc): tap a photo to open it large.
   The photo grows out of the strip into a pop-up with previous / next and close.
   Uses the same .lb styles as the hero photo cloud. */
(function () {
  "use strict";
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var G = window.gsap;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lenis = function () { return window.__lenis; };

  $$(".arc, .pgal").forEach(function (arc) {
    var items = $$(".arc__item, .pgal__item", arc);
    var label = arc.getAttribute("data-label") || "Glass décor photo";
    if (!items.length) return;
    arc.removeAttribute("aria-hidden");
    arc.setAttribute("role", "list");
    arc.setAttribute("aria-label", label + "s");
    items.forEach(function (el, i) {
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", "Open photo " + (i + 1) + " of " + items.length);
      el.addEventListener("click", function () { open(i); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); } });
    });

    var lb = null, cur = -1;
    function srcOf(i) { var im = items[i].querySelector("img"); return im.currentSrc || im.src; }
    function fit(img) {
      var r = (img.naturalWidth / img.naturalHeight) || 0.8;
      var mw = window.innerWidth * (window.innerWidth < 760 ? 0.92 : 0.86), mh = window.innerHeight * 0.78;
      var w = Math.min(mw, mh * r), h = w / r;
      return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2, width: w, height: h };
    }
    function rectOf(el) { var r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }
    function count() { var c = lb && lb.querySelector(".lb__count"); if (c) c.textContent = (cur + 1) + " / " + items.length; }

    function open(i) {
      if (lb) return;
      cur = i;
      lb = document.createElement("div");
      lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", label);
      lb.innerHTML = '<div class="lb__bg"></div><img class="lb__img" alt="' + label + ' by Zafcon"><span class="lb__count" aria-live="polite"></span>' +
        '<button class="lb__nav lb__prev" type="button" aria-label="Previous photo">←</button><button class="lb__nav lb__next" type="button" aria-label="Next photo">→</button><button class="lb__x" type="button">Close</button>';
      var big = lb.querySelector(".lb__img");
      big.src = srcOf(i);
      document.body.appendChild(lb);
      count();
      if (lenis()) lenis().stop();
      document.documentElement.style.overflow = "hidden";
      var show = function () {
        var to = fit(big);
        if (G && !reduce) {
          G.set(big, rectOf(items[i]));
          G.to(big, Object.assign({ duration: 0.8, ease: "expo.out" }, to));
        } else Object.keys(to).forEach(function (k) { big.style[k] = to[k] + "px"; });
      };
      big.complete && big.naturalWidth ? show() : (big.onload = show);
      if (G && !reduce) {
        G.fromTo(lb.querySelector(".lb__bg"), { opacity: 0 }, { opacity: 1, duration: 0.5 });
        G.from(lb.querySelectorAll("button, .lb__count"), { opacity: 0, duration: 0.4, delay: 0.3 });
      }
      lb.querySelector(".lb__bg").addEventListener("click", close);
      lb.querySelector(".lb__x").addEventListener("click", close);
      lb.querySelector(".lb__prev").addEventListener("click", function () { swap(-1); });
      lb.querySelector(".lb__next").addEventListener("click", function () { swap(1); });
      // swipe on phones
      var sx = null;
      big.addEventListener("pointerdown", function (e) { sx = e.clientX; });
      big.addEventListener("pointerup", function (e) { if (sx === null) return; var d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) swap(d < 0 ? 1 : -1); });
      big.addEventListener("dragstart", function (e) { e.preventDefault(); });
      lb.querySelector(".lb__x").focus({ preventScroll: true });
    }
    function swap(d) {
      if (!lb) return;
      cur = (cur + d + items.length) % items.length;
      count();
      var big = lb.querySelector(".lb__img");
      var go = function () {
        big.onload = null;
        big.src = srcOf(cur);
        var set = function () {
          var to = fit(big);
          if (G && !reduce) { G.set(big, to); G.fromTo(big, { opacity: 0, x: d * 40 }, { opacity: 1, x: 0, duration: 0.5, ease: "expo.out" }); }
          else Object.keys(to).forEach(function (k) { big.style[k] = to[k] + "px"; });
        };
        big.complete && big.naturalWidth ? set() : (big.onload = set);
      };
      if (G && !reduce) G.to(big, { opacity: 0, x: -d * 40, duration: 0.2, onComplete: go }); else go();
    }
    function close() {
      if (!lb) return;
      var box = lb, item = items[cur];
      lb = null;
      var done = function () { box.remove(); document.documentElement.style.overflow = ""; if (lenis()) lenis().start(); item.focus({ preventScroll: true }); };
      if (G && !reduce) {
        G.to(box.querySelectorAll("button, .lb__count"), { opacity: 0, duration: 0.2 });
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
  });
})();
