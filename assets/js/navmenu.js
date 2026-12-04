/* Header dropdown menus (e.g. "HSVP"): click / tap to open, closes on outside click or Esc */
(function () {
  var dds = document.querySelectorAll(".nav-dd");
  if (!dds.length) return;
  function close(except) {
    dds.forEach(function (d) { if (d !== except) { d.classList.remove("open"); d.querySelector(".nav-dd__btn").setAttribute("aria-expanded", "false"); } });
  }
  dds.forEach(function (d) {
    var b = d.querySelector(".nav-dd__btn");
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !d.classList.contains("open");
      close(d); d.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".nav-dd")) close(null); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(null); });
})();
