/* HSVP Conveyance Deed generator – everything runs in the browser, nothing is sent to a server */
(function () {
  "use strict";
  var form = document.getElementById("deedForm");
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  /* jsPDF measures with kerning but draws without it; measure without kerning so words never touch */
  var NK = { kerning: {} };
  var preview = $("deedPreview");

  /* ---------- helpers ---------- */
  function up(s) { return String(s || "").trim().replace(/\s+/g, " ").toUpperCase(); }
  function inr(n) {
    var s = String(Math.round(n)), last = s.slice(-3), rest = s.slice(0, -3);
    if (rest) last = "," + last;
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + last;
  }
  var ONES = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN", "ELEVEN", "TWELVE",
    "THIRTEEN", "FOURTEEN", "FIFTEEN", "SIXTEEN", "SEVENTEEN", "EIGHTEEN", "NINETEEN"];
  var TENS = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];
  function two(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : ""); }
  function three(n) {
    var h = Math.floor(n / 100), r = n % 100, out = [];
    if (h) out.push(ONES[h] + " HUNDRED");
    if (r) out.push(two(r));
    return out.join(" ");
  }
  function words(n) {
    n = Math.floor(n);
    if (n === 0) return "ZERO";
    var parts = [], cr = Math.floor(n / 10000000); n %= 10000000;
    var lk = Math.floor(n / 100000); n %= 100000;
    var th = Math.floor(n / 1000); n %= 1000;
    if (cr) parts.push(words(cr) + " CRORE");
    if (lk) parts.push(two(lk) + " LAKH");
    if (th) parts.push(two(th) + " THOUSAND");
    if (n) parts.push(three(n));
    return parts.join(" ");
  }
  function amount() {
    var v = String($("fTotal").value || "").replace(/[^\d]/g, "");
    return v ? parseInt(v, 10) : 0;
  }
  function num(id) { var v = String($(id).value || "").replace(/[^\d]/g, ""); return v ? parseInt(v, 10) : 0; }
  function deedType() { var r = form.querySelector('input[name="deedType"]:checked'); return r ? r.value : "conv"; }
  function saleType() { var r = form.querySelector('input[name="saleType"]:checked'); return r ? r.value : "allot"; }
  var ready = false;
  /* Owner 1's address + mobile live inside the Owner 1 card (kept by reference, so they survive add / remove / reset) */
  var EXTRA = $("owner1Extra");
  var placed = false;
  function placeExtra() {
    var f = $("ownerList").querySelector("[data-row]");
    if (!f || EXTRA.parentNode === f) return;
    if (placed) {
      /* the old Owner 1 was removed: the next owner becomes Owner 1, so take over his own address (if he had a
         different one) and clear the old owner's mobile number */
      var m = f.querySelector('[data-f="addrMode"]'), a = f.querySelector('[data-f="addr"]');
      if (m && m.value === "diff" && a && a.value.trim()) EXTRA.querySelector("#fAddr").value = a.value;
      if (m) m.value = "same"; if (a) a.value = "";
      EXTRA.querySelector("#fPhone").value = "";
    }
    f.appendChild(EXTRA); placed = true;
  }
  var people = window.ARHPeople({ box: "ownerList", addBtn: "addOwner", prefix: "o", label: "Owner", gender: true, addr: true, onChange: function () { placeExtra(); if (ready) render(); } });
  placeExtra();
  function rate() {
    var g = people.list().map(function (p) { return p.gender; });
    if (g.every(function (x) { return x === "female"; })) return 5;   /* all female 5% */
    if (g.every(function (x) { return x !== "female"; })) return 7;   /* all male 7% */
    return 6;                                                          /* male + female together 6% */
  }
  function stampDuty(total, r) { return Math.ceil((total * r) / 10000) * 100; } /* rounded UP to the next Rs 100 */
  /* text the user typed is printed in bold: it is wrapped in \u0001 ... \u0002 and drawn bold by the preview, PDF and Word */
  function Bw(s) { return s ? "\u0001" + s + "\u0002" : s; }
  function plain(s) { return String(s).replace(/[\u0001\u0002]/g, ""); }
  function ymd(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "")); return m ? m[3] + "-" + m[2] + "-" + m[1] : up(v); }
  function blank(v, n) { v = up(v); return v || new Array(n || 12).join("_"); }

  /* ---------- read form ---------- */
  function data() {
    var supp = deedType() === "supp";
    /* supplementary: user gives the new total and the old deed's cost; the difference is the enhancement */
    var init = num("fInit"), newTot = num("fNew"), enh = newTot > init && init ? newTot - init : 0;
    var total = supp ? (enh ? newTot : 0) : amount(), r = rate(), base = supp ? enh : total;
    var a1 = blank($("fAddr").value, 30);
    var ps = people.list().map(function (p, i) {
      return { n: blank(p.name, 20), r: p.rel + " " + blank(p.relName, 16), a: (i && p.addrMode === "diff") ? blank(p.addr, 30) : a1 };
    });
    var joint = ps.length > 1;
    /* owners next to each other with the same address share one "R/O"; a different address gets its own */
    var groups = [];
    ps.forEach(function (p) { var g = groups[groups.length - 1]; if (g && g.a === p.a) g.ps.push(p); else groups.push({ a: p.a, ps: [p] }); });
    groups.forEach(function (g) { g.ro = "R/O " + g.a + (/HARYANA$/.test(g.a) ? "" : ", HARYANA"); });
    var tr = Bw(groups.map(function (g) {
      return g.ps.map(function (p) { return p.n + " " + p.r; }).join(" AND ") + (g.ps.length === 2 ? " BOTH" : g.ps.length > 2 ? " ALL" : "") + " " + g.ro;
    }).join(" AND "));
    var w = function (i) {
      return {
        line1: Bw(blank($("w" + i + "Name").value, 20) + " " + $("w" + i + "Rel").value + " SH " + blank($("w" + i + "Father").value, 16)),
        line2: Bw(blank($("w" + i + "Addr").value, 30))
      };
    };
    var city = up($("fOffice").value) || "HISAR";
    return {
      total: total, rate: r, duty: base ? stampDuty(base, r) : 0, base: base,
      supp: supp, init: init, enh: enh, newTot: newTot,
      pDate: Bw(ymd($("fPDate").value)), vasika: Bw(up($("fVasika").value)),
      tr: tr, groups: groups,
      plot: Bw("PLOT NO. – " + blank($("fPlot").value, 8) + ", SECTOR – " + blank($("fSector").value, 6) + ", " + city),
      area: Bw(up($("fArea").value) || "______"),
      appDate: Bw(up($("fAppDate").value) || "_________"),
      year: Bw(up($("fYear").value) || "20__"),
      city: Bw(city), cityT: Bw(city.charAt(0) + city.slice(1).toLowerCase()), w1: w(1), w2: w(2), joint: joint,
      ps: ps,
      addr: blank($("fAddr").value, 30), phone: String($("fPhone").value || "").trim(),
      office: Bw(up($("fOffice").value) || "HISAR"),
      plotNo: Bw(blank($("fPlot").value, 8)), sector: Bw(blank($("fSector").value, 6)),
      space: $("fSpace").checked || !!ESTAMP,
      auction: saleType() === "auction",
      memoNo: Bw(up($("fMemoNo").value)), memoDate: Bw(up($("fMemoDate").value))
    };
  }

  /* ---------- deed text (format of HSVP Form 'D', Regulation 20) ---------- */
  function blocks(d) {
    var amt = Bw(d.total ? "Rs. " + words(d.total) + " ONLY [" + inr(d.total) + "/-]" : "Rs. ____________________ [________/-]");
    var B = [];
    var p = function (text, o) { o = o || {}; o.text = text; B.push(o); };
    if (d.space) B.push({ space: true });
    p("FORM ‘D’", { align: "center", bold: true, u: true });
    p("[See Regulation 20]", { align: "center" });
    p("DEED OF CONVEYANCE OF BUILDING/SITE SOLD BY ALLOTMENT", { align: "center", bold: true, u: true, gap: 10 });
    p("Total cost " + Bw("Rs. " + (d.total ? inr(d.total) : "________") + "/-"), { bold: true });
    p("Stamp Duty Paid: Rs " + (d.duty ? inr(d.duty) : "________") + "/-", { bold: true, gap: 10 });
    p("DEED OF CONVEYANCE OF BUILDING/SITE SOLD BY ALLOTMENT.", { bold: true, align: "justify" });
    p("This deed of conveyance made the ____ day of _________, " + d.year + " between the Haryana Shehri Vikas Pradhikaran acting through the Estate Officer (hereinafter called the vendor) of the one part and " + d.tr + " (hereinafter called the Transferee) of the other part.", { bold: true, align: "justify" });
    p("Whereas the land hereinafter described and intended to be hereby conveyed was owned by the vendor in full proprietary right.", { align: "justify" });
    p("AND WHEREAS the vendor in pursuance of his/her application dated " + d.appDate + " made under sub-regulation (1) of regulation 5 of the Haryana Shehri Vikas Pradhikaran (Disposal of Land and Buildings) Regulations, 1978 (hereinafter referred to as the said Regulations) to be used as a site for Commercial/Industrial/Residential purpose in the urban area of " + d.plot + ".", { align: "justify" });
    p("AND WHEREAS the vendor has fixed the tentative price of the said land sold by allotment at " + amt, { align: "justify" });
    p("AND WHEREAS the vendor reserves the right to enhance the tentative price in the case of land sold by allotment by the amount of the additional price determined in accordance with the said regulation.", { align: "justify" });
    p("AND WHEREAS THE TRANSFEREE, sold land by Allotment/Re-Allotment, has paid the tentative price and agrees to pay the additional price in the manner hereinafter appearing.", { align: "justify" });
    p("NOW, THEREFORE, this deed witnesseth that for the purpose of carrying into effect the said sale and in consideration of the covenants of the transferee hereinafter contained and the said sum of " + amt + " paid by the transferee and the undertaking of the transferee to pay the additional price, if any, determined to be paid by the Transferee within a period of thirty days of the date of demand made in this behalf by the Estate Officer without interest or in such number of installments with interest as may be determined by the Chief Administrator the vendor hereby grants and conveys unto the Transferee all the piece and parcel of " + d.plot + ", measuring " + d.area + " SQ. MTRS. and more particularly described in the plan in the office of the Estate Officer and signed by the Estate Officer above said and dated the day of __________________________ (hereinafter the said land) To have and to hold the same unto and to the use of the Transferee subject to the exceptions, reservations and covenants hereinafter contained and each of them that is to say :-", { align: "justify" });
    var C = [
      "The Transferee shall have the right of possession and enjoyment so long as he pays the additional price, if any, determined by the vendor, within a period fixed as aforesaid and otherwise conforms to the terms and conditions of sale.",
      "The vendor shall have a first and paramount charge over the said site for the unpaid portion of the sale prices and the Transferee shall have no right to transfer by way of sale, gift, mortgage or otherwise the land or any right, title or interest therein (except by way of lease on a monthly basis) without the previous permission in writing of the Estate Officer, and the Estate Officer, while granting such permission, may impose such conditions as may be decided by the Chief Administrator from time to time.",
      "The vendor reserves to himself/herself all mines and minerals whatsoever in or under the said site with all such rights and powers as may be necessary or expedient for the purpose of searching for, working, obtaining, removing and enjoying the same at all such times and in such manner as the vendor shall think fit, with power to carry out any surface or any underground working, and to let down the surface of all or any part of the said site and to sink pits, erect buildings, construct lines and generally appropriate and use the surface of the said site for the purpose of doing all such things as may be convenient or necessary for the full enjoyment of the exceptions and reservations hereinafter contained. Provided that the transferee shall be entitled to receive from the vendor such payment for the occupation by him of the surface and for the damage done to the surface or building on the said land by such works and working or letting down as may be agreed upon between the vendor and the transferee or failing such agreement as shall be ascertained by reference to arbitration.",
      "The transferee shall pay all general and local taxes, rates or cesses for the time being imposed or assessed on the said land by a competent authority.",
      "The transferee shall have to complete the construction within two years from the date of offer of possession on the said land, in accordance with the relevant rules/regulations. Provided that the time limit for construction may be extended by the Estate Officer in case of the failure to complete the building by the stipulated date was due to reasons beyond the control of the transferee.",
      "The transferee shall not erect any building or make any addition/alteration without prior permission of the Estate Officer. No fragmentation of any land or building shall be permitted.",
      "The vendor may by his/her officers and servants at all reasonable times and in a reasonable manner after twenty-four hours notice in writing enter in and upon any part of the said land or building erected thereon for the purpose of ascertaining that the transferee has duly performed and observed the conditions to be performed and observed by him under these presents.",
      "The vendor shall have full right, power and authority at all times to do through officers or servants, all acts and things which may be necessary or expedient for the purpose of enforcing compliance with all or any of the terms, conditions and reservation herein contained and to recover from the transferee as first charge upon the said site, the cost of doing all or any such acts and things and all costs incurred in connection therewith or in any way relating thereto.",
      "The Transferee shall not use the said land for any purpose other than that for which it has been sold nor shall he use the building constructed except in accordance with the rules/regulations made under the Haryana Shehri Vikas Pradhikaran Act, 1977 (hereinafter referred to as the Act).",
      "The Transferee shall accept and obey all the rules, regulations and order made or issued under the Act.",
      "In the event of non-payment of the additional price within the fixed period by the transferee, or in the event of the breach of any other condition of sale, the Estate Officer may impose a penalty or resume the land, or both in accordance with the provision of the Act and the rules/regulations made thereunder. In the event of resumption, it shall be lawful for the Estate Officer notwithstanding the waiver of any previous cause or right for re-entry thereon or any part thereof, to possess, retain and enjoy the same as to his/her former estate and the transferee shall not be entitled to a refund of the sale price or any part thereof or to any compensation whatsoever on account of such re-entry except in accordance with the provision of the said Act.",
      "All the disputes and differences arising out of or in any way touching or concerning this deed whatsoever shall be referred to the sole arbitration of the Chief Administrator or any other officer appointed by him.  It will not be an objection to such appointment that the arbitrator so appointed is a Government Servant or any officer of the Authority that he had to deal with the matter to which this deed relates and that in the course of his duties as such Government servant or officer, as the case may be, he has expressed his views on all or any of the matters in dispute or difference.  The decision of such arbitrator shall be final and binding on the parties to this deed. If and so long as the Transferee fully performs and complies with, and shall so perform and comply with, each and all the terms and conditions herein made and provided but not otherwise, the vendor will secure the Transferee full and peaceful enjoyment of the right and privileges herein and hereby conveyed and assured. And it is hereby agreed and declared that unless a different meaning shall appear from the context: -"
    ];
    C.forEach(function (t, i) { p(t, { num: (i + 1) + ".", align: "justify" }); });
    var D = [
      "The expression Chief Administrator shall mean the Chief Administrator of the Authority as defined in clause (e) of section 2 of the Act.",
      "The expression Estate Officer shall mean a person appointed by the Authority under clause (I) of section 2 of the Act to perform the functions of Estate Officer under the Act in one or more than one urban area.",
      "The expression vendor used in these presents shall include, in addition to the Haryana Shehri Vikas Pradhikaran and in relation to any matter or anything contained in or arising out of these presents every person duly authorized to act for or represent the Haryana Shehri Vikas Pradhikaran in respect of such matter or thing.",
      "The expression Transferee used in these presents shall include in addition to the said " + d.tr + " his/her lawful heirs, successors, representatives, assigns, lessees and any person or persons in occupation of the said land or building erected thereon with the permission of the Estate Officer.  In witness whereof the parties hereunder respectively subscribed their names at the places and on the dates hereinafter, in each case specified."
    ];
    D.forEach(function (t, i) { p(t, { num: "(" + "abcd"[i] + ")", align: "justify" }); });
    p("Signed by the said " + d.tr + " at " + d.city + " on the ___________ day of ____________ " + d.year + ".", { align: "justify", gap: 40 });
    tail(d, p);
    return B;
  }

  /* signatures + witnesses, common to both formats */
  function tail(d, p) {
    p("SIGNATURE OF TRANSFEREE", { bold: true, align: "right", gap: 24 });
    /* grp: the whole group is kept on one page; if it does not fit, all of it moves to the next page */
    p("IN THE PRESENCE OF WITNESSES", { bold: true, align: "center", gap: 14, grp: "tw" });
    p(d.w1.line1, { num: "1.", bold: true, grp: "tw" });
    p(d.w1.line2, { indent: true, bold: true, gap: 30, grp: "tw" });
    p("SIGNATURE", { indent: true, gap: 14, grp: "tw" });
    p(d.w2.line1, { num: "2.", bold: true, grp: "tw" });
    p(d.w2.line2, { indent: true, bold: true, gap: 30, grp: "tw" });
    p("SIGNATURE", { indent: true, gap: 18, grp: "tw" });
    p("Signed for and on behalf of the Haryana Shehri Vikas Pradhikaran and acting under his authority at " + d.city + " of the __________ day of __________ " + d.year + ".", { align: "justify", gap: 34, grp: "eo" });
    p("(ESTATE OFFICER)", { align: "right", gap: 14, grp: "eo" });
    p("IN THE PRESENCE OF WITNESSES", { bold: true, align: "center", gap: 10, grp: "eo" });
    p("1. Name______________________________", { gap: 0, grp: "eo" });
    p("H.S.V.P., " + d.city, { gap: 0, grp: "eo" });
    p("SERVICE(SIGNATURE)", { gap: 14, grp: "eo" });
    p("2. Name______________________________", { gap: 0, grp: "eo" });
    p("H.S.V.P., " + d.city, { gap: 0, grp: "eo" });
    p("SERVICE(SIGNATURE)", { grp: "eo" });
  }

  /* ---------- deed text: site sold by (e-)auction ---------- */
  function auctionBlocks(d) {
    var B = [];
    var p = function (text, o) { o = o || {}; o.text = text; B.push(o); };
    var rs = function (n) { return Bw(n ? "Rs. " + inr(n) + "/- (Rupees " + words(n) + " only)" : "Rs. ________/- (Rupees ______________________________ only)"); };
    var memo = d.memoNo || "_________________________________________________";
    var memoDt = d.memoDate || "______________";
    if (d.space) B.push({ space: true });
    p("DEED OF CONVEYANCE OF RESIDENTIAL/COMMERCIAL/INSTITUTIONAL SITE SOLD BY E-AUCTION", { align: "center", bold: true, u: true, gap: 10 });
    p("ON NON JUDICIAL STAMP PAPERS WORTH " + rs(d.duty), { bold: true, align: "justify", gap: 10 });
    p("THIS DEED OF CONVEYANCE is made at " + d.city + " ON THE _______ DAY OF _________, " + d.year, { bold: true, align: "justify" });
    p("BETWEEN", { bold: true, align: "center" });
    p("THE HARYANA SHEHRI VIKAS PRADHIKARAN ACTING THROUGH THE ESTATE OFFICER (hereinafter called \u201cThe Vendor\u201d) of the one part;", { align: "justify" });
    p("AND", { bold: true, align: "center" });
    p(d.tr + " (hereinafter called \u201cThe Allottee\u201d) of the other part.", { bold: true, align: "justify" });
    p("WHEREAS the land hereinafter described and intended to be hereby conveyed was owned by the vendor in full proprietary rights.", { align: "justify" });
    p("AND WHEREAS the Vendor has sanctioned the sale of the said site to the Allottee in pursuance of his application dated " + d.appDate + " made under sub-regulation (1) of regulation (6) of the Haryana Shehri Vikas Pradhikaran (Disposal of Land and Buildings) Regulations, 1978 and the guidelines governing HSVP (hereinafter referred to as the said Regulations) to be used as a site for residential/commercial/institutional purpose in the Urban Area of " + d.city + ".", { align: "justify" });
    p("AND WHEREAS the Vendor has fixed the price of the said land sold by auction at " + rs(d.total) + ".", { align: "justify" });
    p("AND WHEREAS the Allottee has paid the full price as mentioned above.", { align: "justify" });
    p("NOW THEREFORE, this deed witnesseth that for the purpose of carrying into effect the said sale and in consideration of the covenants of the Allottee hereinafter contained and the said sum of " + rs(d.total) + " having been paid by the Allottee, the receipt of which is acknowledged by the Estate Officer/Chief Administrator, the Vendor hereby grants and conveys unto the Allottee all the piece and parcel of Plot No. " + d.plotNo + ", Sector - " + d.sector + ", Urban Estate - " + d.city + ", area in square metres - " + d.area + " Sq. Mtrs., duly allotted vide Memo No. - " + memo + ", dated - " + memoDt + ", and more particularly described in the plan filed in the office of the Estate Officer, signed by the Estate Officer, Sr. No. ________________________, dated ____________________ (hereinafter called the \u201cSITE\u201d).", { align: "justify" });
    p("To have and to hold the same unto and to the use of the Allottee subject to the exceptions, reservations, conditions and covenants hereinafter contained and each of them that is to say:", { align: "justify" });
    p("(The Allottee shall have the right to possession and enjoyment of the site subject to adherence to the terms and conditions of the sale.)", { align: "justify" });
    var C = [
      "Any subsequent transfer of the site conveyed to the Allottee by this deed shall be subject to the prior written permission of the Estate Officer who, in turn, while granting the said permission to transfer, shall adhere to the rules, regulations and policies laid down under the HSVP Act, 1977. Provided that the Allottee may create a mortgage in the said property.",
      "The Vendor reserves to himself all mines and minerals whatsoever in or under the said site with all such rights and powers as may be necessary or expedient for the purpose of searching for, working, obtaining, removing and enjoying the same at all such times and in such manner as the vendor shall think fit, with power to carry out any surface or any underground working and to let down the surface of all or any part of the said site and to sink pits, erect buildings, construct lines and generally appropriate and use the surface of the said site for the purpose of doing all such things as may be convenient or necessary for the full enjoyment of the exceptions and reservations hereinafter contained. Provided that the Allottee shall be entitled to receive from the Vendor such payment for the occupation by him of the surface and for the damage done to the surface or building on the said land by such works and workings or letting down as may be agreed upon between the vendor and the Allottee or, failing such agreement, as shall be ascertained by reference to arbitration.",
      "The Allottee shall pay all general and local taxes, rates or cesses for the time being imposed or assessed on the said land by a competent authority.",
      "The Allottee shall have to complete the construction within two years from the date of offer of possession of the said land in accordance with the relevant rules/regulations. Provided that the time limit for construction may be extended by the Estate Officer in case the failure to complete the building by the stipulated date was due to reasons beyond the control of the Allottee.",
      "The Allottee shall not erect any building or make any addition/alteration without prior permission of the Estate Officer. No fragmentation of any land or building shall be permitted.",
      "The vendor may by his officers and employees at all reasonable times and in a reasonable manner after twenty-four hours notice in writing enter in and upon any part of the land or building erected thereon for the purpose of ascertaining that the Allottee has duly performed and observed the covenants and conditions to be performed and observed by him under these presents.",
      "The vendor shall have full rights, power and authority at all times to do through officers or employees all acts and things which may be necessary or expedient for the purpose of enforcing compliance with all or any of the terms, conditions and reservations herein contained and to recover from the Allottee as first charge upon the said site, the cost of doing all or any such acts and things and all costs incurred in connection therewith or in any way relating thereto.",
      "The Allottee shall not use the said land for any purpose other than that for which it has been sold nor shall he use the building constructed on it for a purpose other than that for which it has been constructed except in accordance with the rules/regulations made under the Haryana Shehri Vikas Pradhikaran Act, 1977 (hereinafter referred to as the Act).",
      "The Allottee shall accept and obey all the rules, regulations and orders made or issued under the Act. In the event of breach of any condition of sale, the Estate Officer may impose a penalty or resume the land or both in accordance with the provisions of the Act and the rules/regulations made thereunder. In the event of resumption, it shall be lawful for the Estate Officer, notwithstanding the waiver of any previous cause or right for re-entry thereon or any part thereof, to possess, retain and enjoy the same as to his former estate and the Allottee shall not be entitled to a refund of the sale price or any part thereof or to any compensation whatsoever on account of such re-entry except in accordance with the provisions of the said Act.",
      "All the disputes and differences arising out of or in any way touching or concerning this deed whatsoever shall be referred to the sole arbitration of the Chief Administrator or any other officer appointed by him. It will not be an objection to such appointment that the arbitrator so appointed is a Government servant or officer or that, as the case may be, he has expressed his views on all or any of the matters in dispute or difference. The decision of such arbitrator shall be final and binding on the parties to this deed."
    ];
    C.forEach(function (t, i) { p(t, { num: (i + 1) + ".", align: "justify" }); });
    p("If and so long as the Allottee shall fully perform and comply with and shall continue to so perform and comply with each and all the terms and conditions herein made and provided but not otherwise, the vendor will secure the Allottee full and peaceful enjoyment of the rights and privileges herein and hereby conveyed and assured.", { align: "justify" });
    p("And it is hereby agreed and declared that unless a different meaning shall appear from the context: -", { align: "justify" });
    var D = [
      "The expression \u2018Chief Administrator\u2019 shall mean the Chief Administrator of the Authority as defined in clause (e) of section 2 of the Act.",
      "The expression \u2018Estate Officer\u2019 shall mean a person appointed by the Authority under clause (I) of section 2 of the Act to perform the functions of Estate Officer under the Act in one or more than one urban area.",
      "The expression \u2018vendor\u2019 used in these presents shall include, in addition to the Haryana Shehri Vikas Pradhikaran and in relation to any matter or anything contained in or arising out of these presents, every person duly authorized to act for or represent the Haryana Shehri Vikas Pradhikaran in respect of such matter or thing.",
      "The expression \u2018Allottee\u2019 used in the instant deed shall include in addition to the said " + d.tr + " his/her lawful heirs and successors in occupation of the land or building erected thereon with the permission of the Estate Officer."
    ];
    D.forEach(function (t, i) { p(t, { num: "(" + "abcd"[i] + ")", align: "justify" }); });
    p("IN WITNESS WHEREOF both the parties hereto have hereunder respectively subscribed their names at the places and on the dates hereinafter, in each case specified.", { align: "justify" });
    p("Signed by the said " + d.tr + " at " + d.city + " on the ___________ day of ____________ " + d.year + ".", { align: "justify", gap: 40 });
    tail(d, p);
    return B;
  }

  /* ---------- supplementary deed of conveyance (enhanced compensation) ---------- */
  function suppBlocks(d) {
    var B = [], p = function (text, o) { o = o || {}; o.text = text; B.push(o); };
    var rs = function (n) { return Bw(n ? "Rs. " + inr(n) + "/- (Rs. " + words(n) + " Only)" : "Rs. ________/- (Rs. ______________________________ Only)"); };
    var r0 = function (n) { return Bw(n ? "Rs. " + inr(n) + "/-" : "Rs. ________/-"); };
    var city = d.cityT;
    var plot = "plot No. " + d.plotNo + " Sector " + d.sector + ", " + city;
    if (d.space) B.push({ space: true });
    p("SUPPLEMENTARY DEED OF CONVEYANCE", { align: "center", bold: true, u: true, gap: 10 });
    p("Stamp Duty " + r0(d.duty), { align: "center", bold: true, gap: 10 });
    p("Enhancement Cost " + r0(d.enh), { bold: true, gap: 12 });
    p("This supplementary deed of conveyance made the ________ day of ________, " + d.year + " between the Haryana Shehri Vikas Pradhikaran acting through the Estate Officer, " + city + " (hereinafter called the vendor) of the one part and " + Bw(d.ps.map(function (o) { return o.n + " " + o.r; }).join(" AND ")) + " (the Transferee" + (d.joint ? "s" : "") + ") of the other part.", { align: "justify" });
    p("Whereas by a Deed of Conveyance dated " + (d.pDate || "_________") + " and made by " + d.tr + " as are parties hereto and in the same order (hereinafter called \u201cthe principal deed of conveyance\u201d) the vendor transferred to the purchaser/transferee " + plot + " measuring " + d.area + " sq. meters and the principal deed of conveyance has been registered in the office of Sub Registrar, " + city + " vide vasika No. " + (d.vasika || "________") + " dated " + (d.pDate || "__________"), { align: "justify" });
    p("AND WHEREAS the deed of conveyance of aforesaid " + plot + " as executed on the initial cost i.e. " + rs(d.init) + " without the cost of enhance compensation i.e. " + rs(d.enh) + " and registered in the Sub- registrar office as referred in the above para. Now the cost of " + plot + " becomes " + rs(d.init && d.enh ? d.total : 0) + " including the enhanced compensation amount.", { align: "justify" });
    p("Now these presents witness and the parties hereto hereby agree as follows :-", { align: "justify" });
    p("That the principal deed of conveyance shall be so read and construed as if :-", { num: "1.", align: "justify" });
    p("(a) That cost of " + plot + " becomes " + r0(d.init && d.enh ? d.total : 0) + " instead of " + r0(d.init) + ".", { indent: true, align: "justify" });
    p("That as rectified and modified as aforesaid the principal deed of conveyance shall remain in full force and effect.", { num: "2.", align: "justify", gap: 34 });
    p("SIGNATURE OF TRANSFEREE" + (d.joint ? "S" : ""), { bold: true, align: "right", gap: 20 });
    p("In the presence of Witnesses:-", { bold: true, gap: 12, grp: "tw" });
    [d.w1, d.w2].forEach(function (w, i) {
      p("Name : " + w.line1, { num: (i + 1) + ".", grp: "tw", gap: 4 });
      p("Residence : " + w.line2, { indent: true, grp: "tw", gap: 4 });
      p("Occupation : _______________________", { indent: true, grp: "tw", gap: 4 });
      p("Signature", { align: "right", grp: "tw", gap: i ? 22 : 16 });
    });
    p("Signed for and on behalf of the Haryana Shehri Vikas Pradhikaran and acting under his Authority at " + city + " the _______ Day of ____________ " + d.year + ".", { align: "justify", gap: 30, grp: "eo" });
    p("(ESTATE OFFICER)", { align: "right", gap: 14, grp: "eo" });
    p("In the presence of Witnesses :", { bold: true, gap: 12, grp: "eo" });
    [1, 2].forEach(function (i) {
      p("Name ____________________________ (Signature)", { num: i + ".", grp: "eo", gap: 4 });
      p("O/O Estate Officer, HSVP " + city + ".", { indent: true, grp: "eo", gap: 4 });
      p("Occupation :", { indent: true, grp: "eo", gap: i === 1 ? 16 : 0 });
    });
    return B;
  }

  /* ---------- forwarding letter (submitted with the deed) ---------- */
  function letterBlocks(d) {
    var B = [], p = function (text, o) { o = o || {}; o.text = text; B.push(o); };
    var plot = "Plot No. – " + d.plotNo + ", Sector – " + d.sector + ", " + d.city;
    p("From:-", { gap: 10 });
    d.groups.forEach(function (g, gi) {
      g.ps.forEach(function (o, i) { if (i || gi) p("AND", { gap: 2 }); p(o.n, { bold: true, gap: 2 }); p(o.r, { bold: true, gap: 2 }); });
      p(Bw(g.ro), { gap: gi === d.groups.length - 1 ? 22 : 6 });
    });
    p("To", { gap: 2 });
    p("The Estate Officer,", { gap: 2 });
    p("Haryana Shehri Vikas Pradhikaran,", { gap: 2 });
    p(d.office + ".", { gap: 22 });
    p("Subject: - Execution of Deed of Conveyance of " + plot + ".", { align: "justify", bold: true, gap: 18 });
    p("Sir,", { bold: true, gap: 10 });
    p((d.joint ? "We are the owners of " : "I am the owner of ") + plot + ". " + (d.joint ? "We want" : "I want") +
      " to make deed of conveyance of above said plot. So, " + (d.joint ? "we" : "I") + " may be issued the Deed of Conveyance of the same plot.", { align: "justify", gap: 18 });
    p("Cost of Plot – " + Bw("Rs. " + (d.total ? inr(d.total) : "________") + "/-"), { gap: 4 });
    p("Stamp Duty – " + Bw("Rs. " + (d.duty ? inr(d.duty) : "________") + "/-"), { gap: 22 });
    p("Thanking You.", { align: "center", gap: 10 });
    p("REGARDS", { align: "right", gap: 60, grp: "sg" });
    d.groups.forEach(function (g, gi) {
      g.ps.forEach(function (o) { p(o.n, { sig: true, bold: true, gap: 2, grp: "sg" }); p(o.r, { sig: true, bold: true, gap: 2, grp: "sg" }); });
      p(Bw(g.ro), { sig: true, gap: gi === d.groups.length - 1 ? 2 : 8, grp: "sg" });
    });
    if (d.phone) p("Mobile: " + Bw(d.phone), { sig: true, grp: "sg" });
    return B;
  }
  var KIND = {
    deed: { blocks: function (d) { return d.supp ? suppBlocks(d) : d.auction ? auctionBlocks(d) : blocks(d); }, base: "Conveyance-Deed", pdfFont: "helvetica", fs: 10.5, lh: 1.45, mx: 72, pageNo: true, wFont: "Verdana", wSz: 20, wMx: 1440, wLine: 300 },
    letter: { onePage: true, blocks: function (d) { return letterBlocks(d); }, base: "Forwarding-Letter", pdfFont: "times", fs: 13, lh: 1.35, mx: 90, pageNo: false, wFont: "Times New Roman", wSz: 26, wMx: 1800, wLine: 276 }
  };
  var view = "letter";

  /* ---------- live preview + stamp box ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render() {
    var d = data();
    form.parentNode.parentNode.querySelectorAll("[data-only]").forEach(function (el) { el.style.display = el.getAttribute("data-only") === (d.supp ? "supp" : "conv") ? "" : "none"; });
    if (d.supp) view = "deed";
    document.querySelectorAll(".pv-tab").forEach(function (u) { var on = u.getAttribute("data-v") === view; u.classList.toggle("is-active", on); u.setAttribute("aria-selected", on); });
    $("actNo").textContent = d.supp ? "1" : "2";
    $("actDeed").textContent = d.supp ? "Supplementary deed" : "Conveyance deed";
    $("tabDeed").textContent = d.supp ? "Supplementary deed" : "2. Conveyance deed";
    $("suppWords").textContent = !d.supp ? "" : d.enh ? "Enhancement cost (difference): Rs. " + inr(d.enh) + "/- (" + words(d.enh) + " ONLY)" : (d.newTot && d.init ? "Total cost now must be more than the cost in the old deed." : "");
    $("auctionFields").hidden = !d.auction || d.supp;
    $("sdRate").textContent = d.rate + "%";
    $("sdExact").textContent = d.base ? "Rs " + inr(Math.floor(d.base * d.rate / 100)) + "." + ("0" + (d.base * d.rate % 100)).slice(-2) : "–";
    $("sdValue").textContent = d.base ? "Rs " + inr(d.duty) + "/-" : "–";
    $("sdWords").textContent = d.base ? words(d.duty) + " ONLY" : (d.supp ? "Enter the enhancement cost to calculate" : "Enter the total cost to calculate");
    $("totWords").textContent = d.total ? "Rs. " + words(d.total) + " ONLY" : "";
    var h = "";
    preview.className = view === "letter" ? "is-letter" : "";
    KIND[view].blocks(d).forEach(function (b) {
      if (b.space) { h += ESTAMP ? '<div class="dp-space is-stamp">E-stamp will be placed here in the PDF<br><small>' + esc(ESTAMP.name) + '</small></div>' : '<div class="dp-space">Space left for e-stamp paper details</div>'; return; }
      var cls = "dp-p" + (b.bold ? " b" : "") + (b.u ? " u" : "") + (b.align ? " a-" + b.align : "") + (b.num ? " has-num" : "") + (b.indent ? " ind" : "") + (b.sig ? " sig" : "");
      h += '<p class="' + cls + '"' + (b.gap != null ? ' style="margin-bottom:' + (b.gap * 0.9) + 'px"' : "") + ">" +
        (b.num ? '<span class="n">' + esc(b.num) + "</span>" : "") + esc(b.text).replace(/\u0001/g, "<b>").replace(/\u0002/g, "</b>") + "</p>";
    });
    preview.innerHTML = h;
  }
  /* mobile: digits only, max 10 */
  $("fPhone").addEventListener("input", function () { var v = this.value.replace(/\D/g, "").slice(0, 10); if (v !== this.value) this.value = v; });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  ["fTotal", "fInit", "fNew"].forEach(function (id) { $(id).addEventListener("blur", function () { var a = num(id); if (a) this.value = inr(a); }); });
  $("fYear").value = $("fYear").value || String(new Date().getFullYear());
  ready = true;
  render();

  function valid() {
    var miss = [];
    people.list().forEach(function (o, i) {
      if (!o.name.trim()) miss.push("Owner " + (i + 1) + " name");
      if (i && o.addrMode === "diff" && !o.addr.trim()) miss.push("Owner " + (i + 1) + " address");
    });
    var req = deedType() === "supp" ? [["fNew", "Total cost of property now"], ["fInit", "Cost in the old conveyance deed"], ["fPlot", "Plot no."], ["fSector", "Sector"]] : [["fTotal", "Total cost"], ["fPlot", "Plot no."], ["fSector", "Sector"]];
    req.forEach(function (x) {
      if (!String($(x[0]).value).trim()) miss.push(x[1]);
    });
    if (miss.length) { alertBox("Please fill: " + miss.join(", ")); return false; }
    if (deedType() === "supp" && num("fNew") <= num("fInit")) { alertBox("Total cost of property now must be more than the cost in the old conveyance deed."); return false; }
    var ph = String($("fPhone").value).trim();
    if (ph && !/^\d{10}$/.test(ph)) { alertBox("Mobile number must be exactly 10 digits."); return false; }
    alertBox(""); return true;
  }
  function alertBox(t) { var a = $("deedMsg"); a.textContent = t; a.hidden = !t; }
  function fileBase(kind) {
    var n = up((people.list()[0] || {}).name).replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");
    var pl = up($("fPlot").value).replace(/[^A-Z0-9]+/g, "-");
    var base = kind === "deed" && deedType() === "supp" ? "Supplementary-Deed" : KIND[kind].base;
    return base + (pl ? "-Plot-" + pl : "") + (n ? "-" + n : "");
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

  /* ---------- e-stamp: attached by the user, kept only in this browser tab (never uploaded) ---------- */
  var ESTAMP = null;   /* { kind: "pdf"|"jpg"|"png", bytes, w, h, name } */
  var ST_TOP = 30, ST_MAXW = 595.28 - 60, ST_MAXH = 460;
  function stampBox() {
    if (!ESTAMP) return null;
    var s = Math.min(ST_MAXW / ESTAMP.w, ST_MAXH / ESTAMP.h);
    return { w: ESTAMP.w * s, h: ESTAMP.h * s };
  }
  function cleanPdf(buf) {
    /* e-stamp downloads from egrashry.nic.in often have web-page text stuck after the end of the PDF */
    var u = new Uint8Array(buf), i = u.length - 5;
    for (; i >= 0; i--) if (u[i] === 37 && u[i + 1] === 37 && u[i + 2] === 69 && u[i + 3] === 79 && u[i + 4] === 70) break; /* %%EOF */
    return i > 0 ? u.slice(0, i + 5) : u;
  }
  function stampInfo(t, ok) {
    $("stampInfo").textContent = t; $("stampInfo").className = "stamp-info" + (ok ? " ok" : t ? " err" : "");
    $("stampRm").hidden = !ESTAMP;
  }
  function clearStamp() { ESTAMP = null; $("fStamp").value = ""; stampInfo(""); render(); }
  $("stampRm").addEventListener("click", clearStamp);
  $("fStamp").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    ESTAMP = null; stampInfo("Reading e-stamp…");
    var isPdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), isPng = /png$/i.test(f.type) || /\.png$/i.test(f.name);
    f.arrayBuffer().then(function (buf) {
      if (!isPdf) {
        return new Promise(function (res, rej) {
          var url = URL.createObjectURL(f), im = new Image();
          im.onload = function () { URL.revokeObjectURL(url); res({ kind: isPng ? "png" : "jpg", bytes: new Uint8Array(buf), w: im.naturalWidth, h: im.naturalHeight }); };
          im.onerror = function () { URL.revokeObjectURL(url); rej(); };
          im.src = url;
        });
      }
      return load("/assets/js/vendor/pdf-lib.min.js").then(function () {
        var bytes = cleanPdf(buf);
        return window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (pd) {
          var sz = pd.getPage(0).getSize();
          return { kind: "pdf", bytes: bytes, w: sz.width, h: sz.height };
        });
      });
    }).then(function (st) {
      st.name = f.name; ESTAMP = st; $("fSpace").checked = true;
      stampInfo("✓ E-stamp attached: " + f.name, true); render();
    }).catch(function () {
      ESTAMP = null; $("fStamp").value = "";
      stampInfo("This file could not be read. Please attach the e-stamp PDF as downloaded, or a clear JPG/PNG photo.");
    });
  });
  /* puts the e-stamp into the blank space at the top of page 1 of the finished deed PDF */
  function addStamp(pdfBytes) {
    return load("/assets/js/vendor/pdf-lib.min.js").then(function () {
      var L = window.PDFLib;
      return L.PDFDocument.load(pdfBytes).then(function (doc) {
        var page = doc.getPage(0), H = page.getHeight(), W = page.getWidth(), box = stampBox();
        var x = (W - box.w) / 2, y = H - ST_TOP - box.h;
        var put = ESTAMP.kind === "pdf"
          ? doc.embedPdf(ESTAMP.bytes, [0]).then(function (a) { page.drawPage(a[0], { x: x, y: y, width: box.w, height: box.h }); })
          : (ESTAMP.kind === "png" ? doc.embedPng(ESTAMP.bytes) : doc.embedJpg(ESTAMP.bytes)).then(function (img) { page.drawImage(img, { x: x, y: y, width: box.w, height: box.h }); });
        return put.then(function () { return doc.save(); });
      });
    });
  }

  /* ---------- PDF (A4, 1 inch margins) ---------- */
  /* lays the blocks out on A4 with jsPDF; sc scales font size and spacing. Returns { doc, pages } */
  function layout(K, BL, sc) {
    var kindDeed = K === KIND.deed;
    var doc = new window.jspdf.jsPDF({ unit: "pt", format: "a4" });
    var W = 595.28, H = 841.89, M = 72, MX = K.mx, CW = W - 2 * MX, FS = K.fs * sc, LH = FS * K.lh, NUMW = 30, F = K.pdfFont;
    var y = M, page = 1;
    function gapOf(b) { return (b.gap != null ? b.gap : 8) * sc; }
    function newPage() { doc.addPage(); page++; y = M; }
    function tw(w) { return doc.getStringUnitWidth(w, NK) * doc.internal.getFontSize() / doc.internal.scaleFactor; }
    /* a paragraph becomes words; each word is a list of pieces { t, b } so part of a line can be bold */
    function toWords(b) {
      var out = [], cur = [], bold = false, buf = "";
      var push = function () { if (buf) { cur.push({ t: buf, b: b.bold || bold }); buf = ""; } };
      var endWord = function () { push(); if (cur.length) out.push(cur); cur = []; };
      String(b.text).replace(/\s+/g, " ").split("").forEach(function (ch) {
        if (ch === "\u0001") { push(); bold = true; } else if (ch === "\u0002") { push(); bold = false; }
        else if (ch === " ") endWord(); else buf += ch;
      });
      endWord();
      return out;
    }
    function ww(w) { var s = 0; w.forEach(function (p) { doc.setFont(F, p.b ? "bold" : "normal"); s += tw(p.t); }); return s; }
    function spaceW() { doc.setFont(F, "normal"); return tw(" "); }
    doc.setFontSize(FS);
    function geo(b) {
      if (b.sig) return { x: MX + CW * 0.42, w: CW * 0.58 };
      if (b.num || b.indent) return { x: MX + NUMW, w: CW - NUMW };
      return { x: MX, w: CW };
    }
    function split(b) {
      var width = geo(b).w, sp = spaceW(), lines = [], cur = [], cw = 0;
      toWords(b).forEach(function (w) {
        var wl = ww(w);
        if (cur.length && cw + sp + wl > width) { lines.push(cur); cur = []; cw = 0; }
        cw += (cur.length ? sp : 0) + wl; cur.push(w);
      });
      if (cur.length) lines.push(cur);
      return lines.length ? lines : [[]];
    }
    function drawLine(ws, b, x, width, last) {
      var sum = 0, sp = spaceW(); ws.forEach(function (w) { sum += ww(w); });
      var justify = b.align === "justify" && !last && ws.length > 1;
      var gap = justify ? (width - sum) / (ws.length - 1) : sp, lw = sum + sp * Math.max(0, ws.length - 1);
      var cx = b.align === "center" ? W / 2 - lw / 2 : b.align === "right" ? MX + CW - lw : x;
      var sx = cx;
      ws.forEach(function (w) { w.forEach(function (p) { doc.setFont(F, p.b ? "bold" : "normal"); doc.text(p.t, cx, y); cx += tw(p.t); }); cx += gap; });
      return { sx: sx, lw: justify ? width : lw };
    }
    var curGrp = null;
    BL.forEach(function (b, bi) {
      if (b.space) { var sb = kindDeed && stampBox(); y = sb ? Math.max(M, ST_TOP + sb.h + 16) : y + 260; return; }
      if (b.grp && b.grp !== curGrp) {
        /* keep the whole group together: measure it, and start a new page if it would be split */
        var gh = 0;
        for (var j = bi; j < BL.length && BL[j].grp === b.grp; j++) gh += split(BL[j]).length * LH + (j + 1 < BL.length && BL[j + 1].grp === b.grp ? gapOf(BL[j]) : 0);
        if (y + gh > H - M && y > M) newPage();
      }
      curGrp = b.grp || null;
      var g = geo(b), x = g.x, width = g.w;
      var lines = split(b);
      lines.forEach(function (ln, i) {
        if (y + LH > H - M) newPage();
        if (i === 0 && b.num) { doc.setFont(F, b.bold ? "bold" : "normal"); doc.text(b.num, MX, y + FS); }
        var yy = y; y += FS;
        var dl = drawLine(ln, b, x, width, i === lines.length - 1);
        if (b.u) { doc.setLineWidth(0.6); doc.line(dl.sx, y + 1.5, dl.sx + dl.lw, y + 1.5); }
        y = yy + LH;
      });
      y += gapOf(b);
    });
    return { doc: doc, pages: page };
  }
  /* largest scale (1 down to 0.6) at which a one-page document still fits on one page */
  function fitScale(K, BL) {
    if (!K.onePage) return 1;
    for (var sc = 1; sc > 0.6; sc = Math.round((sc - 0.04) * 100) / 100) if (layout(K, BL, sc).pages === 1) return sc;
    return 0.6;
  }
  function makePdf(kind, btn) {
    if (!valid()) return;
    var K = KIND[kind]; busy(btn, true);
    load("/assets/js/vendor/jspdf-4.2.1.umd.min.js").then(function () {
      var BL = K.blocks(data());
      var doc = layout(K, BL, fitScale(K, BL)).doc;
      var W = 595.28, H = 841.89, n = K.pageNo ? doc.getNumberOfPages() : 0;
      for (var i = 1; i <= n; i++) { doc.setPage(i); doc.setFont(K.pdfFont, "normal"); doc.setFontSize(9.5); doc.text("~ " + i + " ~", W / 2, H - 40, { align: "center" }); }
      if (kind === "deed" && ESTAMP) return addStamp(doc.output("arraybuffer")).then(function (out) { save(new Blob([out], { type: "application/pdf" }), fileBase(kind) + ".pdf"); });
      save(doc.output("blob"), fileBase(kind) + ".pdf");
    }).catch(function () { alertBox("Could not create the PDF. Please check your internet connection and try again."); })
      .then(function () { busy(btn, false); });
  }

  /* ---------- Word (.docx) ---------- */
  function x(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function makeDocx(kind, btn) {
    if (!valid()) return;
    var K = KIND[kind]; busy(btn, true);
    var sc = 1;
    (K.onePage ? load("/assets/js/vendor/jspdf-4.2.1.umd.min.js").then(function () { sc = fitScale(K, K.blocks(data())) * 0.96; }) : Promise.resolve())
      .then(function () { return load("/assets/js/vendor/jszip.min.js"); }).then(function () {
      var body = "", SZ = Math.round(K.wSz * sc);
      var run = function (t, b, u) { return '<w:r><w:rPr>' + (b ? "<w:b/>" : "") + (u ? '<w:u w:val="single"/>' : "") + '</w:rPr><w:t xml:space="preserve">' + x(t) + "</w:t></w:r>"; };
      var DB = K.blocks(data());
      DB.forEach(function (b, bi) {
        var keep = b.grp ? "<w:keepLines/>" + (bi + 1 < DB.length && DB[bi + 1].grp === b.grp ? "<w:keepNext/>" : "") : "";
        if (b.space) { body += '<w:p><w:pPr><w:spacing w:before="0" w:after="5200"/></w:pPr></w:p>'; return; }
        var jc = b.align === "center" ? "center" : b.align === "right" ? "right" : b.align === "justify" ? "both" : "left";
        var after = Math.round((b.gap != null ? b.gap : 8) * 20 * sc);
        var ind = b.num ? '<w:ind w:left="567" w:hanging="567"/>' : b.indent ? '<w:ind w:left="567"/>' : b.sig ? '<w:ind w:left="' + Math.round((11906 - 2 * K.wMx) * 0.42) + '"/>' : "";
        body += '<w:p><w:pPr>' + keep + '<w:jc w:val="' + jc + '"/><w:spacing w:after="' + after + '" w:line="' + K.wLine + '" w:lineRule="auto"/>' + ind + "</w:pPr>" +
          (b.num ? run(b.num, b.bold) + "<w:r><w:tab/></w:r>" : "") + String(b.text).split(/([\u0001\u0002])/).reduce(function (a, t) {
            if (t === "\u0001") a.on = true; else if (t === "\u0002") a.on = false; else if (t) a.h += run(t, b.bold || a.on, b.u);
            return a;
          }, { h: "", on: false }).h + "</w:p>";
      });
      var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
      var docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + "><w:body>" + body +
        '<w:sectPr>' + (K.pageNo ? '<w:footerReference w:type="default" r:id="rIdF"/>' : '') + '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="' + K.wMx + '" w:bottom="1440" w:left="' + K.wMx + '" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
      var footer = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t xml:space="preserve">~ </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r><w:r><w:t xml:space="preserve"> ~</w:t></w:r></w:p></w:ftr>';
      var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + K.wFont + '" w:hAnsi="' + K.wFont + '" w:cs="' + K.wFont + '"/><w:sz w:val="' + SZ + '"/><w:szCs w:val="' + SZ + '"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
      var z = new window.JSZip();
      z.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
      z.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
      z.file("word/_rels/document.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>');
      z.file("word/document.xml", docXml);
      z.file("word/styles.xml", styles);
      z.file("word/footer1.xml", footer);
      return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    }).then(function (blob) { save(blob, fileBase(kind) + ".docx"); })
      .catch(function () { alertBox("Could not create the Word file. Please check your internet connection and try again."); })
      .then(function () { busy(btn, false); });
  }
  [["btnPdf", makePdf, "deed"], ["btnDocx", makeDocx, "deed"], ["btnLPdf", makePdf, "letter"], ["btnLDocx", makeDocx, "letter"]].forEach(function (b) {
    $(b[0]).addEventListener("click", function () { b[1](b[2], this); });
  });
  document.querySelectorAll(".pv-tab").forEach(function (t) {
    t.addEventListener("click", function () {
      view = t.getAttribute("data-v");
      document.querySelectorAll(".pv-tab").forEach(function (u) { var on = u === t; u.classList.toggle("is-active", on); u.setAttribute("aria-selected", on); });
      render();
    });
  });

  $("btnReset").addEventListener("click", function () {
    setTimeout(function () { ESTAMP = null; stampInfo(""); people.reset(); view = "letter"; $("fYear").value = String(new Date().getFullYear()); $("fOffice").value = "Hisar"; render(); alertBox(""); }, 0);
  });
})();
