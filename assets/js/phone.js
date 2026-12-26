/* Mobile number rules for the enquiry form.
   Used by the browser (script.js) AND the server (functions/api/enquiry.js), so both always agree.
   After a change here, raise the ?v= number of phone.js in index.html.

   One country per line:  code;name;dial code;mobile digits (without dial code);area codes
   - digits: "10", "8,9" or "9-12". Empty = not sure, so 6 to 14 digits are allowed.
   - area codes (a pattern) only tell apart countries that share a dial code, e.g. Canada and USA.
   The first 9 countries are shown on top of the list, the rest are alphabetical. */
(function (root) {
  "use strict";
  var TOP = 9;
  var DATA = `
IN;India;91;10
AE;UAE;971;9
US;USA;1;10
CA;Canada;1;10;204|226|236|249|250|257|263|273|289|306|343|354|365|367|368|382|403|416|418|428|431|437|438|450|468|474|506|514|519|548|579|581|584|587|604|613|639|647|672|683|705|709|742|753|778|780|782|807|819|825|867|873|879|902|905|942
GB;UK;44;10
AU;Australia;61;9
NZ;New Zealand;64;8-10
SG;Singapore;65;8
SA;Saudi Arabia;966;9
AF;Afghanistan;93;9
AX;Åland Islands;358;6-10;18
AL;Albania;355;9
DZ;Algeria;213;9
AS;American Samoa;1;10;684
AD;Andorra;376;6,9
AO;Angola;244;9
AI;Anguilla;1;10;264
AG;Antigua and Barbuda;1;10;268
AR;Argentina;54;10,11
AM;Armenia;374;8
AW;Aruba;297;7
AT;Austria;43;7-13
AZ;Azerbaijan;994;9
BS;Bahamas;1;10;242
BH;Bahrain;973;8
BD;Bangladesh;880;10
BB;Barbados;1;10;246
BY;Belarus;375;9
BE;Belgium;32;9
BZ;Belize;501;7
BJ;Benin;229;10
BM;Bermuda;1;10;441
BT;Bhutan;975;8
BO;Bolivia;591;8
BA;Bosnia and Herzegovina;387;8,9
BW;Botswana;267;8
BR;Brazil;55;11
IO;British Indian Ocean Territory;246;7
VG;British Virgin Islands;1;10;284
BN;Brunei;673;7
BG;Bulgaria;359;8,9
BF;Burkina Faso;226;8
BI;Burundi;257;8
KH;Cambodia;855;8,9
CM;Cameroon;237;9
CV;Cape Verde;238;7
BQ;Caribbean Netherlands;599;7;[347]
KY;Cayman Islands;1;10;345
CF;Central African Republic;236;8
TD;Chad;235;8
CL;Chile;56;9
CN;China;86;11
CX;Christmas Island;61;9
CC;Cocos (Keeling) Islands;61;9
CO;Colombia;57;10
KM;Comoros;269;7
CD;Congo (DR Congo);243;7,9
CG;Congo (Republic);242;9
CK;Cook Islands;682;5
CR;Costa Rica;506;8
CI;Côte d’Ivoire;225;10
HR;Croatia;385;8,9
CU;Cuba;53;8
CW;Curaçao;599;7,8
CY;Cyprus;357;8
CZ;Czechia;420;9
DK;Denmark;45;8
DJ;Djibouti;253;8
DM;Dominica;1;10;767
DO;Dominican Republic;1;10;8001|8[024]9
EC;Ecuador;593;9
EG;Egypt;20;10
SV;El Salvador;503;8
GQ;Equatorial Guinea;240;9
ER;Eritrea;291;7
EE;Estonia;372;7,8
SZ;Eswatini;268;8
ET;Ethiopia;251;9
FK;Falkland Islands;500;5
FO;Faroe Islands;298;6
FJ;Fiji;679;7
FI;Finland;358;6-10
FR;France;33;9
GF;French Guiana;594;9
PF;French Polynesia;689;8
GA;Gabon;241
GM;Gambia;220;7,9
GE;Georgia;995;9
DE;Germany;49;10,11
GH;Ghana;233;9
GI;Gibraltar;350;8
GR;Greece;30;10
GL;Greenland;299;6
GD;Grenada;1;10;473
GP;Guadeloupe;590;9
GU;Guam;1;10;671
GT;Guatemala;502;8
GG;Guernsey;44;10
GN;Guinea;224;9
GW;Guinea-Bissau;245;9
GY;Guyana;592;7
HT;Haiti;509;8
HN;Honduras;504;8
HK;Hong Kong;852;8
HU;Hungary;36;9
IS;Iceland;354;7,9
ID;Indonesia;62;9-12
IR;Iran;98;10
IQ;Iraq;964;10
IE;Ireland;353;9
IM;Isle of Man;44;10
IL;Israel;972;9
IT;Italy;39;9,10
JM;Jamaica;1;10;658|876
JP;Japan;81;10
JE;Jersey;44;10
JO;Jordan;962;9
KZ;Kazakhstan;7;10;7
KE;Kenya;254;9
KI;Kiribati;686;8
XK;Kosovo;383;8
KW;Kuwait;965;8
KG;Kyrgyzstan;996;9
LA;Laos;856;9,10
LV;Latvia;371;8
LB;Lebanon;961;7,8
LS;Lesotho;266;8
LR;Liberia;231;7,9
LY;Libya;218;9
LI;Liechtenstein;423;7,9
LT;Lithuania;370;8
LU;Luxembourg;352;9
MO;Macao;853;8
MG;Madagascar;261;9
MW;Malawi;265;9
MY;Malaysia;60;9,10
MV;Maldives;960;7
ML;Mali;223;8
MT;Malta;356;8
MH;Marshall Islands;692;7
MQ;Martinique;596;9
MR;Mauritania;222;8
MU;Mauritius;230;8
YT;Mayotte;262;9
MX;Mexico;52;10
FM;Micronesia;691;7
MD;Moldova;373;8
MC;Monaco;377;8,9
MN;Mongolia;976;8
ME;Montenegro;382;8
MS;Montserrat;1;10;664
MA;Morocco;212;9
MZ;Mozambique;258;9
MM;Myanmar;95;7-10
NA;Namibia;264;9
NR;Nauru;674;7
NP;Nepal;977;10
NL;Netherlands;31;9
NC;New Caledonia;687;6
NI;Nicaragua;505;8
NE;Niger;227;8
NG;Nigeria;234;10
NU;Niue;683;4,7
NF;Norfolk Island;672;6
KP;North Korea;850;10
MK;North Macedonia;389;8
MP;Northern Mariana Islands;1;10;670
NO;Norway;47;8
OM;Oman;968;8
PK;Pakistan;92;10
PW;Palau;680;7
PS;Palestine;970;9
PA;Panama;507;7,8
PG;Papua New Guinea;675;8
PY;Paraguay;595;9
PE;Peru;51;9
PH;Philippines;63;10
PL;Poland;48;9
PT;Portugal;351;9
PR;Puerto Rico;1;10;787|939
QA;Qatar;974;8
RE;Réunion;262;9
RO;Romania;40;9
RU;Russia;7;10
RW;Rwanda;250;9
WS;Samoa;685;7,10
SM;San Marino;378;8
ST;São Tomé and Príncipe;239;7
SN;Senegal;221;9
RS;Serbia;381;8-10
SC;Seychelles;248;7
SL;Sierra Leone;232;8
SX;Sint Maarten;1;10;721
SK;Slovakia;421;9
SI;Slovenia;386;8
SB;Solomon Islands;677;5,7
SO;Somalia;252;7-9
ZA;South Africa;27;9
KR;South Korea;82;9,10
SS;South Sudan;211;9
ES;Spain;34;9
LK;Sri Lanka;94;9
BL;St. Barthélemy;590;9
SH;St. Helena;290;5
KN;St. Kitts and Nevis;1;10;869
LC;St. Lucia;1;10;758
MF;St. Martin;590;9
PM;St. Pierre and Miquelon;508;6,9
VC;St. Vincent and Grenadines;1;10;784
SD;Sudan;249;9
SR;Suriname;597;7
SJ;Svalbard and Jan Mayen;47;8;79
SE;Sweden;46;9
CH;Switzerland;41;9
SY;Syria;963;9
TW;Taiwan;886;9
TJ;Tajikistan;992;9
TZ;Tanzania;255;9
TH;Thailand;66;9
TL;Timor-Leste;670;8
TG;Togo;228;8
TK;Tokelau;690;4-7
TO;Tonga;676;7
TT;Trinidad and Tobago;1;10;868
TN;Tunisia;216;8
TR;Türkiye;90;10
TM;Turkmenistan;993;8
TC;Turks and Caicos Islands;1;10;649
TV;Tuvalu;688;6,7
VI;U.S. Virgin Islands;1;10;340
UG;Uganda;256;9
UA;Ukraine;380;9
UY;Uruguay;598;8
UZ;Uzbekistan;998;9
VU;Vanuatu;678;7
VA;Vatican City;39;9,10;06698
VE;Venezuela;58;10
VN;Vietnam;84;9
WF;Wallis and Futuna;681;6
EH;Western Sahara;212;9
YE;Yemen;967;9
ZM;Zambia;260;9
ZW;Zimbabwe;263;9
`;
  // In these countries the first 0 is a real part of the mobile number, so it is kept
  var KEEP_ZERO = { BF: 1, BJ: 1, CG: 1, CI: 1 };

  var list = [], byIso = {};
  DATA.trim().split("\n").forEach(function (line) {
    var f = line.split(";"), dial = f[2], lens = [], i;
    if (!f[3]) f[3] = "6-14";
    var range = f[3].split("-");
    if (range.length === 2) for (i = +range[0]; i <= +range[1]; i++) lens.push(i);
    else lens = f[3].split(",").map(Number);
    lens = lens.filter(function (n) { return n + dial.length <= 15; });   // world limit: 15 digits in all
    var c = { iso: f[0], name: f[1], dial: dial, lens: lens, max: lens[lens.length - 1], area: f[4] ? new RegExp("^(?:" + f[4] + ")") : null };
    list.push(c); byIso[c.iso] = c;
  });

  function valid(c, n) {
    if (c.lens.indexOf(n.length) < 0) return false;
    if (c.iso === "IN") return /^[6-9]/.test(n);
    if (c.dial === "1") return /^[2-9]/.test(n);
    return true;
  }
  function noZero(c, n) { return KEEP_ZERO[c.iso] ? n : n.replace(/^0+/, ""); }

  // digits that start with a dial code -> { c, national } or null
  function split(digits) {
    var same = list.filter(function (c) { return digits.indexOf(c.dial) === 0; });
    if (!same.length) return null;
    var rest = digits.slice(same[0].dial.length), hit = null;
    same.forEach(function (c) { if (!hit && c.area && c.area.test(rest.replace(/^0+/, ""))) hit = c; });
    var c = hit || MAIN[same[0].dial] && byIso[MAIN[same[0].dial]] || same[0];
    return { c: c, national: noZero(c, rest) };
  }
  // main country where a dial code is shared
  var MAIN = { 1: "US", 7: "RU", 39: "IT", 44: "GB", 47: "NO", 61: "AU", 212: "MA", 262: "RE", 358: "FI", 590: "GP", 599: "CW" };

  /* raw text + selected country -> { country, national, ok, e164, unknown }
     Cleans first ("+91", "0091", "91", leading 0, spaces, dashes) and never cuts digits off. */
  function parse(raw, iso) {
    var c = byIso[iso] || byIso.IN, s = String(raw == null ? "" : raw), d = s.replace(/\D/g, ""), r;
    function out(country, national, unknown) {
      var ok = !unknown && valid(country, national);
      return { country: country, national: national, ok: ok, e164: ok ? "+" + country.dial + national : "", unknown: !!unknown };
    }
    if (/^\D*\+/.test(s) && d) {                       // +971 50 123 4567
      r = split(d.replace(/^0+/, ""));
      return r ? out(r.c, r.national) : out(c, d, true);
    }
    if (/^00/.test(d)) {                                // 00971 50 123 4567
      r = split(d.replace(/^0+/, ""));
      if (r) return valid(r.c, r.national) ? out(r.c, r.national) : out(c, d);
    }
    var n = noZero(c, d);                               // 093067 66244
    if (valid(c, n)) return out(c, n);
    var m = d.replace(/^0+/, "");                       // 91 93067 66244
    if (m.indexOf(c.dial) === 0) {
      m = noZero(c, m.slice(c.dial.length));
      if (valid(c, m)) return out(c, m);
    }
    return out(c, d);
  }

  // most digits one may type: more room only while a prefix (0, 00, 91...) is being typed
  function room(digits, iso) {
    var c = byIso[iso] || byIso.IN, zeros = /^0*/.exec(digits)[0].length;
    if (zeros > 1) return zeros + 15;
    var n = c.max + (KEEP_ZERO[c.iso] ? 0 : zeros);
    if (digits.slice(zeros).indexOf(c.dial) === 0) n += c.dial.length + 1;
    return n;
  }

  function lengths(c) {
    var l = c.lens;
    return l.length === 1 ? String(l[0]) : l.length === 2 ? l[0] + " or " + l[1] : l[0] + " to " + c.max;
  }
  function hint(c) { return c.lens.length === 1 ? c.max + "-digit mobile" : lengths(c) + " digits"; }
  function error(r) {
    var c = r.country, n = r.national.length;
    if (!n) return "Please enter your mobile number.";
    if (r.unknown) return "We do not know this country code. Please choose your country from the list.";
    if (c.iso === "IN") {
      var d = r.national.replace(/^0+/, "");
      if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
      if (d && !/^[6-9]/.test(d)) return "Indian mobile numbers start with 6, 7, 8 or 9";
      return d.length < 10 ? "Enter all 10 digits" : "Enter only 10 digits";
    }
    if (c.dial === "1" && n === 10) return "Enter a 10-digit number that starts with the area code.";
    return c.name + " mobile numbers have " + lengths(c) + " digits. You entered " + n + ".";
  }

  root.arhPhone = { list: list, top: TOP, get: function (iso) { return byIso[iso] || byIso.IN; }, parse: parse, room: room, hint: hint, error: error };
})(globalThis);
