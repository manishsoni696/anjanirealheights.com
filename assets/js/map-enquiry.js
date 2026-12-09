/* Maps page enquiry form – sends to the existing /api/enquiry function
   (saves the lead in D1 and emails it). If that fails, opens WhatsApp. */
(function () {
  var form = document.getElementById("mapEnquiryForm");
  if (!form) return;
  var status = document.getElementById("meStatus");
  var loadedAt = Date.now();

  // "Sector / area" suggestions from the map cards already on the page
  var list = document.getElementById("meAreas");
  if (list) {
    var seen = {};
    document.querySelectorAll(".map-card__name").forEach(function (el) {
      var n = el.textContent.trim();
      if (n && !seen[n]) { seen[n] = 1; var o = document.createElement("option"); o.value = n; list.appendChild(o); }
    });
  }

  // Mobile field: digits only; "+91 98120 35682" or "098120..." pasted -> last 10 digits
  var phoneEl = document.getElementById("mePhone");
  phoneEl.addEventListener("input", function () {
    var d = phoneEl.value.replace(/\D/g, "");
    if (d.length > 10) d = d.slice(-10);
    if (d !== phoneEl.value) phoneEl.value = d;
  });

  // If the visitor searched for a sector above, use it as the area
  var search = document.getElementById("mapSearch"), areaEl = document.getElementById("meArea");
  if (search && areaEl) {
    areaEl.addEventListener("focus", function () {
      if (!areaEl.value && search.value.trim()) areaEl.value = search.value.trim();
    });
  }

  // Top "Request a call back" button: scroll to the form and put the cursor in the name box
  var jump = document.getElementById("meJump");
  if (jump) jump.addEventListener("click", function (e) {
    e.preventDefault();
    document.getElementById("enquiry").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(function () { document.getElementById("meName").focus({ preventScroll: true }); }, 600);
  });

  function say(text, ok) {
    status.textContent = text;
    status.className = "me-status " + (ok ? "is-ok" : "is-err");
  }
  function val(name) {
    var el = form.elements[name];
    return el ? String(el.value || "").trim() : "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });

    var lead = {
      type: val("leadType") === "sell" ? "sell" : "buy",
      name: val("name"),
      phone: val("phone").replace(/\D/g, "").slice(-10),
      area: val("area"),
      propertyType: val("propertyType"),
      message: (val("message") ? val("message") + "\n\n" : "") + "(Sent from the Maps page)",
      website: val("website"),
      elapsedMs: Date.now() - loadedAt,
      page: location.href
    };

    var bad = [];
    if (lead.name.length < 2) bad.push("meName");
    if (!/^[6-9]\d{9}$/.test(lead.phone)) bad.push("mePhone");
    if (!lead.propertyType) bad.push("meType");
    if (bad.length) {
      bad.forEach(function (id) { document.getElementById(id).classList.add("is-invalid"); });
      say("Please add your name, a 10-digit mobile number and the property type.", false);
      document.getElementById(bad[0]).focus();
      return;
    }
    if (lead.website) return; // spam bot

    var btn = form.querySelector(".me-submit");
    btn.disabled = true;
    say("Sending…", true);

    // WhatsApp message used only if the send fails
    var waText = (lead.type === "sell" ? "SELL" : "BUY") + " enquiry from the Maps page\n" +
      "Name: " + lead.name + "\nPhone: " + lead.phone +
      "\nProperty type: " + lead.propertyType + "\nArea: " + (lead.area || "-") +
      (val("message") ? "\nMessage: " + val("message") : "");
    var waUrl = "https://wa.me/919306766244?text=" + encodeURIComponent(waText);

    fetch("/api/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead)
    })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; })
      .then(function (ok) {
        btn.disabled = false;
        if (ok) {
          say("Thank you, " + lead.name.split(" ")[0] + "! We have your enquiry and will call you soon.", true);
          form.reset();
        } else {
          say("Almost done! WhatsApp is opening with your details. Just tap Send.", true);
          var w = window.open(waUrl, "_blank");
          if (!w) location.href = waUrl;
        }
      });
  });
})();
