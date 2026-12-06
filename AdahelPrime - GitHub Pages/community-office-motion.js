'use strict';
(() => {
  const root = document.documentElement, body = document.body;
  if (!body.classList.contains('prime-theme') || body.classList.contains('prime-motion-ready')) return;
  const toggle = document.getElementById('communityEffectsToggle');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'adahelprime-office-effects-v1';
  let saved = null, pointerFrame = 0, navFrame = 0, pointer = null, lit = null;
  const reflections = new Map();
  function stopReflections() {
    for (const animation of reflections.values()) animation.cancel();
    reflections.clear();
  }
  try { saved = localStorage.getItem(key); } catch {}
  const enabled = () => root.dataset.communityEffects === 'full' && !document.hidden;
  function layer(name) {
    const node = document.createElement('span');
    node.className = name; node.setAttribute('aria-hidden', 'true');
    return node;
  }
  function clearPointer() {
    cancelAnimationFrame(pointerFrame); pointerFrame = 0; pointer = null;
    lit?.classList.remove('prime-lit'); lit = null;
    hero?.style.removeProperty('--prime-parallax-x');
    hero?.style.removeProperty('--prime-parallax-y');
  }
  function apply() {
    // Follow the OS by default; an explicit choice in this page can opt in or out.
    const reduced = saved === 'reduced' || (saved !== 'full' && media.matches);
    root.dataset.communityEffects = reduced ? 'reduced' : 'full';
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(reduced));
      toggle.setAttribute('aria-label', reduced ? 'Activar efectos visuales' : 'Reducir efectos visuales');
      toggle.title = toggle.getAttribute('aria-label');
      toggle.querySelector('span').textContent = reduced ? 'Efectos reducidos' : 'Efectos';
    }
    if (reduced) { clearPointer(); stopReflections(); }
  }
  const hero = document.querySelector('.hero'), nav = document.querySelector('.sidebar nav');
  const sidebar = document.querySelector('.sidebar');
  function embers(host, count) {
    if (!host) return;
    const field = layer('prime-embers');
    for (let i = 0; i < count; i++) {
      const ember = layer('prime-ember');
      ember.style.setProperty('--ember-x', `${8 + (i * 31) % 84}%`);
      ember.style.setProperty('--ember-duration', `${5.5 + (i % 4) * 1.3}s`);
      ember.style.setProperty('--ember-delay', `${-i * 1.13}s`);
      ember.style.setProperty('--ember-drift', `${(i % 2 ? 1 : -1) * (10 + i * 2)}px`);
      field.append(ember);
    }
    host.append(field);
  }
  embers(hero, 9); embers(sidebar, 5);
  hero?.append(layer('prime-mist'));
  sidebar?.prepend(layer('prime-lamplight'));
  const marker = layer('prime-nav-marker'); nav?.append(marker);
  function alignNav() {
    cancelAnimationFrame(navFrame);
    navFrame = requestAnimationFrame(() => {
      navFrame = 0;
      const active = nav?.querySelector('a[aria-current=page]');
      if (!active) { marker.classList.remove('ready'); return; }
      const n = nav.getBoundingClientRect(), a = active.getBoundingClientRect();
      marker.style.setProperty('--marker-y', `${a.top - n.top + nav.scrollTop}px`);
      marker.style.height = `${a.height}px`; marker.classList.add('ready');
    });
  }
  if (nav) {
    new MutationObserver(alignNav).observe(nav, {subtree: true, attributes: true, attributeFilter: ['aria-current']});
    if (window.ResizeObserver) new ResizeObserver(alignNav).observe(nav);
    nav.addEventListener('scroll', alignNav, {passive: true});
  }
  addEventListener('resize', alignNav, {passive: true}); alignNav();

  const surfaces = '.metrics > a,.panel,.forge-pane,.record-item,.forge-entry,.forge-result,.forge-preview-row';
  const prepared = new WeakSet();
  function prepare(node) {
    if (!(node instanceof Element)) return;
    const list = [...node.querySelectorAll(surfaces)];
    if (node.matches(surfaces)) list.unshift(node);
    for (const host of list) {
      if (host.closest('[data-prime-decoration]')) continue;
      if (prepared.has(host)) continue;
      prepared.add(host); host.classList.add('prime-reactive');
      if (!host.querySelector(':scope > .prime-spotlight')) host.append(layer('prime-spotlight'));
    }
  }
  const content = document.querySelector('.content'); prepare(content);
  if (content) new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) {
      if (node.nodeType === 1 && !node.classList.contains('prime-spotlight')) prepare(node);
    }
  }).observe(content, {childList: true, subtree: true});

  document.addEventListener('pointermove', event => {
    if (!enabled() || event.pointerType === 'touch') return;
    const host = event.target.closest(surfaces), overHero = hero?.contains(event.target);
    if (lit !== host) { lit?.classList.remove('prime-lit'); lit = host; }
    if (!host && !overHero) return;
    pointer = {host, overHero, x: event.clientX, y: event.clientY};
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!enabled() || !pointer) return;
      const {host, overHero, x, y} = pointer;
      if (host?.isConnected) {
        const b = host.getBoundingClientRect();
        host.style.setProperty('--prime-pointer-x', `${x - b.left}px`);
        host.style.setProperty('--prime-pointer-y', `${y - b.top}px`);
        host.classList.add('prime-lit');
      }
      if (overHero) {
        const b = hero.getBoundingClientRect();
        hero.style.setProperty('--prime-parallax-x', `${((x - b.left) / b.width - .5) * 8}px`);
        hero.style.setProperty('--prime-parallax-y', `${((y - b.top) / b.height - .5) * 8}px`);
      }
    });
  }, {passive: true});
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget || (lit && !lit.contains(event.relatedTarget))) clearPointer();
    if (hero?.contains(event.target) && !hero.contains(event.relatedTarget)) {
      hero.style.removeProperty('--prime-parallax-x'); hero.style.removeProperty('--prime-parallax-y');
    }
  }, {passive: true});
  document.addEventListener('scroll', clearPointer, {passive: true, capture: true});
  addEventListener('blur', clearPointer);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearPointer(); stopReflections(); }
  });
  document.addEventListener('pointerover', event => {
    if (!enabled() || event.pointerType === 'touch') return;
    const button = event.target.closest('button.primary:not(:disabled),a.button.primary');
    if (!button || (event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) return;
    reflections.get(button)?.cancel();
    // Paint within the button itself: no extra DOM, stacking context or
    // absolute containing block survives a publish/disabled/hidden transition.
    const background = getComputedStyle(button).backgroundImage;
    const finish = () => {
      animation.cancel();
      if (reflections.get(button) === animation) reflections.delete(button);
    };
    const animation = button.animate([
      {backgroundImage: `linear-gradient(110deg,transparent 42%,#ffe9b925 50%,transparent 58%),${background}`,
        backgroundSize: '220% 100%,100% 100%', backgroundPosition: '180% 0,0 0', backgroundRepeat: 'no-repeat'},
      {backgroundImage: `linear-gradient(110deg,transparent 42%,#ffe9b925 50%,transparent 58%),${background}`,
        backgroundSize: '220% 100%,100% 100%', backgroundPosition: '-80% 0,0 0', backgroundRepeat: 'no-repeat'},
    ], {duration: 550, easing: 'ease-out'});
    reflections.set(button, animation);
    animation.finished.then(finish, () => {
      if (reflections.get(button) === animation) reflections.delete(button);
    });
  }, {passive: true});
  document.addEventListener('pointerdown', event => {
    if (!enabled() || event.button !== 0 || event.pointerType === 'touch') return;
    if (!event.target.closest('button:not(:disabled),a.button,.sidebar nav a')) return;
    const rings = [...document.querySelectorAll('.prime-ripple')];
    if (rings.length >= 4) rings[0].remove();
    const ring = layer('prime-ripple');
    ring.style.left = `${event.clientX}px`; ring.style.top = `${event.clientY}px`;
    body.append(ring); ring.addEventListener('animationend', () => ring.remove(), {once: true});
    setTimeout(() => ring.remove(), 800);
  }, {passive: true});
  for (const number of document.querySelectorAll('.metrics strong')) {
    let previous = number.textContent;
    new MutationObserver(() => {
      const value = number.textContent;
      if (value !== previous && enabled()) {
        number.classList.remove('prime-stat-change'); void number.offsetWidth;
        number.classList.add('prime-stat-change');
      }
      previous = value;
    }).observe(number, {childList: true, characterData: true, subtree: true});
    number.addEventListener('animationend', () => number.classList.remove('prime-stat-change'));
  }
  toggle?.addEventListener('click', () => {
    saved = root.dataset.communityEffects === 'full' ? 'reduced' : 'full';
    try { localStorage.setItem(key, saved); } catch {}
    apply();
  });
  media.addEventListener('change', apply);
  addEventListener('hashchange', () => { clearPointer(); stopReflections(); alignNav(); });
  body.classList.add('prime-motion-ready'); apply();
})();
