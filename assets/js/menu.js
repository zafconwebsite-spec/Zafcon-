/* Zafcon — phone/tablet wheel menu.
   The pages sit as numbers around a large arc on the left; the selected one shows its name large
   beside it. Swipe, scroll, use the arrow keys or tap a number to turn the wheel; tap the name to go.
   Built from the plain menu links, which stay as the fallback if this script never runs. */
(function () {
  "use strict";
  var menu = document.getElementById("menu");
  if (!menu) return;
  var links = Array.prototype.slice.call(menu.querySelectorAll("nav a.menu__big"));
  if (!links.length) return;
  var G = window.gsap;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var subs = {
    "/": "Aluminium & glass works",
    "/about": "Who we are",
    "/services": "What we do",
    "/kerala": "Our Kerala branch",
    "/blog": "Guides and advice",
    "/contact": "Talk to our team"
  };
  var here = location.pathname.replace(/\/+$/, "").replace(/(\/index)?\.html$/, "") || "/";
  if (here === "/glass-partitions") here = "/services"; // a service page: the menu opens on Services
  if (here.indexOf("/blog/") === 0) here = "/blog"; // an article: the menu opens on Blog
  var items = links.map(function (a, i) {
    var href = a.getAttribute("href");
    return { href: href, text: a.textContent.trim(), sub: subs[href] || "", num: (i < 9 ? "0" : "") + (i + 1) };
  });
  var active = 0;
  items.forEach(function (it, i) { if (it.href === here) active = i; });

  /* ---------- build ---------- */
  menu.classList.add("menu--wheel");
  var wheel = document.createElement("div");
  wheel.className = "wheel";
  wheel.innerHTML =
    '<div class="wheel__ring" aria-hidden="true"></div>' +
    '<div class="wheel__nums"></div>' +
    '<div class="wheel__label"><a class="wheel__go" href="#"><span class="wheel__t"></span><span class="wheel__s"></span></a></div>' +
    '<p class="wheel__hint" aria-hidden="true">Swipe to turn · tap the name to open</p>';
  menu.insertBefore(wheel, menu.firstChild);

  // WhatsApp button in the menu footer, using this page's own phone number
  var foot = menu.querySelector(".menu__foot");
  var tel = foot && foot.querySelector('a[href^="tel:"]');
  if (foot && tel) {
    var info = document.createElement("div");
    info.className = "menu__info";
    while (foot.firstChild) info.appendChild(foot.firstChild);
    foot.appendChild(info);
    var wa = document.createElement("a");
    wa.className = "btn btn--brand menu__wa";
    wa.href = "https://wa.me/" + tel.getAttribute("href").replace(/\D/g, "");
    wa.target = "_blank"; wa.rel = "noopener";
    wa.innerHTML = 'WhatsApp us <span class="arr">↗</span>';
    foot.appendChild(wa);
  }

  var box = wheel.querySelector(".wheel__nums");
  var ring = wheel.querySelector(".wheel__ring");
  var labelBox = wheel.querySelector(".wheel__label");
  var goLink = wheel.querySelector(".wheel__go");
  var tEl = wheel.querySelector(".wheel__t"), sEl = wheel.querySelector(".wheel__s");
  var hint = wheel.querySelector(".wheel__hint");

  var btns = items.map(function (it, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "wheel__n";
    b.textContent = it.num;
    b.setAttribute("aria-label", "Show " + it.text);
    b.addEventListener("click", function () { if (i === active) location.href = it.href; else go(i); });
    box.appendChild(b);
    return b;
  });

  /* ---------- geometry ---------- */
  var STEP = 16;            // degrees between pages on the arc
  var R = 500, cx = 0, cy = 0, arcX = 80;
  var st = { rot: active, last: active };
  function geom() {
    var W = menu.clientWidth || window.innerWidth, H = menu.clientHeight || window.innerHeight;
    var wide = W > 1024;
    R = wide ? Math.max(H * 0.85, 520) : Math.max(H * 0.6, 380);
    arcX = wide ? W * 0.3 : Math.min(W * 0.2, 170);
    cx = arcX - R; cy = H * 0.5;
    ring.style.width = ring.style.height = R * 2 + "px";
    ring.style.left = cx - R + "px";
    ring.style.top = cy - R + "px";
    labelBox.style.left = arcX + (wide ? 120 : 74) + "px";
    hint.textContent = wide ? "Scroll or use the arrow keys to turn · click the name to open" : "Swipe to turn · tap the name to open";
  }

  function render() {
    var v = Math.abs(st.rot - st.last);
    st.last = st.rot;
    var blur = reduce ? 0 : Math.min(6, v * 55);
    btns.forEach(function (b, i) {
      var th = (i - st.rot) * STEP, rad = th * Math.PI / 180, r2 = R + 30;
      var x = cx + r2 * Math.cos(rad), y = cy + r2 * Math.sin(rad);
      var d = Math.abs(i - st.rot);
      b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%) rotate(" + th.toFixed(2) + "deg)";
      b.style.opacity = Math.max(0, 1 - d / 3).toFixed(3);
      b.style.filter = blur > 0.3 ? "blur(" + blur.toFixed(1) + "px)" : "";
      b.classList.toggle("is-on", d < 0.5);
      b.tabIndex = d < 2.5 ? 0 : -1;
    });
  }

  /* ---------- label ---------- */
  var labelTl = null;
  function fillLabel(i) {
    tEl.textContent = items[i].text;
    sEl.innerHTML = items[i].sub + ' <span aria-hidden="true">↗</span>';
    goLink.href = items[i].href;
    goLink.setAttribute("aria-label", "Go to " + items[i].text);
    if (items[i].href === here) goLink.setAttribute("aria-current", "page"); else goLink.removeAttribute("aria-current");
  }
  function setLabel(i, dir) {
    if (!G || reduce) { fillLabel(i); return; }
    if (labelTl) labelTl.kill();
    labelTl = G.timeline()
      .to([tEl, sEl], { y: -28 * dir, opacity: 0, filter: "blur(6px)", duration: 0.22, ease: "power2.in" })
      .add(function () { fillLabel(i); })
      .fromTo([tEl, sEl], { y: 28 * dir, opacity: 0, filter: "blur(6px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.6, ease: "expo.out", stagger: 0.05, clearProps: "filter" });
  }

  /* ---------- turning ---------- */
  var spin = null;
  function turnTo(target, dur) {
    if (spin) spin.kill();
    if (!G || reduce) { st.rot = target; st.last = target; render(); return; }
    spin = G.to(st, { rot: target, duration: dur, ease: "expo.out", onUpdate: render, onComplete: function () { st.last = st.rot; render(); } });
  }
  function go(i) {
    i = Math.max(0, Math.min(items.length - 1, i));
    if (i === active) return;
    var dir = i > active ? 1 : -1;
    active = i;
    turnTo(i, 0.9);
    setLabel(i, dir);
  }

  // scroll wheel / trackpad
  var acc = 0, lastStep = 0;
  menu.addEventListener("wheel", function (e) {
    if (!menu.classList.contains("is-open")) return;
    e.preventDefault();
    acc += e.deltaY;
    var now = Date.now();
    if (Math.abs(acc) > 40 && now - lastStep > 280) { go(active + (acc > 0 ? 1 : -1)); acc = 0; lastStep = now; }
  }, { passive: false });

  // swipe up / down
  var ty = null;
  wheel.addEventListener("touchstart", function (e) { ty = e.touches[0].clientY; }, { passive: true });
  wheel.addEventListener("touchmove", function (e) { if (ty !== null) e.preventDefault(); }, { passive: false });
  wheel.addEventListener("touchend", function (e) {
    if (ty === null) return;
    var dy = e.changedTouches[0].clientY - ty; ty = null;
    if (Math.abs(dy) > 36) go(active + (dy < 0 ? 1 : -1));
  });

  document.addEventListener("keydown", function (e) {
    if (!menu.classList.contains("is-open")) return;
    if (e.key === "ArrowDown") { e.preventDefault(); go(active + 1); }
    if (e.key === "ArrowUp") { e.preventDefault(); go(active - 1); }
  });

  /* ---------- opening: the wheel spins in and settles on this page ---------- */
  function onOpen() {
    geom();
    active = items.findIndex ? Math.max(0, items.findIndex(function (it) { return it.href === here; })) : active;
    fillLabel(active);
    if (G && !reduce) {
      st.rot = active - 2.4; st.last = st.rot; render();
      turnTo(active, 1.3);
      G.fromTo(ring, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.2, ease: "expo.out" });
      G.fromTo([tEl, sEl], { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 1, delay: 0.25, ease: "expo.out", stagger: 0.06 });
      G.fromTo(menu.querySelectorAll(".menu__foot > *, .wheel__hint"), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, delay: 0.35, ease: "expo.out", stagger: 0.06 });
    } else { st.rot = active; st.last = active; render(); }
  }
  new MutationObserver(function () {
    var open = menu.classList.contains("is-open");
    if (open && !menu.__open) onOpen();
    menu.__open = open;
  }).observe(menu, { attributes: true, attributeFilter: ["class"] });

  window.addEventListener("resize", function () { geom(); render(); });
  geom(); fillLabel(active); render();
})();
