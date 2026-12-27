/* =========================
FILE: script.js - Anjani Real Heights
========================= */
const PHONE_WA = "919306766244";

/* EmailJS is loaded only when someone submits the form (keeps page fast) */
function loadEmailJS() {
  if (window.emailjs) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    sc.onload = resolve;
    sc.onerror = reject;
    document.head.appendChild(sc);
  });
}
const EMAIL_TO = "contact@anjanirealheights.com";

// Set current year in footer
document.getElementById("year").textContent = new Date().getFullYear();

/* ==================== MOBILE MENU ==================== */
function setMenuIcon(icon, isOpen) {
  const use = icon.querySelector("use");
  if (use) use.setAttribute("href", isOpen ? "#i-times" : "#i-bars");
}
const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");
const nav = document.querySelector(".nav");

if (mobileMenuToggle && nav) {
  mobileMenuToggle.addEventListener("click", () => {
    nav.classList.toggle("active");
    const isOpen = nav.classList.contains("active");
    mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));

    // Change icon
    const icon = mobileMenuToggle.querySelector("i");
    if (icon) {
      setMenuIcon(icon, isOpen);
    }
  });

  // Close menu when clicking nav links
  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("active");
      mobileMenuToggle.setAttribute("aria-expanded", "false");
      const icon = mobileMenuToggle.querySelector("i");
      if (icon) {
        setMenuIcon(icon, false);
      }
    });
  });

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
      nav.classList.remove("active");
      mobileMenuToggle.setAttribute("aria-expanded", "false");
      const icon = mobileMenuToggle.querySelector("i");
      if (icon) {
        setMenuIcon(icon, false);
      }
    }
  });
}

/* ==================== HEADER SCROLL EFFECT ==================== */
const header = document.querySelector(".header");

window.addEventListener("scroll", () => {
  const currentScroll = window.pageYOffset;

  if (currentScroll > 50) {
    header.classList.add("scrolled");
  } else {
    header.classList.remove("scrolled");
  }
});

/* ==================== SCROLL-TRIGGERED FADE-IN ANIMATIONS ==================== */
const fadeInElements = document.querySelectorAll(
  ".section-header, .location-card, .service-card, .why-card, .news-card, .team-card, .map-download-card, .contact-card, .consultation-feature, .stat-card, .news-subscribe, .areas-showcase, .seo-content"
);

fadeInElements.forEach((el) => {
  el.classList.add("fade-in-element");
});

const fadeInObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        fadeInObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
  }
);

fadeInElements.forEach((el) => {
  fadeInObserver.observe(el);
});

/* ==================== STATS COUNTER ANIMATION ==================== */
function animateCounter(element, target, duration = 1000) {
  const startTime = performance.now();
  const startValue = 0;

  function updateCounter(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.max(0, Math.min(elapsed / duration, 1));

    // Ease-out function
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const currentValue = Math.floor(startValue + (target - startValue) * easeOut);

    // Check if target contains "+" suffix
    const suffix = element.dataset.suffix || "";
    element.textContent = currentValue + suffix;

    if (progress < 1) {
      requestAnimationFrame(updateCounter);
    } else {
      element.textContent = target + suffix;
    }
  }

  requestAnimationFrame(updateCounter);
}

const statCards = document.querySelectorAll(".stat-num");
const statsObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const text = el.textContent.trim();

        // Extract number and suffix
        const match = text.match(/^(\d+)(.*)$/);
        if (match) {
          const number = parseInt(match[1], 10);
          const suffix = match[2] || "";
          el.dataset.suffix = suffix;
          animateCounter(el, number, 1000);
        }

        statsObserver.unobserve(el);
      }
    });
  },
  {
    threshold: 0.5
  }
);

statCards.forEach((el) => {
  statsObserver.observe(el);
});

/* ==================== FLOATING WHATSAPP TOOLTIP ==================== */
const waFloat = document.querySelector(".waFloat");
if (waFloat) {
  // Create tooltip element
  const tooltip = document.createElement("span");
  tooltip.className = "wa-tooltip";
  tooltip.textContent = "Need help?";
  tooltip.setAttribute("aria-hidden", "true");   // the link already has its own label
  waFloat.appendChild(tooltip);

  // Mobile: Show tooltip for 3 seconds on page load
  const isMobile = window.innerWidth <= 768;
  if (isMobile) {
    setTimeout(() => {
      tooltip.classList.add("mobile-show");
      setTimeout(() => {
        tooltip.classList.remove("mobile-show");
      }, 3000);
    }, 1500);
  }
}

