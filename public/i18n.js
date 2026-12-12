// BattleLingo Learn — interface language.
// English is the default every page is written in; this file swaps the interface
// strings for the language the visitor picked, remembers it in localStorage, and
// keeps the Korean sentences a learner studies untouched.
//
// The dictionary arrives in window.BLI18N_DATA, which the build writes from data/i18n/.
(function () {
  "use strict";

  var DATA = window.BLI18N_DATA || { locales: [{ code: "en", label: "English", htmlLang: "en" }], default: "en", ui: {} };
  var KEY = "bl-learn-lang";
  var DEFAULT = DATA.default || "en";
  var LOCALES = DATA.locales || [];
  var CODES = LOCALES.map(function (locale) {
    return locale.code;
  });

  function read() {
    try {
      return window.localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function write(code) {
    try {
      window.localStorage.setItem(KEY, code);
    } catch (e) {
      /* private mode or a full quota — the page still works in English */
    }
  }

  function normalize(code) {
    if (!code) return DEFAULT;
    var value = String(code).toLowerCase();
    if (CODES.indexOf(value) !== -1) return value;
    var base = value.split("-")[0];
    return CODES.indexOf(base) !== -1 ? base : DEFAULT;
  }

  var current = normalize(read());

  function locale(code) {
    for (var i = 0; i < LOCALES.length; i += 1) {
      if (LOCALES[i].code === code) return LOCALES[i];
    }
    return LOCALES[0] || { code: DEFAULT, label: "English", htmlLang: "en" };
  }

  function fill(text, vars) {
    // page-wide numbers and URLs come from BLI18N_VARS, element values from data-i18n-vars
    var scope = vars ? Object.assign({}, window.BLI18N_VARS || {}, vars) : window.BLI18N_VARS;
    if (!scope) return text;
    return String(text).replace(/\{(\w+)\}/g, function (match, name) {
      return scope[name] === undefined || scope[name] === null ? match : String(scope[name]);
    });
  }

  /** Interface string for the current language, falling back to English. */
  function t(key, vars) {
    var table = DATA.ui[current] || {};
    var value = table[key];
    if (value === undefined) value = (DATA.ui[DEFAULT] || {})[key];
    if (value === undefined) return "";
    return fill(value, vars);
  }

  /** A translated record for one item of a data file (level test question, rank, daily question). */
  function record(section, id) {
    var table = DATA[section] && DATA[section][current];
    if (!table) return null;
    if (table[id]) return table[id];
    if (table.questions && table.questions[id]) return table.questions[id];
    if (table.tiers && table.tiers[id]) return table.tiers[id];
    return null;
  }

  function attributes(el, spec) {
    spec.split(",").forEach(function (pair) {
      var parts = pair.split(":");
      if (parts.length !== 2) return;
      var attr = parts[0].trim();
      var key = parts[1].trim();
      var value = t(key);
      if (value) el.setAttribute(attr, value);
    });
  }

  function varsFor(el) {
    var raw = el.getAttribute("data-i18n-vars");
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  /** Apply the current language to every tagged element under root. */
  function apply(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n]"), function (el) {
      var value = t(el.getAttribute("data-i18n"), varsFor(el));
      if (value) el.textContent = value;
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-html]"), function (el) {
      var value = t(el.getAttribute("data-i18n-html"), varsFor(el));
      if (value) el.innerHTML = value;
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-attr]"), function (el) {
      attributes(el, el.getAttribute("data-i18n-attr"));
    });
    // text that comes from a data file: data-i18n-data="levelTest:tourist:title"
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-data]"), function (el) {
      var parts = el.getAttribute("data-i18n-data").split(":");
      var rec = record(parts[0], parts[1]);
      if (rec && rec[parts[2]] !== undefined && rec[parts[2]] !== null) el.textContent = rec[parts[2]];
    });
    var active = locale(current);
    document.documentElement.setAttribute("lang", active.htmlLang || current);
    document.documentElement.setAttribute("data-lang", current);
    paintPicker();
  }

  /* ------------------------------------------------------------------ picker */

  function paintPicker() {
    var label = document.querySelector("[data-lang-current]");
    if (label) label.textContent = current.toUpperCase();
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang-option]"), function (option) {
      var on = option.getAttribute("data-lang-option") === current;
      option.classList.toggle("is-on", on);
      option.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function closeMenu() {
    var menu = document.querySelector("[data-lang-menu]");
    var button = document.querySelector("[data-lang-button]");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (button) button.setAttribute("aria-expanded", "false");
  }

  function setLang(code, options) {
    var next = normalize(code);
    var changed = next !== current;
    current = next;
    write(current);
    apply();
    if (changed || (options && options.force)) {
      document.dispatchEvent(new CustomEvent("bl:lang", { detail: { lang: current } }));
    }
    closeMenu();
    return current;
  }

  function wire() {
    var button = document.querySelector("[data-lang-button]");
    var menu = document.querySelector("[data-lang-menu]");
    if (button && menu) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = menu.hidden;
        menu.hidden = !open;
        button.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
          var on = menu.querySelector(".is-on") || menu.querySelector("[data-lang-option]");
          if (on) on.focus({ preventScroll: true });
        }
      });
      menu.addEventListener("click", function (event) {
        var option = event.target.closest ? event.target.closest("[data-lang-option]") : null;
        if (!option) return;
        setLang(option.getAttribute("data-lang-option"));
        button.focus({ preventScroll: true });
      });
      document.addEventListener("click", function (event) {
        if (menu.hidden) return;
        if (menu.contains(event.target) || button.contains(event.target)) return;
        closeMenu();
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeMenu();
      });
      menu.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
        var options = Array.prototype.slice.call(menu.querySelectorAll("[data-lang-option]"));
        if (!options.length) return;
        var at = options.indexOf(document.activeElement);
        var next = at;
        if (event.key === "ArrowDown") next = at < 0 ? 0 : (at + 1) % options.length;
        if (event.key === "ArrowUp") next = at < 0 ? options.length - 1 : (at - 1 + options.length) % options.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = options.length - 1;
        event.preventDefault();
        options[next].focus({ preventScroll: true });
      });
    }
    var select = document.querySelector("[data-lang-select]");
    if (select) {
      select.value = current;
      select.addEventListener("change", function () {
        setLang(select.value);
      });
    }
  }

  window.BLI18N = {
    get lang() {
      return current;
    },
    get locale() {
      return locale(current);
    },
    locales: LOCALES,
    defaultLang: DEFAULT,
    t: t,
    record: record,
    apply: apply,
    setLang: setLang,
    normalize: normalize,
  };

  apply();
  wire();
})();
