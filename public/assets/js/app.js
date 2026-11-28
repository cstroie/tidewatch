// Shared UI: theme toggle, nav drawer, helpers.
(function () {
  var root = document.documentElement;
  function current() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('tw-theme', next); } catch (e) {}
      document.dispatchEvent(new CustomEvent('tw:theme'));
    });
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if (!root.getAttribute('data-theme')) document.dispatchEvent(new CustomEvent('tw:theme'));
  });
  document.querySelectorAll('[data-nav-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  });
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-confirm'))) e.preventDefault(); });
  });
  // Busy: a slow form disables its buttons and spins its submit until the next page loads.
  document.querySelectorAll('form[data-busy]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      if (e.defaultPrevented) return;
      var btn = e.submitter || f.querySelector('button:not([type=button])');
      setTimeout(function () { // after the submit, so the clicked button's value is still sent
        f.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        if (btn) btn.setAttribute('aria-busy', 'true');
      }, 0);
    });
  });
  addEventListener('pageshow', function (e) { // back/forward cache: undo the busy state
    if (!e.persisted) return;
    document.querySelectorAll('form[data-busy] button').forEach(function (b) { b.disabled = false; b.removeAttribute('aria-busy'); });
  });
})();

window.TW = {
  SCALE: { '': 1, bps: 1, pps: 1, pages: 1, B: 1, Hz: 1, W: 1, VA: 1, V: 1, A: 1, Wh: 1, lx: 1 },
  css: function (name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); },
  csrf: function () { var m = document.querySelector('meta[name=csrf]'); return m ? m.content : ''; },
  fmt: function (v, unit) {
    if (v == null || isNaN(v)) return '—';
    var BYTES = { kB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 };
    if (BYTES[unit]) { v *= BYTES[unit]; unit = 'B'; } // re-base so 147996 kB reads 148 MB
    var a = Math.abs(v), s = '';
    if (TW.SCALE[unit]) { // SI-prefixed units: 147996 B -> 148 kB
      if (a >= 1e12) { v /= 1e12; s = 'T'; } else if (a >= 1e9) { v /= 1e9; s = 'G'; } else if (a >= 1e6) { v /= 1e6; s = 'M'; } else if (a >= 1e3) { v /= 1e3; s = 'k'; }
    }
    a = Math.abs(v);
    var d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    return v.toFixed(d).replace(/\.0+$/, '') + (s || unit ? ' ' + s + (unit || '') : '');
  },
  get: function (url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  },
  post: function (url, data) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF': TW.csrf() },
      body: JSON.stringify(data)
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
};

// Metrics tab: changing a metric's type clears its history, so ask first
document.querySelectorAll('form[data-type-confirm]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    var changed = Array.prototype.some.call(f.querySelectorAll('select[name$="[type]"]'), function (s) {
      return !s.options[s.selectedIndex].defaultSelected;
    });
    if (changed && !confirm('Changing a metric type deletes that metric\'s history. Continue?')) e.preventDefault();
  });
});
