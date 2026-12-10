/* Repeatable list of persons (owners / sellers / purchasers) with "+ Add" and "Remove" buttons */
window.ARHPeople = function (o) {
  "use strict";
  var box = document.getElementById(o.box), btn = document.getElementById(o.addBtn), uid = 0, max = o.max || 10;
  var REL = '<option value="S/O">S/O (son of)</option><option value="W/O">W/O (wife of)</option><option value="D/O">D/O (daughter of)</option>';
  var GEN = '<option value="male">Male</option><option value="female">Female</option>';
  function row() {
    var k = o.prefix + (++uid);
    var d = document.createElement("div");
    d.className = "owner"; d.setAttribute("data-row", "");
    d.innerHTML = '<div class="owner-h"><span></span><button type="button" class="owner-rm">Remove</button></div><div class="dgrid">' +
      '<div class="df df-full"><label for="' + k + 'Name">Name <b>*</b></label><input id="' + k + 'Name" data-f="name" type="text" placeholder="Full name" autocomplete="off"></div>' +
      '<div class="df"><label for="' + k + 'Rel">Relation</label><select id="' + k + 'Rel" data-f="rel">' + REL + "</select></div>" +
      '<div class="df"><label for="' + k + 'RelName">Father’s / husband’s name</label><input id="' + k + 'RelName" data-f="relName" type="text" placeholder="Father’s or husband’s full name" autocomplete="off"></div>' +
      (o.gender ? '<div class="df"><label for="' + k + 'Gender">Gender (for stamp duty)</label><select id="' + k + 'Gender" data-f="gender">' + GEN + "</select></div>" : "") +
      (o.addr ? '<div class="df" data-addrwrap><label for="' + k + 'AddrMode">Address (R/O)</label><select id="' + k + 'AddrMode" data-f="addrMode">' +
        '<option value="same">Same as ' + o.label + ' 1</option><option value="diff">Different address</option></select></div>' +
        '<div class="df df-full" data-addrbox hidden><label for="' + k + 'Addr">Address of this ' + o.label.toLowerCase() + ' (R/O)</label><input id="' + k + 'Addr" data-f="addr" type="text" placeholder="House no., street / sector, city" autocomplete="off"></div>' : "") +
      "</div>";
    if (o.addr) {
      var mode = d.querySelector('[data-f="addrMode"]'), abox = d.querySelector("[data-addrbox]");
      mode.addEventListener("change", function () { abox.hidden = mode.value !== "diff"; if (!abox.hidden) abox.querySelector("input").focus(); });
    }
    d.querySelector(".owner-rm").addEventListener("click", function () { d.remove(); refresh(); });
    return d;
  }
  function rows() { return Array.prototype.slice.call(box.querySelectorAll("[data-row]")); }
  function refresh() {
    var r = rows();
    r.forEach(function (d, i) {
      d.querySelector(".owner-h span").textContent = o.label + " " + (i + 1);
      var rm = d.querySelector(".owner-rm"); rm.hidden = r.length === 1;
      rm.setAttribute("aria-label", "Remove " + o.label.toLowerCase() + " " + (i + 1));
      if (o.addr) {   /* first person's address is the main address field; others choose "same" or "different" */
        var w = d.querySelector("[data-addrwrap]"), m = d.querySelector('[data-f="addrMode"]'), bx = d.querySelector("[data-addrbox]");
        w.hidden = i === 0; bx.hidden = i === 0 || m.value !== "diff";   /* Owner 1 always uses the main address */
      }
    });
    btn.hidden = r.length >= max;
    if (o.onChange) o.onChange();
  }
  function add() { var d = row(); box.appendChild(d); refresh(); return d; }
  btn.addEventListener("click", function () { var d = add(); var f = d.querySelector("input"); if (f) f.focus(); });
  add();
  return {
    list: function () {
      return rows().map(function (d) {
        var v = function (f) { var e = d.querySelector('[data-f="' + f + '"]'); return e ? e.value : ""; };
        return { name: v("name"), rel: v("rel"), relName: v("relName"), gender: v("gender") || "male", addrMode: v("addrMode") || "same", addr: v("addr"), input: d.querySelector('[data-f="name"]') };
      });
    },
    reset: function () { box.innerHTML = ""; add(); }
  };
};
