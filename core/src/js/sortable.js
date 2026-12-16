import { $, $all } from './utils.js';

export function wireSortable(table) {
  if (table.__dg) return; table.__dg = true;
  var ths = $all("th.dg-sortable", table);
  ths.forEach(function (th) {
    th.addEventListener("click", function () {
      var col = th.cellIndex;
      var asc = th.getAttribute("aria-sort") !== "ascending";
      ths.forEach(function (o) { o.removeAttribute("aria-sort"); });
      th.setAttribute("aria-sort", asc ? "ascending" : "descending");
      var body = $("tbody", table); if (!body) return;
      var rows = $all("tr", body);
      rows.sort(function (a, b) {
        var r = compareValues(cellVal(a, col), cellVal(b, col));
        return asc ? r : -r;
      });
      rows.forEach(function (r) { body.appendChild(r); });
      table.dispatchEvent(new CustomEvent("dg:sort", { detail: { column: col, ascending: asc } }));
    });
  });
}

// Numbers sort before text; text sorts naturally ("A-2" before "A-12").
export function compareValues(x, y) {
  var nx = typeof x === "number", ny = typeof y === "number";
  if (nx && ny) return x - y;
  if (nx !== ny) return nx ? -1 : 1;
  return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
}

// A date written DD/MM/YYYY (or with - or .) or YYYY-MM-DD, with an optional
// HH:mm, as a timestamp. Other date formats need data-sort on the cell.
function parseDate(txt) {
  var m = txt.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2}))?$/);
  var y, mo, d;
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else {
    m = txt.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2}))?$/);
    if (!m) return null;
    y = +m[1]; mo = +m[2]; d = +m[3];
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return new Date(y, mo - 1, d, +(m[4] || 0), +(m[5] || 0)).getTime();
}

// A number with an optional currency or unit around it ("$1,234.50",
// "1.234,50 €", "45 %", "-3"). The decimal mark is the last "." or "," when
// both appear; a mark that repeats groups thousands ("1.234.567"); a single
// "," followed by three digits groups thousands as before ("1,234").
function parseNumber(txt) {
  // \s also covers the no-break spaces used as thousands separators.
  var m = txt.match(/^([^\d\-\u2212+]{0,4})([\-\u2212+]?)\s*(\d[\d.,\s]*)\s*[^\d]{0,4}$/);
  if (!m) return null;
  // A prefix glued to the number is a code, not a currency: "A-12", "v2".
  // Currencies are symbols, or end with one or a space: "$", "US$", "COP ".
  if (/[A-Za-z\u00c0-\u024f]$/.test(m[1])) return null;
  var body = m[3].replace(/\s/g, "");
  if (/[.,]$/.test(body)) return null;
  var dot = body.lastIndexOf("."), comma = body.lastIndexOf(",");
  var dots = body.split(".").length - 1, commas = body.split(",").length - 1;
  var decimal = null;
  if (dot > -1 && comma > -1) decimal = dot > comma ? "." : ",";
  else if (dots === 1) decimal = ".";
  else if (commas === 1) decimal = /,\d{3}$/.test(body) ? null : ",";
  var group = decimal === "." ? "," : decimal === "," ? "." : null;
  var normalized = body;
  if (group) normalized = normalized.split(group).join("");
  else normalized = normalized.replace(/[.,]/g, "");
  if (decimal === ",") normalized = normalized.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  var n = parseFloat(normalized);
  return /^[\-\u2212]$/.test(m[2]) ? -n : n;
}

export function cellVal(row, col) {
  var cell = row.children[col]; if (!cell) return "";
  var raw = cell.getAttribute("data-sort");
  var txt = (raw != null ? raw : cell.textContent).trim();
  if (txt === "") return "";
  var date = parseDate(txt);
  if (date !== null && !isNaN(date)) return date;
  var num = parseNumber(txt);
  return num !== null ? num : txt.toLowerCase();
}

export function wireTableSelect(table) {
  if (table.__dgSelect) return; table.__dgSelect = true;
  var all = $("thead .dg-cell-check input[type=checkbox]", table);
  if (!all) return;
  function rows() { return $all("tbody .dg-cell-check input[type=checkbox]", table); }
  function sync() {
    var boxes = rows(), on = 0;
    boxes.forEach(function (b) { b.closest("tr").classList.toggle("is-selected", b.checked); if (b.checked) on++; });
    all.checked = boxes.length > 0 && on === boxes.length;
    all.indeterminate = on > 0 && on < boxes.length;
    table.dispatchEvent(new CustomEvent("dg:select", { detail: { selected: on, total: boxes.length } }));
  }
  all.addEventListener("change", function () {
    rows().forEach(function (b) { b.checked = all.checked; });
    sync();
  });
  table.addEventListener("change", function (e) {
    if (e.target !== all && e.target.closest("tbody .dg-cell-check")) sync();
  });
}
