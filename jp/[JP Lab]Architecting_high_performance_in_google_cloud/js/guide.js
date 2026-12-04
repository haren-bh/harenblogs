(() => {
  'use strict';

  const STAGE_ORDER = [
    'overview',
    'stage-1',
    'stage-2',
    'stage-3',
    'stage-4',
    'stage-5',
    'stage-6',
    'stage-7',
    'stage-8'
  ];

  const STAGE_LABELS_I18N = {
    ja: {
      'overview': '概要',
      'stage-1': 'ステージ 1 / 8',
      'stage-2': 'ステージ 2 / 8',
      'stage-3': 'ステージ 3 / 8',
      'stage-4': 'ステージ 4 / 8',
      'stage-5': 'ステージ 5 / 8',
      'stage-6': 'ステージ 6 / 8',
      'stage-7': 'ステージ 7 / 8',
      'stage-8': 'ステージ 8 / 8'
    },
    en: {
      'overview': 'Overview',
      'stage-1': 'Stage 1 / 8',
      'stage-2': 'Stage 2 / 8',
      'stage-3': 'Stage 3 / 8',
      'stage-4': 'Stage 4 / 8',
      'stage-5': 'Stage 5 / 8',
      'stage-6': 'Stage 6 / 8',
      'stage-7': 'Stage 7 / 8',
      'stage-8': 'Stage 8 / 8'
    }
  };

  const DOC_TITLES = {
    ja: 'Antigravity で構築する高度な AI エージェント | Google Cloud ハンズオンラボ',
    en: 'Building Advanced Agents with Antigravity | Google Cloud Hands-On Lab'
  };

  const STORAGE_KEYS = {
    done: 'agy_adv_agents_completed_v1',
    project: 'agy_adv_agents_project_v1',
    legacyParams: 'agy_adv_agents_params_v1',
    showAll: 'agy_adv_agents_show_all_v1',
    lang: 'agy_adv_agents_lang'
  };

  function safeReadStorage(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Ignore private-mode storage restrictions */
    }
  }

  function detectInitialLang() {
    try {
      const q = new URLSearchParams(window.location.search).get('lang');
      if (q === 'ja' || q === 'en') return q;
    } catch {
      /* Ignore URL parsing errors */
    }
    const saved = safeReadStorage(STORAGE_KEYS.lang, '');
    if (saved === 'ja' || saved === 'en') return saved;
    const domLang = document.documentElement.dataset.lang;
    return domLang === 'en' ? 'en' : 'ja';
  }

  // Prevent browser auto-restoring mid-page scroll on hash reloads
  try {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
  } catch {
    /* Ignore restricted history */
  }

  // 1. State Initialization
  let currentLang = detectInitialLang();
  let completedStages = new Set();
  try {
    const parsed = JSON.parse(safeReadStorage(STORAGE_KEYS.done, '[]'));
    if (Array.isArray(parsed)) {
      completedStages = new Set(parsed.filter((s) => STAGE_ORDER.includes(s) && s !== 'overview'));
    }
  } catch {
    completedStages = new Set();
  }

  let isShowAll = safeReadStorage(STORAGE_KEYS.showAll, 'false') === 'true';
  let currentStage = 'overview';

  const initialHash = (window.location.hash || '').replace(/^#/, '');
  if (STAGE_ORDER.includes(initialHash)) {
    currentStage = initialHash;
  }

  // 2. Stage Visibility, Telemetry, Language & URL Routing
  function saveCompletedStages() {
    safeWriteStorage(STORAGE_KEYS.done, JSON.stringify([...completedStages]));
  }

  function updateProgressUI() {
    const total = STAGE_ORDER.length - 1;
    const doneCount = completedStages.size;
    const pct = Math.round((doneCount / total) * 100);
    const isJa = currentLang === 'ja';
    const labels = STAGE_LABELS_I18N[currentLang] || STAGE_LABELS_I18N.ja;

    document.documentElement.style.setProperty('--lab-progress', `${pct}%`);

    document.querySelectorAll('[data-hud-stage]').forEach((el) => {
      el.textContent = isShowAll
        ? (isJa ? '全ステージ' : 'All Stages')
        : (labels[currentStage] || labels.overview);
    });

    document.querySelectorAll('[data-hud-done]').forEach((el) => {
      el.textContent = isJa ? `${doneCount} / ${total} 完了` : `${doneCount} / ${total} Done`;
    });

    // Sidebar & mobile drawer nav links
    document.querySelectorAll('[data-stage-nav]').forEach((link) => {
      const stage = link.getAttribute('data-stage-nav');
      const isActive = !isShowAll && stage === currentStage;
      const isDone = completedStages.has(stage);

      link.classList.toggle('is-active', isActive);
      link.classList.toggle('is-done', isDone);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    // Keep active desktop sidebar item visible
    if (!isShowAll) {
      const activeSidebarLink = document.querySelector(`.left-sidebar [data-stage-nav="${currentStage}"]`);
      if (activeSidebarLink && typeof activeSidebarLink.scrollIntoView === 'function') {
        activeSidebarLink.scrollIntoView({ block: 'nearest' });
      }
    }

    // Badges (number vs checkmark)
    document.querySelectorAll('[data-stage-badge]').forEach((badge) => {
      const stage = badge.getAttribute('data-stage-badge');
      if (stage === 'overview') {
        badge.textContent = '0';
      } else {
        const num = stage.replace('stage-', '');
        badge.textContent = completedStages.has(stage) ? '✓' : num;
      }
    });

    // Stage completion toggle buttons
    document.querySelectorAll('[data-complete-stage]').forEach((btn) => {
      const stage = btn.getAttribute('data-complete-stage');
      const isDone = completedStages.has(stage);
      btn.setAttribute('aria-pressed', String(isDone));
      const num = stage.replace('stage-', '');
      if (isJa) {
        btn.textContent = isDone ? `✓ ステージ ${num} 完了済み` : `ステージ ${num} を完了にする`;
      } else {
        btn.textContent = isDone ? `✓ Stage ${num} Completed` : `Mark Stage ${num} Complete`;
      }
    });

    // Show All Stages buttons
    document.body.classList.toggle('is-all-stages', isShowAll);
    document.querySelectorAll('[data-toggle-all]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isShowAll));
      if (isJa) {
        btn.textContent = isShowAll ? '1ステージ表示' : '全ステージを表示';
      } else {
        btn.textContent = isShowAll ? 'Single-Stage View' : 'Show All Stages';
      }
    });
  }

  function applyStageDOM(targetStage, focusHeading = false) {
    currentStage = STAGE_ORDER.includes(targetStage) ? targetStage : 'overview';

    document.querySelectorAll('.guide-stage[data-stage]').forEach((sec) => {
      const match = isShowAll || sec.getAttribute('data-stage') === currentStage;
      sec.hidden = !match;
    });

    updateProgressUI();

    const targetEl = document.getElementById(currentStage);
    if (isShowAll && targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    if (focusHeading && targetEl) {
      const heading = targetEl.querySelector('h1, h2');
      if (heading) {
        heading.focus({ preventScroll: true });
      }
    }
  }

  function safeUpdateHash(stage) {
    try {
      const url = new URL(window.location.href);
      url.hash = stage === 'overview' ? '#overview' : `#${stage}`;
      history.pushState({ stage }, '', url);
    } catch {
      window.location.hash = stage;
    }
  }

  let activeViewTransition = null;

  function skipActiveTransition() {
    if (activeViewTransition && typeof activeViewTransition.skipTransition === 'function') {
      try {
        activeViewTransition.skipTransition();
      } catch {
        /* Ignore already-finished transition */
      }
      activeViewTransition = null;
    }
  }

  function navigateToStage(targetStage, options = { updateUrl: true, focusHeading: true }) {
    if (!STAGE_ORDER.includes(targetStage)) return;

    const prevIdx = STAGE_ORDER.indexOf(currentStage);
    const nextIdx = STAGE_ORDER.indexOf(targetStage);
    const direction = nextIdx >= prevIdx ? 'forward' : 'backward';

    const mobileDrawer = document.getElementById('mobile-drawer');
    if (mobileDrawer && mobileDrawer.open) {
      mobileDrawer.close();
    }

    if (options.updateUrl) {
      safeUpdateHash(targetStage);
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isHidden = document.visibilityState === 'hidden';
    if (!isShowAll && !isHidden && typeof document.startViewTransition === 'function' && !prefersReduced && prevIdx !== nextIdx) {
      skipActiveTransition();
      let applied = false;
      const runOnce = () => {
        if (applied) return;
        applied = true;
        applyStageDOM(targetStage, options.focusHeading);
      };
      const fallbackTimer = setTimeout(runOnce, 120);
      try {
        let vt;
        try {
          vt = document.startViewTransition({
            update: () => {
              clearTimeout(fallbackTimer);
              runOnce();
            },
            types: [direction]
          });
        } catch {
          vt = document.startViewTransition(() => {
            clearTimeout(fallbackTimer);
            runOnce();
          });
        }
        activeViewTransition = vt;
        if (vt && vt.ready) vt.ready.catch(() => {});
        if (vt && vt.updateCallbackDone) vt.updateCallbackDone.catch(() => {});
        if (vt && vt.finished) {
          vt.finished.catch(() => {}).finally(() => {
            if (activeViewTransition === vt) activeViewTransition = null;
          });
        }
      } catch {
        clearTimeout(fallbackTimer);
        runOnce();
      }
    } else {
      applyStageDOM(targetStage, options.focusHeading);
    }
  }

  // Delegated click handler: language switch, stage routing, completion, show-all
  document.addEventListener('click', (event) => {
    const origin = event.target instanceof Element ? event.target : event.target.parentElement;
    if (!origin) return;

    const langBtn = origin.closest('[data-set-lang]');
    if (langBtn) {
      const targetLang = langBtn.getAttribute('data-set-lang');
      if (targetLang === 'en' || targetLang === 'ja') {
        applyLanguage(targetLang, { updateUrl: true });
      }
      return;
    }

    const stageLink = origin.closest('a[href^="#"]');
    if (stageLink) {
      const hashTarget = (stageLink.getAttribute('href') || '').slice(1);
      if (STAGE_ORDER.includes(hashTarget)) {
        event.preventDefault();
        const autoDone = stageLink.getAttribute('data-auto-complete-stage');
        if (autoDone) {
          completedStages.add(autoDone);
          saveCompletedStages();
          updateProgressUI();
        }
        navigateToStage(hashTarget, { updateUrl: true, focusHeading: true });
        return;
      }
    }

    const completeBtn = origin.closest('[data-complete-stage]');
    if (completeBtn) {
      const stage = completeBtn.getAttribute('data-complete-stage');
      if (completedStages.has(stage)) {
        completedStages.delete(stage);
      } else {
        completedStages.add(stage);
      }
      saveCompletedStages();
      updateProgressUI();
      return;
    }

    const toggleAllBtn = origin.closest('[data-toggle-all]');
    if (toggleAllBtn) {
      isShowAll = !isShowAll;
      safeWriteStorage(STORAGE_KEYS.showAll, String(isShowAll));
      applyStageDOM(currentStage, false);
    }
  });

  window.addEventListener('popstate', () => {
    const hash = (window.location.hash || '').replace(/^#/, '') || 'overview';
    if (STAGE_ORDER.includes(hash)) {
      navigateToStage(hash, { updateUrl: false, focusHeading: false });
    }
  });

  window.addEventListener('hashchange', () => {
    const hash = (window.location.hash || '').replace(/^#/, '') || 'overview';
    if (STAGE_ORDER.includes(hash) && hash !== currentStage) {
      navigateToStage(hash, { updateUrl: false, focusHeading: false });
    }
  });

  // Alt + Left/Right keyboard stage navigation
  document.addEventListener('keydown', (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const idx = STAGE_ORDER.indexOf(currentStage);
    if (event.key === 'ArrowRight' && idx < STAGE_ORDER.length - 1) {
      event.preventDefault();
      navigateToStage(STAGE_ORDER[idx + 1], { updateUrl: true, focusHeading: true });
    } else if (event.key === 'ArrowLeft' && idx > 0) {
      event.preventDefault();
      navigateToStage(STAGE_ORDER[idx - 1], { updateUrl: true, focusHeading: true });
    }
  });

  // 3. Synchronized <YOUR_PROJECT_ID> Inputs (Sidebar + Stage 1 + Stage 2)
  const projectInputs = document.querySelectorAll('[data-project-input]');

  function loadInitialProjectId() {
    const direct = safeReadStorage(STORAGE_KEYS.project, '');
    if (direct) return direct;
    try {
      const legacy = JSON.parse(safeReadStorage(STORAGE_KEYS.legacyParams, '{}'));
      if (legacy && typeof legacy.projectId === 'string') return legacy.projectId;
    } catch {
      /* Ignore legacy JSON parse issues */
    }
    return '';
  }

  function syncProjectId(projectVal) {
    const cleanProj = (projectVal || '').trim();
    projectInputs.forEach((inp) => {
      if (inp.value !== projectVal) inp.value = projectVal;
    });
    document.querySelectorAll('[data-project-token]').forEach((span) => {
      span.textContent = cleanProj || '<YOUR_PROJECT_ID>';
    });
    safeWriteStorage(STORAGE_KEYS.project, cleanProj);
  }

  syncProjectId(loadInitialProjectId());

  projectInputs.forEach((inp) => {
    inp.addEventListener('input', () => {
      syncProjectId(inp.value);
    });
  });

  // 4. Accessible Copy Button with Invoker Commands + Fallback (Modern Web Guidance)
  const copyTimers = new WeakMap();
  let lastCopyAnnouncement = '';

  function legacyCopyText(text) {
    const previousFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } finally {
      field.remove();
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
      }
    }
  }

  function reportCopyFeedback(button, ok) {
    const tip = button.nextElementSibling;
    clearTimeout(copyTimers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');

    const isJa = currentLang === 'ja';
    let message = ok
      ? (isJa ? 'コピー済み' : 'Copied')
      : (isJa ? 'コピー失敗' : 'Copy failed');
    if (message === lastCopyAnnouncement) {
      message += '\u00A0';
    }
    lastCopyAnnouncement = message;

    if (tip) tip.textContent = '';
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (tip) {
      requestAnimationFrame(() => {
        tip.textContent = message;
      });
    }

    copyTimers.set(button, setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000));
  }

  async function copyTextFromString(button, text) {
    const clean = (text || '').trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      reportCopyFeedback(button, true);
    } catch {
      const ok = legacyCopyText(clean);
      reportCopyFeedback(button, ok);
    }
  }

  async function copyFromTargetElement(button, target) {
    if (!target) return;
    const text = target.matches('input, textarea') ? target.value : target.innerText;
    await copyTextFromString(button, text);
  }

  if ('CommandEvent' in window) {
    document.addEventListener('command', (event) => {
      if (event.command && event.command.startsWith('--copy')) {
        copyFromTargetElement(event.source, event.target);
      }
    }, true);
  } else {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const origin = event.target instanceof Element ? event.target : event.target.parentElement;
      const button = origin && origin.closest('button[command^="--copy"]');
      if (!button) return;
      const targetId = button.getAttribute('commandfor');
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) copyFromTargetElement(button, target);
    });
  }

  // 5. Dialog Light-Dismiss Fallback (Safari / pre-closedby browsers) & Mobile Drawer
  const mobileDrawer = document.getElementById('mobile-drawer');
  const drawerOpenBtn = document.getElementById('drawer-open');

  if (drawerOpenBtn && mobileDrawer) {
    drawerOpenBtn.addEventListener('click', () => {
      skipActiveTransition();
      mobileDrawer.showModal();
      drawerOpenBtn.setAttribute('aria-expanded', 'true');
    });
    mobileDrawer.addEventListener('close', () => {
      drawerOpenBtn.setAttribute('aria-expanded', 'false');
    });
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) dialog.close();
      });
    });
  }

  // 6. Bundled Agent Skills Preview & 1-Click Download Modal
  const skillsDialog = document.getElementById('inspector-dialog');
  const skillsDialogTitle = document.getElementById('skill-modal-title');
  const skillsDialogMeta = document.getElementById('skill-modal-meta');
  const skillsRenderedView = document.getElementById('skill-rendered-view');
  const skillsRawView = document.getElementById('skill-raw-view');
  const skillsRawCode = document.getElementById('skill-raw-code');
  const modalToggleRawBtn = document.getElementById('modal-toggle-raw');
  const modalCopyBtn = document.getElementById('modal-copy-btn');
  const modalDownloadBtn = document.getElementById('modal-download-btn');
  const modalRawLink = document.getElementById('modal-raw-link');

  let activeSkillKey = 'maps';
  let isRawModalView = false;

  function updateModalToggleLabel() {
    if (!modalToggleRawBtn) return;
    const isJa = currentLang === 'ja';
    modalToggleRawBtn.textContent = isRawModalView
      ? (isJa ? '整形表示' : 'View Formatted')
      : (isJa ? 'Raw .md を表示' : 'View Raw .md');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderSimpleMarkdown(md) {
    const lines = String(md || '').split('\n');
    const out = [];
    let inCode = false;
    let inList = false;

    const inlineFmt = (s) => escapeHtml(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    for (const line of lines) {
      if (line.trim().startsWith('```')) {
        if (inList) { out.push('</ul>'); inList = false; }
        if (!inCode) {
          out.push('<pre><code>');
          inCode = true;
        } else {
          out.push('</code></pre>');
          inCode = false;
        }
        continue;
      }
      if (inCode) {
        out.push(escapeHtml(line) + '\n');
        continue;
      }
      if (/^####\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h4>${inlineFmt(line.replace(/^####\s+/, ''))}</h4>`);
      } else if (/^###\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h3>${inlineFmt(line.replace(/^###\s+/, ''))}</h3>`);
      } else if (/^##\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h2>${inlineFmt(line.replace(/^##\s+/, ''))}</h2>`);
      } else if (/^#\s+/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<h1>${inlineFmt(line.replace(/^#\s+/, ''))}</h1>`);
      } else if (/^\s*[-*]\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push(`<li>${inlineFmt(line.replace(/^\s*[-*]\s+/, ''))}</li>`);
      } else if (line.trim() === '' || /^---+$/.test(line.trim())) {
        if (inList) { out.push('</ul>'); inList = false; }
      } else {
        if (inList) { out.push('</ul>'); inList = false; }
        out.push(`<p>${inlineFmt(line)}</p>`);
      }
    }
    if (inList) out.push('</ul>');
    if (inCode) out.push('</code></pre>');
    return out.join('\n');
  }

  function getSkillEntry(key) {
    const store = window.LAB_AGENT_SKILLS || {};
    if (store[key]) return { key, ...store[key] };
    if (store.maps) return { key: 'maps', ...store.maps };
    return null;
  }

  function updateModalMeta(entry) {
    if (!entry || !skillsDialogMeta) return;
    const isJa = currentLang === 'ja';
    const parts = [
      `${isJa ? 'ファイル' : 'File'}: ${entry.slug}/SKILL.md`
    ];
    if (entry.stages) {
      parts.push(`${isJa ? '使用ステージ' : 'Used in'}: ${entry.stages}`);
    }
    if (entry.sizeKb) {
      parts.push(`${entry.sizeKb} KB`);
    }
    skillsDialogMeta.textContent = parts.join(' • ');
  }

  function loadSkillIntoModal(key) {
    const entry = getSkillEntry(key);
    if (!entry) return;
    activeSkillKey = entry.key;

    if (skillsDialogTitle) {
      skillsDialogTitle.textContent = entry.title || entry.slug;
    }
    updateModalMeta(entry);

    if (modalRawLink && entry.path) {
      modalRawLink.href = entry.path;
    }

    const md = entry.markdown || '';
    if (skillsRawCode) skillsRawCode.textContent = md;
    if (skillsRenderedView) skillsRenderedView.innerHTML = renderSimpleMarkdown(md);

    document.querySelectorAll('[data-file-tab]').forEach((tab) => {
      const selected = tab.getAttribute('data-file-tab') === activeSkillKey;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
  }

  function downloadSkillFile(key) {
    const entry = getSkillEntry(key);
    if (!entry) return;
    const blob = new Blob([entry.markdown || ''], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = entry.filename || `${entry.slug}-SKILL.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  document.querySelectorAll('[data-open-file], [data-open-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-open-file') || btn.getAttribute('data-open-skill') || 'maps';
      loadSkillIntoModal(key);
      if (skillsDialog && !skillsDialog.open) {
        skipActiveTransition();
        skillsDialog.showModal();
      }
    });
  });

  document.querySelectorAll('[data-file-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      loadSkillIntoModal(tab.getAttribute('data-file-tab'));
    });
  });

  document.querySelectorAll('[data-download-file]').forEach((btn) => {
    btn.addEventListener('click', () => {
      downloadSkillFile(btn.getAttribute('data-download-file'));
    });
  });

  if (modalToggleRawBtn) {
    modalToggleRawBtn.addEventListener('click', () => {
      isRawModalView = !isRawModalView;
      modalToggleRawBtn.setAttribute('aria-pressed', String(isRawModalView));
      updateModalToggleLabel();
      if (skillsRenderedView) skillsRenderedView.hidden = isRawModalView;
      if (skillsRawView) skillsRawView.hidden = !isRawModalView;
    });
  }

  if (modalCopyBtn) {
    modalCopyBtn.addEventListener('click', () => {
      const entry = getSkillEntry(activeSkillKey);
      if (entry) {
        copyTextFromString(modalCopyBtn, entry.markdown);
      }
    });
  }

  if (modalDownloadBtn) {
    modalDownloadBtn.addEventListener('click', () => {
      downloadSkillFile(activeSkillKey);
    });
  }

  // 7. Click-to-Zoom Dark Lightbox for Screenshots, Diagrams & GIFs
  const lightboxDialog = document.getElementById('lightbox-dialog');
  const lightboxTitle = document.getElementById('lightbox-dialog-title');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  let lastZoomBtn = null;

  function getZoomCaption(btn) {
    if (!btn) return currentLang === 'ja' ? '画像プレビュー' : 'Image Preview';
    if (currentLang === 'ja') {
      return (
        btn.getAttribute('data-zoom-caption-ja') ||
        btn.getAttribute('data-zoom-ja') ||
        btn.getAttribute('data-zoom-caption') ||
        '画像プレビュー'
      );
    }
    return (
      btn.getAttribute('data-zoom-caption') ||
      btn.getAttribute('data-zoom-en') ||
      'Image Preview'
    );
  }

  document.querySelectorAll('.zoom-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-zoom-src');
      if (!src || !lightboxDialog) return;
      lastZoomBtn = btn;
      const caption = getZoomCaption(btn);
      lightboxImg.src = src;
      lightboxImg.alt = caption;
      lightboxTitle.textContent = caption;
      lightboxCaption.textContent = caption;
      skipActiveTransition();
      lightboxDialog.showModal();
    });
  });

  // 8. Bilingual Language Switcher (日本語 / EN)
  function applyLanguage(lang, { updateUrl = true } = {}) {
    currentLang = lang === 'en' ? 'en' : 'ja';
    document.documentElement.dataset.lang = currentLang;
    document.documentElement.lang = currentLang;
    document.title = DOC_TITLES[currentLang] || DOC_TITLES.ja;

    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      const active = btn.getAttribute('data-set-lang') === currentLang;
      btn.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('[data-placeholder-en][data-placeholder-ja]').forEach((inp) => {
      inp.placeholder = inp.getAttribute(currentLang === 'ja' ? 'data-placeholder-ja' : 'data-placeholder-en') || '';
    });

    safeWriteStorage(STORAGE_KEYS.lang, currentLang);

    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', currentLang);
        history.replaceState({ stage: currentStage, lang: currentLang }, '', url);
      } catch {
        /* Ignore file:// replaceState restrictions */
      }
    }

    updateProgressUI();
    updateModalToggleLabel();
    if (skillsDialog && skillsDialog.open) {
      updateModalMeta(getSkillEntry(activeSkillKey));
    }
    if (lightboxDialog && lightboxDialog.open && lastZoomBtn) {
      const caption = getZoomCaption(lastZoomBtn);
      lightboxImg.alt = caption;
      lightboxTitle.textContent = caption;
      lightboxCaption.textContent = caption;
    }
  }

  // 9. Privacy-Preserving Click-to-Play YouTube Video Facade (+ file:// Guard)
  document.querySelectorAll('[data-youtube-facade]').forEach((container) => {
    const btn = container.querySelector('.video-facade-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const videoId = container.getAttribute('data-youtube-facade');
      const fallbackUrl = container.getAttribute('data-youtube-url') || `https://youtu.be/${encodeURIComponent(videoId || '')}`;
      if (!videoId) return;
      if (window.location.protocol === 'file:') {
        window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
      iframe.title = container.getAttribute('data-youtube-title') || 'YouTube video player';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      container.replaceChildren(iframe);
      iframe.focus();
    });
  });

  // Initial render & scroll-to-top guard for initial #stage-N URLs
  applyLanguage(currentLang, { updateUrl: false });
  applyStageDOM(currentStage, false);

  window.addEventListener('load', () => {
    if (!isShowAll) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, { once: true });
})();
