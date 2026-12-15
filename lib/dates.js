// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Added for date-picker filtering (Vikram, Oct 2021)
// Accepts either DD/MM/YYYY or YYYY-MM-DD and normalizes for string comparison
exports.normalizeDateKey = function (str) {
  if (!str) return '';
  var s = String(str).trim();
  if (s.indexOf('-') !== -1) {
    // HTML5 input[type="date"] sends YYYY-MM-DD.
    var p = s.split('-');
    if (p.length === 3) {
      return p[0] + '-' + p[1] + '-' + p[2];
    }
  }
  var dmy = s.split('/');
  if (dmy.length === 3 && dmy[0].length <= 2 && dmy[1].length <= 2 && dmy[2].length === 4) {
    return dmy[2] + '-' + ('0' + dmy[1]).slice(-2) + '-' + ('0' + dmy[0]).slice(-2);
  }
  return s;
};

exports.getFiscalYear = function (dateStr) {
  var s = exports.normalizeDateKey(dateStr);
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!match) return '';
  var year = parseInt(match[1], 10);
  var month = parseInt(match[2], 10);
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
