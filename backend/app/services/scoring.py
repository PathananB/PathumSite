# 1) คำนวณคะแนนคู่แข่งแบบต่อเนื่อง: max(0, 100 - (จำนวนร้าน * 1.5))
def score_competition(competitors_num: int) -> float:
    return max(0, 100 - (competitors_num * 1.5))


# 2) คำนวณคะแนนการเดินทางแบบแบ่งช่วง
# <=200: 95 | <=350: 85 | <=500: 70 | <=800: 55 | >800: 40
def score_transit(distance_m: int) -> int:
    if distance_m <= 200:
        return 95
    elif distance_m <= 350:
        return 85
    elif distance_m <= 500:
        return 70
    elif distance_m <= 800:
        return 55
    else:
        return 40 


def score_audience(selected_audiences: list[str], aud_scores: dict[str, int]) -> float:
    if len(selected_audiences) == 0:
        return 50.0

    total = 0
    for aud in selected_audiences:
        score = aud_scores.get(aud, 50)
        total = total + score

    return total/ len(selected_audiences)


def calc_news_penalty(category, news_date, status, today):
    # 1) ถ้างานเสร็จแล้ว ไม่หักแต้ม
    if status == "completed":
        return 0

    # 2) เช็กหมวดข่าวว่าหักฐานกี่แต้ม
    if category == "ก่อสร้าง":
        base = 10
    elif category == "น้ำท่วม":
        base = 15
    else:
        return 0

    # 3) เช็กอายุข่าว แล้วคูณตัวลดทอน (Time Decay)
    age_days = (today - news_date).days
    if age_days <= 60:
        return base * 1.0
    elif age_days <= 180:
        return base * 0.5
    else:
        return 0


def score_safety(news_list, today):
    base_safety = 90
    total_penalty = 0

    for news in news_list:
        p = calc_news_penalty(
            news["category"],
            news["date"],
            news["status"],
            today,
        )
        total_penalty = total_penalty + p

    # กันหักหนักเกินไป: หักรวมไม่เกิน 25 แต้ม
    total_penalty = min(total_penalty, 25)
    return base_safety - total_penalty



def calc_total_score(comp_score, transit_score, aud_score, safety_score):
    total = (
        comp_score * 0.35
        + transit_score * 0.30
        + aud_score * 0.25
        + safety_score * 0.10
    )
    return round(total)



def check_budget_upgrade(user_budget, needed_budget, score_a, transit_a, score_b, transit_b):
    # หาส่วนต่างงบที่ต้องเพิ่ม
    extra = needed_budget - user_budget

    # 1) ถ้างบพออยู่แล้ว ไม่ต้องขึ้นป้าย
    if extra <= 0:
        return None

    # 2) เพดานงบที่ขยับเพิ่มไหว (ไม่เกิน 20% ของงบเดิม)
    max_stretch = user_budget * 0.20

    # 3) จุด B แก้จุดอ่อนจุด A ได้ชัดไหม?
    much_closer = (transit_a > 500) and (transit_b <= 350)
    much_better_score = (score_b - score_a) >= 5

    # 4) ตัดสินใจว่าจะขึ้นป้ายแบบไหน
    if (extra <= max_stretch) and (much_closer or much_better_score):
        return {"text": f"แนะนำเพิ่มงบ ~{extra:,} ฿ เพื่อทำเลที่คุ้มกว่า", "level": "medium"}
    elif extra > max_stretch:
        return {"text": f"ระวัง: เกินงบราว {extra:,} ฿", "level": "high"}
    else:
        return None