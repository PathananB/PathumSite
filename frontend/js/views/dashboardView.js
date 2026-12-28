import {
  getMapStaticData,
  getSortedSubdistricts,
} from '../services/analysisService.js';
import {
  getScoreBarClass,
  getScoreColor,
  renderQueryPills,
  state,
} from '../state.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

let onOpenDrawerCallback = null;

export function syncFlaggedUI() {
  const track = document.getElementById('flagged-toggle-track');
  const banner = document.getElementById('flagged-banner');
  if (track) track.classList.toggle('on', state.isFlagged);
  if (banner) banner.classList.toggle('hidden', !state.isFlagged);
}

function toggleFlaggedBanner() {
  state.isFlagged = !state.isFlagged;
  syncFlaggedUI();
}

function toggleMapLayer(layer) {
  state.mapLayers[layer] = !state.mapLayers[layer];
  const btn = document.getElementById(`layer-${layer}`);
  if (btn) {
    btn.classList.toggle('is-active', state.mapLayers[layer]);
  }
  renderMap();
}

function moveMapTooltip(e) {
  const tt = document.getElementById('map-tooltip');
  const svg = document.getElementById('pathumwan-map');
  if (!tt || !svg || !svg.parentElement) return;
  const rect = svg.parentElement.getBoundingClientRect();
  tt.style.left = `${Math.min(e.clientX - rect.left + 14, rect.width - 150)}px`;
  tt.style.top = `${Math.max(e.clientY - rect.top - 58, 10)}px`;
}

function showMapTooltip(e, data) {
  const tt = document.getElementById('map-tooltip');
  const nameEl = document.getElementById('tt-name');
  const rankEl = document.getElementById('tt-rank');
  const scoreEl = document.getElementById('tt-score');
  if (!tt || !nameEl || !rankEl || !scoreEl) return;

  nameEl.textContent = `แขวง${data.name}`;
  rankEl.textContent = `อันดับ #${data.rank}`;
  scoreEl.textContent = `${data.score} / 100`;
  tt.classList.remove('hidden');
  moveMapTooltip(e);
}

function hideMapTooltip() {
  const tt = document.getElementById('map-tooltip');
  if (tt) tt.classList.add('hidden');
}

export function renderMap() {
  const sorted = getSortedSubdistricts();
  const rankMap = {};
  sorted.forEach((s, i) => {
    rankMap[s.id] = { rank: i + 1, ...s };
  });

  const { subdistrictMeta, transitStations, competitorDots } = getMapStaticData();

  const polyGroup = document.getElementById('map-polygons');
  const labelGroup = document.getElementById('map-labels-layer');
  const compGroup = document.getElementById('map-competitors-layer');
  const trGroup = document.getElementById('map-transit-layer');

  if (!polyGroup || !labelGroup || !compGroup || !trGroup) return;

  polyGroup.innerHTML = '';
  labelGroup.innerHTML = '';

  Object.values(subdistrictMeta).forEach((meta) => {
    const data = rankMap[meta.id];
    const fill = getScoreColor(data.score);

    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('points', meta.points);
    poly.setAttribute('fill', fill);
    poly.setAttribute('fill-opacity', '0.88');
    poly.setAttribute('stroke', state.isDark ? '#1E1930' : '#FFFFFF');
    poly.setAttribute('stroke-width', '2.5');
    poly.setAttribute('stroke-linejoin', 'round');
    poly.classList.add('map-polygon');

    poly.addEventListener('mouseenter', (e) => showMapTooltip(e, data));
    poly.addEventListener('mousemove', (e) => moveMapTooltip(e));
    poly.addEventListener('mouseleave', hideMapTooltip);
    poly.addEventListener('click', () => {
      if (onOpenDrawerCallback) onOpenDrawerCallback(meta.id);
    });
    polyGroup.appendChild(poly);

    if (state.mapLayers.labels) {
      const g = document.createElementNS(SVG_NS, 'g');
      g.innerHTML = `
        <rect x="${meta.labelPos.x - 34}" y="${meta.labelPos.y - 18}" width="68" height="32" rx="10" fill="#2B2344" fill-opacity="0.82"/>
        <text x="${meta.labelPos.x}" y="${meta.labelPos.y - 4}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#FFFFFF">${meta.name}</text>
        <text x="${meta.labelPos.x}" y="${meta.labelPos.y + 9}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#CCF45E">${data.score} / 100</text>
      `;
      labelGroup.appendChild(g);
    }
  });

  // เลเยอร์ตำแหน่งคู่แข่ง
  compGroup.innerHTML = '';
  if (state.mapLayers.competitors) {
    Object.values(competitorDots)
      .flat()
      .forEach((pt) => {
        const c = document.createElementNS(SVG_NS, 'circle');
        c.setAttribute('cx', pt.x);
        c.setAttribute('cy', pt.y);
        c.setAttribute('r', '4');
        c.setAttribute('fill', '#DC2626');
        c.setAttribute('stroke', '#FFFFFF');
        c.setAttribute('stroke-width', '1.4');
        c.setAttribute('pointer-events', 'none');
        compGroup.appendChild(c);
      });
  }

  // เลเยอร์สถานี BTS/MRT
  trGroup.innerHTML = '';
  if (state.mapLayers.transit) {
    transitStations.forEach((st) => {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('pointer-events', 'none');
      const bg = st.type === 'BTS' ? '#2B2344' : '#1D4ED8';
      const labelColor = state.isDark ? '#F5F4FA' : '#2B2344';
      const shortName = st.name.replace('BTS ', '').replace('MRT ', '');
      g.innerHTML = `
        <circle cx="${st.x}" cy="${st.y}" r="6" fill="${bg}" stroke="#FFFFFF" stroke-width="1.8"/>
        <text x="${st.x}" y="${st.y - 9}" text-anchor="middle" font-size="8" font-weight="600" fill="${labelColor}">${shortName}</text>
      `;
      trGroup.appendChild(g);
    });
  }
}

