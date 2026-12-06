'use strict';
(() => {
  const community = document.body.classList.contains('prime-theme');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tooltip = document.createElement('aside');
  tooltip.id = 'office-skill-tooltip';
  tooltip.className = 'office-skill-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  if (typeof tooltip.showPopover === 'function') tooltip.popover = 'manual';
  const toast = document.createElement('div');
  toast.className = 'office-success-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.hidden = true;
  const dragStatus = document.createElement('div');
  dragStatus.className = 'office-drag-status';
  dragStatus.setAttribute('role', 'status');
  dragStatus.hidden = true;
  document.body.append(tooltip, toast, dragStatus);
  let target, previousDescription, previousTitle, closeTimer, toastTimer;
  const pulses = new WeakMap();

  function positionTip() {
    if (!target?.isConnected) { hideTip(); return; }
    const box = target.getBoundingClientRect();
    const width = tooltip.offsetWidth, height = tooltip.offsetHeight;
    tooltip.style.left = Math.max(12, Math.min(innerWidth - width - 12, box.left + box.width / 2 - width / 2)) + 'px';
    const below = box.bottom + 12;
    tooltip.style.top = Math.max(12, below + height <= innerHeight - 12 ? below : box.top - height - 12) + 'px';
  }

  function hideTip() {
    clearTimeout(closeTimer);
    if (target) {
      if (previousDescription) target.setAttribute('aria-describedby', previousDescription);
      else target.removeAttribute('aria-describedby');
      if (previousTitle) target.title = previousTitle;
    }
    target = null;
    if (tooltip.popover && tooltip.matches(':popover-open')) tooltip.hidePopover();
    tooltip.hidden = true;
  }
  function showTip(control) {
    if (target === control) { clearTimeout(closeTimer); return; }
    hideTip(); target = control;
    previousDescription = control.getAttribute('aria-describedby');
    previousTitle = control.title;
    control.removeAttribute('title');
    control.setAttribute('aria-describedby', tooltip.id);
    const title = document.createElement('strong');
    title.textContent = control.dataset.forgeTip;
    const description = document.createElement('p');
    description.textContent = control.dataset.forgeDescription;
    tooltip.replaceChildren(title, description);
    if (control.dataset.forgeVariable === 'true') {
      const note = document.createElement('small');
      note.textContent = '… indica un valor variable según el equipo. La descripción corresponde al catálogo instalado.';
      tooltip.append(note);
    }
    tooltip.hidden = false;
    if (tooltip.popover) tooltip.showPopover();
    positionTip();
  }
  document.addEventListener('pointerover', event => {
    const control = event.target.closest('[data-forge-tip]');
    if (control) showTip(control);
  });
  document.addEventListener('pointerout', event => {
    if (!target || target.contains(event.relatedTarget) || tooltip.contains(event.relatedTarget)) return;
    closeTimer = setTimeout(hideTip, 120);
  });
  tooltip.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  tooltip.addEventListener('pointerleave', () => { closeTimer = setTimeout(hideTip, 120); });
  document.addEventListener('focusin', event => {
    const control = event.target.closest('[data-forge-tip]');
    if (control) showTip(control); else hideTip();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTip(); });
  document.addEventListener('scroll', event => {
    if (tooltip.contains(event.target)) return;
    if (target && document.activeElement === target) positionTip(); else hideTip();
  }, true);
  addEventListener('resize', hideTip);

  function pulse(node, className) {
    const {communityEffects, effects} = document.documentElement.dataset;
    const mode = community ? communityEffects : effects;
    if (!node || document.hidden || mode === 'reduced' || (reduced.matches && mode !== 'full')) return;
    const prior = pulses.get(node);
    if (prior) { clearTimeout(prior.timer); node.classList.remove(prior.className); }
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    pulses.set(node, {className, timer: setTimeout(() => {
      node.classList.remove(className); pulses.delete(node);
    }, 900)});
  }

  window.communityForgeEffects = {
    dismissSkillTip: hideTip,
    clearConfirmation() { clearTimeout(toastTimer); toast.hidden = true; },
    reveal(node) { pulse(node, 'office-detail-enter'); },
    dragHint(message) { dragStatus.textContent = message; dragStatus.hidden = !message; hideTip(); },
    success(message, url, control, board) {
      clearTimeout(toastTimer);
      const check = document.createElement('span');
      check.className = 'office-success-check'; check.textContent = '✓';
      check.setAttribute('aria-hidden', 'true');
      const text = document.createElement('strong'); text.textContent = message;
      toast.replaceChildren(check, text);
      if (url) {
        try {
          const parsed = new URL(url);
          if (parsed.protocol === 'https:' && parsed.hostname === 'discord.com' && parsed.pathname.startsWith('/channels/')) {
            const link = document.createElement('a');
            link.href = parsed.href; link.target = '_blank'; link.rel = 'noopener';
            link.textContent = 'Ver publicación ↗'; toast.append(link);
          }
        } catch {}
      }
      const close = document.createElement('button');
      close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', 'Cerrar confirmación');
      close.onclick = () => { toast.hidden = true; clearTimeout(toastTimer); };
      toast.append(close); toast.hidden = false;
      pulse(control, 'office-confirmed'); pulse(board, 'office-forged');
      toastTimer = setTimeout(() => { toast.hidden = true; }, 7000);
    },
  };
  function enterView() {
    hideTip(); dragStatus.hidden = true;
    const section = [...document.querySelectorAll('.content > section')].find(node => !node.hidden);
    pulse(section, 'office-view-enter');
  }
  function visibility() {
    document.body.classList.toggle('office-effects-paused', document.hidden);
    if (document.hidden) hideTip();
  }
  document.addEventListener('visibilitychange', visibility);
  visibility();
  if (community) {
    addEventListener('hashchange', () => requestAnimationFrame(enterView));
    enterView();
  }
})();
