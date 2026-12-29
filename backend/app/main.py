from datetime import date
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# สำคัญ: เช็กชื่อโฟลเดอร์ในแถบซ้ายให้ตรงกัน (ถ้ายังชื่อ service ไม่มี s ให้ลบตัว s ข้างล่างออก)
from backend.app.services.scoring import (
    score_competition,
    score_transit,
    score_audience,
    score_safety,
    calc_total_score,
    check_budget_upgrade,
)

app = FastAPI(title="PathumSite AI API")

# เปิด CORS เพื่อให้หน้าเว็บ frontend เรียก API ข้ามพอร์ตได้
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# พื้นที่ที่ระบบรองรับ (4 แขวงในเขตปทุมวัน)
ALLOWED_AREAS = {"เขตปทุมวัน", "ปทุมวัน", "รองเมือง", "วังใหม่", "ลุมพินี"}


# รูปแบบข้อมูลที่หน้าเว็บส่งเข้ามา
class AnalyzeRequest(BaseModel):
    business_type: str = "คาเฟ่"
    budget: int = 500000
    audiences: list[str] = ["นักศึกษา"]
    target_area: str = "เขตปทุมวัน"


# ข้อมูลจำลองชั่วคราว (Phase 1) สำหรับทดสอบระบบก่อนเชื่อม DB / ETL จริง
# ตัวเลขงบตั้งต้นและคะแนนบางกลุ่มเป็นค่าประมาณที่ใช้ทดสอบเท่านั้น
MOCK_DISTRICTS = [
    {
        "id": "wang-mai",
        "name": "วังใหม่",
        "competitors_num": 14,
        "distance_m": 280,
        "estimated_budget": 500000,
        "aud_scores": {"นักศึกษา": 92, "พนักงานออฟฟิศ": 65, "นักท่องเที่ยว": 75},
        "news": [{"category": "ก่อสร้าง", "date": date(2026, 12, 4), "status": "ongoing"}],
    },
    {
        "id": "pathum-wan",
        "name": "ปทุมวัน",
        "competitors_num": 28,
        "distance_m": 150,
        "estimated_budget": 580000,
        "aud_scores": {"นักศึกษา": 90, "พนักงานออฟฟิศ": 82, "นักท่องเที่ยว": 95},
        "news": [{"category": "ค่าเช่า", "date": date(2026, 12, 10), "status": "ongoing"}],
    },
    {
        "id": "lumphini",
        "name": "ลุมพินี",
        "competitors_num": 19,
        "distance_m": 320,
        "estimated_budget": 560000,
        "aud_scores": {"นักศึกษา": 64, "พนักงานออฟฟิศ": 94, "นักท่องเที่ยว": 88},
        "news": [{"category": "ก่อสร้าง", "date": date(2026, 11, 14), "status": "ongoing"}],
    },
    {
        "id": "rong-mueang",
        "name": "รองเมือง",
        "competitors_num": 6,
        "distance_m": 680,
        "estimated_budget": 420000,
        "aud_scores": {"นักศึกษา": 55, "พนักงานออฟฟิศ": 60, "นักท่องเที่ยว": 65},
        "news": [{"category": "น้ำท่วม", "date": date(2026, 11, 29), "status": "ongoing"}],
    },
]


# Python Node 1: Input & Guardrail (เช็กความครบถ้วน + ดักพื้นที่นอกเขต)
def validate_input(req: AnalyzeRequest):
    if req.target_area.strip() not in ALLOWED_AREAS:
        raise HTTPException(
            status_code=400,
            detail="ระบบรองรับเฉพาะพื้นที่เขตปทุมวัน (แขวงรองเมือง, วังใหม่, ปทุมวัน และลุมพินี)",
        )
    if req.budget <= 0:
        raise HTTPException(
            status_code=400,
            detail="กรุณาระบุงบประมาณมากกว่า 0 บาท",
        )
    if not req.business_type.strip():
        raise HTTPException(
            status_code=400,
            detail="กรุณาระบุประเภทธุรกิจ",
        )


@app.get("/")
def health_check():
    return {"status": "ok", "service": "PathumSite AI API"}


@app.post("/api/analyze")
def analyze(req: AnalyzeRequest):
    # รัน Python Node 1: ตรวจสอบข้อมูลเข้า
    validate_input(req)

    today = date.today()
    results = []

    # รัน Python Node 2: คำนวณคะแนนทั้ง 4 ปัจจัยด้วย scoring.py
    for d in MOCK_DISTRICTS:
        comp = score_competition(d["competitors_num"])
        transit = score_transit(d["distance_m"])
        aud = score_audience(req.audiences, d["aud_scores"])
        safety = score_safety(d["news"], today)
        total = calc_total_score(comp, transit, aud, safety)

        results.append({
            "id": d["id"],
            "name": d["name"],
            "total_score": total,
            "estimated_budget": d["estimated_budget"],
            "distance_m": d["distance_m"],
            "factors": {
                "competition": round(comp, 1),
                "transit": transit,
                "audience": round(aud, 1),
                "safety": round(safety, 1),
            },
            "risk_badge": None,
        })

    # หาทำเลคะแนนสูงสุดที่อยู่ในงบ (จุด A) ไว้เทียบกับแขวงที่เกินงบ
    in_budget = [r for r in results if r["estimated_budget"] <= req.budget]
    best_a = max(in_budget, key=lambda r: r["total_score"]) if in_budget else None

    # ใส่ป้ายแนะนำเพิ่มงบ หรือป้ายเตือนเกินงบ
    for r in results:
        if r["estimated_budget"] > req.budget:
            if best_a:
                r["risk_badge"] = check_budget_upgrade(
                    req.budget,
                    r["estimated_budget"],
                    best_a["total_score"],
                    best_a["distance_m"],
                    r["total_score"],
                    r["distance_m"],
                )
            else:
                extra = r["estimated_budget"] - req.budget
                r["risk_badge"] = {
                    "text": f"ระวัง: เกินงบราว {extra:,} ฿",
                    "level": "high",
                }

    # เรียงจากคะแนนรวมสูงสุดไปต่ำสุด
    results.sort(key=lambda r: r["total_score"], reverse=True)

    return {
        "business_type": req.business_type,
        "budget": req.budget,
        "audiences": req.audiences,
        "target_area": req.target_area,
        "results": results,
    }