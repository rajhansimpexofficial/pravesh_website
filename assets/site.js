(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 740px)');
  document.body.classList.add('enhanced');

  const header = document.querySelector('.site-header');
  const nav = header.querySelector('.site-nav');
  const menuButton = header.querySelector('.menu-toggle');
  const productButton = header.querySelector('.product-toggle');
  const productMenu = header.querySelector('.product-menu');
  const productGroup = productButton.closest('.nav-products');
  const hero = document.querySelector('.hero');
  let productsPinned = false;
  let productHoverTimer;

  function showProducts(open, pin = false) {
    clearTimeout(productHoverTimer);
    productsPinned = open && pin;
    productMenu.hidden = !open;
    productButton.setAttribute('aria-expanded', String(open));
  }

  function showMenu(open) {
    header.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (!open) showProducts(false);
  }

  function setupNavigation() {
    menuButton.addEventListener('click', () => showMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    productButton.addEventListener('click', () => showProducts(productMenu.hidden || !productsPinned, true));
    productButton.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      showProducts(true, true);
      productMenu.querySelector('a').focus();
    });
    productGroup.addEventListener('pointerenter', event => {
      if (small.matches || event.pointerType !== 'mouse') return;
      clearTimeout(productHoverTimer);
      if (productMenu.hidden) productHoverTimer = setTimeout(() => showProducts(true), 110);
    });
    productGroup.addEventListener('pointerleave', event => {
      if (small.matches || event.pointerType !== 'mouse') return;
      clearTimeout(productHoverTimer);
      if (!productsPinned && !productMenu.hidden) {
        productHoverTimer = setTimeout(() => {
          if (!productMenu.contains(document.activeElement)) showProducts(false);
        }, 180);
      }
    });
    productGroup.addEventListener('focusout', event => {
      if (event.relatedTarget && !productGroup.contains(event.relatedTarget)) showProducts(false);
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) showMenu(false);
    });
    document.addEventListener('click', event => {
      if (!header.contains(event.target)) showMenu(false);
      else if (!event.target.closest('.nav-products')) showProducts(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (!productMenu.hidden) {
        const restoreFocus = productGroup.contains(document.activeElement);
        showProducts(false);
        if (restoreFocus) productButton.focus();
      } else if (header.classList.contains('menu-open')) {
        showMenu(false);
        menuButton.focus();
      }
    });
    small.addEventListener('change', () => showMenu(false));
  }

  function setupScroll() {
    if (!hero) return;
    const section = document.querySelector('.chapters');
    const track = section.querySelector('.chapter-track');
    const stage = section.querySelector('.chapter-stage');
    const chapters = [...section.querySelectorAll('.chapter')];
    const chapterPhotos = [...section.querySelectorAll('.chapter-visual img')];
    const enoughHeight = matchMedia('(min-height: 560px)');
    let queued = false;
    let pinned = false;
    let renderedFrame = -1;

    function render() {
      queued = false;
      header.classList.toggle('solid', window.scrollY > 34);
      if (!pinned) return;
      const travel = track.offsetHeight - stage.offsetHeight;
      if (travel <= 0) return;
      const passed = Math.max(0, header.offsetHeight - track.getBoundingClientRect().top);
      const step = passed / travel * chapters.length;
      const last = chapters.length - 1;
      const from = Math.min(last, Math.floor(step));
      // Use scroll distance as the clock, with a short pause at each chapter.
      const blend = Math.max(0, Math.min(1, (step - from - .12) / .76));
      const frame = Math.min(last, from + blend * blend * (3 - 2 * blend));
      if (frame === renderedFrame) return;
      renderedFrame = frame;
      const activeIndex = Math.round(frame);

      chapters.forEach((chapter, index) => {
        const distance = index - frame;
        const opacity = Math.max(0, 1 - Math.abs(distance));
        const inView = opacity > 0;
        const active = index === activeIndex;
        const photo = chapterPhotos[index];
        chapter.classList.toggle('current', active);
        chapter.classList.toggle('in-view', inView);
        chapter.inert = !active;
        photo.classList.toggle('current', active);
        photo.classList.toggle('in-view', inView);
        if (!inView) return;
        chapter.style.setProperty('--chapter-offset', distance);
        chapter.style.setProperty('--chapter-opacity', opacity);
        photo.style.setProperty('--photo-clip', Math.max(0, distance) * 100 + '%');
        photo.style.setProperty('--photo-offset', distance * 3 + '%');
      });
    }

    function configureChapters() {
      pinned = enoughHeight.matches && !motion.matches;
      section.toggleAttribute('data-pinned', pinned);
      renderedFrame = -1;
      if (!pinned) chapters.forEach(chapter => { chapter.inert = false; });
      requestRender();
    }

    function requestRender() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    }

    addEventListener('scroll', requestRender, { passive: true });
    addEventListener('resize', requestRender);
    addEventListener('pageshow', requestRender);
    enoughHeight.addEventListener('change', configureChapters);
    motion.addEventListener('change', configureChapters);
    configureChapters();
  }

  let revealObserver;
  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    document.body.dataset.motion = '';
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .08 });
    document.querySelectorAll('[data-reveal], main :is(h2, h3):not(.hero *)')
      .forEach(node => revealObserver.observe(node));
  }

  function setupSlideshow() {
    if (!hero) return;
    const slides = [...hero.querySelectorAll('.slide')];
    const pagers = [...hero.querySelectorAll('.pager')];
    const pause = hero.querySelector('[data-pause]');
    const count = hero.querySelector('.slide-count');
    const announcement = hero.querySelector('.announcement');
    const number = value => String(value).padStart(2, '0');
    let index = 0;
    let paused = motion.matches;
    let hovered = false;
    let focused = false;
    let visible = true;
    let introVisible = false;
    let timer;

    function schedule() {
      clearTimeout(timer);
      if (paused || hovered || focused || document.hidden || !visible || introVisible) return;
      timer = setTimeout(() => show(index + 1), 6900);
    }

    function show(next, announce = false) {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('active', active);
        slide.inert = !active;
        slide.setAttribute('aria-hidden', String(!active));
        pagers[i].setAttribute('aria-pressed', String(active));
      });
      count.textContent = number(index + 1) + ' / ' + number(slides.length);
      if (announce) announcement.textContent = 'Slide ' + (index + 1) + ' of ' + slides.length + '. ' + slides[index].dataset.title;
      schedule();
    }

    function updatePause() {
      pause.toggleAttribute('data-paused', paused);
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      schedule();
    }

    pagers.forEach((button, i) => button.addEventListener('click', () => show(i, true)));
    pause.addEventListener('click', () => {
      paused = !paused;
      updatePause();
    });
    hero.addEventListener('focusin', () => { focused = true; schedule(); });
    hero.addEventListener('focusout', event => {
      focused = hero.contains(event.relatedTarget);
      schedule();
    });
    hero.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') hovered = true;
      schedule();
    });
    hero.addEventListener('pointerleave', () => { hovered = false; schedule(); });
    hero.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1), true);
    });
    document.addEventListener('visibilitychange', schedule);
    document.addEventListener('intro-visibility', event => {
      introVisible = event.detail;
      hero.toggleAttribute('data-text-motion', !introVisible);
      schedule();
    });
    motion.addEventListener('change', event => {
      paused = event.matches;
      updatePause();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      }, { threshold: .2 }).observe(hero);
    }
    hero.setAttribute('data-text-motion', '');
    updatePause();
  }

  function setupMarquee() {
    const marquee = document.querySelector('.marquee');
    if (!marquee) return;
    const button = document.querySelector('.marquee-control');
    const copy = marquee.querySelector('.logo-copy');
    let paused = motion.matches;

    function update() {
      const canAnimate = !motion.matches;
      marquee.classList.toggle('running', canAnimate);
      marquee.classList.toggle('paused', paused);
      copy.hidden = !canAnimate;
      button.textContent = canAnimate && !paused ? 'Pause logos' : 'Play logos';
      button.hidden = !canAnimate;
      if (canAnimate) marquee.scrollLeft = 0;
    }
    button.addEventListener('click', () => {
      paused = !paused;
      update();
    });
    motion.addEventListener('change', event => {
      paused = event.matches;
      update();
    });
    update();
  }

  function setupClientCards() {
    document.querySelectorAll('.client-flip').forEach(card => {
      card.addEventListener('click', () => {
        const flipped = card.getAttribute('aria-pressed') === 'true';
        card.setAttribute('aria-pressed', String(!flipped));
      });
    });
  }

  function setupCatalogs() {
    document.querySelectorAll('[data-catalog]').forEach(catalog => {
      const search = catalog.querySelector('input');
      const filters = [...catalog.querySelectorAll('.filter')];
      const cards = [...catalog.querySelectorAll('.product-card')];
      const results = catalog.querySelector('.results');
      const empty = catalog.querySelector('.empty-results');
      let group = 'all';

      function apply() {
        const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        let count = 0;
        for (const card of cards) {
          const phrase = card.dataset.search;
          const visible = (group === 'all' || group === card.dataset.group) && terms.every(term => phrase.includes(term));
          card.hidden = !visible;
          if (visible) count++;
        }
        results.textContent = count + (count === 1 ? ' product category' : ' product categories');
        empty.hidden = count > 0;
      }

      search.addEventListener('input', apply);
      filters.forEach(button => button.addEventListener('click', () => {
        group = button.dataset.filter;
        filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
        apply();
      }));
      apply();
    });
  }

  function setupProductGallery() {
    const viewer = document.querySelector('.gallery-dialog');
    if (!viewer?.showModal) return;
    const photos = Array.from(document.querySelectorAll('.gallery-link'));
    const image = viewer.querySelector('img');
    const caption = viewer.querySelector('.gallery-viewer-caption');
    const previous = viewer.querySelector('[data-gallery-prev]');
    const next = viewer.querySelector('[data-gallery-next]');
    let origin;
    let selected = 0;

    function show(index) {
      selected = (index + photos.length) % photos.length;
      const photo = photos[selected];
      image.src = photo.href;
      image.alt = photo.dataset.label;
      caption.textContent = photo.dataset.label;
    }

    photos.forEach((photo, index) => {
      photo.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        origin = photo;
        show(index);
        viewer.showModal();
      });
    });

    previous.addEventListener('click', () => show(selected - 1));
    next.addEventListener('click', () => show(selected + 1));
    viewer.addEventListener('keydown', event => {
      if (photos.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(selected + (event.key === 'ArrowRight' ? 1 : -1));
    });
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener('close', () => origin?.focus({ preventScroll: true }));
  }

  function setupProfiles() {
    const board = document.querySelector('.leadership-list');
    if (!board) return;
    const profiles = [...board.querySelectorAll('.profile')];
    const canHover = matchMedia('(hover: hover) and (min-width: 741px)');
    let active = null;
    let dismissed = null;
    let locked = false;

    function show(profile, lock = false) {
      if (active && active !== profile && active.querySelector('.profile-sheet').contains(document.activeElement)) {
        active.querySelector('.profile-toggle').focus({ preventScroll: true });
      }
      active = profile;
      locked = lock;
      profiles.forEach(item => {
        const open = item === profile;
        item.classList.toggle('open', open);
        const sheet = item.querySelector('.profile-sheet');
        sheet.inert = !open;
        sheet.setAttribute('aria-hidden', String(!open));
        const button = item.querySelector('.profile-toggle');
        button.setAttribute('aria-expanded', String(open));
      });
    }

    function hover(profile) {
      if (profile !== dismissed) dismissed = null;
      if (profile && profile !== active && profile !== dismissed) show(profile);
      if (!profile && active && !locked) show(null);
    }

    // Follow the pointer, so moving card boundaries do not switch biographies.
    board.addEventListener('pointermove', event => {
      if (canHover.matches && event.pointerType === 'mouse') hover(event.target.closest('.profile'));
    });
    board.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') hover(null);
    });
    profiles.forEach(profile => {
      const button = profile.querySelector('.profile-toggle');
      profile.addEventListener('click', event => {
        const toggle = small.matches || button.contains(event.target);
        if (toggle && active === profile && locked) {
          dismissed = profile;
          show(null);
        } else if (toggle || event.target.closest('.profile-photo')) {
          show(profile, true);
        }
      });
      profile.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || active !== profile) return;
        dismissed = profile;
        show(null);
        button.focus({ preventScroll: true });
      });
    });
    document.addEventListener('click', event => {
      if (active && !event.target.closest('.profile')) show(null);
    });
  }

  function setupIntro() {
    const intro = document.getElementById('intro');
    if (!intro) return;
    const video = intro.querySelector('video');
    const skip = intro.querySelector('button');
    const replay = document.querySelector('.replay');
    const page = document.querySelector('.site-content');
    let open = false;
    let playerTimeout;
    let hideTimeout;
    let focusTarget;

    function end() {
      if (!open) return;
      clearTimeout(playerTimeout);
      open = false;
      video.pause();
      page.inert = false;
      if (focusTarget) focusTarget.focus({ preventScroll: true });
      else if (intro.contains(document.activeElement)) document.activeElement.blur();
      intro.classList.add('exiting');
      hideTimeout = setTimeout(() => { intro.hidden = true; }, 270);
      document.dispatchEvent(new CustomEvent('intro-visibility', { detail: false }));
    }

    function start(focusFrom) {
      if (open || motion.matches) return;
      clearTimeout(hideTimeout);
      open = true;
      focusTarget = focusFrom;
      intro.hidden = false;
      intro.classList.remove('exiting');
      page.inert = true;
      if (focusFrom) skip.focus({ preventScroll: true });
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      if (video.readyState > 0) video.currentTime = 0;
      playerTimeout = setTimeout(end, 4000);
      document.dispatchEvent(new CustomEvent('intro-visibility', { detail: true }));
      video.play().catch(end);
    }

    skip.addEventListener('click', end);
    video.addEventListener('ended', end);
    video.addEventListener('error', end);
    replay.hidden = motion.matches;
    replay.addEventListener('click', () => start(replay));
    document.addEventListener('keydown', event => {
      if (open && event.key === 'Escape') end();
    });
    motion.addEventListener('change', event => {
      replay.hidden = event.matches;
      if (event.matches) end();
    });
    if (!location.hash && !new URLSearchParams(location.search).has('skip-intro') && !motion.matches) {
      let alreadySeen = false;
      try {
        alreadySeen = sessionStorage.getItem('ri-heritage-intro') === '1';
        sessionStorage.setItem('ri-heritage-intro', '1');
      } catch {
        // Keep playback available if local browser storage is disabled.
      }
      if (!alreadySeen) start();
    }
  }

  setupNavigation();
  setupScroll();
  setupReveal();
  setupSlideshow();
  setupMarquee();
  setupClientCards();
  setupCatalogs();
  setupProductGallery();
  setupProfiles();
  setupIntro();
})();
