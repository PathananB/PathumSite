import { fetchLocationAnalysis } from '../services/analysisService.js';
import { renderQueryPills, state } from '../state.js';

const STEP_IDS = [
  'step-intake',
  'step-spatial',
  'step-news',
  'step-mcda',
  'step-analyst',
];

export function clearProcTimers() {
  state.procTimers.forEach((t) => clearTimeout(t));
  state.procTimers = [];
  if (state.procInterval) {
    clearInterval(state.procInterval);
    state.procInterval = null;
  }
}

function setStepState(id, status, latencyText = '') {
  const card = document.getElementById(id);
  if (!card) return;
  const badge = card.querySelector('.step-badge');
  const icon = card.querySelector('.step-icon');

  card.classList.remove('is-running', 'is-retrying');
  icon.classList.remove('is-running', 'is-done');
  badge.classList.remove('is-running', 'is-done');

  if (status === 'wait') {
    badge.textContent = 'รอ';
  } else if (status === 'running') {
    card.classList.add('is-running');
    icon.classList.add('is-running');
    badge.classList.add('is-running');
    badge.innerHTML =
      '<svg class="step-badge-icon animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> กำลังทำ';
  } else if (status === 'done') {
    icon.classList.add('is-done');
    badge.classList.add('is-done');
    badge.innerHTML = `<svg class="step-badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg> เสร็จแล้ว ${
      latencyText
        ? `<span class="step-badge-latency">(${latencyText})</span>`
        : ''
    }`;
  }
}

export function syncRetryToggleUI() {
  const track = document.getElementById('retry-toggle-track');
  if (track) {
    track.classList.toggle('on', state.simulateRetry);
  }
}

function toggleRetrySim() {
  state.simulateRetry = !state.simulateRetry;
  syncRetryToggleUI();
  runProcessingSimulation();
}

export function runProcessingSimulation() {
  clearProcTimers();
  state.hasRunProcessing = true;
  renderQueryPills('proc-query-pills');

  // เตรียมผลลัพธ์ผ่าน analysisService (รองรับการสลับไปใช้ FastAPI ในอนาคต)
  fetchLocationAnalysis(state.form).catch((err) => {
    console.error('Analysis fetch error:', err);
  });

  STEP_IDS.forEach((id) => setStepState(id, 'wait'));

  const retryBanner = document.getElementById('retry-banner');
  const statusNote = document.getElementById('proc-status-note');
  const timerEl = document.getElementById('proc-timer');

  if (retryBanner) retryBanner.classList.add('hidden');
  if (statusNote) {
    statusNote.textContent = 'กำลังดำเนินการตาม LangGraph Workflow...';
  }

  const startTime = performance.now();
  state.procInterval = setInterval(() => {
    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    if (timerEl) timerEl.textContent = `${elapsed} วินาที`;
  }, 100);

  const sched = (fn, ms) => state.procTimers.push(setTimeout(fn, ms));

  sched(() => setStepState('step-intake', 'running'), 100);
  sched(() => {
    setStepState('step-intake', 'done', '320 ms');
    setStepState('step-spatial', 'running');
    setStepState('step-news', 'running');
  }, 650);

  sched(() => setStepState('step-spatial', 'done', '840 ms'), 1550);
  sched(() => {
    setStepState('step-news', 'done', '1.05 s');
    setStepState('step-mcda', 'running');
  }, 1850);

  sched(() => {
    setStepState('step-mcda', 'done', '110 ms');
    setStepState('step-analyst', 'running');
  }, 2200);

  if (state.simulateRetry) {
    sched(() => {
      if (retryBanner) retryBanner.classList.remove('hidden');
      setStepState('step-news', 'running');
      const newsCard = document.getElementById('step-news');
      if (newsCard) newsCard.classList.add('is-retrying');
      if (statusNote) {
        statusNote.textContent =
          'Reviewer ตรวจพบข้อมูลข่าวน้อยในแขวงรองเมือง กำลังค้นซ้ำ...';
      }
    }, 2800);

    sched(() => {
      setStepState('step-news', 'done', '720 ms');
      if (retryBanner) retryBanner.classList.add('hidden');
    }, 3800);

    sched(() => {
      setStepState('step-analyst', 'done', '1.42 s');
      clearInterval(state.procInterval);
      state.procInterval = null;
      if (statusNote) {
        statusNote.textContent =
          'ประมวลผลเสร็จสิ้น (แนบธง Low Confidence สำหรับแขวงรองเมือง)';
      }
      state.isFlagged = true;
      const flaggedTrack = document.getElementById('flagged-toggle-track');
      if (flaggedTrack) flaggedTrack.classList.add('on');
    }, 4400);
  } else {
    sched(() => {
      setStepState('step-analyst', 'done', '920 ms');
      clearInterval(state.procInterval);
      state.procInterval = null;
      if (statusNote) {
        statusNote.textContent =
          'ประมวลผลเสร็จสิ้น พร้อมแสดงผลบนแผนที่แล้ว';
      }
    }, 3000);
  }
}

export function initProcessingView({ onGoDashboard }) {
  const retryToggleBtn = document.getElementById('retry-toggle-btn');
  if (retryToggleBtn) {
    retryToggleBtn.addEventListener('click', toggleRetrySim);
  }

  const rerunBtn = document.getElementById('btn-rerun-sim');
  if (rerunBtn) {
    rerunBtn.addEventListener('click', runProcessingSimulation);
  }

  const gotoDashBtn = document.getElementById('btn-goto-dashboard');
  if (gotoDashBtn && onGoDashboard) {
    gotoDashBtn.addEventListener('click', onGoDashboard);
  }
}
