import { CONFIG } from '../config.js';
import { getSortedSubdistricts } from '../services/analysisService.js';
import { showToast, state } from '../state.js';

let onOpenDrawerCallback = null;

function makeCompareRow(label, values, numericValues, higherIsBetter = true) {
  const bestTag = '<span class="compare-best-tag">ดีที่สุด</span>';
  const bestVal = numericValues
    ? higherIsBetter
      ? Math.max(...numericValues)
      : Math.min(...numericValues)
    : null;

  return `
    <tr class="compare-row">
      <td class="compare-td-label">${label}</td>
      ${values
        .map((v, i) => {
          const isBest = numericValues && numericValues[i] === bestVal;
          return `<td class="compare-td-value ${
            isBest ? 'compare-td-best' : ''
          }">${v}${isBest ? bestTag : ''}</td>`;
        })
        .join('')}
    </tr>
  `;
}

export function renderCompareView() {
  const sorted = getSortedSubdistricts();
  const selector = document.getElementById('compare-selector-bar');
  const table = document.getElementById('compare-table');
  if (!selector || !table) return;

  selector.innerHTML = sorted
    .map((s) => {
      const selected = state.compareSelected.includes(s.id);
      return `
        <button type="button" data-compare-id="${s.id}" class="compare-chip ${
          selected ? 'is-selected' : ''
        }">
          ${selected ? '✓ ' : '+ '}แขวง${s.name} (${s.score})
        </button>
      `;
    })
    .join('');

  const items = state.compareSelected
    .map((id) => sorted.find((s) => s.id === id))
    .filter(Boolean);

  table.innerHTML = `
    <thead>
      <tr>
        <th class="compare-th-label">ปัจจัยเปรียบเทียบ</th>
        ${items
          .map((it) => `<th class="compare-th-sub">แขวง${it.name}</th>`)
          .join('')}
      </tr>
    </thead>
    <tbody>
      ${makeCompareRow(
        'คะแนนรวม MCDA',
        items.map((i) => `${i.score} / 100`),
        items.map((i) => i.score),
        true
      )}
      ${makeCompareRow(
        'ความหนาแน่นกลุ่มเป้าหมาย',
        items.map((i) => `${i.breakdown.audience}`),
        items.map((i) => i.breakdown.audience),
        true
      )}
      ${makeCompareRow(
        'ระดับคู่แข่ง (คะแนน)',
        items.map((i) => `${i.breakdown.competition}`),
        items.map((i) => i.breakdown.competition),
        true
      )}
      ${makeCompareRow(
        'การเข้าถึงขนส่งสาธารณะ',
        items.map((i) => `${i.breakdown.transit}`),
        items.map((i) => i.breakdown.transit),
        true
      )}
      ${makeCompareRow(
        'ความปลอดภัย / ความเสี่ยงต่ำ',
        items.map((i) => `${i.breakdown.safety}`),
        items.map((i) => i.breakdown.safety),
        true
      )}
      ${makeCompareRow(
        'จำนวนคู่แข่ง (500 ม.)',
        items.map((i) => i.metrics.competitors),
        items.map((i) => i.metrics.competitorsNum),
        false
      )}
      ${makeCompareRow(
        'ระยะ BTS/MRT ใกล้สุด',
        items.map((i) => i.metrics.transitDist),
        items.map((i) => i.metrics.transitNum),
        false
      )}
      ${makeCompareRow(
        'ความเสี่ยงหลัก',
        items.map((i) =>
          i.riskBadge
            ? i.riskBadge.text.replace('ระวัง: ', '')
            : 'ไม่มีความเสี่ยงเด่นชัด'
        ),
        null
      )}
      <tr>
        <td class="compare-td-action-label">ดูข้อมูลเชิงลึก</td>
        ${items
          .map(
            (it) => `
          <td class="compare-td-action">
            <button type="button" data-open-drawer="${it.id}" class="btn-plum btn-plum-sm">
              เปิดรายละเอียด
            </button>
          </td>
        `
          )
          .join('')}
      </tr>
    </tbody>
  `;
}

function toggleCompareSubdistrict(id) {
  const idx = state.compareSelected.indexOf(id);
  if (idx >= 0) {
    if (state.compareSelected.length <= CONFIG.COMPARE_MIN_SELECTION) {
      showToast('ต้องเลือกอย่างน้อย 2 แขวงเพื่อเปรียบเทียบ');
      return;
    }
    state.compareSelected.splice(idx, 1);
  } else {
    state.compareSelected.push(id);
  }
  renderCompareView();
}

export function initCompareView({ onOpenDrawer }) {
  onOpenDrawerCallback = onOpenDrawer;

  const selector = document.getElementById('compare-selector-bar');
  if (selector) {
    selector.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-compare-id]');
      if (!btn) return;
      toggleCompareSubdistrict(btn.dataset.compareId);
    });
  }

  const table = document.getElementById('compare-table');
  if (table) {
    table.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-drawer]');
      if (!btn || !onOpenDrawerCallback) return;
      onOpenDrawerCallback(btn.dataset.openDrawer);
    });
  }
}