function renderRankedCards() {
  const container = document.getElementById('ranked-cards-container');
  if (!container) return;

  const sorted = getSortedSubdistricts();
  container.innerHTML = '';

  sorted.forEach((item, idx) => {
    const rank = idx + 1;
    const isTop = rank === 1;
    const riskHtml = item.riskBadge
      ? `<span class="risk-badge ${
          item.riskBadge.level === 'high'
            ? 'risk-badge-high'
            : 'risk-badge-medium'
        }">${item.riskBadge.text}</span>`
      : '';

    const card = document.createElement('div');
    card.dataset.subdistrictId = item.id;
    card.className = isTop
      ? 'ranked-card ranked-card-top'
      : 'ranked-card card-surface';

    const barClass = isTop ? 'score-bar-high' : getScoreBarClass(item.score);

    card.innerHTML = `
      <div class="ranked-card-head">
        <div class="ranked-card-ident">
          <span class="rank-badge">#${rank}</span>
          <span class="ranked-card-name">แขวง${item.name}</span>
        </div>
        <div class="ranked-card-score-wrap">
          <span class="ranked-card-score">${item.score}</span>
          <span class="ranked-card-denom">/ 100</span>
        </div>
      </div>
      <div class="ranked-bar-track">
        <div class="ranked-bar-fill ${barClass}"></div>
      </div>
      <div class="ranked-card-notes">
        <div class="ranked-note-line"><strong>+</strong> ${item.pro}</div>
        <div class="ranked-note-line ranked-note-con"><strong>−</strong> ${item.con}</div>
      </div>
      <div class="ranked-card-foot">
        <div>${riskHtml}</div>
        <span class="ranked-card-link">ดูรายละเอียด →</span>
      </div>
    `;

    const barFill = card.querySelector('.ranked-bar-fill');
    if (barFill) {
      barFill.style.width = `${item.score}%`;
    }

    container.appendChild(card);
  });
}

export function renderDashboard() {
  renderQueryPills('dash-query-pills');
  syncFlaggedUI();
  renderMap();
  renderRankedCards();
}

export function initDashboardView({ onOpenDrawer, onGoInput, onGoCompare }) {
  onOpenDrawerCallback = onOpenDrawer;

  const editBtn = document.getElementById('btn-edit-query');
  if (editBtn && onGoInput) {
    editBtn.addEventListener('click', onGoInput);
  }

  const flaggedBtn = document.getElementById('flagged-toggle-btn');
  if (flaggedBtn) {
    flaggedBtn.addEventListener('click', toggleFlaggedBanner);
  }

  const layerControls = document.getElementById('map-layer-controls');
  if (layerControls) {
    layerControls.addEventListener('click', (e) => {
      const btn = e.target.closest('.map-layer-btn');
      if (!btn) return;
      toggleMapLayer(btn.dataset.layer);
    });
  }

  const rankedContainer = document.getElementById('ranked-cards-container');
  if (rankedContainer) {
    rankedContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.ranked-card');
      if (!card || !onOpenDrawerCallback) return;
      onOpenDrawerCallback(card.dataset.subdistrictId);
    });
  }

  const compareBtn = document.getElementById('btn-goto-compare');
  if (compareBtn && onGoCompare) {
    compareBtn.addEventListener('click', onGoCompare);
  }
}
