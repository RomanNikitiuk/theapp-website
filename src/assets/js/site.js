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
