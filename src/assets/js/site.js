/* TheApp — site behaviour. Vanilla JS, no dependencies, progressive:
   every link and page works without it. */
(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 961px)');
  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- analytics hook ----------
     No analytics provider is connected. track() only emits a DOM event so a
     provider approved by the owner can listen later. Never pass personal data. */
  function track(event, props) {
    try {
      document.dispatchEvent(new CustomEvent('theapp:track', { detail: { event: event, props: props || {} } }));
    } catch (e) {}
  }
  window.theappTrack = track;

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-track]');
    if (el) track(el.getAttribute('data-track'), { label: el.getAttribute('data-track-label') || '' });
  });

  /* ---------- current year ---------- */
  var year = String(new Date().getFullYear());
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = year;
  });

  /* ---------- remember manual language choice ---------- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-lang-choice]');
    if (!link) return;
    try {
      localStorage.setItem('theapp-lang', link.getAttribute('data-lang-choice'));
    } catch (err) {}
  });

  var header = document.querySelector('[data-header]');
  if (!header) return;

  /* ---------- header border on scroll ---------- */
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 4);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- services dropdown ---------- */
  var dd = header.querySelector('[data-dropdown]');
  var ddToggle = dd && dd.querySelector('[data-dropdown-toggle]');
  var hoverTimer;
  var openedByHover = false;

  function setDropdown(open) {
    if (!dd) return;
    clearTimeout(hoverTimer);
    if (!open) openedByHover = false;
    dd.classList.toggle('is-open', open);
    ddToggle.setAttribute('aria-expanded', String(open));
  }

  if (dd) {
    ddToggle.addEventListener('click', function () {
      // The pointer already opened it on hover: a click pins it open
      // instead of closing it under the cursor.
      if (openedByHover) {
        openedByHover = false;
        return setDropdown(true);
      }
      setDropdown(ddToggle.getAttribute('aria-expanded') !== 'true');
    });

    dd.addEventListener('mouseenter', function () {
      if (!DESKTOP.matches || !HOVER.matches || dd.classList.contains('is-open')) return;
      setDropdown(true);
      openedByHover = true;
    });
    dd.addEventListener('mouseleave', function () {
      if (!DESKTOP.matches || !HOVER.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        setDropdown(false);
      }, 150);
    });

    // close when keyboard focus leaves the dropdown (desktop)
    dd.addEventListener('focusout', function (e) {
      if (DESKTOP.matches && !dd.contains(e.relatedTarget)) setDropdown(false);
    });

    document.addEventListener('click', function (e) {
      if (DESKTOP.matches && !dd.contains(e.target)) setDropdown(false);
    });
  }

  /* ---------- mobile menu ---------- */
  var nav = header.querySelector('[data-nav]');
  var toggle = header.querySelector('[data-nav-toggle]');
  var toggleLabel = header.querySelector('[data-nav-toggle-label]');

  function menuOpen() {
    return header.classList.contains('is-open');
  }

  function setMenu(open, returnFocus) {
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = toggle.getAttribute(open ? 'data-label-close' : 'data-label-open');
    if (open) {
      var first = nav.querySelector('a, button');
      if (first) first.focus();
    } else {
      setDropdown(false);
      if (returnFocus) toggle.focus();
    }
  }

  toggle.addEventListener('click', function () {
    setMenu(!menuOpen(), true);
  });

  // close after choosing a link (also covers in-page anchors)
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a') && menuOpen()) setMenu(false, false);
  });

  // keep keyboard focus inside the open menu
  header.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !menuOpen()) return;
    var items = [toggle].concat(
      Array.prototype.filter.call(nav.querySelectorAll('a[href], button'), function (el) {
        return el.offsetParent !== null;
      }),
    );
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  DESKTOP.addEventListener('change', function (e) {
    if (e.matches && menuOpen()) setMenu(false, false);
    setDropdown(false);
  });

  /* ---------- Escape closes dropdown first, then the menu ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dd && dd.classList.contains('is-open')) {
      setDropdown(false);
      ddToggle.focus();
    } else if (menuOpen()) {
      setMenu(false, true);
    }
  });
})();

/* ---------- contact form ----------
   Validates in the visitor's language, posts JSON to /api/contact and shows
   success only after the server confirms delivery. On any failure the
   visitor's input stays in place. */
