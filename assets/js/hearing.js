/* HSVP Hearing Set (transfer documents) generator – everything runs in the browser, nothing is sent to a server */
(function () {
  "use strict";
  var form = document.getElementById("hsForm");
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  /* jsPDF measures with kerning but draws without it; measure without kerning so words never touch */
  var NK = { kerning: {} };
  var preview = $("deedPreview");

  /* ---------- helpers ---------- */
  function up(s) { return String(s || "").trim().replace(/\s+/g, " ").toUpperCase(); }
  function blank(v, n) { v = up(v); return v || new Array(n || 12).join("_"); }
  var ready = false, onCh = function () { if (ready) render(); };
  var lists = {
    s: window.ARHPeople({ box: "sellerList", addBtn: "addSeller", prefix: "s", label: "Seller", onChange: onCh }),
    b: window.ARHPeople({ box: "buyerList", addBtn: "addBuyer", prefix: "b", label: "Purchaser", onChange: onCh })
  };
  function party(pre) {
    var ps = lists[pre].list().map(function (p) { return { name: blank(p.name, 20), rel: p.rel + " " + blank(p.relName, 16) }; }), n = ps.length;
    var addr = blank($(pre + "Addr").value, 30);
    var full = ps.map(function (p) { return p.name + " " + p.rel; }).join(" AND ") + (n === 2 ? " BOTH" : n > 2 ? " ALL" : "") + " R/O " + addr;
    return { people: ps, addr: addr, full: full };
  }

  function kind() { var r = form.querySelector('input[name="hKind"]:checked'); return r ? r.value : "PLOT"; }
  function syncKind() {
    var k = kind(), t = k.charAt(0) + k.slice(1).toLowerCase();
    $("hPlotLbl").firstChild.nodeValue = t + " no. ";
    $("hUseLbl").textContent = t + " use";
  }
  form.addEventListener("change", function (e) { if (e.target.name === "hKind") { syncKind(); if (kind() === "SHOP") $("hUse").value = "commercial"; render(); } });
  function data() {
    var city = up($("hOffice").value) || "HISAR";
    var cityT = city; /* everything the user fills or picks is printed in CAPITAL letters */
    return {
      seller: party("s"), buyer: party("b"),
      kind: kind(), k: kind().toLowerCase(),
      plot: kind() + " NO. - " + blank($("hPlot").value, 8) + ", SECTOR - " + blank($("hSector").value, 6) + ", " + city,
      area: up($("hArea").value) || "______",
      use: ($("hUse").value || "residential").toUpperCase(),
      year: up($("hYear").value) || "20__",
      city: city, cityT: cityT,
      w1: { name: blank($("hw1Name").value, 24), addr: blank($("hw1Addr").value, 24) },
      w2: { name: blank($("hw2Name").value, 24), addr: blank($("hw2Addr").value, 24) },
      space: $("hSpace").checked
    };
  }

  /* ---------- document text (format of the HSVP transfer "hearing set") ---------- */
  function blocks(d) {
    var B = [], p = function (text, o) { o = o || {}; o.text = text; B.push(o); };
    var brk = function () { B.push({ brk: true }); };
    var S = d.seller.full, T = d.buyer.full;

    /* 1. covering letter */
    p("To", { gap: 6 });
    p("The Estate Officer,", { indent: true, gap: 2 });
    p("Haryana Shehri Vikas Pradhikaran,", { indent: true, gap: 2 });
    p(d.cityT + ".", { indent: true, gap: 18 });
    p("SUB: - " + d.plot + ".", { bold: true, gap: 18 });
    p("Sir,", { gap: 4 });
    p("Most respectfully, it is stated that I/We am/are enclosing herewith the following documents as desired vide your letter under reference.", { align: "justify", gap: 10 });
    ["Indemnity Bond.", "Original Permission Letters.", "Affidavit by the transferee.", "Affidavit by the transferor.", "Copies of Identity proof.", "Sale Deed."]
      .forEach(function (t, i) { p(t, { num: "ABCDEF"[i] + ".", gap: 2 }); });
    B[B.length - 1].gap = 14;
    p("I/We, therefore, request your good self that the said " + d.k + " may kindly be transferred in the name/names of " + T + ".", { align: "justify", gap: 18 });
    p("Thank You.", { align: "center", gap: 24 });
    p("Sincerely", { align: "right", gap: 4 });
    p("Place: " + d.cityT + ".", { gap: 40 });
    d.seller.people.forEach(function (s) { p(s.name, { sig: true, bold: true, gap: 2, grp: "ls" }); p(s.rel, { sig: true, bold: true, gap: 2, grp: "ls" }); });
    p("R/O " + d.seller.addr, { sig: true, bold: true, grp: "ls" });

    /* 2. indemnity bond (blank space on top for the e-stamp) */
    brk();
    if (d.space) B.push({ space: true });
    p("INDEMNITY BOND", { align: "center", bold: true, u: true, gap: 14 });
    p("This Indemnity Bond is executed at " + d.cityT + " on this _______ day of _________, " + d.year + " by " + S + ". Whereas the executant/executants is/are desirous of getting the property bearing " + d.plot + " measuring area " + d.area + " SQ. MTRS. transferred in the name/names of " + T + ".", { align: "justify" });
    p("Whereas the Estate Officer, H.S.V.P., " + d.cityT + " (Haryana) has asked the executants to furnish an Indemnity Bond for the same.", { align: "justify" });
    p("NOW THIS INDEMNITY BOND WITNESSETH AS UNDER: -", { bold: true });
    [
      "That the said transfer which is sought in the name/names of " + T + " is a friendly transfer and in case the Haryana Shehri Vikas Pradhikaran suffers any loss on account of this transfer in their names, the executants, their property and their persons shall be liable to make good the loss which may be sustained by the Haryana Shehri Vikas Pradhikaran or its employees on account of this transfer.",
      "That the legal heirs and successors of the executants shall also be liable to make good the loss, if any, suffered by the Haryana Shehri Vikas Pradhikaran.",
      "That in case any legal heirs or other persons make any claim regarding this " + d.k + ", the litigation of the same will also be made good by the executants and their properties and persons."
    ].forEach(function (t, i) { p(t, { num: (i + 1) + ".", align: "justify" }); });
    p("In the presence of the following witnesses, this Indemnity Bond is signed at " + d.cityT + ".", { gap: 14, grp: "iw" });
    p("WITNESSES", { bold: true, u: true, gap: 26, grp: "iw" });
    B.push({ cols: ["1. " + d.w1.name + "\n" + d.w1.addr, "2. " + d.w2.name + "\n" + d.w2.addr], gap: 30, grp: "iw" });
    p("EXECUTANT", { align: "right", bold: true, grp: "iw" });

    /* 3. affidavit by the transferor (seller) */
    brk();
    p("AFFIDAVIT", { align: "center", bold: true, u: true, gap: 14 });
    p("I/We, " + S + " do hereby solemnly affirm and declare as under: -", { align: "justify" });
    p("With reference to my/our application for transfer of " + d.plot + " in the name/names of " + T + ", I/We state that I/We am/are the absolute and undisputed owner/owners of " + d.plot + " re-allotted to me/us.", { num: "1.", align: "justify" });
    p("That my/our specimen signatures are as under: -", { indent: true, gap: 22 });
    ["1.", "2.", "3."].forEach(function (n) { p(n + " ____________________________________________________", { indent: true, gap: 22 }); });
    p("That I/We also undertake to pay all arrears including the extension fee as specified by the Estate Officer, HSVP before the transfer is effected.", { num: "2.", align: "justify" });
    p("That neither I/We nor any of my/our family members have filed any court case against HSVP personally or through anybody else.", { num: "3.", align: "justify", gap: 30 });
    p("DEPONENT", { align: "right", bold: true, gap: 18, grp: "sv" });
    p("VERIFICATION", { align: "center", bold: true, u: true, gap: 8, grp: "sv" });
    p("Verified that the above contents of this affidavit are true and correct to the best of my/our knowledge and belief and nothing has been concealed therein.", { align: "justify", gap: 40, grp: "sv" });
    p("DEPONENT", { align: "right", bold: true, grp: "sv" });

    /* 4. affidavit by the transferee (purchaser) */
    brk();
    p("AFFIDAVIT", { align: "center", bold: true, u: true, gap: 14 });
    p("I/We, " + T + " do hereby solemnly affirm and declare as under: -", { align: "justify" });
    [
      "That I/We accept the allotment of the " + d.use + " " + d.plot + " measuring " + d.area + " SQ. MTRS. inclusive of incidental space allotted.",
      "That I/We further undertake to make payment of all the outstanding dues or such amount as may be due or become liable/due against this " + d.k + " at any later stage along with interest for delay @ 14% / 15% w.e.f. the due date to the date of deposit.",
      "That I/We shall not raise any dispute in respect of interest paid by the transferor in respect of delayed payment of installment/enhanced compensation/possession interest in respect of the plot/building as per the policy of the Authority decided from time to time.",
      "That I/We accept the terms and conditions relating to the allotment of the " + d.k + " and incidental open space, if any, and shall abide by the provisions of the Haryana Shehri Vikas Pradhikaran Act, 1977 and the rules/regulations applicable thereunder and amended from time to time.",
      "That in case it is found that the use has been changed from " + d.use + ", then the Estate Officer shall be entitled to take the benefit of the other use as per standard assessment.",
      "That I/We shall not use the " + d.k + " for any purpose other than that for which it is allotted.",
      "That I/We have purchased the said " + d.k + " from " + S + " and am/are fully satisfied with regard to the completion of all the development works in the area (applicable only where possession has already been offered/taken)."
    ].forEach(function (t, i) { p(t, { num: (i + 1) + ".", align: "justify" }); });
    p("PLACE: " + d.city, { gap: 2 });
    p("DATE:", { gap: 26 });
    p("DEPONENT", { align: "right", bold: true, gap: 18, grp: "bv" });
    p("VERIFICATION", { align: "center", bold: true, u: true, gap: 8, grp: "bv" });
    p("Verified that the above contents of this affidavit are true and correct to the best of my/our knowledge and belief and nothing has been concealed therein.", { align: "justify", gap: 40, grp: "bv" });
    p("DEPONENT", { align: "right", bold: true, grp: "bv" });
    return B;
  }
  var K = { pdfFont: "times", fs: 12, lh: 1.4, mx: 72, wFont: "Times New Roman", wSz: 24, wMx: 1440, wLine: 300 };

  /* ---------- live preview ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render() {
    var h = "";
    blocks(data()).forEach(function (b) {
      if (b.brk) { h += '<div class="dp-brk">Next page</div>'; return; }
      if (b.space) { h += '<div class="dp-space">Space left for e-stamp paper details</div>'; return; }
      if (b.cols) { h += '<div class="dp-cols">' + b.cols.map(function (c) { return "<p>" + esc(c).replace(/\n/g, "<br>") + "</p>"; }).join("") + "</div>"; return; }
      var cls = "dp-p" + (b.bold ? " b" : "") + (b.u ? " u" : "") + (b.align ? " a-" + b.align : "") + (b.num ? " has-num" : "") + (b.indent ? " ind" : "") + (b.sig ? " sig" : "");
      h += '<p class="' + cls + '"' + (b.gap != null ? ' style="margin-bottom:' + (b.gap * 0.9) + 'px"' : "") + ">" +
        (b.num ? '<span class="n">' + esc(b.num) + "</span>" : "") + esc(b.text) + "</p>";
    });
    preview.innerHTML = h;
  }
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  $("hYear").value = $("hYear").value || String(new Date().getFullYear());
  ready = true;
  render();

  function valid() {
    var miss = [], req = [["hPlot", kind().charAt(0) + kind().slice(1).toLowerCase() + " no."], ["hSector", "Sector"]];
    lists.s.list().forEach(function (o, i) { if (!o.name.trim()) miss.push("Seller " + (i + 1) + " name"); });
    lists.b.list().forEach(function (o, i) { if (!o.name.trim()) miss.push("Purchaser " + (i + 1) + " name"); });
    req.forEach(function (x) { if (!String($(x[0]).value).trim()) miss.push(x[1]); });
    if (miss.length) { alertBox("Please fill: " + miss.join(", ")); return false; }
    alertBox(""); return true;
  }
  function alertBox(t) { var a = $("deedMsg"); a.textContent = t; a.hidden = !t; }
  function fileBase() {
    var pl = up($("hPlot").value).replace(/[^A-Z0-9]+/g, "-"), sc = up($("hSector").value).replace(/[^A-Z0-9]+/g, "-").replace(/-+$/, "");
    var kn = kind().charAt(0) + kind().slice(1).toLowerCase();
    return "Hearing-Set" + (pl ? "-" + kn + "-" + pl : "") + (sc ? "-Sector-" + sc : "");
  }
  function load(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[src="' + src + '"]')) return res();
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function save(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function busy(btn, on) { btn.disabled = on; btn.classList.toggle("is-busy", on); }

  /* ---------- PDF (A4) ---------- */
  /* Each document (letter, bond, affidavits) is kept on one page where possible: if a document is too long,
     its font and spacing are reduced (down to 80%) until it fits. The e-stamp space is never reduced. */
  function engine() {
    var doc = new window.jspdf.jsPDF({ unit: "pt", format: "a4" });
    var W = 595.28, H = 841.89, M = 72, MX = K.mx, CW = W - 2 * MX, NUMW = 30, F = K.pdfFont;
    function geo(b) {
      if (b.sig) return { x: MX + CW * 0.55, w: CW * 0.45 };
      if (b.num || b.indent) return { x: MX + NUMW, w: CW - NUMW };
      return { x: MX, w: CW };
    }
    function split(b, sc) { doc.setFontSize(K.fs * sc.f); doc.setFont(F, b.bold ? "bold" : "normal"); return doc.splitTextToSize(b.text.replace(/\s+/g, " "), geo(b).w, NK); }
    function colLines(b, sc) { doc.setFontSize(K.fs * sc.f); doc.setFont(F, "normal"); return b.cols.map(function (c) { var out = []; c.split("\n").forEach(function (t) { out = out.concat(doc.splitTextToSize(t, CW / 2 - 12, NK)); }); return out; }); }
    function gapOf(b, sc) { return (b.gap != null ? b.gap : 8) * sc.g; }
    function hOf(b, sc) {
      var LH = K.fs * sc.f * K.lh;
      if (b.space) return 260;
      if (b.cols) return Math.max.apply(null, colLines(b, sc).map(function (l) { return l.length; })) * LH;
      return split(b, sc).length * LH;
    }
    function secHeight(sec, sc) { var h = 0; sec.forEach(function (b, i) { h += hOf(b, sc) + (i < sec.length - 1 ? gapOf(b, sc) : 0); }); return h; }
    function sections(BL) { var out = [[]]; BL.forEach(function (b) { if (b.brk) out.push([]); else out[out.length - 1].push(b); }); return out; }
    function fit(sec) {
      /* first tighten the spacing (down to 40%), then reduce the font (down to 85%) */
      var room = H - 2 * M, g, f;
      for (g = 1; g >= 0.4; g = Math.round((g - 0.05) * 100) / 100) if (secHeight(sec, { f: 1, g: g }) <= room) return { f: 1, g: g };
      for (f = 0.98; f >= 0.85; f = Math.round((f - 0.01) * 100) / 100) if (secHeight(sec, { f: f, g: 0.4 }) <= room) return { f: f, g: 0.4 };
      return { f: 0.85, g: 0.4 };
    }
    return { doc: doc, W: W, H: H, M: M, MX: MX, CW: CW, NUMW: NUMW, F: F, geo: geo, split: split, colLines: colLines, gapOf: gapOf, hOf: hOf, sections: sections, fit: fit };
  }
  function makePdf(btn) {
    if (!valid()) return;
    busy(btn, true);
    load("/assets/js/vendor/jspdf-4.2.1.umd.min.js").then(function () {
      var E = engine(), doc = E.doc, W = E.W, H = E.H, M = E.M, MX = E.MX, CW = E.CW, F = E.F;
      var y = M, first = true;
      function newPage() { doc.addPage(); y = M; }
      function tw(w) { return doc.getStringUnitWidth(w, NK) * doc.internal.getFontSize() / doc.internal.scaleFactor; }
      function line(words, x, width, justify, bold) {
        doc.setFont(F, bold ? "bold" : "normal");
        if (!justify || words.length < 2) { doc.text(words.join(" "), x, y); return; }
        var wsum = 0; words.forEach(function (w) { wsum += tw(w); });
        var gap = (width - wsum) / (words.length - 1), cx = x;
        words.forEach(function (w) { doc.text(w, cx, y); cx += tw(w) + gap; });
      }
      E.sections(blocks(data())).forEach(function (sec) {
        if (!first) newPage(); first = false;
        var sc = E.fit(sec), FS = K.fs * sc.f, LH = FS * K.lh, curGrp = null;
        sec.forEach(function (b, bi) {
          doc.setFontSize(FS);
          if (b.space) { y += 260; return; }
          if (b.grp && b.grp !== curGrp) {
            var gh = 0;
            for (var j = bi; j < sec.length && sec[j].grp === b.grp; j++) gh += E.hOf(sec[j], sc) + (j + 1 < sec.length && sec[j + 1].grp === b.grp ? E.gapOf(sec[j], sc) : 0);
            if (y + gh > H - M && y > M) newPage();
          }
          curGrp = b.grp || null;
          if (b.cols) {
            var cl = E.colLines(b, sc), rows = Math.max(cl[0].length, cl[1].length);
            if (y + rows * LH > H - M) newPage();
            doc.setFont(F, "normal");
            cl.forEach(function (lines, ci) { lines.forEach(function (ln, li) { doc.text(ln, MX + ci * CW / 2, y + FS + li * LH); }); });
            y += rows * LH + E.gapOf(b, sc);
            return;
          }
          var g = E.geo(b), lines = E.split(b, sc);
          lines.forEach(function (ln, i) {
            if (y + LH > H - M) newPage();
            if (i === 0 && b.num) { doc.setFont(F, b.bold ? "bold" : "normal"); doc.text(b.num, MX, y + FS); }
            var yy = y; y += FS;
            doc.setFont(F, b.bold ? "bold" : "normal");
            if (b.align === "center") doc.text(ln, W / 2, y, { align: "center" });
            else if (b.align === "right") doc.text(ln, MX + CW, y, { align: "right" });
            else line(ln.split(" "), g.x, g.w, b.align === "justify" && i < lines.length - 1, b.bold);
            if (b.u) {
              var uw = tw(ln), sx = b.align === "center" ? W / 2 - uw / 2 : b.align === "right" ? MX + CW - uw : g.x;
              doc.setLineWidth(0.6); doc.line(sx, y + 1.5, sx + uw, y + 1.5);
            }
            y = yy + LH;
          });
          y += E.gapOf(b, sc);
        });
      });
      save(doc.output("blob"), fileBase() + ".pdf");
    }).catch(function () { alertBox("Could not create the PDF. Please check your internet connection and try again."); })
      .then(function () { busy(btn, false); });
  }

  /* ---------- Word (.docx) ---------- */
  function x(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function makeDocx(btn) {
    if (!valid()) return;
    busy(btn, true);
    var scales = [];
    load("/assets/js/vendor/jspdf-4.2.1.umd.min.js").then(function () {
      var E = engine(); scales = E.sections(blocks(data())).map(function (sec) { var r = E.fit(sec); return r.f === 1 && r.g === 1 ? r : { f: r.f * 0.96, g: r.g * 0.8 }; });
      return load("/assets/js/vendor/jszip.min.js");
    }).then(function () {
      var body = "", pendingBreak = false, TW = 11906 - 2 * K.wMx, secI = 0, sc = scales[0] || { f: 1, g: 1 };
      var rpr = "";
      var run = function (t, b, u) { return '<w:r><w:rPr>' + (b ? "<w:b/>" : "") + (u ? '<w:u w:val="single"/>' : "") + rpr + '</w:rPr><w:t xml:space="preserve">' + x(t) + "</w:t></w:r>"; };
      var BL = blocks(data());
      BL.forEach(function (b, bi) {
        if (b.brk) { pendingBreak = true; secI++; sc = scales[secI] || { f: 1, g: 1 }; return; }
        var sz = Math.round(K.wSz * sc.f); rpr = '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>';
        var pb = pendingBreak ? "<w:pageBreakBefore/>" : ""; pendingBreak = false;
        var keep = b.grp ? "<w:keepLines/>" + (bi + 1 < BL.length && BL[bi + 1].grp === b.grp ? "<w:keepNext/>" : "") : "";
        var after = Math.round((b.gap != null ? b.gap : 8) * 20 * sc.g);
        if (b.space) { body += '<w:p><w:pPr>' + pb + '<w:spacing w:before="0" w:after="5200"/></w:pPr></w:p>'; return; }
        if (b.cols) {
          var cell = function (t) {
            return '<w:tc><w:tcPr><w:tcW w:w="' + Math.round(TW / 2) + '" w:type="dxa"/></w:tcPr>' + t.split("\n").map(function (l) {
              return '<w:p><w:pPr><w:keepNext/><w:spacing w:after="0" w:line="' + K.wLine + '" w:lineRule="auto"/></w:pPr>' + run(l) + "</w:p>";
            }).join("") + "</w:tc>";
          };
          body += '<w:tbl><w:tblPr><w:tblW w:w="' + TW + '" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
            '<w:tblGrid><w:gridCol w:w="' + Math.round(TW / 2) + '"/><w:gridCol w:w="' + Math.round(TW / 2) + '"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' + cell(b.cols[0]) + cell(b.cols[1]) + "</w:tr></w:tbl>" +
            '<w:p><w:pPr><w:keepNext/><w:spacing w:after="' + after + '"/></w:pPr></w:p>';
          return;
        }
        var jc = b.align === "center" ? "center" : b.align === "right" ? "right" : b.align === "justify" ? "both" : "left";
        var ind = b.num ? '<w:ind w:left="567" w:hanging="567"/>' : b.indent ? '<w:ind w:left="567"/>' : b.sig ? '<w:ind w:left="' + Math.round(TW * 0.55) + '"/>' : "";
        body += '<w:p><w:pPr>' + pb + keep + '<w:jc w:val="' + jc + '"/><w:spacing w:after="' + after + '" w:line="' + K.wLine + '" w:lineRule="auto"/>' + ind + "</w:pPr>" +
          (b.num ? run(b.num, b.bold) + "<w:r><w:tab/></w:r>" : "") + run(b.text, b.bold, b.u) + "</w:p>";
      });
      var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
      var docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="' + K.wMx + '" w:bottom="1440" w:left="' + K.wMx + '" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
      var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + K.wFont + '" w:hAnsi="' + K.wFont + '" w:cs="' + K.wFont + '"/><w:sz w:val="' + K.wSz + '"/><w:szCs w:val="' + K.wSz + '"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
      var z = new window.JSZip();
      z.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
      z.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
      z.file("word/_rels/document.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
      z.file("word/document.xml", docXml);
      z.file("word/styles.xml", styles);
      return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    }).then(function (blob) { save(blob, fileBase() + ".docx"); })
      .catch(function () { alertBox("Could not create the Word file. Please check your internet connection and try again."); })
      .then(function () { busy(btn, false); });
  }

  $("btnPdf").addEventListener("click", function () { makePdf(this); });
  $("btnDocx").addEventListener("click", function () { makeDocx(this); });
  $("btnReset").addEventListener("click", function () {
    setTimeout(function () { syncKind(); lists.s.reset(); lists.b.reset(); $("hYear").value = String(new Date().getFullYear()); $("hOffice").value = "Hisar"; render(); alertBox(""); }, 0);
  });
})();