/* ==================== PHASE 2: SECTION DIVIDERS ==================== */
(function() {
  // Add section dividers between major sections
  const sections = document.querySelectorAll('.hsvp-section, .services-section, .why-section, .news-section, .team-section, .maps-section');

  sections.forEach(section => {
    const divider = document.createElement('div');
    divider.className = 'section-divider fade-in-element';
    section.insertBefore(divider, section.firstChild);
  });

  // Observe dividers for animation
  const dividers = document.querySelectorAll('.section-divider');
  const dividerObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          dividerObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  dividers.forEach(d => dividerObserver.observe(d));
})();

/* ==================== OFFICE PHOTO SLIDER ==================== */
(function () {
  const slider = document.getElementById("officeSlider");
  if (!slider) return;
  const slides = slider.querySelectorAll(".office-slide");
  const dots = slider.querySelectorAll(".office-dot");
  if (slides.length < 2) return;
  let i = 0, timer = null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Photos 2 and 3 wait in data-src, so they do not slow down the first photo
  function loadRest() {
    slides.forEach((s) => { if (s.dataset.src) { s.src = s.dataset.src; s.removeAttribute("data-src"); } });
  }
  const ready = (s) => s.complete && s.naturalWidth > 0;

  function show(n) {
    const next = slides[(n + slides.length) % slides.length];
    if (!ready(next)) return;   // never show an empty slide
    slides[i].classList.remove("is-active"); if (dots[i]) { dots[i].classList.remove("is-active"); dots[i].removeAttribute("aria-current"); }
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("is-active"); if (dots[i]) { dots[i].classList.add("is-active"); dots[i].setAttribute("aria-current", "true"); }
  }
  function start() { if (!reduce && !timer) timer = setInterval(() => show(i + 1), 4500); }
  function stop() { clearInterval(timer); timer = null; }

  let wanted = -1;   // dot tapped before its photo arrived
  dots.forEach((d, n) => d.addEventListener("click", () => {
    stop(); loadRest();
    wanted = ready(slides[n]) ? -1 : n;
    show(n); start();
  }));
  slides.forEach((s, n) => s.addEventListener("load", () => {
    if (wanted === n) { wanted = -1; stop(); show(n); start(); }
  }));
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  // after the page has finished loading: fetch the other photos, then start the slider
  function begin() { loadRest(); start(); }
  if (document.readyState === "complete") begin(); else window.addEventListener("load", begin);
})();

/* ==================== ENQUIRY FORM (Buy / Sell) ====================
   1) Sends to our Cloudflare function  /api/enquiry  (saves lead + emails us)
   2) If that is not available, falls back to EmailJS
   3) If that also fails, shows a WhatsApp link with the details filled in        */
const EMAILJS_CONFIG = {
  SERVICE_ID: "service_3bwp5a8",
  TEMPLATE_ID: "template_794vzd3",
  PUBLIC_KEY: "XhBKoKaRw3FZ02AeW"
};

const enquiryForm = document.getElementById("enquiryForm");
const formStatus = document.getElementById("formStatus");
const formLoadedAt = Date.now();

function setStatus(text, ok) {
  if (!formStatus) return;
  formStatus.textContent = text;
  formStatus.classList.toggle("is-ok", !!ok);
  formStatus.classList.toggle("is-err", !ok);
}

/* ---------- Mobile number + country code (rules: assets/js/phone.js) ---------- */
const phoneRules = window.arhPhone;
const phoneEl = document.getElementById("phone");
const phoneCountryEl = document.getElementById("phoneCountry");
const phoneErrorEl = document.getElementById("phoneError");
let phoneUnknown = false;   // pasted "+" code that is not in our list

function readPhone() {
  const r = phoneRules.parse(phoneEl.value, phoneCountryEl.value);
  if (phoneUnknown) { r.ok = false; r.e164 = ""; r.unknown = true; }
  return r;
}

function showPhoneError(on) {
  const r = on ? readPhone() : null;
  const bad = !!r && !r.ok;
  phoneErrorEl.textContent = bad ? phoneRules.error(r) : "";
  phoneEl.classList.toggle("is-invalid", bad);
  if (bad) phoneEl.setAttribute("aria-invalid", "true"); else phoneEl.removeAttribute("aria-invalid");
}

