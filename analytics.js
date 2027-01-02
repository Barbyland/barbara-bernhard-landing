// Esta capa local solo carga la etiqueta de Google después de una decisión afirmativa.
(() => {
  const root = document.documentElement;
  const manage = document.querySelector('.site-footer [data-privacy-open]');
  if (root.dataset.redirecting || !manage?.hidden) return;
  const id = document.currentScript.dataset.measurementId;
  const production = location.origin === 'https://barbara-bernhard.netlify.app' &&
    /^G-[A-Z0-9]+$/.test(id);
  const language = root.lang === 'en-US' ? 'en' : 'es';
  const preference = 'portfolio-analytics-v1';
  const lifetime = 180 * 86400000;
  const notice = document.querySelector('#privacy-notice');
  const dialog = document.querySelector('#privacy-details');
  const status = document.querySelector('#privacy-status');
  const pending = status.textContent;
  const feedback = document.querySelector('#privacy-feedback');
  const disabled = 'ga-disable-' + id;
  let choice;
  let tag;
  let timer;

  function readChoice() {
    try {
      const stored = JSON.parse(localStorage.getItem(preference));
      if (['granted', 'denied'].includes(stored?.value) &&
          Number.isSafeInteger(stored.expires) && stored.expires > Date.now() &&
          stored.expires <= Date.now() + lifetime) return stored;
    } catch {
      // Un almacenamiento inaccesible o inválido nunca equivale a consentimiento.
    }
    return null;
  }

  function clearAnalytics() {
    window[disabled] = true;
    try {
      const cookies = document.cookie.split(/;\s*/);
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        if (!cookies.some(item => item.startsWith(name + '='))) continue;
        const clear = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
        document.cookie = clear;
        document.cookie = clear + '; Domain=' + location.hostname;
      }
    } catch {
      // El bloqueo de cookies no debe impedir la retirada del permiso.
    }
    if (tag) {
      // Impedir que se vacíe una cola pendiente y descargar el código de terceros.
      tag.remove();
      window.dataLayer.length = 0;
      location.reload();
    }
  }

  function sourceFields() {
    const fields = { page_location: location.origin + (language === 'en' ? '/en/' : '/'), page_referrer: '' };
    if (document.referrer) {
      const origin = new URL(document.referrer).origin;
      if (['https://www.linkedin.com', 'https://linkedin.com', 'https://github.com',
        'https://www.google.com', 'https://www.google.com.ar', 'https://barbydigital.com.ar'].includes(origin)) {
        fields.page_referrer = origin + '/';
      }
    }
    const params = new URLSearchParams(location.search);
    const source = params.get('utm_source');
    const medium = params.get('utm_medium');
    if (['linkedin', 'github', 'newsletter', 'barbydigital', 'cv'].includes(source) &&
        ['social', 'email', 'referral', 'pdf'].includes(medium)) {
      fields.campaign_source = source;
      fields.campaign_medium = medium;
      if (params.get('utm_campaign') === 'portfolio') fields.campaign_name = 'portfolio';
    }
    return fields;
  }

  function send(name, params = {}) {
    if (!tag || window[disabled] || choice?.value !== 'granted') return;
    if (choice.expires <= Date.now()) {
      applyChoice(null);
      return;
    }
    window.gtag('event', name, { send_to: id, site_language: language, ...params });
  }

  function startAnalytics() {
    if (!production || tag || choice?.value !== 'granted') return;
    const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    window[disabled] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ...ads, analytics_storage: 'denied' });
    window.gtag('consent', 'update', { ...ads, analytics_storage: 'granted' });
    const options = {
      ...sourceFields(), send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, cookie_domain: location.hostname,
      cookie_expires: 60 * 86400, cookie_update: false, cookie_flags: 'SameSite=Lax;Secure'
    };
    // La etiqueta puede iniciar la medición antes de procesar el config del destino.
    window.gtag('set', options);
    window.gtag('js', new Date());
    window.gtag('config', id, options);
    tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
    send('page_view');
    document.addEventListener('click', measureClick);
  }

  const placements = {
    inicio: 'hero', competencias: 'skills', experiencia: 'experience', proyectos: 'projects',
    stack: 'stack', cv: 'profiles', intereses: 'interests', contacto: 'contact'
  };
  const projects = new Set(['vialid', 'faro', 'digital-match', 'automation', 'qa-portfolio', 'barby-digital',
    'tienda-magica', 'allia', 'diario']);

  function projectId(key) {
    if (key === 'experiencia-faro') return 'faro';
    if (key === 'barby') return 'barby-digital';
    return projects.has(key) ? key : null;
  }

  // Una activación, una categoría. Nunca se envían texto, títulos de enlaces ni direcciones.
  function measureClick(event) {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const placement = link.closest('.site-header') ? 'header' : placements[link.closest('main > section')?.id];
    if (!placement) return;
    if (link.hasAttribute('download')) {
      const profile = link.dataset.profile;
      const cvLanguage = link.hreflang.split('-')[0];
      if (['traveltech', 'qa', 'business_analysis'].includes(profile) && cvLanguage === language) {
        send('cv_download_click', { cv_profile: profile, cv_language: cvLanguage, placement });
      }
      return;
    }
    if (link.closest('.socials')) {
      let channel;
      if (link.protocol === 'mailto:') channel = 'email';
      if (link.hostname === 'www.linkedin.com') channel = 'linkedin';
      if (link.hostname === 'github.com') channel = 'github';
      if (channel) send('contact_click', { channel, placement });
      return;
    }
    const internal = link.getAttribute('href').startsWith('#');
    const project = projectId(internal ? link.hash.slice(1) : link.closest('article')?.id);
    if (!project) return;
    let action;
    if (internal) action = 'internal_link';
    else if (link.matches('.project-shot, .certificate')) {
      if (event.defaultPrevented && !document.querySelector('.viewer[open]')) return;
      action = 'evidence';
    } else if (link.protocol === 'https:' && link.origin !== location.origin) {
      action = link.hostname === 'github.com' ? 'repository' : 'demo';
    }
    if (action) send('project_interaction', { project_id: project, action_type: action, placement });
  }

  function applyChoice(next) {
    choice = next;
    notice.hidden = Boolean(choice);
    status.textContent = choice ? status.dataset[choice.value] : pending;
    clearTimeout(timer);
    if (choice) {
      // Los temporizadores del navegador están limitados a unos 24 días.
      const delay = Math.min(choice.expires - Date.now(), 86400000);
      timer = setTimeout(() => applyChoice(readChoice()), Math.max(0, delay));
    }
    if (!production) return;
    if (choice?.value === 'granted') startAnalytics();
    else clearAnalytics();
  }

  manage.hidden = false;
  for (const button of document.querySelectorAll('[data-privacy-open]')) {
    button.addEventListener('click', () => dialog.showModal());
  }
  for (const button of document.querySelectorAll('[data-consent]')) {
    button.addEventListener('click', () => {
      const next = { value: button.dataset.consent, expires: Date.now() + lifetime };
      try {
        localStorage.setItem(preference, JSON.stringify(next));
      } catch {
        // Si se agotó la cuota, descartar cualquier elección anterior.
        try { localStorage.removeItem(preference); } catch { /* Almacenamiento bloqueado. */ }
      }
      if (dialog.open) dialog.close();
      applyChoice(next);
      feedback.textContent = status.textContent;
    });
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      root.style.setProperty('--notice-space', notice.offsetHeight + 40 + 'px');
    }).observe(notice);
  }
  document.addEventListener('focusin', event => {
    if (notice.hidden || dialog.open || notice.contains(event.target) || event.target.closest('dialog')) return;
    if (event.target.getBoundingClientRect().bottom > notice.getBoundingClientRect().top) {
      event.target.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === preference) applyChoice(readChoice());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) applyChoice(readChoice());
  });
  applyChoice(readChoice());
})();
