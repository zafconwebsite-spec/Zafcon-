/* Projects stack: as the next card slides up, the one under it shrinks a little and dims (like harisand.co).
   Plain sticky positioning does the stacking, so the cards still stack without this script. */
(function () {
  "use strict";
  var G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var stacks = document.querySelectorAll(".stack");
  Array.prototype.forEach.call(stacks, function (stack) {
    var items = stack.querySelectorAll(".stk"), n = items.length;
    Array.prototype.forEach.call(items, function (item, i) {
      var card = item.querySelector(".stk__card"), img = item.querySelector(".stk__img img"), title = item.querySelector(".stk__t");
      // photo settles and the title rises as the card arrives
      G.fromTo(img, { scale: 1.2 }, { scale: 1.04, ease: "none", scrollTrigger: { trigger: item, start: "top bottom", end: "top 20%", scrub: true } });
      if (title) G.from(title, { yPercent: 60, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: item, start: "top 60%", once: true } });
      if (i === n - 1) return;
      // pushed back while the next card covers it
      G.to(card, { scale: 1 - (n - 1 - i) * 0.05 - 0.02, "--dim": 0.5, ease: "none",
        scrollTrigger: { trigger: items[i + 1], start: "top bottom", end: "top 25%", scrub: true } });
    });
  });
})();