if (enquiryForm && phoneRules && phoneEl && phoneCountryEl) {
  const codeText = document.getElementById("phoneCode");
  let last = "";

  // Build the country list: common countries first, then the rest A to Z
  const groups = [["Common countries", phoneRules.list.slice(0, phoneRules.top)], ["All other countries", phoneRules.list.slice(phoneRules.top)]];
  phoneCountryEl.textContent = "";
  groups.forEach(([label, items]) => {
    const g = document.createElement("optgroup");
    g.label = label;
    items.forEach((c) => g.appendChild(new Option(c.name + " (+" + c.dial + ")", c.iso, c.iso === "IN", c.iso === "IN")));
    phoneCountryEl.appendChild(g);
  });

  const syncCountry = () => {
    const c = phoneRules.get(phoneCountryEl.value);
    codeText.textContent = "+" + c.dial;
    phoneEl.placeholder = phoneRules.hint(c);
  };

  const onPhoneInput = (e) => {
    const raw = phoneEl.value;
    const grew = raw.length - last.length;
    const pasted = grew > 1 || !e || !e.inputType || /^insert(FromPaste|FromDrop|Replacement)/.test(e.inputType);
    let digits = raw.replace(/\D/g, "");

    // One more key than the country allows: ignore that key (pasted digits are never cut)
    if (!pasted && grew > 0 && digits.length > last.length && digits.length > phoneRules.room(digits, phoneCountryEl.value)) digits = last;

    const caret = raw.slice(0, phoneEl.selectionStart).replace(/\D/g, "").length;
    const r = phoneRules.parse(pasted ? raw : digits, phoneCountryEl.value);
    phoneUnknown = r.unknown;
    if (r.country.iso !== phoneCountryEl.value) { phoneCountryEl.value = r.country.iso; syncCountry(); }
    if (raw !== r.national) {
      phoneEl.value = r.national;
      const at = r.national === digits ? Math.min(caret, digits.length) : r.national.length;
      if (document.activeElement === phoneEl) phoneEl.setSelectionRange(at, at);
    }
    last = r.national;
    showPhoneError(!!last && (pasted || !!phoneErrorEl.textContent));
  };

  phoneEl.addEventListener("input", onPhoneInput);
  phoneEl.addEventListener("blur", () => showPhoneError(!!phoneEl.value));
  phoneCountryEl.addEventListener("change", () => {
    phoneUnknown = false;
    syncCountry();
    const r = readPhone();   // e.g. a leading 0 may now be removable
    if (r.ok && r.country.iso === phoneCountryEl.value) phoneEl.value = last = r.national;
    showPhoneError(!!phoneEl.value);
  });
  enquiryForm.addEventListener("reset", () => setTimeout(() => {
    last = ""; phoneUnknown = false; syncCountry(); showPhoneError(false);
  }));
  syncCountry();
  if (phoneEl.value) onPhoneInput();   // number already filled in by the browser
}

/* ---------- Errors just below the other fields ---------- */
const fieldChecks = {
  name: (v) => (v.length < 2 ? "Please enter your name" : ""),
  ptype: (v) => (v ? "" : "Please select a property type"),
  email: (v) => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Please check your email address, or leave it empty")
};

function checkField(id, on = true) {
  const el = document.getElementById(id);
  const msg = on ? fieldChecks[id](el.value.trim()) : "";
  document.getElementById(id + "Error").textContent = msg;
  el.classList.toggle("is-invalid", !!msg);
  if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  return !msg;
}

if (enquiryForm) {
  Object.keys(fieldChecks).forEach((id) => {
    const el = document.getElementById(id);
    // after an error, it goes away as soon as the field is right
    ["input", "change"].forEach((ev) => el.addEventListener(ev, () => { if (el.classList.contains("is-invalid")) checkField(id); }));
  });
  document.getElementById("email").addEventListener("blur", () => checkField("email"));
  enquiryForm.addEventListener("reset", () => {
    Object.keys(fieldChecks).forEach((id) => checkField(id, false));
    enquiryForm.querySelector(".form-more").open = false;
  });
}

function getLead() {
  const f = enquiryForm;
  const v = (name) => (f.elements[name] ? String(f.elements[name].value || "").trim() : "");
  return {
    type: v("leadType") || "buy",
    name: v("name"),
    phone: phoneRules ? readPhone().e164 : v("phone"),   // e.g. +919306766244
    phoneCountry: v("phoneCountry") || "IN",
    email: v("email"),
    propertyType: v("propertyType"),
    area: v("area"),
    size: v("size"),
    budget: v("budget"),
    message: v("message"),
    website: v("website"),
    elapsedMs: Date.now() - formLoadedAt,
    page: location.href
  };
}

function leadText(l) {
  const sell = l.type === "sell";
  return [
    sell ? "SELL enquiry – Anjani Real Heights website" : "BUY enquiry – Anjani Real Heights website",
    "Name: " + l.name,
    "Phone: " + l.phone,
    "Property type: " + (l.propertyType || "-"),
    (sell ? "Location / Plot: " : "Preferred area: ") + (l.area || "-"),
    "Size: " + (l.size || "-"),
    (sell ? "Expected price: " : "Budget: ") + (l.budget || "-"),
    "Email: " + (l.email || "-"),
    "Message: " + (l.message || "-")
  ].join("\n");
}

