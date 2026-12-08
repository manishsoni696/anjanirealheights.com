/* Blog article: highlight the current section in the contents, close the contents box on phones after a tap */
(function () {
  var toc = document.querySelector(".b-toc"); if (!toc) return;
  var det = toc.querySelector("details"), links = toc.querySelectorAll(".toc a");
  var small = window.matchMedia("(max-width: 980px)");
  if (small.matches) det.removeAttribute("open");
  links.forEach(function (a) { a.addEventListener("click", function () { if (small.matches) det.removeAttribute("open"); }); });
  if (!("IntersectionObserver" in window)) return;
  var map = {}; links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove("is-on"); });
      var a = map[e.target.id]; if (!a) return;
      a.classList.add("is-on");
      if (!small.matches) { var s = toc.closest(".b-side"); if (s && (a.offsetTop < s.scrollTop || a.offsetTop > s.scrollTop + s.clientHeight - 40)) s.scrollTop = a.offsetTop - 60; }
    });
  }, { rootMargin: "-20% 0px -70% 0px" });
  document.querySelectorAll(".bs[id]").forEach(function (s) { io.observe(s); });
})();
