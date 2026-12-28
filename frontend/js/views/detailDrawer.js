import { MCDA_BREAKDOWN_LABELS } from '../data/mockData.js';
import { getSortedSubdistricts } from '../services/analysisService.js';
import { showToast, state } from '../state.js';

function parseCitations(text) {
  return text.replace(
    /\[(\d+)\]/g,
    (_, num) =>
      `<button type="button" data-citation-idx="${num}" class="inline-citation-btn">[${num}]</button>`
  );
}

export function highlightCitation(idx) {
  const el = document.getElementById(`citation-card-${idx}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('citation-flash');
  void el.offsetWidth;
  el.classList.add('citation-flash');
}

function toggleTraceAccordion() {
  const content = document.getElementById('dw-trace-content');
  const chevron = document.getElementById('trace-chevron');
  if (content) content.classList.toggle('hidden');
  if (chevron) chevron.classList.toggle('is-open');
}

export function openDrawer(subId) {
  state.activeDrawerId = subId;
  const sorted = getSortedSubdistricts();
  const idx = sorted.findIndex((s) => s.id === subId);
  if (idx < 0) return;

  const item = sorted[idx];
  const rank = idx + 1;

  const nameEl = document.getElementById('dw-name');
  const scoreEl = document.getElementById('dw-score');
  const rankPill = document.getElementById('dw-rank-pill');
  const statusPill = document.getElementById('dw-status-pill');

  if (nameEl) nameEl.textContent = `แขวง${item.name}`;
  if (scoreEl) {
    scoreEl.innerHTML = `${item.score} <span class="drawer-score-denom">/100</span>`;
  }
  if (rankPill) {
    rankPill.textContent = rank === 1 ? 'แนะนำอันดับ 1' : `อันดับ #${rank}`;
    rankPill.classList.toggle('is-top', rank === 1);
  }
  if (statusPill) {
    statusPill.classList.toggle(
      'hidden',
      !(subId === 'rongmueang' && state.isFlagged)
    );
  }

  // 1. MCDA Score Breakdown
  const breakdownEl = document.getElementById('dw-breakdown');
  if (breakdownEl) {
    breakdownEl.innerHTML = MCDA_BREAKDOWN_LABELS.map((l) => {
      const val = item.breakdown[l.key];
      const barClass =
        val >= 80
          ? 'progress-fill-high'
          : val >= 65
            ? 'progress-fill-mid'
            : 'progress-fill-low';
      return `
        <div>
          <div class="breakdown-header">
            <span class="text-body">${l.label}</span>
            <span class="breakdown-score">${val} / 100</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${barClass}" data-bar-val="${val}"></div>
          </div>
        </div>
      `;
    }).join('');

    breakdownEl.querySelectorAll('.progress-fill').forEach((bar) => {
      bar.style.width = `${bar.dataset.barVal}%`;
    });
  }

  // 2. Spatial Metrics
  const spatialEl = document.getElementById('dw-spatial');
  if (spatialEl) {
    spatialEl.innerHTML = `
      <div class="card-soft spatial-metric-card">
        <div class="spatial-metric-label">คู่แข่งในรัศมี 500 ม.</div>
        <div class="spatial-metric-value">${item.metrics.competitors}</div>
      </div>
      <div class="card-soft spatial-metric-card">
        <div class="spatial-metric-label">BTS/MRT ที่ใกล้สุด</div>
        <div class="spatial-metric-value spatial-metric-value-sm">${item.metrics.transitDist}</div>
      </div>
      <div class="card-soft spatial-metric-card">
        <div class="spatial-metric-label">จุดดึงดูดหลักใกล้เคียง</div>
        <div class="spatial-metric-value spatial-metric-value-sm">${item.metrics.landmark}</div>
      </div>
      <div class="card-soft spatial-metric-card">
        <div class="spatial-metric-label">ระดับความหนาแน่น</div>
        <div class="spatial-metric-value">${item.metrics.density}</div>
      </div>
    `;
  }

  // 3. Analyst Report
  const reportEl = document.getElementById('dw-report');
  if (reportEl) {
    reportEl.innerHTML = `
      <p>${parseCitations(item.report.overview)}</p>
      <div class="card-soft report-box">
        <div class="report-box-title report-box-title-pro">จุดแข็ง (Pros)</div>
        <ul class="report-list">${item.report.pros
          .map((p) => `<li>${parseCitations(p)}</li>`)
          .join('')}</ul>
      </div>
      <div class="card-soft report-box">
        <div class="report-box-title report-box-title-con">ความเสี่ยง / ข้อควรระวัง (Cons)</div>
        <ul class="report-list">${item.report.cons
          .map((c) => `<li>${parseCitations(c)}</li>`)
          .join('')}</ul>
      </div>
      <div class="report-recommendation">
        <strong>คำแนะนำเบื้องต้น:</strong> ${item.report.recommendation}
      </div>
    `;
  }

  // 4. Citations & Evidence
  const citationsEl = document.getElementById('dw-citations');
  if (citationsEl) {
    citationsEl.innerHTML = item.news
      .map(
        (n) => `
        <div id="citation-card-${n.idx}" class="card-soft citation-card">
          <div class="citation-card-row">
            <div class="citation-card-main">
              <span class="citation-index-badge">[${n.idx}]</span>
              <div>
                <div class="citation-title prose-thai">${n.title}</div>
                <div class="citation-meta">
                  <span>${n.source}</span>
                  <span>•</span>
                  <span>${n.date}</span>
                  <span class="citation-category">${n.category}</span>
                </div>
              </div>
            </div>
            <a href="#citation-card-${n.idx}" data-citation-source="${n.source}" class="citation-ext-link" title="เปิดแหล่งที่มา">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
          </div>
        </div>
      `
      )
      .join('');
  }

  // 5. Agent Trace Accordion (พับไว้เป็นค่าเริ่มต้น)
  const traceContent = document.getElementById('dw-trace-content');
  const traceChevron = document.getElementById('trace-chevron');
  if (traceContent) {
    traceContent.classList.add('hidden');
    traceContent.innerHTML = `
      <div><strong>Total Latency:</strong> ${item.trace.latency}</div>
      <div><strong>Reviewer Status:</strong> ${item.trace.status}</div>
      <div><strong>Cache Timestamp:</strong> ${item.trace.updated}</div>
      <div class="trace-tools-heading"><strong>Tool Calls Executed:</strong></div>
      <ul class="trace-tools-list">${item.trace.tools
        .map((t) => `<li>${t}</li>`)
        .join('')}</ul>
    `;
  }
  if (traceChevron) traceChevron.classList.remove('is-open');

  // เปิด Drawer
  const backdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('detail-drawer');
  const body = document.getElementById('drawer-body');
  if (backdrop) backdrop.classList.add('open');
  if (drawer) drawer.classList.add('open');
  if (body) body.scrollTop = 0;
}

export function closeDrawer() {
  const backdrop = document.getElementById('drawer-backdrop');
  const drawer = document.getElementById('detail-drawer');
  if (backdrop) backdrop.classList.remove('open');
  if (drawer) drawer.classList.remove('open');
}

export function initDetailDrawer() {
  const backdrop = document.getElementById('drawer-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', closeDrawer);
  }

  const closeBtn = document.getElementById('btn-close-drawer');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeDrawer);
  }

  const reportEl = document.getElementById('dw-report');
  if (reportEl) {
    reportEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-citation-idx]');
      if (!btn) return;
      highlightCitation(Number(btn.dataset.citationIdx));
    });
  }

  const citationsEl = document.getElementById('dw-citations');
  if (citationsEl) {
    citationsEl.addEventListener('click', (e) => {
      const link = e.target.closest('[data-citation-source]');
      if (!link) return;
      e.preventDefault();
      showToast(`ลิงก์ข่าวตัวอย่าง: ${link.dataset.citationSource}`);
    });
  }

  const traceBtn = document.getElementById('btn-toggle-trace');
  if (traceBtn) {
    traceBtn.addEventListener('click', toggleTraceAccordion);
  }
}