(function () {
  'use strict';

  var form = document.querySelector('[data-contact-form]');
  if (!form || !window.fetch) return;

  var root = form.closest('[data-form-root]');
  var statusBox = form.querySelector('[data-form-status]');
  var submitBtn = form.querySelector('[data-submit]');
  var submitLabel = form.querySelector('[data-submit-label]');
  var success = root.querySelector('[data-form-success]');
  var msg = JSON.parse(form.getAttribute('data-messages'));
  var idleLabel = submitLabel.textContent;
  var startedAt = Date.now();
  var started = false;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var track = window.theappTrack || function () {};

  function text(key) {
    return (msg[key] || '').replace('{email}', msg.email);
  }

  function field(name) {
    return form.elements[name];
  }

  function setFieldError(name, code) {
    var input = field(name);
    var box = form.querySelector('[data-error-for="' + name + '"]');
    if (!input || !box) return;
    if (code) {
      box.textContent = text(code);
      box.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    } else {
      box.textContent = '';
      box.hidden = true;
      input.removeAttribute('aria-invalid');
    }
  }

  function check(name) {
    var v = (field(name).value || '').trim();
    switch (name) {
      case 'name':
        return !v ? 'required' : v.length > 100 ? 'tooLong' : null;
      case 'email':
        return !v ? 'required' : v.length > 254 ? 'tooLong' : !EMAIL_RE.test(v) ? 'email' : null;
      case 'company':
        return v.length > 150 ? 'tooLong' : null;
      case 'brief':
        return !v ? 'required' : v.length < 10 ? 'tooShort' : v.length > 3000 ? 'tooLong' : null;
      default:
        return null;
    }
  }

  var FIELDS = ['name', 'email', 'company', 'service', 'budget', 'brief'];

  function showStatus(message) {
    statusBox.textContent = message;
    statusBox.hidden = !message;
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    form.setAttribute('aria-busy', String(busy));
    submitLabel.textContent = busy ? msg.sending : idleLabel;
  }

  form.addEventListener('focusin', function () {
    if (started) return;
    started = true;
    track('contact_start');
  });

  // Re-validate a field once it has been marked invalid, as the visitor types.
  form.addEventListener('input', function (e) {
    var name = e.target.name;
    if (FIELDS.indexOf(name) !== -1 && e.target.getAttribute('aria-invalid') === 'true') {
      setFieldError(name, check(name));
    }
  });

  form.addEventListener('focusout', function (e) {
    var name = e.target.name;
    if (FIELDS.indexOf(name) !== -1 && e.target.value.trim() !== '') setFieldError(name, check(name));
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitBtn.disabled) return;

    var firstInvalid = null;
    FIELDS.forEach(function (name) {
      var code = check(name);
      setFieldError(name, code);
      if (code && !firstInvalid) firstInvalid = field(name);
    });
    if (firstInvalid) {
      showStatus(text('summary'));
      firstInvalid.focus();
      track('contact_submit_error', { reason: 'client_validation' });
      return;
    }

    showStatus('');
    setBusy(true);

    var payload = { lang: form.getAttribute('data-lang'), elapsed: Date.now() - startedAt, hp_field: field('hp_field').value };
    FIELDS.forEach(function (name) {
      payload[name] = field(name).value.trim();
    });

    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (data) {
            return { status: res.status, data: data };
          });
      })
      .then(function (r) {
        if (r.status === 200 && r.data.ok === true) {
          track('contact_submit_success');
          success.querySelector('[data-success-text]').textContent = msg.successText.replace('{email}', payload.email);
          form.hidden = true;
          success.hidden = false;
          success.focus();
          return;
        }
        var code = (r.data && r.data.error) || 'delivery_failed';
        if (code === 'invalid' && r.data.fields) {
          var first = null;
          Object.keys(r.data.fields).forEach(function (name) {
            setFieldError(name, r.data.fields[name]);
            if (!first && field(name)) first = field(name);
          });
          showStatus(text('summary'));
          if (first) first.focus();
        } else {
          showStatus(text(msg[code] ? code : 'delivery_failed'));
        }
        track('contact_submit_error', { reason: code });
      })
      .catch(function () {
        showStatus(text('network'));
        track('contact_submit_error', { reason: 'network' });
      })
      .then(function () {
        if (form.hidden === false) setBusy(false);
      });
  });
})();
