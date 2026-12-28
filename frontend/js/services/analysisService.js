import { CONFIG } from '../config.js';
import {
  COMPETITOR_DOTS,
  MOCK_DATA,
  OUT_OF_SCOPE_KEYWORDS,
  PRESETS,
  SUBDISTRICT_META,
  TRANSIT_STATIONS,
} from '../data/mockData.js';
import { state } from '../state.js';

/**
 * ตรวจสอบความถูกต้องของโจทย์ก่อนส่งวิเคราะห์ (Client-side / Mock Intake Router)
 */
export function validateAnalysisRequest(form) {
  if (!form.budget || form.budget < CONFIG.BUDGET.minValid) {
    return {
      ok: false,
      error:
        'กรุณาระบุงบประมาณลงทุนที่ถูกต้อง (อย่างน้อย 50,000 บาท) เพื่อให้โมเดล MCDA คำนวณได้อย่างแม่นยำ',
    };
  }

  if (!form.audiences || form.audiences.length === 0) {
    return {
      ok: false,
      error: 'กรุณาเลือกกลุ่มเป้าหมายหลักอย่างน้อย 1 กลุ่ม',
    };
  }

  const notes = (form.notes || '').trim();
  const foundOut = OUT_OF_SCOPE_KEYWORDS.find((kw) => notes.includes(kw));
  if (foundOut) {
    return {
      ok: false,
      error: `ระบบตรวจพบคำว่า "${foundOut}" ซึ่งอยู่นอกขอบเขตพื้นที่ศึกษา ปัจจุบัน PathumSite AI รองรับเฉพาะ 4 แขวงในเขตปทุมวัน (รองเมือง, วังใหม่, ปทุมวัน, ลุมพินี) เท่านั้น`,
    };
  }

  return { ok: true, error: null };
}

/**
 * ดึงข้อมูลชุดปัจจุบันสำหรับประเภทธุรกิจที่เลือก (ใช้ผลลัพธ์จาก API ถ้ามี มิฉะนั้นดึงจาก mockData)
 */
export function getCurrentDataset(businessType = state.form.businessType) {
  if (!CONFIG.USE_MOCK_DATA && state.analysisResult?.subdistricts) {
    return state.analysisResult.subdistricts;
  }
  return MOCK_DATA[businessType] || MOCK_DATA['คาเฟ่'];
}

/**
 * คืนรายการแขวงทั้ง 4 แขวงเรียงตามคะแนน MCDA จากมากไปน้อย
 */
export function getSortedSubdistricts(businessType = state.form.businessType) {
  const dataset = getCurrentDataset(businessType);
  return Object.keys(dataset)
    .map((id) => ({
      id,
      name: SUBDISTRICT_META[id]?.name || id,
      ...dataset[id],
    }))
    .sort((a, b) => b.score - a.score);
}

/**
 * เรียกวิเคราะห์ทำเลผ่าน Backend (หรือคืนค่าจาก mockData เมื่อ USE_MOCK_DATA = true)
 *
 * จุดเชื่อมต่อ FastAPI ในอนาคต:
 * 1) ตั้งค่า CONFIG.USE_MOCK_DATA = false และ CONFIG.API_BASE_URL ใน js/config.js
 * 2) ฝั่ง FastAPI สร้าง endpoint POST /api/v1/analyze ที่รับ payload { business_type, budget, audiences, notes }
 * 3) คืน JSON ที่มีโครงสร้าง { subdistricts: { wangmai, pathumwan, lumphini, rongmueang }, is_flagged }
 */
export async function fetchLocationAnalysis(form) {
  if (CONFIG.USE_MOCK_DATA) {
    const subdistricts = MOCK_DATA[form.businessType] || MOCK_DATA['คาเฟ่'];
    const result = {
      businessType: form.businessType,
      subdistricts,
      isFlagged: state.isFlagged,
    };
    state.analysisResult = result;
    return result;
  }

  // FastAPI integration path (เปิดใช้งานเมื่อ USE_MOCK_DATA = false)
  const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.ENDPOINTS.analyze}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_type: form.businessType,
      budget: form.budget,
      audiences: form.audiences,
      notes: form.notes,
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.detail || `FastAPI error (${response.status})`);
  }

  const data = await response.json();
  state.analysisResult = data;
  return data;
}

export function getMapStaticData() {
  return {
    subdistrictMeta: SUBDISTRICT_META,
    transitStations: TRANSIT_STATIONS,
    competitorDots: COMPETITOR_DOTS,
  };
}

export function getPresets() {
  return PRESETS;
}
