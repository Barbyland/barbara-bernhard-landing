const header = document.querySelector('.site-header');
const locale = document.documentElement.lang;

// Los enlaces ES y EN también funcionan sin JavaScript ni almacenamiento local.
function initLanguage() {
  const languageLinks = document.querySelectorAll('.language-switch a');
  const preference = 'portfolio-language';
  try {
    const explicit = new URLSearchParams(location.search).get('lang');
    if (explicit === 'es') localStorage.setItem(preference, 'es-AR');
    if (locale === 'es-AR' && !location.search && !location.hash &&
        localStorage.getItem(preference) === 'en-US') {
      location.replace(document.querySelector('.language-switch [hreflang="en-US"]').href);
      document.documentElement.dataset.redirecting = 'true';
    }
  } catch {
    // La navegación por URL sigue disponible si el navegador bloquea localStorage.
  }

  for (const link of languageLinks) {
    link.addEventListener('click', () => {
      const target = document.getElementById(location.hash.slice(1));
      const bounds = target?.getBoundingClientRect();
      const visible = bounds && bounds.bottom > header.offsetHeight && bounds.top < innerHeight;
      const section = visible && target.id !== 'contenido' ? target :
        [...document.querySelectorAll('main > section[id]')].find(el => el.getBoundingClientRect().bottom > innerHeight / 3);
      link.hash = section && section.id !== 'inicio' ? section.id : '';
      try {
        localStorage.setItem(preference, link.hreflang);
      } catch {
        // La elección se conserva en la dirección de la página.
      }
    });
  }
}

// Una única lista de PDF alimenta el encabezado y el contacto.
function initNavigation() {
  const menuLink = header.querySelector('.menu-button');
  const nav = header.querySelector(menuLink.hash);
  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = menuLink.className;
  menu.setAttribute('aria-controls', nav.id);
  menu.setAttribute('aria-expanded', 'false');
  const trigger = header.querySelector('.cv-trigger');
  const profiles = document.querySelectorAll('#cv article');
  const contactDownloads = document.querySelector('#contacto .downloads');

  const selector = document.createElement('details');
  selector.className = 'cv-selector';
  const summary = document.createElement('summary');
  summary.className = trigger.className;
  const triggerLabel = document.createElement('span');
  triggerLabel.textContent = trigger.textContent;
  summary.append(triggerLabel);
  summary.setAttribute('aria-label', trigger.textContent);
  const panel = document.createElement('div');
  panel.className = 'cv-panel';
  const languageName = document.querySelector('.language-switch [aria-current]').getAttribute('aria-label');
  const localizedDownloads = Array.from(profiles, profile => {
    const link = profile.querySelector('a[download][hreflang="' + locale + '"]').cloneNode(true);
    const name = profile.dataset.downloadLabel || profile.querySelector('h3').textContent;
    link.setAttribute('aria-label', name + ' · ' + trigger.textContent + ' · ' + languageName + ' (PDF)');
    link.textContent = name;
    return link;
  });
  panel.append(...localizedDownloads);
  selector.append(summary, panel);
  trigger.replaceWith(selector);
  contactDownloads.replaceChildren(...localizedDownloads.map(link => link.cloneNode(true)));

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    if (open) selector.open = false;
  }

  menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  selector.addEventListener('toggle', () => {
    if (selector.open) setMenu(false);
  });

  // Las flechas también permiten recorrer enlaces en navegadores que los omiten al tabular.
  header.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const list = selector.open ? panel : nav.classList.contains('is-open') ? nav : null;
    if (!list) return;

    const control = list === panel ? summary : menu;
    if (event.target !== control && !list.contains(event.target)) return;
    const links = Array.from(list.querySelectorAll('a'));
    const current = links.indexOf(event.target);
    const next = event.key === 'ArrowDown' ? current + 1 :
      current === -1 ? links.length - 1 : current - 1;
    event.preventDefault();
    (links[next] || control).focus();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (selector.open) {
      selector.open = false;
      summary.focus();
    } else if (nav.classList.contains('is-open')) {
      setMenu(false);
      menu.focus();
    }
  });

  function closeOutside(event) {
    if (!selector.contains(event.target)) selector.open = false;
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  }

  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  panel.addEventListener('click', event => {
    if (!event.target.closest('a')) return;
    selector.open = false;
    summary.focus();
  });

  window.matchMedia('(max-width: 64em)').addEventListener('change', () => {
    const inNav = nav.contains(document.activeElement);
    setMenu(false);
    if (inNav && menu.offsetWidth) menu.focus();
  });

  menu.append(...menuLink.childNodes);
  menuLink.replaceWith(menu);
  header.classList.add('enhanced');
}

// El enlace directo sigue disponible si el navegador no admite diálogos modales.
function initViewer() {
  const viewer = document.querySelector('.viewer');
  if (typeof viewer.showModal !== 'function') return;

  const actions = viewer.querySelector('.viewer-actions');
  const original = document.createElement('a');
  original.className = 'original';
  const frame = viewer.querySelector('.viewer-image');
  const zoom = viewer.querySelector('.viewer-zoom');
  const zoomLabel = zoom.textContent;
  original.target = '_blank';
  original.rel = 'noopener noreferrer';

  function fitPhoto() {
    frame.classList.remove('is-zoomed');
    frame.removeAttribute('tabindex');
    frame.style.removeProperty('--zoom-width');
    viewer.style.width = '';
    zoom.textContent = zoomLabel;
  }

  zoom.addEventListener('click', () => {
    if (frame.classList.contains('is-zoomed')) {
      fitPhoto();
      return;
    }
    // Conservamos el ancho del diálogo para desplazar solamente la foto.
    const photo = frame.firstElementChild;
    frame.style.setProperty('--zoom-width', photo.getBoundingClientRect().width * 2 + 'px');
    viewer.style.width = viewer.offsetWidth + 'px';
    frame.classList.add('is-zoomed');
    frame.tabIndex = 0;
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
    zoom.textContent = zoom.dataset.fit;
    frame.focus({ preventScroll: true });
  });

  for (const link of document.querySelectorAll('.project-shot, .certificate, .event-photos a')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const media = link.querySelector('.fit-frame, img')?.cloneNode(true) ?? new Image();
      const image = media.querySelector('img') || media;
      if (link.dataset.alt) image.alt = link.dataset.alt;
      image.loading = 'eager';
      image.src = link.href;
      fitPhoto();
      zoom.hidden = !link.closest('.event-photos, .featured');
      original.textContent = link.closest('.event-photos') && media === image
        ? actions.dataset.photo : actions.dataset.original;
      frame.replaceChildren(media);
      viewer.querySelector('h2').textContent = link.dataset.title;
      original.href = link.href;
      if (!original.isConnected) actions.append(original);
      viewer.showModal();
    });
  }
}

// El contenido es visible de entrada. Solo se anima la introducción de cada sección.
function initSectionMotion() {
  const motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)');
  if (!('IntersectionObserver' in window) || !motionAllowed.matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (motionAllowed.matches) entry.target.classList.add('section-enter');
    }
  });
  // Si la preferencia cambia durante la visita, no repetir entradas ya vistas.
  motionAllowed.addEventListener('change', () => {
    for (const heading of document.querySelectorAll('.section-enter')) {
      heading.classList.remove('section-enter');
    }
  });
  for (const section of document.querySelectorAll('main > .section, #idiomas')) {
    observer.observe(section.querySelector('h2'));
  }
}

initLanguage();
initNavigation();
initViewer();
initSectionMotion();
document.querySelector('#year').textContent = new Date().getFullYear();
