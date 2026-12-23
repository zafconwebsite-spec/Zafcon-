/* Zafcon brand layer, from the company profile (PQ document):
   - the last word of each section heading in bold brand teal ("Our Vision", "Installation & Maintenance")
   - angled teal glass panels over photo heroes, like the profile's cover */
(function () {
  "use strict";
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- keyword in headings ---------- */
  $$("main h2.h2, main h2.sh__t, main h2.sans-h, main h2.logos__t, main h2.display").forEach(function (h) {
    var words = $$(".w", h);
    if (words.length > 1) { words[words.length - 1].classList.add("kw"); return; }
    // not split into word spans: wrap the last word of the last text node
    var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, null), last = null, n;
    while ((n = walker.nextNode())) if (n.textContent.trim()) last = n;
    if (!last) return;
    var m = last.textContent.match(/^([\s\S]*\s)(\S+)(\s*)$/);
    if (!m) return;
    var kw = document.createElement("span");
    kw.className = "kw"; kw.textContent = m[2];
    var frag = document.createDocumentFragment();
    frag.appendChild(document.createTextNode(m[1])); frag.appendChild(kw);
    if (m[3]) frag.appendChild(document.createTextNode(m[3]));
    last.parentNode.replaceChild(frag, last);
  });

})();
