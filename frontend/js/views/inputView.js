import { CONFIG } from '../config.js';
import {
  getPresets,
  getSortedSubdistricts,
  validateAnalysisRequest,
} from '../services/analysisService.js';
import { formatNumber, state } from '../state.js';

let onStartCallback = null;

export function selectBusinessType(type) {
  state.form.businessType = type;

  document.querySelectorAll('.biz-pill').forEach((btn) => {
    const active = btn.dataset.type === type;
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('card-soft', !active);
  });

  // รีเซ็ตแขวงที่เลือกเทียบเป็น 3 อันดับแรกของประเภทธุรกิจใหม่
  const sorted = getSortedSubdistricts(type);
  state.compareSelected = sorted.slice(0, 3).map((s) => s.id);
  hideFormError();
}

function handleBudgetSlider(val) {
  state.form.budget = parseInt(val, 10);
  const budgetInput = document.getElementById('budget-input');
  if (budgetInput) {
    budgetInput.value = formatNumber(state.form.budget);
  }
  hideFormError();
}

function handleBudgetInput(raw) {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) {
    state.form.budget = 0;
    return;
  }
  const num = parseInt(digits, 10);
  state.form.budget = num;

  const budgetInput = document.getElementById('budget-input');
  const budgetSlider = document.getElementById('budget-slider');
  if (budgetInput) {
    budgetInput.value = formatNumber(num);
  }
  if (budgetSlider) {
    const clamped = Math.max(
      CONFIG.BUDGET.sliderMin,
      Math.min(CONFIG.BUDGET.sliderMax, num)
    );
    budgetSlider.value = clamped;
  }
  hideFormError();
}

function updateAudienceChips() {
  document.querySelectorAll('.aud-chip').forEach((btn) => {
    const active = state.form.audiences.includes(btn.dataset.aud);
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('card-soft', !active);
  });
}

function toggleAudience(aud) {
  const idx = state.form.audiences.indexOf(aud);
  if (idx >= 0) {
    state.form.audiences.splice(idx, 1);
  } else {
    state.form.audiences.push(aud);
  }
  updateAudienceChips();
  hideFormError();
}

export function applyPreset(index) {
  const presets = getPresets();
  const preset = presets[index];
  if (!preset) return;

  state.form.businessType = preset.businessType;
  state.form.budget = preset.budget;
  state.form.audiences = [...preset.audiences];
  state.form.notes = preset.notes;

  selectBusinessType(preset.businessType);

  const budgetInput = document.getElementById('budget-input');
  const budgetSlider = document.getElementById('budget-slider');
  const notesInput = document.getElementById('notes-input');
  if (budgetInput) budgetInput.value = formatNumber(preset.budget);
  if (budgetSlider) budgetSlider.value = preset.budget;
  if (notesInput) notesInput.value = preset.notes;

  updateAudienceChips();

  document.querySelectorAll('.preset-item').forEach((item, i) => {
    const check = item.querySelector('.preset-check');
    if (check) {
      check.classList.toggle('is-selected', i === index);
    }
  });

  hideFormError();
}

export function showFormError(msg) {
  const box = document.getElementById('form-error-box');
  const text = document.getElementById('form-error-text');
  if (!box || !text) return;
  text.textContent = msg;
  box.classList.remove('hidden');
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function hideFormError() {
  const box = document.getElementById('form-error-box');
  if (box) box.classList.add('hidden');
}

function testOutOfScopeError() {
  const notesInput = document.getElementById('notes-input');
  const sampleText = 'อยากเปิดร้านแถวอารีย์หรือลาดพร้าว ใกล้ BTS';
  if (notesInput) notesInput.value = sampleText;
  state.form.notes = sampleText;
  startAnalysis();
}

function startAnalysis() {
  const notesInput = document.getElementById('notes-input');
  state.form.notes = notesInput ? notesInput.value.trim() : '';

  const validation = validateAnalysisRequest(state.form);
  if (!validation.ok) {
    showFormError(validation.error);
    return;
  }

  hideFormError();
  state.hasRunProcessing = false;
  if (onStartCallback) {
    onStartCallback();
  }
}

export function initInputView({ onStartAnalysis }) {
  onStartCallback = onStartAnalysis;

  const presetList = document.getElementById('preset-list');
  if (presetList) {
    presetList.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-item');
      if (!btn) return;
      applyPreset(Number(btn.dataset.preset));
    });
  }

  const bizPills = document.getElementById('business-type-pills');
  if (bizPills) {
    bizPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.biz-pill');
      if (!btn) return;
      selectBusinessType(btn.dataset.type);
    });
  }

  const budgetInput = document.getElementById('budget-input');
  if (budgetInput) {
    budgetInput.addEventListener('input', (e) => handleBudgetInput(e.target.value));
  }

  const budgetSlider = document.getElementById('budget-slider');
  if (budgetSlider) {
    budgetSlider.addEventListener('input', (e) => handleBudgetSlider(e.target.value));
  }

  const audienceChips = document.getElementById('audience-chips');
  if (audienceChips) {
    audienceChips.addEventListener('click', (e) => {
      const btn = e.target.closest('.aud-chip');
      if (!btn) return;
      toggleAudience(btn.dataset.aud);
    });
  }

  const notesInput = document.getElementById('notes-input');
  if (notesInput) {
    notesInput.addEventListener('input', hideFormError);
  }

  const testErrBtn = document.getElementById('btn-test-error');
  if (testErrBtn) {
    testErrBtn.addEventListener('click', testOutOfScopeError);
  }

  const startBtn = document.getElementById('btn-start-analysis');
  if (startBtn) {
    startBtn.addEventListener('click', startAnalysis);
  }
}
