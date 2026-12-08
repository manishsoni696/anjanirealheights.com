/* Blog article: highlight the section being read in the contents, close the contents box on phones after a tap */
(function () {
  var toc = document.querySelector(".b-toc"); if (!toc) return;
  var det = toc.querySelector("details"), links = [].slice.call(toc.querySelectorAll(".toc a"));
  var small = window.matchMedia("(max-width: 980px)");
  if (small.matches) det.removeAttribute("open");
  links.forEach(function (a) { a.addEventListener("click", function () { if (small.matches) det.removeAttribute("open"); }); });
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var side = toc.closest(".b-side"), cur = -1, tick = false;
  function update() {
    tick = false;
    var i = 0;
    for (var k = 0; k < secs.length; k++) if (secs[k] && secs[k].getBoundingClientRect().top < 140) i = k;
    if (i === cur) return;
    cur = i;
    links.forEach(function (a, k) { a.classList.toggle("is-on", k === i); });
    if (!small.matches && side) { var a = links[i]; if (a.offsetTop < side.scrollTop || a.offsetTop > side.scrollTop + side.clientHeight - 40) side.scrollTop = a.offsetTop - 60; }
  }
  window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();
