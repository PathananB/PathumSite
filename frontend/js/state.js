/**
 * Centralized client-side application state and shared UI helpers.
 */

export const state = {
  currentView: 'input',
  isDark: false,
  form: {
    businessType: 'คาเฟ่',
    budget: 500000,
    audiences: ['นักศึกษา'],
    notes: '',
  },
  simulateRetry: false,
  isFlagged: false,
  mapLayers: {
    competitors: true,
    transit: true,
    labels: true,
  },
  compareSelected: ['wangmai', 'pathumwan', 'lumphini'],
  activeDrawerId: null,
  procTimers: [],
  procInterval: null,
  hasRunProcessing: false,
  // เก็บผลลัพธ์ล่าสุดจาก analysisService (รองรับการสลับเป็นข้อมูลจริงจาก FastAPI)
  analysisResult: null,
};

export function formatNumber(n) {
  return Number(n).toLocaleString('th-TH');
}

export function getScoreColor(score) {
  if (score >= 80) return '#CCF45E';
  if (score >= 65) return '#FDE68A';
  return '#FCA5A5';
}

export function getScoreBarClass(score) {
  if (score >= 80) return 'score-bar-high';
  if (score >= 65) return 'score-bar-mid';
  return 'score-bar-low';
}

let toastTimer = null;

export function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 2400);
}

export function renderQueryPills(containerId, strongSurface = false) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const pillCls = strongSurface ? 'query-pill query-pill-strong' : 'query-pill';
  const audText = state.form.audiences.length ? state.form.audiences.join(', ') : 'ทั่วไป';
  el.innerHTML = `
    <span class="${pillCls}">${state.form.businessType}</span>
    <span class="${pillCls}">งบ ${formatNumber(state.form.budget)} ฿</span>
    <span class="${pillCls}">${audText}</span>
  `;
}
