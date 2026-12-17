/**
 * Navigation
 *
 * - Mobile menu toggle (adds .is-open to .site-nav).
 * - Close menu on link click.
 * - Active link highlighting + URL hash sync (HO-083).
 * - Smart anchor navigation and hash landing (HO-083).
 *
 * @package Malachy_Portfolio
 */

document.addEventListener('DOMContentLoaded', function () {
  var header = document.getElementById('site-header');
  var nav = document.getElementById('site-nav');
  var toggle = document.getElementById('mobile-menu-toggle');
  var openIcon = document.getElementById('menu-icon-open');
  var closeIcon = document.getElementById('menu-icon-close');
  var navLinks = nav ? nav.querySelectorAll('a') : [];

  if (!header || !nav || !toggle) return;

  function setMenuOpen(isOpen) {
    if (isOpen) {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      if (openIcon) openIcon.style.display = 'none';
      if (closeIcon) closeIcon.style.display = 'block';
    } else {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (openIcon) openIcon.style.display = 'block';
      if (closeIcon) closeIcon.style.display = 'none';
    }
  }

  toggle.addEventListener('click', function () {
    setMenuOpen(!nav.classList.contains('is-open'));
  });

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setMenuOpen(false);
    });
  });

  // ---- Section tracking: active link + URL hash (HO-083 R3, R4, R6) ----
  // One rAF-throttled scroll listener, same path with and without GSAP. A section is
  // "current" when it contains the viewport's vertical centre.
  var HIGHLIGHT_IDS = ['work', 'experience', 'contact', 'blog'];
  var URL_IDS = ['offers', 'work', 'experience', 'contact'];
  // Hashes this script may rewrite. Anything else (e.g. #comment-12 on a post) is left alone.
  var MANAGED_HASHES = ['', 'top', 'home', 'about', 'offers', 'skills', 'work', 'experience', 'testimonials', 'blog', 'contact'];
  var OFFSET = 100;
  var desktopLinks = header.querySelectorAll('.site-nav a');
  var hasSections = URL_IDS.some(function (id) { return document.getElementById(id); });

  function setActive(id) {
    desktopLinks.forEach(function (link) {
      var href = link.getAttribute('href') || '';
      var isActive = !!id && (href.indexOf('#' + id) !== -1 || (id === 'blog' && href.indexOf('/blog') !== -1));
      link.classList.toggle('active', isActive);
    });
  }

  function sectionAtCentre(ids) {
    var centre = window.innerHeight / 2;
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var r = el.getBoundingClientRect();
      if (r.top <= centre && r.bottom > centre) return ids[i];
    }
    return null;
  }

  // pathname + search are always kept: contact.js reads ?service= from the query (HO-083 §3).
  function baseUrl() {
    return window.location.pathname + window.location.search;
  }

  var urlSyncOn = false; // starts after the landing alignment (R6)
  var urlLocked = false; // true while a nav click's smooth scroll is in flight (R5)

  function syncUrl() {
    if (!urlSyncOn || urlLocked) return;
    var current = window.location.hash.slice(1);
    if (MANAGED_HASHES.indexOf(current) === -1) return;
    var wanted = sectionAtCentre(URL_IDS) || '';
    if (wanted === current) return;
    history.replaceState(history.state, '', baseUrl() + (wanted ? '#' + wanted : ''));
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      setActive(sectionAtCentre(HIGHLIGHT_IDS));
      syncUrl();
    });
  }

  if (hasSections) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // ---- Smart anchor navigation (R5) ----
  var unlockTimer = null;
  function unlockUrl() {
    if (!urlLocked) return;
    urlLocked = false;
    window.clearTimeout(unlockTimer);
    window.removeEventListener('scrollend', unlockUrl);
    onScroll();
  }
  function lockUrlUntilScrollEnds() {
    urlLocked = true;
    window.removeEventListener('scrollend', unlockUrl);
    if ('onscrollend' in window) window.addEventListener('scrollend', unlockUrl);
    window.clearTimeout(unlockTimer);
    unlockTimer = window.setTimeout(unlockUrl, 3000);
  }

  document.querySelectorAll('a[data-section-link]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var sectionId = this.getAttribute('data-section-link');
      if (!sectionId) return;

      var target = document.getElementById(sectionId);
      if (target) {
        e.preventDefault();
        lockUrlUntilScrollEnds();
        var top = target.getBoundingClientRect().top + window.scrollY - OFFSET;
        window.scrollTo({ top: top, behavior: 'smooth' });
        history.pushState(null, '', sectionId === 'home' ? baseUrl() : baseUrl() + '#' + sectionId);
      }
    });
  });

  // ---- Landing on a hash (R2) ----
  // One instant re-align after window.load, two frames later so ScrollTrigger's own load
  // refresh has run. A smooth scroll started earlier is cancelled by that refresh (HO-083 B2).
  var landingEl = null;
  try {
    var landingId = decodeURIComponent(window.location.hash.slice(1));
    landingEl = landingId ? document.getElementById(landingId) : null;
  } catch (err) {
    landingEl = null;
  }

  function alignAndStartSync() {
    if (landingEl) {
      var root = document.documentElement;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto'; // html { scroll-behavior: smooth } would animate it
      window.scrollTo(0, Math.max(0, landingEl.getBoundingClientRect().top + window.scrollY - OFFSET));
      root.style.scrollBehavior = previous;
    }
    if (hasSections) {
      urlSyncOn = true;
      onScroll();
    }
  }

  if (document.readyState === 'complete') {
    window.requestAnimationFrame(alignAndStartSync);
  } else {
    window.addEventListener('load', function () {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(alignAndStartSync);
      });
    });
  }
});
