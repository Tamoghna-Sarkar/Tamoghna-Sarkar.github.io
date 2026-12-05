/* Optional, consent-based analytics for the academic portfolio. */
(function () {
  'use strict';

  var MEASUREMENT_ID = 'G-QZLB5SHG6M';
  var STORAGE_KEY = 'portfolio_analytics_consent_v1';
  var enabled = false;
  var banner = null;

  function storedChoice() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function saveChoice(value) {
    try { localStorage.setItem(STORAGE_KEY, value); } catch (e) { /* no persistence */ }
  }

  function enableAnalytics() {
    if (enabled) return;
    enabled = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(script);
  }

  function clearChoiceBanner() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  function decide(choice) {
    saveChoice(choice);
    clearChoiceBanner();
    if (choice === 'accepted') enableAnalytics();
    else if (enabled) {
      // A visitor who changes an earlier choice must stop subsequent sends.
      enabled = false;
      window['ga-disable-' + MEASUREMENT_ID] = true;
      document.cookie = '_ga=; Max-Age=0; path=/; SameSite=Lax';
      document.cookie = '_ga_' + MEASUREMENT_ID.substring(2) + '=; Max-Age=0; path=/; SameSite=Lax';
    }
  }

  function showChoiceBanner() {
    clearChoiceBanner();
    banner = document.createElement('aside');
    banner.className = 'analytics-consent';
    banner.setAttribute('aria-label', 'Optional website analytics');
    banner.innerHTML =
      '<div class="analytics-consent-copy">This portfolio uses optional Google Analytics to count visits and understand CV, publication, and research clicks. ' +
      'Approximate location and referral data may be processed. No analytics runs unless you allow it. ' +
      '<a href="privacy.html">Privacy details</a></div>' +
      '<div class="analytics-consent-actions">' +
      '<button type="button" data-analytics-decline>Decline</button>' +
      '<button type="button" data-analytics-accept>Allow analytics</button></div>';
    document.body.appendChild(banner);
    banner.querySelector('[data-analytics-decline]').addEventListener('click', function () { decide('declined'); });
    banner.querySelector('[data-analytics-accept]').addEventListener('click', function () {
      window['ga-disable-' + MEASUREMENT_ID] = false;
      decide('accepted');
    });
  }

  function researchLabel(link) {
    var cardTitle = link.querySelector('.details .title');
    if (cardTitle) return cardTitle.textContent.trim().slice(0, 80);
    var h3 = link.closest('.col-lg-4');
    if (h3) {
      var heading = h3.querySelector('h3');
      if (heading) return heading.textContent.trim().slice(0, 80);
    }
    return 'Research';
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href]');
    if (!link) return;

    if (link.hasAttribute('data-analytics-settings')) {
      event.preventDefault();
      showChoiceBanner();
      return;
    }
    if (!enabled || typeof window.gtag !== 'function') return;

    var section = link.closest('section');
    var kind = null;
    var label = null;
    if (link.textContent.trim() === 'My CV' && section && section.id === 'about') {
      kind = 'cv_open';
      label = 'CV';
    } else if (section && section.id === 'publications' && link.classList.contains('publication-link')) {
      kind = 'publication_open';
      var paper = link.closest('.publication-item');
      label = paper && paper.querySelector('.publication-title')
        ? paper.querySelector('.publication-title').textContent.trim().slice(0, 100) : 'Publication';
    } else if (section && section.id === 'research' && link.classList.contains('work-content')) {
      kind = 'research_project_open';
      label = researchLabel(link);
    } else if (section && section.id === 'research' && link.href.indexOf('arxiv.org/') !== -1) {
      kind = 'research_paper_open';
      label = researchLabel(link);
    }
    if (kind) window.gtag('event', 'portfolio_engagement', {
      engagement_type: kind,
      content_label: label
    });
  });

  document.addEventListener('DOMContentLoaded', function () {
    var choice = storedChoice();
    if (choice === 'accepted') enableAnalytics();
    else if (choice !== 'declined') showChoiceBanner();
  });
})();
