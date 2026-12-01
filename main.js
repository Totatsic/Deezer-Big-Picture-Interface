// ==UserScript==
// @name         Deezer Big Picture ULTRA v6
// @namespace    https://chat.openai.com/
// @version      5.3.0
// @description  Lecteur Big Picture ULTRA pour Deezer : pause synchronisée, timeline glissable, répétition, file d'attente, Flow, couleurs séparées et horloges SVG lisibles, sans surcouche sur les pochettes.
// @author       Totatsic
// @match        https://www.deezer.com/*
// @match        https://deezer.com/*
// @match        http://www.deezer.com/*
// @match        http://deezer.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  const IDS = {
    root: 'dzbp-ultra-v4',
    fab: 'dzbp-ultra-fab-v4',
    style: 'dzbp-ultra-style-v4',
    toast: 'dzbp-ultra-toast-v4',
    settings: 'dzbp-settings-v4',
    clock: 'dzbp-clock-v4',
  };

  const STORAGE = 'dzbp-ultra-settings-v4';
  const PENDING_FLOW = 'dzbp-ultra-flow-pending-v4';

  const DEFAULTS = {
    backgroundMode: 'adaptive',
    backgroundColor: '#15191E',
    backgroundDim: 0.46,
    backgroundBlur: 28,
    buttonMode: 'fixed',
    buttonColor: '#E6FF42',
    coverSize: 560,
    coverRadius: 28,
    coverGlow: 0.42,
    titleScale: 1,
    showAlbum: true,
    flowButton: true,
    clockEnabled: true,
    clockSkin: 'digital-neon',
    clock24h: true,
    clockSize: 28,
    clockX: 2.0,
    clockY: 82.0,
    clockLocked: false,
    fabX: 1.2,
    fabY: 90.8,
    reduceMotion: false,
    browserFullscreen: false,
  };

  const CLOCK_PRESETS = {
    'top-left':      { label: 'Haut gauche',    x: 2,  y: 2 },
    'top-center':    { label: 'Haut centre',    x: 50, y: 2 },
    'top-right':     { label: 'Haut droite',    x: 78, y: 2 },
    'center-left':   { label: 'Milieu gauche',  x: 2,  y: 45 },
    'center':        { label: 'Centre',         x: 40, y: 45 },
    'center-right':  { label: 'Milieu droite',  x: 78, y: 45 },
    'bottom-left':   { label: 'Bas gauche',     x: 2,  y: 88 },
    'bottom-center': { label: 'Bas centre',     x: 50, y: 88 },
    'bottom-right':  { label: 'Bas droite',     x: 78, y: 88 },
  };

  const CLOCK_SKINS = {
    // Original V1-style digital skins
    'digital-classic': { name: 'Classique', type: 'digital' },
    'digital-minimal': { name: 'Minimal', type: 'digital' },
    'digital-mono': { name: 'Monospace', type: 'digital' },
    'digital-neon': { name: 'Neon', type: 'digital' },
    'digital-outline': { name: 'Outline', type: 'digital' },
    'digital-pill': { name: 'Pill', type: 'digital' },
    'digital-lcd': { name: 'LCD', type: 'digital' },
    'digital-elegant': { name: 'Élégant', type: 'digital' },

    // New analog / needle skins
    'analog-neon': { name: 'Aiguilles · Neon', type: 'analog' },
    'analog-glass': { name: 'Aiguilles · Glass', type: 'analog' },
    'analog-minimal': { name: 'Aiguilles · Minimal', type: 'analog' },
    'analog-orbit': { name: 'Aiguilles · Orbit', type: 'analog' },
    'analog-roman': { name: 'Aiguilles · Roman', type: 'analog' },
    'analog-dot': { name: 'Aiguilles · Dot', type: 'analog' },
    'analog-cyber': { name: 'Aiguilles · Cyber', type: 'analog' },
    'analog-classic': { name: 'Aiguilles · Classique', type: 'analog' },
  };

  // Exact Deezer hooks used by current third-party Deezer scripts.
  const SELECTORS = {
    play: [
      '.player-controls [data-testid="PlayIcon"]',
      '.player-controls .svg-icon-play',
      '[data-testid="PlayIcon"]',
      '[data-testid="play"]',
    ],
    pause: [
      '.player-controls [data-testid="PauseIcon"]',
      '.player-controls .svg-icon-pause',
      '[data-testid="PauseIcon"]',
      '[data-testid="pause"]',
    ],
    next: [
      '.player-controls [data-testid="StepForwardIcon"]',
      '.control-next',
      '[data-testid="StepForwardIcon"]',
      '[aria-label*="Suivant" i]',
      '[aria-label*="Next" i]',
    ],
    prev: [
      '.player-controls [data-testid="StepBackwardIcon"]',
      '.control-prev',
      '[data-testid="StepBackwardIcon"]',
      '[aria-label*="Précédent" i]',
      '[aria-label*="Previous" i]',
    ],
    queue: [
      '.player-options > ul > li:nth-child(2) > button',
      '[data-testid*="queue" i]',
      '[aria-label*="queue" i]',
      '[aria-label*="file d’attente" i]',
      '[title*="queue" i]',
      '[title*="file d’attente" i]',
    ],

    repeat: [
      '[data-testid*="repeat" i]',
      '[aria-label*="repeat" i]',
      '[aria-label*="répéter" i]',
      '[title*="repeat" i]',
      '[title*="répéter" i]',
      'button[class*="repeat" i]',
    ],
    title: [
      '.player-bottom .track-link',
      '.marquee-content .track-link',
      '.player-bottom [class*="track-title" i]',
      '[data-testid="track-title"]',
    ],
    artist: [
      '.player-bottom .artist-link',
      '.player-bottom [class*="artist-link" i]',
      '.player-bottom [class*="artist" i] a',
      '[data-testid="artist"]',
    ],
    album: [
      '.player-bottom .album-link',
      '.player-bottom [class*="album" i] a',
      '[data-testid="album"]',
    ],
    cover: [
      '.player-bottom img',
      '.player-bottom [class*="cover" i] img',
      '.queuelist.is-available img',
      '[class*="cover" i] img',
    ],
    progress: [
      '.player-bottom input[type="range"]',
      '.player-bottom [role="slider"]',
      '.player-controls input[type="range"]',
      '.player-controls [role="slider"]',
    ],
  };

  const state = {
    open: false,
    settingsOpen: false,
    clockMenuOpen: false,
    track: {
      title: 'Aucune musique détectée',
      artist: 'Deezer',
      album: '',
      cover: '',
      playing: false,
      current: 0,
      duration: 0,
    },
    adaptiveAccent: DEFAULTS.buttonColor,
    lastCover: '',
    lastTrackKey: '',
    fabDragUntil: 0,
  };

  let settings = loadSettings();
  let refreshTimer = 0;
  let clockTimer = 0;
  let toastTimer = 0;
  let coverTransitionTimer = 0;
  let observer = null;

  // ============================================================
  // STORAGE
  // ============================================================

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (!raw) return { ...DEFAULTS };
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return { ...DEFAULTS };
      return { ...DEFAULTS, ...saved };
    } catch (_) {
      return { ...DEFAULTS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(settings));
    } catch (_) {}
  }

  function resetSettings() {
    settings = { ...DEFAULTS };
    saveSettings();
  }

  window.addEventListener('pagehide', saveSettings);
  window.addEventListener('beforeunload', saveSettings);
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE || !event.newValue) return;
    try {
      const saved = JSON.parse(event.newValue);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return;
      settings = { ...DEFAULTS, ...saved };
      if (document.getElementById(IDS.root)) {
        syncSettingsUI();
        applyStyles();
        updateClock();
      }
      applyFabPosition();
    } catch (_) {}
  });

  // ============================================================
  // HELPERS
  // ============================================================

  function q(root, selectors) {
    for (const selector of selectors) {
      try {
        const el = root.querySelector(selector);
        if (el) return el;
      } catch (_) {}
    }
    return null;
  }

  function qa(root, selectors) {
    const out = [];
    for (const selector of selectors) {
      try { out.push(...root.querySelectorAll(selector)); } catch (_) {}
    }
    return [...new Set(out)];
  }

  function text(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim();
  }

  function esc(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function visible(el) {
    if (!el) return false;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      rect.width > 0 && rect.height > 0 &&
      rect.bottom > 0 && rect.right > 0 &&
      rect.top < innerHeight && rect.left < innerWidth;
  }

  function inMod(el) {
    return Boolean(el?.closest(`#${IDS.root}`));
  }

  function fmtTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = String(total % 60).padStart(2, '0');
    return hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}`
      : `${minutes}:${secs}`;
  }

  function rgb(hex) {
    const value = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(value)) return null;
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16),
    };
  }

  function hex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function luminance(color) {
    const c = rgb(color);
    if (!c) return 0.5;
    const parts = [c.r, c.g, c.b].map(v => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
  }

  function readable(color) {
    return luminance(color) > 0.52 ? '#111318' : '#FFFFFF';
  }

  function cssUrl(url) {
    return String(url || '').replaceAll('\\', '\\\\').replaceAll('"', '\\"');
  }

  function buttonColor() {
    if (settings.buttonMode === 'monochrome') return '#FFFFFF';
    if (settings.buttonMode === 'adaptive') return state.adaptiveAccent || DEFAULTS.buttonColor;
    return settings.buttonColor;
  }

  // ============================================================
  // DEEZER CONTROLS
  // ============================================================

  function clickableFrom(el) {
    if (!el) return null;
    if (el.matches('button,[role="button"]')) return el;
    return el.closest('button,[role="button"]') || el.parentElement || el;
  }

  function exactControl(kind) {
    const candidates = [];
    for (const selector of SELECTORS[kind]) {
      try {
        document.querySelectorAll(selector).forEach(icon => {
          if (inMod(icon) || !visible(icon)) return;
          const button = clickableFrom(icon);
          if (button && !inMod(button) && visible(button)) candidates.push(button);
        });
      } catch (_) {}
    }

    const unique = [...new Set(candidates)];
    unique.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      return Math.abs(innerHeight - ar.bottom) - Math.abs(innerHeight - br.bottom);
    });

    return unique[0] || null;
  }

  function clickElement(el) {
    if (!el) return false;
    try {
      el.click();
      return true;
    } catch (_) {}
    try {
      el.dispatchEvent(new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window,
      }));
      return true;
    } catch (_) {}
    return false;
  }

  function activeAudio() {
    const audios = [...document.querySelectorAll('audio')]
      .filter(a => !inMod(a) && Number.isFinite(a.duration) && a.duration > 0);

    const playing = audios.find(a => !a.paused && !a.ended);
    if (playing) return playing;

    audios.sort((a, b) => (b.currentTime || 0) - (a.currentTime || 0));
    return audios[0] || null;
  }

  function deezerPlayer() {
    try {
      return window.dzPlayer || window.DZ?.player || null;
    } catch (_) {
      return null;
    }
  }

  function playDeezer() {
    const player = deezerPlayer();

    try {
      if (player?.control && typeof player.control.play === 'function') {
        const result = player.control.play();
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    try {
      if (player && typeof player.play === 'function') {
        const result = player.play();
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    const button = exactControl('play');
    if (button && clickElement(button)) return true;

    const audio = activeAudio();
    if (audio) {
      try {
        const result = audio.play();
        if (result?.catch) result.catch(() => {});
        return true;
      } catch (_) {}
    }

    return false;
  }

  function pauseDeezer() {
    const player = deezerPlayer();

    // Deezer exposes isPaused() and control.pause() in current web integrations.
    try {
      if (player?.control && typeof player.control.pause === 'function') {
        const result = player.control.pause();
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    try {
      if (player && typeof player.pause === 'function') {
        const result = player.pause();
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    // Last-resort fallback: exact PauseIcon button, then media element.
    const pauseButton = exactControl('pause');
    if (pauseButton && clickElement(pauseButton)) return true;

    const audio = activeAudio();
    if (audio) {
      try {
        audio.pause();
        return true;
      } catch (_) {}
    }

    return false;
  }

  function isPlaying() {
    const player = deezerPlayer();

    try {
      if (player && typeof player.isPaused === 'function') {
        return !Boolean(player.isPaused());
      }
    } catch (_) {}

    try {
      if (player?.getState && typeof player.getState === 'function') {
        const value = player.getState();
        if (typeof value === 'string') {
          const v = value.toLowerCase();
          if (v.includes('play')) return true;
          if (v.includes('pause') || v.includes('stop')) return false;
        }
      }
    } catch (_) {}

    const audio = activeAudio();
    if (audio) {
      return !audio.paused && !audio.ended;
    }

    try {
      if (navigator.mediaSession?.playbackState === 'playing') return true;
      if (navigator.mediaSession?.playbackState === 'paused') return false;
    } catch (_) {}

    return Boolean(exactControl('pause'));
  }

  function syncPlaybackState() {
    const next = isPlaying();
    state.track.playing = next;
    updatePlayUI();

    const status = document.getElementById('dzbp-status');
    const statusText = document.getElementById('dzbp-status-text');

    if (status) status.classList.toggle('playing', next);
    if (statusText) {
      statusText.textContent = next
        ? 'Deezer · lecture en cours'
        : 'Deezer · en pause';
    }
  }

  function pulsePlaybackSync() {
    [0, 70, 150, 260, 420, 650].forEach(delay => {
      window.setTimeout(() => {
        syncPlaybackState();
        if (delay >= 150) refresh(true);
      }, delay);
    });
  }

  function togglePlayback() {
    const playing = isPlaying();
    const ok = playing ? pauseDeezer() : playDeezer();
    pulsePlaybackSync();
    return ok;
  }

  function nextTrack() {
    return clickElement(exactControl('next'));
  }

  function prevTrack() {
    return clickElement(exactControl('prev'));
  }

  function normalizeRepeatMode(value) {
    if (typeof value === 'number') {
      if (value === 2) return 2;
      if (value === 1) return 1;
      return 0;
    }

    const v = String(value ?? '').toLowerCase();
    if (v.includes('one') || v.includes('track') || v.includes('song') || v.includes('piste')) return 2;
    if (v.includes('all') || v.includes('playlist') || v.includes('queue') || v.includes('tout')) return 1;
    return 0;
  }

  function getRepeatMode() {
    const player = deezerPlayer();

    try {
      if (player && typeof player.getRepeat === 'function') {
        return normalizeRepeatMode(player.getRepeat());
      }
    } catch (_) {}

    const native = exactControl('repeat');
    if (native) {
      const raw = [
        native.getAttribute('aria-label'),
        native.getAttribute('title'),
        native.getAttribute('aria-pressed'),
        native.className,
      ].filter(Boolean).join(' ').toLowerCase();

      if (raw.includes('one') || raw.includes('track') || raw.includes('song') || raw.includes('piste')) return 2;
      if (raw.includes('all') || raw.includes('playlist') || raw.includes('queue') || raw.includes('tout')) return 1;
      if (raw.includes('repeat')) return 1;
    }

    return state.repeatMode;
  }

  function directSetRepeat(mode) {
    const player = deezerPlayer();
    const controls = [
      player?.control,
      player,
    ].filter(Boolean);

    for (const target of controls) {
      for (const name of ['setRepeat', 'repeat', 'toggleRepeat']) {
        if (typeof target[name] !== 'function') continue;

        try {
          if (name === 'toggleRepeat') {
            let guard = 0;
            while (getRepeatMode() !== mode && guard++ < 4) {
              target[name]();
            }
          } else {
            const result = target[name](mode);
            if (result?.catch) result.catch(() => {});
          }

          if (getRepeatMode() === mode) return true;
        } catch (_) {}
      }
    }

    return false;
  }

  function clickNativeRepeatUntil(mode) {
    const native = exactControl('repeat');
    if (!native) return false;

    let guard = 0;
    while (getRepeatMode() !== mode && guard++ < 4) {
      if (!clickElement(native)) return false;
    }

    return getRepeatMode() === mode;
  }

  function setRepeatMode(mode) {
    mode = normalizeRepeatMode(mode);

    if (directSetRepeat(mode)) {
      state.repeatMode = mode;
      updateRepeatUI();
      return true;
    }

    if (clickNativeRepeatUntil(mode)) {
      state.repeatMode = mode;
      updateRepeatUI();
      return true;
    }

    showToast('Le contrôle Répéter de Deezer n’a pas été trouvé.', 'warn');
    return false;
  }

  function cycleRepeat() {
    const current = getRepeatMode();
    const next = current === 0 ? 1 : current === 1 ? 2 : 0;
    const ok = setRepeatMode(next);

    if (ok) {
      const names = {
        0: 'Répétition désactivée',
        1: 'Répétition : toute la file',
        2: 'Répétition : cette musique',
      };

      showToast(names[next], 'success');
    }

    return ok;
  }

  function updateRepeatUI() {
    const button = document.getElementById('dzbp-repeat');
    if (!button) return;

    const mode = getRepeatMode();
    state.repeatMode = mode;

    button.classList.toggle('active', mode !== 0);
    button.classList.toggle('one', mode === 2);

    button.innerHTML = '↻';

    const label =
      mode === 0
        ? 'Répétition désactivée'
        : mode === 1
          ? 'Répéter toute la file'
          : 'Répéter cette musique';

    button.title = label;
    button.setAttribute('aria-label', label);
  }

  function queueNative() {
    const button = exactControl('queue');
    if (button) return clickElement(button);
    showToast('Bouton de file d’attente Deezer introuvable.', 'warn');
    return false;
  }

  function seekDeezer(percent) {
    percent = clamp(Number(percent), 0, 100);
    const player = deezerPlayer();
    const fraction = percent / 100;

    try {
      if (player?.control && typeof player.control.seek === 'function') {
        const result = player.control.seek(fraction);
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    try {
      if (player && typeof player.seek === 'function') {
        const result = player.seek(percent);
        if (result?.catch) result.catch(() => {});
        return true;
      }
    } catch (_) {}

    const audio = activeAudio();
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      try {
        audio.currentTime = audio.duration * fraction;
        return true;
      } catch (_) {}
    }

    const slider = qa(getPlayerRoot(), SELECTORS.progress)
      .filter(el => !inMod(el) && visible(el))[0];

    if (!slider) return false;

    if (slider instanceof HTMLInputElement) {
      const min = Number(slider.min || 0);
      const max = Number(slider.max || 100);
      slider.value = String(min + (max - min) * fraction);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    return false;
  }

  function seekFromTimelineEvent(event, timeline) {
    const rect = timeline.getBoundingClientRect();
    if (!rect.width) return false;

    const x = clamp(event.clientX - rect.left, 0, rect.width);
    const percent = (x / rect.width) * 100;
    return seekDeezer(percent);
  }

  function bindTimelineDrag() {
    const timeline = document.getElementById('dzbp-progress');
    if (!timeline) return;

    let pointerId = null;

    timeline.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;

      pointerId = event.pointerId;
      state.timelineDragging = true;

      try {
        timeline.setPointerCapture(pointerId);
      } catch (_) {}

      seekFromTimelineEvent(event, timeline);
      event.preventDefault();
      event.stopPropagation();
    });

    timeline.addEventListener('pointermove', event => {
      if (pointerId !== event.pointerId) return;
      if (!state.timelineDragging) return;

      seekFromTimelineEvent(event, timeline);
      event.preventDefault();
    });

    const finish = event => {
      if (pointerId !== event.pointerId) return;

      seekFromTimelineEvent(event, timeline);
      state.timelineDragging = false;

      try {
        timeline.releasePointerCapture(pointerId);
      } catch (_) {}

      pointerId = null;
      window.setTimeout(() => refresh(true), 70);
      event.preventDefault();
    };

    timeline.addEventListener('pointerup', finish);
    timeline.addEventListener('pointercancel', finish);
  }

  function getPlayerRoot() {
    const roots = qa(document, [
      '.player-bottom',
      '.player-controls',
      '#page_player',
      '#dzr-app',
    ]).filter(el => !inMod(el) && visible(el));

    roots.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const sa = (ar.bottom > innerHeight * .70 ? 100 : 0) + (ar.width > innerWidth * .4 ? 30 : 0);
      const sb = (br.bottom > innerHeight * .70 ? 100 : 0) + (br.width > innerWidth * .4 ? 30 : 0);
      return sb - sa;
    });

    return roots[0] || document;
  }

  // ============================================================
  // TRACK METADATA
  // ============================================================

  function firstText(root, selectors) {
    for (const selector of selectors) {
      try {
        const nodes = [...root.querySelectorAll(selector)]
          .filter(el => !inMod(el) && visible(el));
        const value = nodes.map(el => text(el.textContent)).find(Boolean);
        if (value) return value;
      } catch (_) {}
    }
    return '';
  }

  function coverFromDom(root) {
    const imgs = qa(root, SELECTORS.cover)
      .filter(img => !inMod(img) && visible(img) && (img.currentSrc || img.src));

    imgs.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      return br.width * br.height - ar.width * ar.height;
    });

    return imgs[0]?.currentSrc || imgs[0]?.src || '';
  }

  function mediaMeta() {
    try { return navigator.mediaSession?.metadata || null; } catch (_) { return null; }
  }

  function mediaPosition() {
    const audio = activeAudio();
    if (audio) return {
      current: Number(audio.currentTime || 0),
      duration: Number(audio.duration || 0),
    };

    try {
      if (typeof window.getMediaPosition === 'function') {
        const pos = window.getMediaPosition();
        if (pos && Number.isFinite(Number(pos.position)) && Number.isFinite(Number(pos.duration))) {
          return { current: Number(pos.position), duration: Number(pos.duration) };
        }
      }
    } catch (_) {}

    try {
      const player = deezerPlayer();
      if (player && typeof player.getPosition === 'function' && typeof player.getDuration === 'function') {
        return { current: Number(player.getPosition()), duration: Number(player.getDuration()) };
      }
    } catch (_) {}

    return null;
  }

  function getTrackState() {
    const meta = mediaMeta();
    const root = getPlayerRoot();
    const pos = mediaPosition();

    let cover = '';
    if (meta?.artwork?.length) {
      const art = [...meta.artwork].sort((a, b) => {
        const aa = parseInt(String(a.sizes || '').split('x')[0], 10) || 0;
        const bb = parseInt(String(b.sizes || '').split('x')[0], 10) || 0;
        return bb - aa;
      })[0];
      cover = art?.src || '';
    }
    cover ||= coverFromDom(root);

    return {
      title: text(meta?.title) || firstText(root, SELECTORS.title) || state.track.title,
      artist: text(meta?.artist) || firstText(root, SELECTORS.artist) || state.track.artist,
      album: text(meta?.album) || firstText(root, SELECTORS.album) || state.track.album,
      cover,
      playing: isPlaying(),
      current: pos?.current ?? state.track.current,
      duration: pos?.duration ?? state.track.duration,
    };
  }

  // ============================================================
  // ADAPTIVE COLOR
  // ============================================================

  function extractColor(url) {
    return new Promise(resolve => {
      if (!url) return resolve(null);

      const img = new Image();
      img.crossOrigin = 'anonymous';

      const done = value => {
        img.onload = null;
        img.onerror = null;
        resolve(value);
      };

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const size = 24;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, size, size);
          const data = ctx.getImageData(0, 0, size, size).data;

          let r = 0, g = 0, b = 0, wsum = 0;

          for (let i = 0; i < data.length; i += 4) {
            const rr = data[i], gg = data[i + 1], bb = data[i + 2], aa = data[i + 3] / 255;
            const max = Math.max(rr, gg, bb);
            const min = Math.min(rr, gg, bb);
            const sat = max === 0 ? 0 : (max - min) / max;
            const w = aa * (0.25 + sat * 1.75);
            r += rr * w; g += gg * w; b += bb * w; wsum += w;
          }

          if (!wsum) return done(null);

          r /= wsum; g /= wsum; b /= wsum;

          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          if (lum < 0.18) {
            const boost = 0.18 / Math.max(lum, 0.03);
            r *= boost; g *= boost; b *= boost;
          }

          done(hex(r, g, b));
        } catch (_) {
          done(null);
        }
      };

      img.onerror = () => done(null);
      img.src = url;
    });
  }

  async function updateAdaptiveColor(cover) {
    if (settings.buttonMode !== 'adaptive' || !cover || cover === state.lastCover) return;
    state.lastCover = cover;
    const color = await extractColor(cover);
    if (color) {
      state.adaptiveAccent = color;
      applyStyles();
    }
  }

  // ============================================================
  // CLOCK SVG
  // ============================================================

  function analogSvgMarkup() {
    const ticks = Array.from({ length: 60 }, (_, i) => {
      const major = i % 5 === 0;
      return `<line class="clock-tick ${major ? 'major' : ''}" x1="50" y1="7" x2="50" y2="${major ? 15 : 12}" transform="rotate(${i * 6} 50 50)" />`;
    }).join('');

    return `
      <svg class="dzbp-analog-svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle class="clock-face" cx="50" cy="50" r="47" />
        <circle class="clock-inner" cx="50" cy="50" r="42" />
        <g class="clock-ticks">${ticks}</g>
        <text class="clock-num n12" x="50" y="18">12</text>
        <text class="clock-num n3" x="82" y="54">3</text>
        <text class="clock-num n6" x="50" y="86">6</text>
        <text class="clock-num n9" x="18" y="54">9</text>
        <line id="dzbp-hour-hand" class="clock-hand hour" x1="50" y1="50" x2="50" y2="30" />
        <line id="dzbp-minute-hand" class="clock-hand minute" x1="50" y1="50" x2="50" y2="21" />
        <line id="dzbp-second-hand" class="clock-hand second" x1="50" y1="55" x2="50" y2="16" />
        <circle class="clock-center-ring" cx="50" cy="50" r="4.1" />
        <circle class="clock-center" cx="50" cy="50" r="2.25" />
      </svg>
    `;
  }

  function clockPreviewHtml(key, skin) {
    if (skin.type === 'analog') {
      return `<div class="clock-preview-face analog-preview" data-skin="${esc(key)}">${analogSvgMarkup()}</div>`;
    }
    return `
      <div class="clock-preview-face digital-preview" data-skin="${esc(key)}">
        <span class="preview-time">20:27</span>
        <span class="preview-date">Tue, 23 Jul</span>
      </div>
    `;
  }

  function buildClockSkinMenu() {
    const panel = document.getElementById('dzbp-clock-skin-panel');
    if (!panel) return;

    panel.innerHTML = Object.entries(CLOCK_SKINS).map(([key, skin]) => `
      <button class="clock-skin-card" type="button" data-skin="${esc(key)}">
        ${clockPreviewHtml(key, skin)}
        <span class="clock-skin-name">${esc(skin.name)}</span>
      </button>
    `).join('');

    panel.querySelectorAll('.analog-preview').forEach(face => {
      updateAnalogFace(face, new Date(2026, 6, 23, 20, 27, 23, 0));
    });

    syncClockSkinMenu();
  }

  function syncClockSkinMenu() {
    const current = document.getElementById('dzbp-clock-current');
    if (current) {
      current.textContent = CLOCK_SKINS[settings.clockSkin]?.name || CLOCK_SKINS[DEFAULTS.clockSkin].name;
    }

    document.querySelectorAll('.clock-skin-card').forEach(card => {
      card.classList.toggle('active', card.dataset.skin === settings.clockSkin);
    });
  }

  function updateAnalogFace(face, date) {
    if (!face) return;

    const hours = date.getHours() % 12;
    const minute = date.getMinutes();
    const second = date.getSeconds() + date.getMilliseconds() / 1000;

    const hourDeg = hours * 30 + minute * 0.5;
    const minuteDeg = minute * 6 + second * 0.1;
    const secondDeg = second * 6;

    const hour = face.querySelector('#dzbp-hour-hand');
    const minuteHand = face.querySelector('#dzbp-minute-hand');
    const secondHand = face.querySelector('#dzbp-second-hand');

    if (hour) hour.setAttribute('transform', `rotate(${hourDeg} 50 50)`);
    if (minuteHand) minuteHand.setAttribute('transform', `rotate(${minuteDeg} 50 50)`);
    if (secondHand) secondHand.setAttribute('transform', `rotate(${secondDeg} 50 50)`);
  }

  function updateClock() {
    const wrap = document.getElementById(IDS.clock);
    if (!wrap) return;

    const skin = CLOCK_SKINS[settings.clockSkin] || CLOCK_SKINS[DEFAULTS.clockSkin];
    const now = new Date();

    wrap.dataset.type = skin.type;
    wrap.dataset.skin = settings.clockSkin;

    const digital = document.getElementById('dzbp-clock-digital');
    const dateNode = document.getElementById('dzbp-clock-date');
    const analog = document.getElementById('dzbp-clock-face');

    if (digital) {
      digital.textContent = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: !settings.clock24h,
      }).format(now);
    }

    if (dateNode) {
      dateNode.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      }).format(now);
    }

    updateAnalogFace(analog, now);
  }

  // ============================================================
  // UI
  // ============================================================

  function ensureStyle() {
    if (document.getElementById(IDS.style)) return;

    const style = document.createElement('style');
    style.id = IDS.style;

    style.textContent = `
      :root.dzbp-v4-lock, body.dzbp-v4-lock { overflow: hidden !important; }

      #${IDS.fab} {
        position: fixed;
        left: calc(var(--fab-x) * 1vw);
        top: calc(var(--fab-y) * 1vh);
        z-index: 2147483000;
        width: 48px;
        height: 48px;
        padding: 0;
        border: 1px solid rgba(255,255,255,.13);
        border-radius: 50%;
        display: grid;
        place-items: center;
        background: rgba(10,12,16,.86);
        color: #fff;
        cursor: grab;
        user-select: none;
        touch-action: none;
        font: 900 12px/1 system-ui, sans-serif;
        box-shadow: 0 13px 42px rgba(0,0,0,.43);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        transition: transform .16s ease, box-shadow .16s ease;
      }

      #${IDS.fab}:hover { transform: translateY(-2px) scale(1.04); }
      #${IDS.fab}:active { cursor: grabbing; transform: scale(.96); }
      #${IDS.fab}.dragging { transition: none; }
      #${IDS.fab} .fab-ring {
        position: absolute;
        inset: 5px;
        border-radius: 50%;
        border: 2px solid rgba(255,255,255,.12);
        border-top-color: var(--fab-accent);
        animation: dzbp-v4-spin 3s linear infinite;
      }
      #${IDS.fab} .fab-text { position: relative; z-index: 2; }
      @keyframes dzbp-v4-spin { to { transform: rotate(360deg); } }

      #${IDS.root} {
        --accent: #E6FF42;
        --accent-rgb: 230,255,66;
        --accent-text: #111318;
        --bg: #15191E;
        --cover-size: 560px;
        --cover-radius: 28px;
        --cover-glow: .42;
        --title-scale: 1;
        --clock-size: 28px;
        --clock-x: 2;
        --clock-y: 82;
        --progress: 0%;
        position: fixed;
        inset: 0;
        z-index: 2147482999;
        display: none;
        overflow: hidden;
        isolation: isolate;
        color: #fff;
        background: var(--bg);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        user-select: none;
      }

      #${IDS.root}.open { display: block; }
      #${IDS.root}.reduce-motion * { animation-duration: .001ms !important; transition-duration: .001ms !important; }

      .dzbp-bg-solid { position:absolute; inset:0; background:var(--bg); z-index:-4; }
      .dzbp-bg-image {
        position:absolute; inset:-10%; z-index:-3;
        background:center/cover no-repeat;
        filter: blur(28px) saturate(1.18);
        transform:scale(1.08);
        opacity:.54;
        transition:opacity .35s ease, background-image .45s ease;
      }
      #${IDS.root}.fixed-bg .dzbp-bg-image { display:none; }
      .dzbp-bg-shade {
        position:absolute; inset:0; z-index:-2;
        background:
          radial-gradient(60% 68% at 28% 48%, rgba(var(--accent-rgb),.15), transparent 72%),
          linear-gradient(135deg, rgba(0,0,0,.12), rgba(0,0,0,.72));
      }
      .dzbp-vignette { position:absolute; inset:0; z-index:-1; background:radial-gradient(ellipse at center, transparent 18%, rgba(0,0,0,.48) 100%); pointer-events:none; }

      .dzbp-topbar {
        position:relative; z-index:20;
        display:flex; align-items:center; justify-content:space-between;
        padding:22px 28px;
      }
      .dzbp-brand { display:flex; align-items:center; gap:10px; font:900 11px/1 system-ui,sans-serif; letter-spacing:.18em; }
      .dzbp-brand-dot { width:9px; height:9px; border-radius:50%; background:var(--accent); box-shadow:0 0 22px rgba(var(--accent-rgb),.8); }
      .dzbp-top-actions { display:flex; gap:7px; }
      .dzbp-top-btn {
        position:relative; width:42px; height:42px; display:grid; place-items:center;
        border:1px solid rgba(255,255,255,.10); border-radius:14px;
        background:rgba(10,12,16,.40); color:#fff; cursor:pointer;
        font:800 19px/1 system-ui,sans-serif; backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px);
        transition:transform .16s ease, background .16s ease, border-color .16s ease;
      }
      .dzbp-top-btn:hover { transform:translateY(-1px); background:rgba(255,255,255,.08); border-color:rgba(255,255,255,.17); }
      .dzbp-top-btn[data-tip]::after {
        content:attr(data-tip); position:absolute; top:calc(100% + 7px); left:50%; transform:translate(-50%,-3px);
        opacity:0; pointer-events:none; white-space:nowrap; padding:6px 8px; border-radius:7px;
        background:rgba(5,7,9,.95); color:#fff; font:700 9px/1 system-ui,sans-serif; transition:opacity .14s ease, transform .14s ease;
      }
      .dzbp-top-btn[data-tip]:hover::after { opacity:1; transform:translate(-50%,0); }
      .flow-hidden { display:none !important; }

      .dzbp-main {
        position:relative; z-index:5; width:min(1460px,calc(100vw - 80px)); min-height:calc(100vh - 120px);
        margin:0 auto; display:grid; grid-template-columns:minmax(360px,1.04fr) minmax(430px,.96fr);
        gap:clamp(54px,6vw,110px); align-items:center;
      }
      .dzbp-cover-stage { position:relative; display:grid; place-items:center; min-height:min(72vh,770px); }
      .dzbp-cover-halo { position:absolute; width:min(calc(var(--cover-size) * .72),540px); aspect-ratio:1; border-radius:50%; background:var(--accent); filter:blur(94px); opacity:var(--cover-glow); transform:translateY(38px) scale(.88); }
      .dzbp-cover-frame {
        position:relative; z-index:2; width:min(var(--cover-size),70vh,58vw); aspect-ratio:1; padding:14px;
        border-radius:calc(var(--cover-radius) + 14px); background:rgba(255,255,255,.043);
        border:1px solid rgba(255,255,255,.09); box-shadow:0 38px 100px rgba(0,0,0,.44);
        backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px);
      }
      .dzbp-cover {
        display:block; width:100%; height:100%; object-fit:cover; border-radius:var(--cover-radius);
        background:linear-gradient(135deg,rgba(255,255,255,.07),rgba(255,255,255,.018));
        box-shadow:0 24px 75px rgba(0,0,0,.35); transition:opacity .22s ease, transform .38s ease;
      }
      .dzbp-cover.changing { opacity:.08; transform:scale(.977); }
      .dzbp-cover-empty { position:absolute; inset:14px; display:grid; place-items:center; border-radius:var(--cover-radius); color:rgba(255,255,255,.08); font-size:130px; pointer-events:none; }
      /* No decorative reflection / watermark overlay on cover. */

      .dzbp-info { position:relative; z-index:4; max-width:720px; transform:scale(var(--title-scale)); transform-origin:center left; }
      .dzbp-panel {
        padding:34px; border-radius:30px; background:rgba(10,12,16,.38); border:1px solid rgba(255,255,255,.09);
        box-shadow:0 32px 95px rgba(0,0,0,.27); backdrop-filter:blur(22px); -webkit-backdrop-filter:blur(22px);
      }
      .dzbp-kicker { margin-bottom:14px; color:rgba(255,255,255,.48); font:900 11px/1 system-ui,sans-serif; letter-spacing:.19em; }
      .dzbp-title { margin:0; font:850 clamp(40px,5vw,76px)/.94 Inter,ui-sans-serif,system-ui,sans-serif; letter-spacing:-.052em; text-wrap:balance; }
      .dzbp-artist { margin-top:21px; color:rgba(255,255,255,.93); font:760 clamp(20px,2vw,30px)/1.1 Inter,ui-sans-serif,system-ui,sans-serif; }
      .dzbp-album { margin-top:8px; color:rgba(255,255,255,.52); font-size:14px; }

      .dzbp-progress-block { margin-top:38px; }
      .dzbp-times { display:grid; grid-template-columns:auto 1fr auto; gap:12px; align-items:center; margin-bottom:9px; color:rgba(255,255,255,.52); font:650 11px/1 system-ui,sans-serif; font-variant-numeric:tabular-nums; }
      .dzbp-progress { position:relative; height:7px; border-radius:999px; background:rgba(255,255,255,.13); cursor:pointer; }
      .dzbp-progress-fill { position:absolute; inset:0 auto 0 0; width:var(--progress); border-radius:inherit; background:var(--accent); box-shadow:0 0 18px rgba(var(--accent-rgb),.28); }
      .dzbp-progress-thumb { position:absolute; left:var(--progress); top:50%; width:13px; height:13px; transform:translate(-50%,-50%); border-radius:50%; background:#fff; box-shadow:0 0 0 4px rgba(var(--accent-rgb),.15); }

      .dzbp-controls { display:flex; align-items:center; gap:14px; margin-top:28px; }
      .dzbp-control {
        width:62px; height:62px; display:grid; place-items:center; border-radius:19px;
        border:1px solid rgba(255,255,255,.10); background:rgba(8,10,13,.43); color:#fff; cursor:pointer;
        font:900 25px/1 system-ui,sans-serif; transition:transform .16s ease,background .16s ease,box-shadow .16s ease;
      }
      .dzbp-control:hover { transform:translateY(-2px) scale(1.02); background:rgba(255,255,255,.08); }
      .dzbp-control:active { transform:scale(.95); }
      .dzbp-control.primary { width:82px; height:82px; border:none; border-radius:26px; background:var(--accent); color:var(--accent-text); box-shadow:0 18px 55px rgba(var(--accent-rgb),.23); }
      .dzbp-control.repeat { width:52px; height:52px; border-radius:17px; font-size:22px; opacity:.82; }
      .dzbp-control.repeat.active { color:var(--accent); border-color:rgba(var(--accent-rgb),.45); background:rgba(var(--accent-rgb),.08); box-shadow:0 0 22px rgba(var(--accent-rgb),.10); opacity:1; }
      .dzbp-control.repeat.one { position:relative; }
      .dzbp-control.repeat.one::after { content:'1'; position:absolute; right:11px; top:9px; font:900 9px/1 system-ui,sans-serif; color:var(--accent); }
      .dzbp-status { display:flex; align-items:center; gap:8px; margin-top:18px; color:rgba(255,255,255,.40); font-size:11px; }
      .dzbp-status-dot { width:6px; height:6px; border-radius:50%; background:var(--accent); box-shadow:0 0 10px rgba(var(--accent-rgb),.58); }
      .dzbp-status.playing .dzbp-status-dot { animation:dzbp-v4-pulse 1.1s ease infinite; }
      @keyframes dzbp-v4-pulse { 0%,100%{transform:scale(.72);opacity:.52} 50%{transform:scale(1.14);opacity:1} }
      .dzbp-hints { margin-top:16px; color:rgba(255,255,255,.33); font-size:10px; }

      /* ================= CLOCK ================= */
      .dzbp-clock-wrap {
        position:absolute; left:calc(var(--clock-x) * 1vw); top:calc(var(--clock-y) * 1vh); z-index:15;
        cursor:grab; touch-action:none; user-select:none;
      }
      .dzbp-clock-wrap.locked { cursor:default; }
      .dzbp-clock-shell { position:relative; display:flex; flex-direction:column; align-items:flex-start; gap:7px; padding:4px; }
      .dzbp-clock-digital { display:none; white-space:nowrap; font-size:var(--clock-size); line-height:1; font-variant-numeric:tabular-nums; letter-spacing:.045em; }
      .dzbp-clock-wrap[data-type="digital"] .dzbp-clock-digital { display:block; }
      .dzbp-clock-date { color:rgba(255,255,255,.48); font-size:11px; white-space:nowrap; }
      .dzbp-analog-face { display:none; width:calc(var(--clock-size) * 5); height:calc(var(--clock-size) * 5); }
      .dzbp-clock-wrap[data-type="analog"] .dzbp-analog-face { display:block; }
      .dzbp-analog-svg { width:100%; height:100%; overflow:visible; display:block; }
      .clock-face { fill:rgba(7,9,12,.34); stroke:rgba(255,255,255,.14); stroke-width:1; }
      .clock-inner { fill:none; stroke:rgba(255,255,255,.055); stroke-width:1; }
      .clock-tick { stroke:rgba(255,255,255,.35); stroke-width:.8; stroke-linecap:round; }
      .clock-tick.major { stroke:rgba(255,255,255,.70); stroke-width:1.35; }
      .clock-num { fill:rgba(255,255,255,.58); font:700 7px system-ui,sans-serif; text-anchor:middle; }
      .clock-hand { stroke-linecap:round; vector-effect:non-scaling-stroke; }
      .clock-hand.hour { stroke:#fff; stroke-width:3.5; }
      .clock-hand.minute { stroke:rgba(255,255,255,.84); stroke-width:2.3; }
      .clock-hand.second { stroke:var(--accent); stroke-width:1.15; filter:drop-shadow(0 0 3px rgba(var(--accent-rgb),.62)); }
      .clock-center-ring { fill:rgba(5,7,9,.4); stroke:var(--accent); stroke-width:1.4; }
      .clock-center { fill:var(--accent); }
      .dzbp-clock-resize { position:absolute; right:-7px; bottom:-7px; width:17px; height:17px; border-radius:5px; background:rgba(8,10,12,.72); border:1px solid rgba(255,255,255,.18); cursor:nwse-resize; opacity:0; transition:opacity .16s ease; }
      .dzbp-clock-wrap:hover .dzbp-clock-resize { opacity:.9; }
      .dzbp-clock-resize::after { content:""; position:absolute; right:3px; bottom:3px; width:7px; height:7px; border-right:2px solid rgba(255,255,255,.72); border-bottom:2px solid rgba(255,255,255,.72); }

      /* Analog skin variations */
      .dzbp-clock-wrap[data-skin="analog-neon"] .clock-face { stroke:rgba(var(--accent-rgb),.38); }
      .dzbp-clock-wrap[data-skin="analog-neon"] .clock-inner { stroke:rgba(var(--accent-rgb),.20); }
      .dzbp-clock-wrap[data-skin="analog-glass"] .clock-face { fill:rgba(255,255,255,.075); stroke:rgba(255,255,255,.28); }
      .dzbp-clock-wrap[data-skin="analog-minimal"] .clock-face { fill:rgba(4,5,7,.12); stroke:rgba(255,255,255,.20); }
      .dzbp-clock-wrap[data-skin="analog-minimal"] .clock-hand.second { display:none; }
      .dzbp-clock-wrap[data-skin="analog-orbit"] .clock-face { fill:transparent; stroke:rgba(255,255,255,.10); }
      .dzbp-clock-wrap[data-skin="analog-orbit"] .clock-inner { stroke:rgba(var(--accent-rgb),.42); stroke-dasharray:2.2 3.2; }
      .dzbp-clock-wrap[data-skin="analog-roman"] .clock-face { fill:rgba(15,13,11,.60); stroke:rgba(225,211,183,.36); }
      .dzbp-clock-wrap[data-skin="analog-roman"] .clock-num { fill:rgba(236,223,190,.82); font-family:Georgia,serif; }
      .dzbp-clock-wrap[data-skin="analog-dot"] .clock-face { fill:#050607; stroke:rgba(255,255,255,.10); }
      .dzbp-clock-wrap[data-skin="analog-dot"] .clock-tick { stroke:var(--accent); stroke-width:1.8; }
      .dzbp-clock-wrap[data-skin="analog-dot"] .clock-tick.major { stroke:var(--accent); }
      .dzbp-clock-wrap[data-skin="analog-dot"] .clock-num { display:none; }
      .dzbp-clock-wrap[data-skin="analog-cyber"] .clock-face { fill:rgba(4,7,9,.82); stroke:rgba(var(--accent-rgb),.44); }
      .dzbp-clock-wrap[data-skin="analog-cyber"] .clock-inner { stroke:rgba(var(--accent-rgb),.22); stroke-dasharray:1 2; }
      .dzbp-clock-wrap[data-skin="analog-cyber"] .clock-num { fill:var(--accent); }
      .dzbp-clock-wrap[data-skin="analog-classic"] .clock-face { fill:rgba(9,11,14,.54); stroke:rgba(255,255,255,.22); }

      /* Digital original skins */
      .dzbp-clock-wrap[data-skin="digital-classic"] .dzbp-clock-digital { font-weight:850; }
      .dzbp-clock-wrap[data-skin="digital-minimal"] .dzbp-clock-digital { font-weight:450; letter-spacing:.01em; }
      .dzbp-clock-wrap[data-skin="digital-mono"] .dzbp-clock-digital { font-family:Consolas,"SFMono-Regular",monospace; font-weight:700; }
      .dzbp-clock-wrap[data-skin="digital-neon"] .dzbp-clock-digital { color:var(--accent); font-weight:900; text-shadow:0 0 18px rgba(var(--accent-rgb),.68),0 0 40px rgba(var(--accent-rgb),.25); }
      .dzbp-clock-wrap[data-skin="digital-outline"] .dzbp-clock-digital { color:transparent; -webkit-text-stroke:1px rgba(255,255,255,.78); font-weight:900; }
      .dzbp-clock-wrap[data-skin="digital-pill"] .dzbp-clock-digital { padding:9px 13px; border:1px solid rgba(255,255,255,.12); border-radius:999px; background:rgba(8,10,13,.43); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); }
      .dzbp-clock-wrap[data-skin="digital-lcd"] .dzbp-clock-digital { padding:8px 11px; border-radius:8px; background:#162018; color:var(--accent); font-family:Consolas,"SFMono-Regular",monospace; box-shadow:inset 0 0 0 1px rgba(var(--accent-rgb),.15),0 0 18px rgba(var(--accent-rgb),.08); }
      .dzbp-clock-wrap[data-skin="digital-elegant"] .dzbp-clock-digital { font-family:Georgia,"Times New Roman",serif; font-weight:500; letter-spacing:.015em; }

      /* ================= SETTINGS ================= */
      .dzbp-settings {
        position:absolute; inset:0 0 0 auto; z-index:40; width:min(470px,95vw);
        background:rgba(9,11,14,.92); border-left:1px solid rgba(255,255,255,.10);
        box-shadow:-35px 0 100px rgba(0,0,0,.35); backdrop-filter:blur(30px); -webkit-backdrop-filter:blur(30px);
        transform:translateX(102%); transition:transform .28s cubic-bezier(.22,.8,.24,1);
      }
      .dzbp-settings.open { transform:translateX(0); }
      .dzbp-settings-head { display:flex; align-items:flex-start; justify-content:space-between; padding:20px 22px; border-bottom:1px solid rgba(255,255,255,.07); }
      .dzbp-settings-title { font-size:21px; font-weight:850; letter-spacing:-.025em; }
      .dzbp-settings-sub { margin-top:4px; color:rgba(255,255,255,.42); font-size:11px; }
      .dzbp-settings-body { height:calc(100% - 84px); overflow:auto; padding:4px 22px 30px; scrollbar-width:thin; }
      .setting { padding:18px 0; border-bottom:1px solid rgba(255,255,255,.07); }
      .setting-label { display:flex; justify-content:space-between; gap:12px; margin-bottom:10px; color:rgba(255,255,255,.80); font:800 12px/1.2 system-ui,sans-serif; }
      .setting-value { color:rgba(255,255,255,.42); font-weight:700; font-variant-numeric:tabular-nums; }
      .segment { display:grid; grid-template-columns:repeat(2,1fr); gap:6px; }
      .segment.three { grid-template-columns:repeat(3,1fr); }
      .segment button, .action-button, .clock-menu-button {
        min-height:37px; border:1px solid rgba(255,255,255,.08); border-radius:10px;
        background:rgba(255,255,255,.035); color:rgba(255,255,255,.68); cursor:pointer; font:700 11px/1 system-ui,sans-serif;
      }
      .segment button.active, .clock-menu-button.active { background:rgba(var(--accent-rgb),.14); border-color:rgba(var(--accent-rgb),.42); color:#fff; }
      .color-line { display:flex; align-items:center; gap:10px; margin-top:10px; }
      .color-line input[type="color"] { appearance:none; width:44px; height:32px; padding:0; border:none; border-radius:9px; cursor:pointer; overflow:hidden; background:transparent; }
      .color-line span, .note { color:rgba(255,255,255,.43); font-size:11px; }
      .range { width:100%; accent-color:var(--accent); }
      .toggle { display:flex; align-items:center; gap:10px; margin-top:10px; color:rgba(255,255,255,.64); font-size:11px; font-weight:650; }
      .toggle input { accent-color:var(--accent); }
      .clock-presets-label { margin-top:13px; }
      .clock-presets { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-top:7px; }
      .clock-preset { min-height:32px; border:1px solid rgba(255,255,255,.08); border-radius:9px; background:rgba(255,255,255,.025); color:rgba(255,255,255,.72); cursor:pointer; font:800 15px/1 system-ui,sans-serif; }
      .clock-preset:hover { background:rgba(255,255,255,.065); border-color:rgba(255,255,255,.15); color:#fff; }
      .clock-preset.active { background:rgba(var(--accent-rgb),.12); border-color:rgba(var(--accent-rgb),.42); color:#fff; }
      .note { margin-top:8px; font-size:10px; line-height:1.45; color:rgba(255,255,255,.34); }
      .action-button { width:100%; padding:0 12px; }
      .action-button:hover, .segment button:hover, .clock-menu-button:hover { background:rgba(255,255,255,.065); }

      .clock-menu-button { width:100%; display:flex; align-items:center; justify-content:space-between; padding:0 12px; text-align:left; }
      .clock-menu-button .chevron { transition:transform .18s ease; }
      .clock-menu-button.open .chevron { transform:rotate(180deg); }
      .clock-skin-panel { display:none; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-top:8px; }
      .clock-skin-panel.open { display:grid; }
      .clock-skin-card { min-width:0; padding:7px; border:1px solid rgba(255,255,255,.08); border-radius:12px; background:rgba(255,255,255,.025); color:#fff; cursor:pointer; }
      .clock-skin-card:hover { background:rgba(255,255,255,.05); }
      .clock-skin-card.active { border-color:rgba(var(--accent-rgb),.52); background:rgba(var(--accent-rgb),.07); }
      .clock-preview-face { width:100%; height:104px; display:grid; place-items:center; border-radius:10px; overflow:hidden; background:#05070a; }
      .clock-preview-face .dzbp-analog-svg { width:76px; height:76px; }
      .clock-preview-face .clock-hand.hour { stroke-width:3.2; }
      .clock-preview-face .clock-hand.minute { stroke-width:2.1; }
      .clock-preview-face .clock-hand.second { stroke-width:1; }
      .clock-preview-face .clock-num { font-size:6.5px; }
      .clock-preview-face .clock-tick { stroke-width:.7; }
      .clock-preview-face .clock-tick.major { stroke-width:1.2; }
      .clock-preview-face .n12 { transform:translateY(-1px); }
      .clock-preview-face[data-skin="analog-dot"] .clock-num { display:none; }
      .clock-preview-face[data-skin="analog-roman"] .clock-num { font-family:Georgia,serif; }
      .clock-preview-face[data-skin="analog-roman"] .clock-face { fill:rgba(15,13,11,.58); stroke:rgba(225,211,183,.36); }
      .clock-preview-face[data-skin="analog-glass"] .clock-face { fill:rgba(255,255,255,.075); stroke:rgba(255,255,255,.28); }
      .clock-preview-face[data-skin="analog-minimal"] .clock-hand.second { display:none; }
      .clock-preview-face[data-skin="analog-dot"] .clock-tick { stroke:var(--accent); stroke-width:1.65; }
      .clock-preview-face[data-skin="analog-cyber"] .clock-face { fill:rgba(4,7,9,.82); stroke:rgba(var(--accent-rgb),.44); }
      .clock-preview-face[data-skin="analog-cyber"] .clock-num { fill:var(--accent); }
      .clock-preview-face[data-skin="analog-orbit"] .clock-inner { stroke:rgba(var(--accent-rgb),.42); stroke-dasharray:2.2 3.2; }
      .digital-preview { display:flex; flex-direction:column; justify-content:center; align-items:center; gap:7px; }
      .digital-preview .preview-time { font:800 21px/1 system-ui,sans-serif; font-variant-numeric:tabular-nums; }
      .digital-preview .preview-date { color:rgba(255,255,255,.42); font:9px/1 system-ui,sans-serif; }
      .digital-preview[data-skin="digital-minimal"] .preview-time { font-weight:450; }
      .digital-preview[data-skin="digital-mono"] .preview-time { font-family:Consolas,monospace; }
      .digital-preview[data-skin="digital-neon"] .preview-time { color:var(--accent); text-shadow:0 0 13px rgba(var(--accent-rgb),.55); }
      .digital-preview[data-skin="digital-outline"] .preview-time { color:transparent; -webkit-text-stroke:1px rgba(255,255,255,.76); }
      .digital-preview[data-skin="digital-pill"] .preview-time { padding:7px 10px; border:1px solid rgba(255,255,255,.12); border-radius:999px; background:rgba(8,10,13,.44); }
      .digital-preview[data-skin="digital-lcd"] .preview-time { padding:7px 9px; border-radius:7px; background:#162018; color:var(--accent); font-family:Consolas,monospace; }
      .digital-preview[data-skin="digital-elegant"] .preview-time { font-family:Georgia,serif; font-weight:500; }
      .clock-skin-name { display:block; margin-top:5px; color:rgba(255,255,255,.72); font:750 10px/1.2 system-ui,sans-serif; }

      .diagnostic { display:flex; align-items:center; gap:8px; margin-top:9px; color:rgba(255,255,255,.46); font-size:10px; line-height:1.4; }
      .diag-dot { width:7px; height:7px; border-radius:50%; background:rgba(255,255,255,.23); }
      .diagnostic.good .diag-dot { background:#72F79B; box-shadow:0 0 12px rgba(114,247,155,.42); }
      .diagnostic.warn .diag-dot { background:#FFC96B; box-shadow:0 0 12px rgba(255,201,107,.32); }

      #${IDS.toast} { position:fixed; left:50%; bottom:24px; z-index:2147483100; max-width:min(560px,calc(100vw - 40px)); padding:12px 15px; border:1px solid rgba(255,255,255,.10); border-radius:13px; background:rgba(9,11,14,.89); color:#fff; box-shadow:0 18px 60px rgba(0,0,0,.4); transform:translate(-50%,22px); opacity:0; pointer-events:none; font:700 11px/1.35 system-ui,sans-serif; backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); transition:opacity .2s ease,transform .2s ease; }
      #${IDS.toast}.show { opacity:1; transform:translate(-50%,0); }
      #${IDS.toast}.warn { border-color:rgba(255,201,107,.24); }
      #${IDS.toast}.error { border-color:rgba(255,115,115,.25); }
      #${IDS.toast}.success { border-color:rgba(114,247,155,.24); }

      @media(max-width:1080px){
        .dzbp-main{width:min(800px,calc(100vw - 42px));grid-template-columns:1fr;gap:24px;overflow:auto;padding:6px 0 90px;}
        .dzbp-cover-stage{min-height:auto;}
        .dzbp-cover-frame{width:min(var(--cover-size),61vw);}
        .dzbp-info{max-width:none;transform:none;}
      }
      @media(max-width:680px){
        .dzbp-topbar{padding:15px;}
        .dzbp-main{width:calc(100vw - 28px);}
        .dzbp-cover-frame{width:min(var(--cover-size),74vw);}
        .dzbp-panel{padding:23px 20px;}
        .dzbp-title{font-size:clamp(32px,9vw,54px);}
        .dzbp-control{width:54px;height:54px;}
        .dzbp-control.primary{width:70px;height:70px;}
        .dzbp-hints{display:none;}
      }
    `;

    document.head.appendChild(style);
  }

  function buildFab() {
    let fab = document.getElementById(IDS.fab);
    if (fab) return fab;

    fab = document.createElement('button');
    fab.id = IDS.fab;
    fab.type = 'button';
    fab.innerHTML = '<span class="fab-ring"></span><span class="fab-text">BP</span>';
    fab.title = 'Deezer Big Picture ULTRA';
    document.body.appendChild(fab);

    makeFabDraggable(fab);
    return fab;
  }

  function buildRoot() {
    let root = document.getElementById(IDS.root);
    if (root) return root;

    root = document.createElement('div');
    root.id = IDS.root;

    root.innerHTML = `
      <div class="dzbp-bg-solid"></div>
      <div id="dzbp-bg-image" class="dzbp-bg-image"></div>
      <div class="dzbp-bg-shade"></div>
      <div class="dzbp-vignette"></div>

      <header class="dzbp-topbar">
        <div class="dzbp-brand"><span class="dzbp-brand-dot"></span>BIG PICTURE ULTRA</div>
        <div class="dzbp-top-actions">
          <button id="dzbp-queue" class="dzbp-top-btn" data-tip="File d’attente" aria-label="File d’attente">☷</button>
          <button id="dzbp-flow" class="dzbp-top-btn" data-tip="Flow" aria-label="Flow">∞</button>
          <button id="dzbp-settings-button" class="dzbp-top-btn" data-tip="Paramètres" aria-label="Paramètres">⚙</button>
          <button id="dzbp-fullscreen" class="dzbp-top-btn" data-tip="Plein écran" aria-label="Plein écran">⛶</button>
          <button id="dzbp-close" class="dzbp-top-btn" data-tip="Fermer" aria-label="Fermer">×</button>
        </div>
      </header>

      <main class="dzbp-main">
        <section class="dzbp-cover-stage">
          <div class="dzbp-cover-halo"></div>
          <div class="dzbp-cover-frame">
            <img id="dzbp-cover" class="dzbp-cover" alt="Pochette" draggable="false">
          </div>
        </section>

        <section class="dzbp-info">
          <div class="dzbp-panel">
            <div class="dzbp-kicker">EN LECTURE</div>
            <h1 id="dzbp-title" class="dzbp-title">Aucune musique détectée</h1>
            <div id="dzbp-artist" class="dzbp-artist">Deezer</div>
            <div id="dzbp-album" class="dzbp-album"></div>

            <div class="dzbp-progress-block">
              <div class="dzbp-times">
                <span id="dzbp-time">0:00</span>
                <div id="dzbp-progress" class="dzbp-progress">
                  <span class="dzbp-progress-fill"></span>
                  <span class="dzbp-progress-thumb"></span>
                </div>
                <span id="dzbp-duration">0:00</span>
              </div>
            </div>

            <div class="dzbp-controls">
              <button id="dzbp-prev" class="dzbp-control" type="button" aria-label="Précédent">⏮</button>
              <button id="dzbp-play" class="dzbp-control primary" type="button" aria-label="Lecture">▶</button>
              <button id="dzbp-next" class="dzbp-control" type="button" aria-label="Suivant">⏭</button>
              <button id="dzbp-repeat" class="dzbp-control repeat" type="button" aria-label="Répétition désactivée" title="Répétition désactivée">↻</button>
            </div>

            <div id="dzbp-status" class="dzbp-status">
              <span class="dzbp-status-dot"></span>
              <span id="dzbp-status-text">Deezer · vérification…</span>
            </div>

            <div class="dzbp-hints">Espace lecture/pause · ← précédent · → suivant · Échap fermer</div>
          </div>
        </section>
      </main>

      <div id="${IDS.clock}" class="dzbp-clock-wrap">
        <div class="dzbp-clock-shell">
          <div id="dzbp-clock-digital" class="dzbp-clock-digital">20:27:00</div>
          <div id="dzbp-clock-face" class="dzbp-analog-face">${analogSvgMarkup()}</div>
          <div id="dzbp-clock-date" class="dzbp-clock-date"></div>
          <span id="dzbp-clock-resize" class="dzbp-clock-resize" title="Redimensionner"></span>
        </div>
      </div>

      <aside id="${IDS.settings}" class="dzbp-settings" aria-hidden="true">
        <div class="dzbp-settings-head">
          <div>
            <div class="dzbp-settings-title">Paramètres ULTRA</div>
            <div class="dzbp-settings-sub">Lecteur, couleurs, horloge et accès rapides</div>
          </div>
          <button id="dzbp-settings-close" class="dzbp-top-btn" aria-label="Fermer">×</button>
        </div>

        <div class="dzbp-settings-body">
          <section class="setting">
            <div class="setting-label"><span>Fond du lecteur</span></div>
            <div id="dzbp-bg-mode" class="segment">
              <button type="button" data-value="adaptive">Adaptatif · pochette</button>
              <button type="button" data-value="fixed">Couleur fixe</button>
            </div>
            <div class="color-line">
              <input id="dzbp-bg-color" type="color" value="#15191E">
              <span>Couleur du fond en mode fixe</span>
            </div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Couleur des boutons</span></div>
            <div id="dzbp-button-mode" class="segment three">
              <button type="button" data-value="fixed">Fixe</button>
              <button type="button" data-value="adaptive">Pochette</button>
              <button type="button" data-value="monochrome">Blanc</button>
            </div>
            <div class="color-line">
              <input id="dzbp-button-color" type="color" value="#E6FF42">
              <span>Couleur utilisée en mode fixe</span>
            </div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Obscurcissement du fond</span><span id="dzbp-dim-value" class="setting-value"></span></div>
            <input id="dzbp-dim" class="range" type="range" min="0.16" max="0.78" step="0.01">
          </section>

          <section class="setting">
            <div class="setting-label"><span>Flou du fond</span><span id="dzbp-blur-value" class="setting-value"></span></div>
            <input id="dzbp-blur" class="range" type="range" min="0" max="55" step="1">
          </section>

          <section class="setting">
            <div class="setting-label"><span>Taille de la pochette</span><span id="dzbp-cover-size-value" class="setting-value"></span></div>
            <input id="dzbp-cover-size" class="range" type="range" min="360" max="720" step="1">
          </section>

          <section class="setting">
            <div class="setting-label"><span>Arrondi de la pochette</span><span id="dzbp-radius-value" class="setting-value"></span></div>
            <input id="dzbp-radius" class="range" type="range" min="0" max="48" step="1">
          </section>

          <section class="setting">
            <div class="setting-label"><span>Échelle du texte</span><span id="dzbp-title-scale-value" class="setting-value"></span></div>
            <input id="dzbp-title-scale" class="range" type="range" min="0.82" max="1.22" step="0.01">
          </section>

          <section class="setting">
            <div class="setting-label"><span>Horloge</span></div>
            <button id="dzbp-clock-menu" class="clock-menu-button" type="button" aria-expanded="false">
              <span>Skin actuel : <strong id="dzbp-clock-current">Neon</strong></span>
              <span class="chevron">▾</span>
            </button>
            <div id="dzbp-clock-skin-panel" class="clock-skin-panel"></div>
            <label class="toggle"><input id="dzbp-clock-enabled" type="checkbox"><span>Afficher l’horloge</span></label>
            <label class="toggle"><input id="dzbp-clock-24h" type="checkbox"><span>Format 24 h</span></label>
            <label class="toggle"><input id="dzbp-clock-locked" type="checkbox"><span>Verrouiller la position</span></label>
            <div class="setting-label clock-presets-label"><span>Position prédéfinie</span></div>
            <div id="dzbp-clock-presets" class="clock-presets">
              <button type="button" class="clock-preset" data-preset="top-left" title="Haut gauche">↖</button>
              <button type="button" class="clock-preset" data-preset="top-center" title="Haut centre">↑</button>
              <button type="button" class="clock-preset" data-preset="top-right" title="Haut droite">↗</button>
              <button type="button" class="clock-preset" data-preset="center-left" title="Milieu gauche">←</button>
              <button type="button" class="clock-preset" data-preset="center" title="Centre">•</button>
              <button type="button" class="clock-preset" data-preset="center-right" title="Milieu droite">→</button>
              <button type="button" class="clock-preset" data-preset="bottom-left" title="Bas gauche">↙</button>
              <button type="button" class="clock-preset" data-preset="bottom-center" title="Bas centre">↓</button>
              <button type="button" class="clock-preset" data-preset="bottom-right" title="Bas droite">↘</button>
            </div>
            <div class="note">Les positions prédéfinies sont mémorisées. Le déplacement manuel reste disponible quand l’horloge n’est pas verrouillée.</div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Accès rapides</span></div>
            <label class="toggle"><input id="dzbp-flow-enabled" type="checkbox"><span>Afficher le bouton Flow</span></label>
            <div class="note">Le bouton Flow utilise l’accès natif de Deezer quand il est disponible.</div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Répétition</span></div>
            <div id="dzbp-repeat-mode" class="segment three">
              <button type="button" data-value="0">Désactivée</button>
              <button type="button" data-value="1">Toute la file</button>
              <button type="button" data-value="2">Cette musique</button>
            </div>
            <label class="toggle"><input id="dzbp-repeat-one-switch" type="checkbox"><span>Répéter uniquement la musique actuelle</span></label>
            <div class="note">Le bouton ↻ fait défiler les trois états du vrai lecteur : désactivée → toute la file → cette musique. Le switch force directement le mode « cette musique ».</div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Interface</span></div>
            <label class="toggle"><input id="dzbp-show-album" type="checkbox"><span>Afficher l’album</span></label>
            <label class="toggle"><input id="dzbp-reduce-motion" type="checkbox"><span>Réduire les animations</span></label>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Bouton BP</span></div>
            <button id="dzbp-fab-reset" class="action-button" type="button">Réinitialiser la position</button>
            <div class="note">Le bouton BP se déplace par clic + glisser directement sur Deezer.</div>
          </section>

          <section class="setting">
            <div class="setting-label"><span>Commandes Deezer</span></div>
            <div id="dzbp-diagnostic" class="diagnostic"><span class="diag-dot"></span><span id="dzbp-diagnostic-text">Vérification…</span></div>
            <div class="note">Lecture/pause cible en priorité dzPlayer.control, puis l’audio réel de Deezer, puis les boutons DOM.</div>
          </section>

          <section class="setting">
            <button id="dzbp-settings-reset" class="action-button" type="button">Tout réinitialiser</button>
          </section>
        </div>
      </aside>

      <div id="${IDS.toast}" role="status" aria-live="polite"></div>
    `;

    document.body.appendChild(root);
    buildClockSkinMenu();
    bindRootEvents();
    syncSettingsUI();
    applyStyles();
    updateClock();
    return root;
  }

  // ============================================================
  // SETTINGS UI
  // ============================================================

  function setSegment(id, value) {
    const node = document.getElementById(id);
    if (!node) return;
    node.querySelectorAll('button[data-value]').forEach(button => {
      button.classList.toggle('active', button.dataset.value === value);
    });
  }

  function syncSettingsUI() {
    const setVal = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value;
    };
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    const setCheck = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(value);
    };

    setVal('dzbp-bg-color', settings.backgroundColor);
    setVal('dzbp-button-color', settings.buttonColor);
    setVal('dzbp-dim', settings.backgroundDim);
    setVal('dzbp-blur', settings.backgroundBlur);
    setVal('dzbp-cover-size', settings.coverSize);
    setVal('dzbp-radius', settings.coverRadius);
    setVal('dzbp-title-scale', settings.titleScale);

    setText('dzbp-dim-value', `${Math.round(settings.backgroundDim * 100)}%`);
    setText('dzbp-blur-value', `${settings.backgroundBlur}px`);
    setText('dzbp-cover-size-value', `${settings.coverSize}px`);
    setText('dzbp-radius-value', `${settings.coverRadius}px`);
    setText('dzbp-title-scale-value', `${Math.round(settings.titleScale * 100)}%`);

    const repeatMode = getRepeatMode();
    state.repeatMode = repeatMode;

    setCheck('dzbp-clock-enabled', settings.clockEnabled);
    setCheck('dzbp-clock-24h', settings.clock24h);
    setCheck('dzbp-clock-locked', settings.clockLocked);
    setCheck('dzbp-flow-enabled', settings.flowButton);
    setCheck('dzbp-repeat-one-switch', repeatMode === 2);
    setCheck('dzbp-show-album', settings.showAlbum);
    setCheck('dzbp-reduce-motion', settings.reduceMotion);

    setSegment('dzbp-bg-mode', settings.backgroundMode);
    setSegment('dzbp-button-mode', settings.buttonMode);

    document.querySelectorAll('#dzbp-repeat-mode button[data-value]').forEach(button => {
      button.classList.toggle('active', Number(button.dataset.value) === repeatMode);
    });

    syncClockSkinMenu();
    syncClockPresetUI();
    applyStyles();
  }

  function getClockPreset() {
    const x = Number(settings.clockX);
    const y = Number(settings.clockY);
    return Object.entries(CLOCK_PRESETS).find(([, p]) =>
      Math.abs(x - p.x) < 0.75 && Math.abs(y - p.y) < 0.75
    )?.[0] || null;
  }

  function syncClockPresetUI() {
    const current = getClockPreset();
    document.querySelectorAll('#dzbp-clock-presets .clock-preset').forEach(button => {
      button.classList.toggle('active', button.dataset.preset === current);
    });
  }

  function applyClockPreset(key) {
    const preset = CLOCK_PRESETS[key];
    if (!preset) return;
    settings.clockX = preset.x;
    settings.clockY = preset.y;
    saveSettings();
    applyClockPosition();
    syncClockPresetUI();
  }

  function bindRootEvents() {
    document.getElementById('dzbp-close')?.addEventListener('click', closeBigPicture);
    document.getElementById('dzbp-settings-button')?.addEventListener('click', () => setSettingsOpen(true));
    document.getElementById('dzbp-settings-close')?.addEventListener('click', () => setSettingsOpen(false));

    document.getElementById('dzbp-fullscreen')?.addEventListener('click', toggleBrowserFullscreen);

    document.getElementById('dzbp-queue')?.addEventListener('click', () => {
      closeBigPicture();
      window.setTimeout(queueNative, 120);
    });

    document.getElementById('dzbp-flow')?.addEventListener('click', activateFlow);

    document.getElementById('dzbp-prev')?.addEventListener('click', () => {
      prevTrack();
      window.setTimeout(() => refresh(true), 180);
    });

    document.getElementById('dzbp-next')?.addEventListener('click', () => {
      nextTrack();
      window.setTimeout(() => refresh(true), 180);
    });

    document.getElementById('dzbp-repeat')?.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      cycleRepeat();
    });

    const playButton = document.getElementById('dzbp-play');
    if (playButton) {
      playButton.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        togglePlayback();
      });

      playButton.addEventListener('click', event => {
        // Pointer activation already handled the mouse click.
        if (event.detail > 0) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }

        // Keyboard activation remains supported.
        event.preventDefault();
        event.stopPropagation();
        togglePlayback();
      });
    }

    bindTimelineDrag();

    document.getElementById('dzbp-bg-mode')?.addEventListener('click', event => {
      const button = event.target.closest('button[data-value]');
      if (!button) return;
      settings.backgroundMode = button.dataset.value;
      saveSettings();
      syncSettingsUI();
    });

    document.getElementById('dzbp-button-mode')?.addEventListener('click', event => {
      const button = event.target.closest('button[data-value]');
      if (!button) return;
      settings.buttonMode = button.dataset.value;
      if (settings.buttonMode === 'adaptive') state.lastCover = '';
      saveSettings();
      syncSettingsUI();
      updateAdaptiveColor(state.track.cover);
    });

    document.getElementById('dzbp-repeat-mode')?.addEventListener('click', event => {
      const button = event.target.closest('button[data-value]');
      if (!button) return;
      setRepeatMode(Number(button.dataset.value));
      syncSettingsUI();
    });

    document.getElementById('dzbp-repeat-one-switch')?.addEventListener('change', event => {
      setRepeatMode(event.target.checked ? 2 : 0);
      syncSettingsUI();
    });

    document.getElementById('dzbp-clock-presets')?.addEventListener('click', event => {
      const button = event.target.closest('.clock-preset[data-preset]');
      if (!button) return;
      applyClockPreset(button.dataset.preset);
    });

    document.getElementById('dzbp-clock-menu')?.addEventListener('click', () => {
      state.clockMenuOpen = !state.clockMenuOpen;
      const panel = document.getElementById('dzbp-clock-skin-panel');
      const button = document.getElementById('dzbp-clock-menu');
      if (panel) panel.classList.toggle('open', state.clockMenuOpen);
      if (button) {
        button.classList.toggle('open', state.clockMenuOpen);
        button.setAttribute('aria-expanded', state.clockMenuOpen ? 'true' : 'false');
      }
    });

    document.getElementById('dzbp-clock-skin-panel')?.addEventListener('click', event => {
      const card = event.target.closest('.clock-skin-card');
      if (!card) return;
      if (!CLOCK_SKINS[card.dataset.skin]) return;
      settings.clockSkin = card.dataset.skin;
      saveSettings();
      syncClockSkinMenu();
      applyStyles();
      updateClock();
    });

    bindColor('dzbp-bg-color', value => {
      settings.backgroundColor = value;
      saveSettings();
      applyStyles();
    });

    bindColor('dzbp-button-color', value => {
      settings.buttonColor = value;
      saveSettings();
      applyStyles();
    });

    bindRange('dzbp-dim', value => { settings.backgroundDim = Number(value); });
    bindRange('dzbp-blur', value => { settings.backgroundBlur = Number(value); });
    bindRange('dzbp-cover-size', value => { settings.coverSize = Number(value); });
    bindRange('dzbp-radius', value => { settings.coverRadius = Number(value); });
    bindRange('dzbp-title-scale', value => { settings.titleScale = Number(value); });

    document.getElementById('dzbp-clock-enabled')?.addEventListener('change', event => {
      settings.clockEnabled = event.target.checked;
      saveSettings();
      applyStyles();
    });

    document.getElementById('dzbp-clock-24h')?.addEventListener('change', event => {
      settings.clock24h = event.target.checked;
      saveSettings();
      updateClock();
    });

    document.getElementById('dzbp-clock-locked')?.addEventListener('change', event => {
      settings.clockLocked = event.target.checked;
      saveSettings();
      applyClockPosition();
    });

    document.getElementById('dzbp-flow-enabled')?.addEventListener('change', event => {
      settings.flowButton = event.target.checked;
      saveSettings();
      applyStyles();
    });

    document.getElementById('dzbp-show-album')?.addEventListener('change', event => {
      settings.showAlbum = event.target.checked;
      saveSettings();
      updateTrackUI();
    });

    document.getElementById('dzbp-reduce-motion')?.addEventListener('change', event => {
      settings.reduceMotion = event.target.checked;
      saveSettings();
      applyStyles();
    });

    document.getElementById('dzbp-fab-reset')?.addEventListener('click', () => {
      settings.fabX = DEFAULTS.fabX;
      settings.fabY = DEFAULTS.fabY;
      saveSettings();
      applyFabPosition();
      showToast('Position du bouton BP réinitialisée.', 'success');
    });

    document.getElementById('dzbp-settings-reset')?.addEventListener('click', () => {
      resetSettings();
      state.lastCover = '';
      state.clockMenuOpen = false;
      syncSettingsUI();
      applyStyles();
      showToast('Paramètres réinitialisés.', 'success');
    });
  }

  function bindColor(id, callback) {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', () => callback(input.value));
  }

  function bindRange(id, callback) {
    const input = document.getElementById(id);
    if (!input) return;
    const update = () => {
      callback(input.value);
      saveSettings();
      syncSettingsUI();
    };
    input.addEventListener('input', update);
    input.addEventListener('change', update);
  }

  // ============================================================
  // DRAG / RESIZE
  // ============================================================

  function makeFabDraggable(fab) {
    let active = false;
    let startX = 0, startY = 0, startLeft = 0, startTop = 0;
    let moved = false;

    fab.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      active = true;
      moved = false;
      const rect = fab.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      fab.setPointerCapture(event.pointerId);
      fab.classList.add('dragging');
      event.preventDefault();
    });

    fab.addEventListener('pointermove', event => {
      if (!active) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;

      const left = clamp(startLeft + dx, 4, innerWidth - fab.offsetWidth - 4);
      const top = clamp(startTop + dy, 4, innerHeight - fab.offsetHeight - 4);
      settings.fabX = left / innerWidth * 100;
      settings.fabY = top / innerHeight * 100;
      applyFabPosition();
      event.preventDefault();
    });

    fab.addEventListener('pointerup', event => {
      if (!active) return;
      active = false;
      try { fab.releasePointerCapture(event.pointerId); } catch (_) {}
      fab.classList.remove('dragging');
      saveSettings();
      if (moved) state.fabDragUntil = performance.now() + 350;
    });

    fab.addEventListener('click', event => {
      if (performance.now() < state.fabDragUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      openBigPicture();
    });
  }

  function applyFabPosition() {
    const fab = document.getElementById(IDS.fab);
    if (!fab) return;
    fab.style.setProperty('--fab-x', clamp(settings.fabX, .2, 95));
    fab.style.setProperty('--fab-y', clamp(settings.fabY, .2, 95));
    fab.style.setProperty('--fab-accent', buttonColor());
  }

  function makeClockDraggable() {
    const wrap = document.getElementById(IDS.clock);
    if (!wrap || wrap.dataset.dzbpClockDragBound === '1') return;
    wrap.dataset.dzbpClockDragBound = '1';

    let active = false;
    let pointerId = null;
    let startX = 0, startY = 0, startLeft = 0, startTop = 0;

    const finish = event => {
      if (!active || (pointerId !== null && event.pointerId !== pointerId)) return;
      active = false;
      try { wrap.releasePointerCapture(pointerId); } catch (_) {}
      pointerId = null;
      saveSettings();
      event.preventDefault();
    };

    wrap.addEventListener('pointerdown', event => {
      if (settings.clockLocked || event.button !== 0) return;
      if (event.target?.closest?.('#dzbp-clock-resize-v4,#dzbp-clock-resize')) return;

      active = true;
      pointerId = event.pointerId;
      const rect = wrap.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      try { wrap.setPointerCapture(pointerId); } catch (_) {}
      event.preventDefault();
      event.stopPropagation();
    });

    wrap.addEventListener('pointermove', event => {
      if (!active || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const rect = wrap.getBoundingClientRect();
      const left = clamp(startLeft + dx, 4, innerWidth - rect.width - 4);
      const top = clamp(startTop + dy, 4, innerHeight - rect.height - 4);
      settings.clockX = left / innerWidth * 100;
      settings.clockY = top / innerHeight * 100;
      syncClockPresetUI();
      applyClockPosition();
      event.preventDefault();
    });

    wrap.addEventListener('pointerup', finish);
    wrap.addEventListener('pointercancel', finish);
  }

  function makeClockResizable() {
    const handle = document.getElementById('dzbp-clock-resize');
    if (!handle || handle.dataset.dzbpClockResizeBound === '1') return;
    handle.dataset.dzbpClockResizeBound = '1';

    let active = false;
    let pointerId = null;
    let startX = 0;
    let startSize = 28;

    const finish = event => {
      if (!active || (pointerId !== null && event.pointerId !== pointerId)) return;
      active = false;
      try { handle.releasePointerCapture(pointerId); } catch (_) {}
      pointerId = null;
      saveSettings();
      event.preventDefault();
      event.stopPropagation();
    };

    handle.addEventListener('pointerdown', event => {
      if (settings.clockLocked || event.button !== 0) return;
      active = true;
      pointerId = event.pointerId;
      startX = event.clientX;
      startSize = Number(settings.clockSize) || 28;
      try { handle.setPointerCapture(pointerId); } catch (_) {}
      event.preventDefault();
      event.stopPropagation();
    });

    handle.addEventListener('pointermove', event => {
      if (!active || event.pointerId !== pointerId) return;
      settings.clockSize = clamp(startSize + (event.clientX - startX) * .55, 14, 92);
      applyStyles();
      event.preventDefault();
      event.stopPropagation();
    });

    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  }

  function applyClockPosition() {
    const root = document.getElementById(IDS.root);
    const wrap = document.getElementById(IDS.clock);
    if (!root || !wrap) return;

    root.style.setProperty('--clock-x', clamp(settings.clockX, .2, 96));
    root.style.setProperty('--clock-y', clamp(settings.clockY, .2, 94));
    wrap.classList.toggle('locked', Boolean(settings.clockLocked));
  }

  // ============================================================
  // FLOW
  // ============================================================

  function findFlow() {
    const candidates = qa(document, ['a', 'button', '[role="button"]'])
      .filter(el => !inMod(el) && visible(el));

    return candidates
      .map(el => {
        const t = text([
          el.getAttribute('aria-label'),
          el.getAttribute('title'),
          el.textContent,
          el.getAttribute('href'),
        ].filter(Boolean).join(' ')).toLowerCase();

        let score = 0;
        if (/^flow$/.test(t)) score += 100;
        if (/\bflow\b/.test(t)) score += 50;
        if (String(el.getAttribute('href') || '').toLowerCase().includes('flow')) score += 35;
        return { el, score };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)[0]?.el || null;
  }

  function activateFlow() {
    closeBigPicture();
    window.setTimeout(() => {
      const flow = findFlow();
      if (flow && clickElement(flow)) return;

      try { sessionStorage.setItem(PENDING_FLOW, '1'); } catch (_) {}
      location.href = `${location.origin}/${location.pathname.split('/')[1] || 'fr'}/`;
    }, 120);
  }

  function checkPendingFlow() {
    let pending = false;
    try { pending = sessionStorage.getItem(PENDING_FLOW) === '1'; } catch (_) {}
    if (!pending) return;

    let tries = 0;
    const attempt = () => {
      tries += 1;
      const flow = findFlow();
      if (flow) {
        try { sessionStorage.removeItem(PENDING_FLOW); } catch (_) {}
        clickElement(flow);
        return;
      }
      if (tries < 9) window.setTimeout(attempt, 650);
      else {
        try { sessionStorage.removeItem(PENDING_FLOW); } catch (_) {}
      }
    };
    window.setTimeout(attempt, 900);
  }

  // ============================================================
  // OPEN / CLOSE
  // ============================================================

  function openBigPicture() {
    const root = buildRoot();
    root.classList.add('open');
    document.documentElement.classList.add('dzbp-v4-lock');
    document.body.classList.add('dzbp-v4-lock');
    state.open = true;
    setSettingsOpen(false);
    refresh(true);
    updateClock();

    if (settings.browserFullscreen && root.requestFullscreen && !document.fullscreenElement) {
      root.requestFullscreen().catch(() => {});
    }
  }

  function closeBigPicture() {
    const root = document.getElementById(IDS.root);
    if (!root) return;
    setSettingsOpen(false);
    root.classList.remove('open');
    document.documentElement.classList.remove('dzbp-v4-lock');
    document.body.classList.remove('dzbp-v4-lock');
    state.open = false;
  }

  function setSettingsOpen(open) {
    const panel = document.getElementById(IDS.settings);
    if (!panel) return;
    state.settingsOpen = Boolean(open);
    panel.classList.toggle('open', state.settingsOpen);
    panel.setAttribute('aria-hidden', state.settingsOpen ? 'false' : 'true');
  }

  async function toggleBrowserFullscreen() {
    const root = document.getElementById(IDS.root);
    if (!root) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch (_) {
      showToast('Le navigateur a refusé le mode plein écran.', 'warn');
    }
  }

  // ============================================================
  // TRACK UI
  // ============================================================

  function updateTrackUI() {
    const title = document.getElementById('dzbp-title');
    const artist = document.getElementById('dzbp-artist');
    const album = document.getElementById('dzbp-album');
    const cover = document.getElementById('dzbp-cover');
    const bg = document.getElementById('dzbp-bg-image');
    const status = document.getElementById('dzbp-status');
    const statusText = document.getElementById('dzbp-status-text');

    if (!title || !artist || !album || !cover || !bg) return;

    title.textContent = state.track.title || 'Aucune musique détectée';
    artist.textContent = state.track.artist || 'Deezer';
    album.textContent = state.track.album || '';
    album.style.display = settings.showAlbum && state.track.album ? '' : 'none';

    if (state.track.cover && cover.src !== state.track.cover) {
      cover.classList.add('changing');
      clearTimeout(coverTransitionTimer);
      coverTransitionTimer = window.setTimeout(() => {
        cover.src = state.track.cover;
        bg.style.backgroundImage = `url("${cssUrl(state.track.cover)}")`;
        cover.classList.remove('changing');
      }, 80);
    } else if (state.track.cover) {
      bg.style.backgroundImage = `url("${cssUrl(state.track.cover)}")`;
    } else {
      cover.removeAttribute('src');
      bg.style.backgroundImage = '';
    }

    updateProgressUI();
    updatePlayUI();

    if (status) status.classList.toggle('playing', state.track.playing);
    if (statusText) statusText.textContent = state.track.playing ? 'Deezer · lecture en cours' : 'Deezer · en pause';

    updateAdaptiveColor(state.track.cover);
  }

  function updatePlayUI() {
    const button = document.getElementById('dzbp-play');
    if (!button) return;
    button.textContent = state.track.playing ? '❚❚' : '▶';
    button.setAttribute('aria-label', state.track.playing ? 'Pause' : 'Lecture');
    button.title = state.track.playing ? 'Pause' : 'Lecture';
  }

  function updateProgressUI() {
    const root = document.getElementById(IDS.root);
    if (!root) return;
    const pct = state.track.duration > 0
      ? clamp(state.track.current / state.track.duration * 100, 0, 100)
      : 0;
    root.style.setProperty('--progress', `${pct}%`);
    const current = document.getElementById('dzbp-time');
    const duration = document.getElementById('dzbp-duration');
    if (current) current.textContent = fmtTime(state.track.current);
    if (duration) duration.textContent = fmtTime(state.track.duration);
  }

  // ============================================================
  // REFRESH / DIAGNOSTIC
  // ============================================================

  function refresh(force = false) {
    const next = getTrackState();
    const key = [next.title, next.artist, next.album, next.cover].join('|');

    if (force || key !== state.lastTrackKey) {
      state.track = { ...state.track, ...next };
      state.lastTrackKey = key;
      updateTrackUI();
    } else {
      state.track.playing = next.playing;
      state.track.current = next.current;
      state.track.duration = next.duration;
      updateProgressUI();
      updatePlayUI();
      updateRepeatUI();
    }

    updateRepeatUI();
    updateDiagnostic();
  }

  function scheduleRefresh(delay = 140) {
    clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => refresh(), delay);
  }

  function updateDiagnostic() {
    const box = document.getElementById('dzbp-diagnostic');
    const txt = document.getElementById('dzbp-diagnostic-text');
    if (!box || !txt) return;

    const p = exactControl('pause');
    const pl = exactControl('play');
    const prev = exactControl('prev');
    const next = exactControl('next');
    const audio = activeAudio();
    const player = deezerPlayer();
    const playbackControl = Boolean(player?.control?.pause || player?.pause) || Boolean(audio);

    if (playbackControl && prev && next) {
      box.className = 'diagnostic good';
      txt.textContent = 'Player Deezer détecté · lecture/pause et navigation disponibles';
    } else if (playbackControl || prev || next || p || pl) {
      box.className = 'diagnostic warn';
      txt.textContent = 'Player partiellement détecté · certains contrôles dépendent du montage de Deezer';
    } else {
      box.className = 'diagnostic warn';
      txt.textContent = 'Player Deezer en attente';
    }
  }

  // ============================================================
  // STYLES STATE
  // ============================================================

  function applyStyles() {
    const root = document.getElementById(IDS.root);
    const fab = document.getElementById(IDS.fab);
    if (!root) {
      applyFabPosition();
      return;
    }

    const accent = buttonColor();
    const color = rgb(accent) || { r: 230, g: 255, b: 66 };

    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', `${color.r},${color.g},${color.b}`);
    root.style.setProperty('--accent-text', readable(accent));
    root.style.setProperty('--bg', settings.backgroundColor);
    root.style.setProperty('--cover-size', `${settings.coverSize}px`);
    root.style.setProperty('--cover-radius', `${settings.coverRadius}px`);
    root.style.setProperty('--cover-glow', String(settings.coverGlow));
    root.style.setProperty('--title-scale', String(settings.titleScale));
    root.style.setProperty('--clock-size', `${settings.clockSize}px`);

    root.classList.toggle('fixed-bg', settings.backgroundMode === 'fixed');
    root.classList.toggle('reduce-motion', Boolean(settings.reduceMotion));

    const bg = document.getElementById('dzbp-bg-image');
    if (bg) {
      bg.style.filter = `blur(${settings.backgroundBlur}px) saturate(1.18)`;
      bg.style.opacity = String(1 - settings.backgroundDim);
    }

    const flow = document.getElementById('dzbp-flow');
    if (flow) flow.classList.toggle('flow-hidden', !settings.flowButton);

    updateRepeatUI();

    if (fab) {
      fab.style.setProperty('--fab-accent', accent);
    }

    applyFabPosition();
    applyClockPosition();
    updateClockVisibility();
    syncClockSkinMenu();
  }

  function updateClockVisibility() {
    const wrap = document.getElementById(IDS.clock);
    if (wrap) wrap.style.display = settings.clockEnabled ? '' : 'none';
  }

  function showToast(message, type = 'success') {
    const toast = document.getElementById(IDS.toast);
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.className = '';
    toast.textContent = message;
    void toast.offsetWidth;
    toast.className = `show ${type}`;
    toastTimer = window.setTimeout(() => { toast.className = ''; }, 2600);
  }

  // ============================================================
  // KEYBOARD / WINDOW
  // ============================================================

  function onKeydown(event) {
    if (!state.open) return;

    const tag = event.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) return;

    if (event.key === 'Escape') {
      if (state.clockMenuOpen) {
        state.clockMenuOpen = false;
        syncClockSkinMenu();
        return;
      }
      if (state.settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
        return;
      }
      closeBigPicture();
      return;
    }

    if (event.code === 'Space') {
      event.preventDefault();
      togglePlayback();
      window.setTimeout(() => refresh(true), 90);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      prevTrack();
      window.setTimeout(() => refresh(true), 150);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      nextTrack();
      window.setTimeout(() => refresh(true), 150);
    }
  }

  function onResize() {
    const fab = document.getElementById(IDS.fab);
    if (fab) {
      const r = fab.getBoundingClientRect();
      settings.fabX = clamp(r.left, 4, innerWidth - r.width - 4) / innerWidth * 100;
      settings.fabY = clamp(r.top, 4, innerHeight - r.height - 4) / innerHeight * 100;
    }

    const clock = document.getElementById(IDS.clock);
    if (clock && state.open && settings.clockEnabled && visible(clock)) {
      const r = clock.getBoundingClientRect();
      settings.clockX = clamp(r.left, 4, innerWidth - r.width - 4) / innerWidth * 100;
      settings.clockY = clamp(r.top, 4, innerHeight - r.height - 4) / innerHeight * 100;
    }

    saveSettings();
    applyFabPosition();
    applyClockPosition();
  }

  // ============================================================
  // BOOT
  // ============================================================

  function bindAudioEvents() {
    document.querySelectorAll('audio').forEach(audio => {
      if (inMod(audio) || audio.dataset.dzbpV5Bound === '1') return;
      audio.dataset.dzbpV5Bound = '1';

      ['play', 'pause', 'ended', 'loadedmetadata', 'durationchange', 'timeupdate'].forEach(type => {
        audio.addEventListener(type, () => {
          if (!state.open) return;
          syncPlaybackState();
          if (type !== 'timeupdate') refresh(true);
          else updateProgressUI();
        }, { passive: true });
      });
    });
  }

  function startObserver() {
    observer?.disconnect();
    observer = new MutationObserver(() => {
      bindAudioEvents();
      scheduleRefresh(180);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-label', 'data-testid', 'src'],
    });
  }

  function boot() {
    ensureStyle();
    buildFab();
    buildRoot();

    makeClockDraggable();
    makeClockResizable();

    applyStyles();
    refresh(true);
    updateClock();

    document.addEventListener('keydown', onKeydown, true);
    window.addEventListener('resize', onResize, { passive: true });

    bindAudioEvents();
    startObserver();

    clearInterval(clockTimer);
    clockTimer = window.setInterval(() => {
      updateClock();
      refresh();
      updateRepeatUI();
    }, 220);

    [300, 1000, 2500].forEach(delay => {
      window.setTimeout(() => refresh(true), delay);
    });

    checkPendingFlow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
