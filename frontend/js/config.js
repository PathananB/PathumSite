/**
 * Application configuration & backend integration flags.
 * เปลี่ยน USE_MOCK_DATA เป็น false และตั้งค่า API_BASE_URL เมื่อพร้อมเชื่อมต่อ FastAPI Backend
 */
export const CONFIG = {
  API_BASE_URL: 'http://localhost:8000/api/v1',
  USE_MOCK_DATA: true,
  ENDPOINTS: {
    analyze: '/analyze',
    subdistricts: '/subdistricts',
  },
  BUDGET: {
    minValid: 50000,
    sliderMin: 100000,
    sliderMax: 5000000,
  },
  COMPARE_MIN_SELECTION: 2,
};
