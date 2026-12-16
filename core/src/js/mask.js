// Mask tokens: 9=digit, A=letter, *=any
var TOKENS = { '9': /\d/, 'A': /[a-zA-Z]/, '*': /[\w]/ };

var PRESETS = {
  phone:    { mask: '(999) 999-9999',   placeholder: '(___) ___-____' },
  phone_co: { mask: '999 999 9999',     placeholder: '___ ___ ____' },
  card:     { mask: '9999 9999 9999 9999', placeholder: '____ ____ ____ ____' },
  cvv:      { mask: '999',              placeholder: '___' },
  date_exp: { mask: '99/99',            placeholder: 'MM/AA' },
  zip:      { mask: '99999',            placeholder: '_____' },
  ssn:      { mask: '999-99-9999',      placeholder: '___-__-____' },
};

function applyMask(raw, mask) {
  var out   = '';
  var rawI  = 0;
  for (var maskI = 0; maskI < mask.length && rawI < raw.length; maskI++) {
    var ch  = mask[maskI];
    var tok = TOKENS[ch];
    if (tok) {
      while (rawI < raw.length && !tok.test(raw[rawI])) rawI++;
      if (rawI < raw.length) { out += raw[rawI]; rawI++; }
    } else {
      out += ch;
      if (raw[rawI] === ch) rawI++;
    }
  }
  return out;
}

// The typed characters, whatever their position: letters and digits only
// (mask literals and the placeholder char are dropped). It used to read the
// value position by position against the mask, which lost every character
// typed where the mask expects a literal — "(" at the start of a phone, the
// spaces of a card, the "-" of AA-9999.
function stripLiterals(masked) {
  return String(masked).replace(/[^A-Za-z0-9]/g, '');
}

export function wireMask(input) {
  if (input.__dgMask) return;
  input.__dgMask = true;

  var preset  = input.dataset.mask;
  var maskStr = preset && PRESETS[preset] ? PRESETS[preset].mask : (input.dataset.maskPattern || '');
  if (!maskStr) return;

  var phChar = input.dataset.maskChar || '_';
  var ph     = maskStr.replace(/[9A*]/g, phChar);
  if (!input.placeholder) input.placeholder = ph;
  // Numeric keyboard when every slot of the mask is a digit, whatever the
  // literals around them: "(999) 999-9999" starts with "(" and is still digits.
  var onlyDigits = /9/.test(maskStr) && !/[A*]/.test(maskStr);
  input.setAttribute('inputmode', onlyDigits ? 'numeric' : 'text');
  if (!input.hasAttribute('autocomplete')) input.setAttribute('autocomplete', 'off');

  // Caret position after masking: right after the same number of typed
  // characters that were before it, so editing in the middle stays in place.
  function caretAfter(masked, typedBefore) {
    if (typedBefore <= 0) return 0;
    var seen = 0;
    for (var i = 0; i < masked.length; i++) {
      if (/[A-Za-z0-9]/.test(masked[i]) && TOKENS[maskStr[i]] && ++seen === typedBefore) return i + 1;
    }
    return masked.length;
  }

  function update(e) {
    var oldVal = input.value;
    var caret  = typeof input.selectionStart === 'number' ? input.selectionStart : oldVal.length;
    var atEnd  = caret >= oldVal.length;
    var typedBefore = stripLiterals(oldVal.slice(0, caret)).length;
    var masked = applyMask(stripLiterals(oldVal), maskStr);
    input.value = masked;

    if (e && e.type === 'input' && input.setSelectionRange && document.activeElement === input) {
      var pos = atEnd ? masked.length : caretAfter(masked, typedBefore);
      input.setSelectionRange(pos, pos);
    }

    if (masked !== oldVal) {
      input.dispatchEvent(new Event('dg:masked', { bubbles: true }));
    }
  }

  input.addEventListener('input', update);
  input.addEventListener('focus', function() {
    if (!input.value) input.value = '';
  });
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Backspace') {
      var pos = input.selectionStart;
      // Skip over a literal before the caret. With a selection, Backspace
      // must delete it as usual.
      if (pos === input.selectionEnd && pos > 0 && !TOKENS[maskStr[pos - 1]]) {
        e.preventDefault();
        input.setSelectionRange(pos - 1, pos - 1);
      }
    }
  });

  // Format initial value
  if (input.value) update(null);
}

// Currency mask (special: right-aligned, decimal)
export function wireCurrency(input) {
  if (input.__dgCurrency) return;
  input.__dgCurrency = true;

  var symbol  = input.dataset.symbol  || '$';
  var decimal = input.dataset.decimal || '.';
  var sep     = input.dataset.sep     || ',';
  var places  = parseInt(input.dataset.places || '2', 10);
  if (isNaN(places) || places < 0) places = 2;

  function format(cents) {
    var s = String(cents).padStart(places + 1, '0');
    var intPart = s.slice(0, s.length - places);
    var decPart = s.slice(s.length - places);
    intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    // Whole amounts (data-places="0") have no decimal separator.
    return symbol + intPart + (places ? decimal + decPart : '');
  }

  function getDigits() {
    return input.value.replace(/\D/g, '');
  }

  input.addEventListener('input', function() {
    var digits = getDigits();
    if (!digits) { input.value = ''; return; }
    var cents  = parseInt(digits, 10);
    input.value = format(cents);
  });

  input.addEventListener('focus', function() {
    if (!input.value) input.placeholder = symbol + '0' + (places ? decimal + '0'.repeat(places) : '');
  });

  if (input.value) {
    var digits = getDigits();
    if (digits) input.value = format(parseInt(digits, 10));
  }
}

export { PRESETS };
