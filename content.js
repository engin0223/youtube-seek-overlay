(() => {
  'use strict';

  const BURST_MS = 700;
  const STEPS = { ArrowLeft: -5, ArrowRight: 5, KeyJ: -10, KeyL: 10 };
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"]';
  // Widgets that use the arrow keys themselves (volume slider, settings menu, etc.)
  const ARROW_WIDGETS = '[role="slider"]:not(.ytp-progress-bar), [role^="menu"], [role="listbox"], [role="option"], [role="tab"], [role="radio"]';

  const badges = new Map(); // direction (-1 | 1) -> element
  let total = 0;
  let direction = 0;
  let timer = 0;
  let nudge = 0;

  // Keep the bottom bar up during a burst. The class forces it visible; the
  // synthetic mouse move makes YouTube refresh the progress bar and time,
  // and lets it auto-hide on its usual delay afterwards.
  function keepControls(player) {
    player.classList.add('yss-seeking');
    // Deferred so it runs after YouTube has handled the key press.
    setTimeout(() => {
      const box = player.getBoundingClientRect();
      nudge = 1 - nudge; // YouTube may ignore a pointer that hasn't moved
      player.dispatchEvent(new MouseEvent('mousemove', {
        bubbles: true,
        clientX: box.left + box.width / 2 + nudge,
        clientY: box.top + box.height / 2,
      }));
    }, 0);
  }

  // YouTube adds this class during a keyboard seek to hide the bottom bar.
  const HIDE_CLASS = 'ytp-unified-seek-hide-controls';
  const watched = new WeakSet();
  const unhider = new MutationObserver((records) => {
    for (const { target } of records) {
      // Check first: an unconditional remove() would retrigger the observer forever.
      if (target.classList.contains(HIDE_CLASS)) target.classList.remove(HIDE_CLASS);
    }
  });

  function watchPlayer(player) {
    player.classList.remove(HIDE_CLASS);
    if (watched.has(player)) return;
    watched.add(player);
    unhider.observe(player, { attributes: true, attributeFilter: ['class'] });
  }

  function releaseControls() {
    document.querySelector('.yss-seeking')?.classList.remove('yss-seeking');
  }

  function reset() {
    clearTimeout(timer);
    total = 0;
    direction = 0;
    badges.forEach((badge) => badge.remove());
    badges.clear();
    releaseControls();
  }

  function createBadge(dir) {
    const badge = document.createElement('div');
    badge.className = `yss-badge ${dir < 0 ? 'yss-back' : 'yss-forward'}`;
    badge.setAttribute('aria-hidden', 'true');

    // Built with DOM APIs (no innerHTML) to stay clear of Trusted Types.
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 36 14');
    svg.setAttribute('class', 'yss-arrows');
    for (let i = 0; i < 3; i++) {
      const triangle = document.createElementNS(SVG_NS, 'path');
      const x = i * 12;
      triangle.setAttribute('d', `M${x + 1} 1L${x + 11} 7L${x + 1} 13Z`);
      svg.appendChild(triangle);
    }

    const label = document.createElement('span');
    label.className = 'yss-label';
    badge.append(svg, label);
    return badge;
  }

  function show(player, step) {
    const dir = Math.sign(step);
    // direction is non-zero only while a burst is still alive
    total = dir === direction ? total + step : step;
    direction = dir;

    let badge = badges.get(dir);
    if (!badge || badge.parentElement !== player) {
      badge?.remove();
      badge = createBadge(dir);
      badges.set(dir, badge);
      player.appendChild(badge);
    }

    badges.get(-dir)?.classList.remove('yss-visible', 'yss-pulse');
    badge.querySelector('.yss-label').textContent = `${total > 0 ? '+' : ''}${total}s`;

    badge.classList.remove('yss-pulse');
    void badge.offsetWidth; // force reflow so the arrow animation restarts
    badge.classList.add('yss-visible', 'yss-pulse');

    clearTimeout(timer);
    timer = setTimeout(() => {
      badge.classList.remove('yss-visible');
      total = 0;
      direction = 0;
      releaseControls();
    }, BURST_MS);
  }

  function onKeyDown(event) {
    if (location.pathname !== '/watch') return;
    if (!event.isTrusted || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    // Follow the typed letter on Latin layouts; fall back to the physical key otherwise.
    const key = /^[a-z]$/i.test(event.key) ? `Key${event.key.toUpperCase()}` : event.code;
    const step = STEPS[key];
    if (!step) return;

    const target = event.composedPath()[0];
    if (target instanceof Element) {
      if (target.isContentEditable || target.closest(EDITABLE)) return;
      if (key.startsWith('Arrow') && target.closest(ARROW_WIDGETS)) return;
    }

    const player = document.querySelector('#movie_player.html5-video-player');
    if (!player || player.classList.contains('ad-showing') || !player.querySelector('video')) return;

    watchPlayer(player);
    show(player, step);
    keepControls(player);
  }

  // Capture phase: see the key even if YouTube stops propagation.
  // We never call preventDefault, so YouTube does the actual seeking.
  window.addEventListener('keydown', onKeyDown, true);

  document.addEventListener('yt-navigate-start', reset);
  document.addEventListener('yt-navigate-finish', reset);
  document.addEventListener('fullscreenchange', reset);
})();