function waLink(l) {
  return "https://wa.me/" + PHONE_WA + "?text=" + encodeURIComponent(leadText(l));
}

async function sendViaEmailJS(l) {
  await loadEmailJS();
  emailjs.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });
  await emailjs.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
    to_email: EMAIL_TO,
    name: l.name,
    phone: l.phone,
    email: l.email || "Not provided",
    requirement: (l.type === "sell" ? "SELL – " : "BUY – ") + (l.propertyType || ""),
    message: leadText(l),
    source: "Website Lead (anjanirealheights.com)",
    timestamp: new Date().toLocaleString("en-IN")
  });
}

/* Cloudflare Turnstile: load the bot check only when the visitor starts filling the form */
(function () {
  var done = false;
  function load() {
    if (done) return; done = true;
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"; s.async = true; s.defer = true;
    document.head.appendChild(s);
  }
  window.arhTurnstileFor = function (form) {
    ["focusin", "pointerdown", "touchstart"].forEach(function (ev) { form.addEventListener(ev, load, { once: true, passive: true }); });
  };
  /* wait (max ~6 s) for the token, then return it ("" if none) */
  window.arhTurnstileToken = function (form) {
    load();
    return new Promise(function (res) {
      var n = 0, t = setInterval(function () {
        var el = form.querySelector('[name="cf-turnstile-response"]'), v = el ? el.value : "";
        if (v || ++n > 30) { clearInterval(t); res(v); }
      }, 200);
    });
  };
  window.arhTurnstileReset = function (form) {
    try { var w = form.querySelector(".cf-turnstile"); if (window.turnstile && w) window.turnstile.reset(w); } catch (e) {}
  };
})();

if (enquiryForm) {
  window.arhTurnstileFor(enquiryForm);
  // Change labels when switching Buy / Sell
  enquiryForm.querySelectorAll('input[name="leadType"]').forEach((r) =>
    r.addEventListener("change", () => {
      const mode = enquiryForm.elements.leadType.value === "sell" ? "sell" : "buy";
      enquiryForm.querySelectorAll("[data-buy]").forEach((el) => {
        const t = el.getAttribute("data-" + mode);
        if (el.tagName === "INPUT") el.placeholder = t; else el.textContent = t;
      });
    })
  );

  enquiryForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const l = getLead();
    const btn = enquiryForm.querySelector('button[type="submit"]');

    const bad = [];
    if (!checkField("name")) bad.push("name");
    if (!l.phone) bad.push("phone");
    if (phoneRules) showPhoneError(true);
    if (!checkField("ptype")) bad.push("ptype");
    if (!checkField("email")) bad.push("email");
    if (bad.length) {
      setStatus("", false);
      if (bad.includes("email")) enquiryForm.querySelector(".form-more").open = true;
      const first = document.getElementById(bad[0]);   // take the visitor to the first mistake
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "center" });
      return;
    }
    if (l.website) return; // spam bot

    btn.disabled = true;
    btn.classList.add("loading");
    setStatus("Sending your enquiry…", true);

    l.turnstile = await window.arhTurnstileToken(enquiryForm);
    let sent = false, refused = 0, why = "";
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(l)
      });
      sent = res.ok;
      if (res.status === 400 || res.status === 429) {   // server said no: don't pretend it was received
        refused = res.status;
        try { why = (await res.json()).error || ""; } catch (e) {}
      }
    } catch (err) { sent = false; }
    window.arhTurnstileReset(enquiryForm);

    if (refused) {
      btn.disabled = false;
      btn.classList.remove("loading");
      setStatus(refused === 429
        ? "We already have your enquiry from this number. For anything urgent, please call 93067 66244."
        : why === "captcha" ? "The security check did not complete. Please tap Send Enquiry again, or call 93067 66244."
        : "Please check your name, mobile number and property type, then try again.", false);
      return;
    }

    if (!sent) {
      try { await sendViaEmailJS(l); sent = true; } catch (err) { sent = false; }
    }

    btn.disabled = false;
    btn.classList.remove("loading");

    if (sent) {
      setStatus("✅ Thank you, " + l.name.split(" ")[0] + "! We have received your enquiry and will call you soon.", true);
      enquiryForm.reset();
      enquiryForm.elements.leadType[0].dispatchEvent(new Event("change"));
    } else {
      // A link to tap: browsers often block a window that opens by itself
      setStatus("Sorry, your enquiry could not be sent. Please send it on WhatsApp – your details are already filled in.", false);
      const a = document.createElement("a");
      a.className = "form-status__wa";
      a.href = waLink(l);
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "Send on WhatsApp";
      formStatus.appendChild(a);
    }
  });
}
