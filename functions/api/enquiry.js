/**
 * Cloudflare Pages Function  –  POST /api/enquiry
 * Anjani Real Heights website enquiry forms (homepage + Maps page)
 *
 * What it does:
 *   1. Checks the data (and blocks simple spam bots)
 *   2. Saves the lead in the D1 database   (binding name: DB)
 *   3. Emails the lead to updates@anjanirealheights.com via Brevo
 *      (secret: BREVO_API_KEY, optional vars: LEAD_TO, LEAD_FROM)
 *
 * It works even if only one of DB / BREVO_API_KEY is set up.
 * If neither works it returns an error, and the website falls back to EmailJS / WhatsApp.
 */

import "../../assets/js/phone.js";   // shared number rules -> globalThis.arhPhone

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const clean = (v, max = 200) => String(v ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, max);

const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function onRequestPost({ request, env }) {
  // JSON from our page script, or a normal POST when JavaScript did not load (no data ever goes in the URL)
  const ct = request.headers.get("Content-Type") || "";
  const isForm = !ct.includes("application/json");
  let body;
  try {
    body = isForm ? Object.fromEntries((await request.formData()).entries()) : await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request" }, 400);
  }
  // Plain form posts get a thank-you / error page instead of JSON
  const done = (ok, status) =>
    isForm ? Response.redirect(new URL(ok ? "/thank-you/" : "/enquiry-not-sent/", request.url).toString(), 303)
           : json(ok ? { ok: true } : { ok: false, error: status === 429 ? "Too many enquiries" : "Not accepted" }, status || (ok ? 200 : 400));

  // Spam checks: hidden field filled, or a script-sent form submitted in under 3 seconds.
  // Nothing is saved, and the reply says so (no false "received").
  if (body.website || (body.elapsedMs !== undefined && Number(body.elapsedMs) < 3000)) return done(false, 400);
  // Cloudflare Turnstile (bot check) — only when the secret is set in Pages > Settings > Variables (TURNSTILE_SECRET)
  if (env.TURNSTILE_SECRET) {
    let human = false;
    try {
      const fd = new FormData();
      fd.append("secret", env.TURNSTILE_SECRET);
      fd.append("response", String(body["cf-turnstile-response"] || body.turnstile || ""));
      const ipv = request.headers.get("CF-Connecting-IP"); if (ipv) fd.append("remoteip", ipv);
      const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd });
      human = !!(await v.json()).success;
    } catch (e) { console.log("turnstile verify error", e && e.message); }
    if (!human) return isForm ? done(false, 400) : json({ ok: false, error: "captcha" }, 400);
  }
  if (!body.type && body.leadType) body.type = body.leadType;
  if (isForm && body.source === "maps") body.message = (body.message ? body.message + "\n\n" : "") + "(Sent from the Maps page)";

  // Full number with country code, e.g. +919306766244. Forms without a country list (Maps page) mean India.
  const phone = globalThis.arhPhone.parse(clean(body.phone, 40), clean(body.phoneCountry, 2) || "IN");

  const lead = {
    type: body.type === "sell" ? "sell" : "buy",
    name: clean(body.name, 80),
    phone: phone.e164,
    email: clean(body.email, 120),
    propertyType: clean(body.propertyType, 60),
    area: clean(body.area, 120),
    size: clean(body.size, 60),
    budget: clean(body.budget, 60),
    message: clean(body.message, 1000),
    page: clean(body.page, 200),
  };

  if (lead.name.length < 2 || !phone.ok || !lead.propertyType) {
    return isForm ? done(false, 400) : json({ ok: false, error: "Please check name, phone and property type" }, 400);
  }

  const now = new Date();
  const ist = now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  const ip = request.headers.get("CF-Connecting-IP") || "";
  let saved = false;
  let emailed = false;

  // Rate limit (uses the leads table): max 3 enquiries per IP in 10 minutes, and 3 per mobile number in 24 hours
  // Older leads were saved as 10 digits without +91, so both forms are counted
  const oldPhone = phone.country.iso === "IN" ? phone.national : lead.phone;
  if (env.DB) {
    try {
      const since10 = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
      const since24 = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const r = await env.DB.prepare(
        "SELECT (SELECT COUNT(*) FROM leads WHERE ip = ?1 AND created_at > ?2) AS byIp, (SELECT COUNT(*) FROM leads WHERE phone IN (?3, ?5) AND created_at > ?4) AS byPhone"
      ).bind(ip, since10, lead.phone, since24, oldPhone).first();
      if (r && (r.byIp >= 3 || r.byPhone >= 3)) return done(false, 429);
    } catch (e) {
      console.log("rate-limit check skipped", e && e.message);   // table not created yet -> first lead
    }
  }

  // 1) Save to D1
  if (env.DB) {
    try {
      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS leads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          created_at TEXT NOT NULL,
          type TEXT, name TEXT, phone TEXT, email TEXT,
          property_type TEXT, area TEXT, size TEXT, budget TEXT,
          message TEXT, page TEXT, ip TEXT,
          status TEXT DEFAULT 'new'
        )`
      ).run();
      await env.DB.prepare(
        `INSERT INTO leads (created_at, type, name, phone, email, property_type, area, size, budget, message, page, ip)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
      )
        .bind(now.toISOString(), lead.type, lead.name, lead.phone, lead.email, lead.propertyType,
              lead.area, lead.size, lead.budget, lead.message, lead.page, ip)
        .run();
      saved = true;
    } catch (e) {
      console.log("D1 error", e && e.message);
    }
  }

  // 2) Email via Brevo
  if (env.BREVO_API_KEY) {
    const sell = lead.type === "sell";
    const rows = [
      ["Enquiry", sell ? "SELL" : "BUY"],
      ["Name", lead.name],
      ["Phone", lead.phone],
      ["Property type", lead.propertyType],
      [sell ? "Location / Plot" : "Preferred area", lead.area || "-"],
      ["Size", lead.size || "-"],
      [sell ? "Expected price" : "Budget", lead.budget || "-"],
      ["Email", lead.email || "-"],
      ["Message", lead.message || "-"],
      ["Received", ist],
    ];
    const html =
      `<h2 style="font-family:Arial;color:#0066B3">New ${sell ? "SELL" : "BUY"} enquiry from website</h2>` +
      `<table cellpadding="8" style="font-family:Arial;font-size:14px;border-collapse:collapse">` +
      rows.map(([k, v]) => `<tr><td style="border:1px solid #ddd;background:#f5f8fc"><b>${esc(k)}</b></td><td style="border:1px solid #ddd">${esc(v)}</td></tr>`).join("") +
      `</table>` +
      `<p style="font-family:Arial"><a href="tel:${lead.phone}">Call ${lead.phone}</a> &nbsp;|&nbsp; ` +
      `<a href="https://wa.me/${lead.phone.slice(1)}">WhatsApp ${lead.phone}</a></p>`;

    const payload = {
      sender: { name: "ARH Website", email: env.LEAD_FROM || "updates@anjanirealheights.com" },
      to: [{ email: env.LEAD_TO || "updates@anjanirealheights.com", name: "Anjani Real Heights" }],
      subject: `New ${sell ? "SELL" : "BUY"} enquiry: ${lead.name} (${lead.phone}) – ${lead.propertyType}`,
      htmlContent: html,
    };
    if (lead.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
      payload.replyTo = { email: lead.email, name: lead.name };
    }
    try {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload),
      });
      emailed = r.ok;
      if (!r.ok) console.log("Brevo error", r.status, await r.text());
    } catch (e) {
      console.log("Brevo fetch error", e && e.message);
    }
  }

  if (!saved && !emailed) return isForm ? done(false, 503) : json({ ok: false, error: "Not saved" }, 503);
  return isForm ? done(true) : json({ ok: true, saved, emailed });
}
