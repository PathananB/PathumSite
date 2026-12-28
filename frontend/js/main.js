import { renderQueryPills, showToast, state } from './state.js';
import { initCompareView, renderCompareView } from './views/compareView.js';
import {
  initDashboardView,
  renderDashboard,
  renderMap,
  syncFlaggedUI,
} from './views/dashboardView.js';
import { initDetailDrawer, openDrawer } from './views/detailDrawer.js';
import {
  applyPreset,
  hideFormError,
  initInputView,
} from './views/inputView.js';
import {
  clearProcTimers,
  initProcessingView,
  runProcessingSimulation,
  syncRetryToggleUI,
} from './views/processingView.js';

const VIEWS = ['input', 'processing', 'dashboard', 'compare'];

function switchView(viewName) {
  state.currentView = viewName;

  document
    .querySelectorAll('.view-section')
    .forEach((sec) => sec.classList.add('hidden'));

  const target = document.getElementById(`view-${viewName}`);
  if (target) {
    target.classList.remove('hidden');
    target.classList.remove('view-animate');
    void target.offsetWidth;
    target.classList.add('view-animate');
  }

  // อัปเดตสถานะ Active ของ Navigation ทั้ง Desktop และ Mobile
  VIEWS.forEach((v) => {
    const isActive = v === viewName;
    const topBtn = document.getElementById(`top-${v}`);
    const sideBtn = document.getElementById(`side-${v}`);
    const mobBtn = document.getElementById(`mob-${v}`);
    if (topBtn) topBtn.classList.toggle('active', isActive);
    if (sideBtn) sideBtn.classList.toggle('active', isActive);
    if (mobBtn) mobBtn.classList.toggle('active', isActive);
  });

  if (viewName === 'processing') {
    renderQueryPills('proc-query-pills');
    if (!state.hasRunProcessing) {
      runProcessingSimulation();
    }
  } else if (viewName === 'dashboard') {
    renderDashboard();
  } else if (viewName === 'compare') {
    renderCompareView();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleTheme() {
  state.isDark = !state.isDark;
  document.body.classList.toggle('dark', state.isDark);

  const darkPill = document.getElementById('theme-dark-pill');
  const lightPill = document.getElementById('theme-light-pill');
  if (darkPill && lightPill) {
    darkPill.classList.toggle('is-active-dark', state.isDark);
    lightPill.classList.toggle('is-active-light', !state.isDark);
  }

  if (state.currentView === 'dashboard') {
    renderMap();
  }
}

function resetDemo() {
  clearProcTimers();
  applyPreset(0);
  state.simulateRetry = false;
  state.isFlagged = false;
  state.hasRunProcessing = false;
  syncRetryToggleUI();
  syncFlaggedUI();
  hideFormError();
  switchView('input');
  showToast('รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว');
}

function bindGlobalNavigation() {
  document.querySelectorAll('[data-view]').forEach((el) => {
    el.addEventListener('click', () => {
      switchView(el.dataset.view);
    });
  });

  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  const resetBtn = document.getElementById('btn-reset-demo');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetDemo);
  }
}

function initApp() {
  bindGlobalNavigation();

  initInputView({
    onStartAnalysis: () => switchView('processing'),
  });

  initProcessingView({
    onGoDashboard: () => switchView('dashboard'),
  });

  initDashboardView({
    onOpenDrawer: openDrawer,
    onGoInput: () => switchView('input'),
    onGoCompare: () => switchView('compare'),
  });

  initDetailDrawer();

  initCompareView({
    onOpenDrawer: openDrawer,
  });

  applyPreset(0);
}

window.addEventListener('DOMContentLoaded', initApp);
