import re
from typing import Dict, Tuple


def parse_vietnamese_command(transcript: str) -> Dict[str, str]:
    """
    Phân tích câu lệnh giọng nói hoặc văn bản tiếng Việt sang Intent nghiệp vụ của SmartTravel AI-ERP.
    """
    raw = transcript.strip()
    lower = raw.lower()

    # 1. Lệnh giao việc đồng loạt 5 phòng ban
    if any(
        kw in lower
        for kw in [
            "tất cả làm việc",
            "tat ca lam viec",
            "toàn công ty",
            "đồng loạt",
            "5 phòng ban",
            "năm phòng ban",
            "triển khai chiến dịch toàn diện",
        ]
    ):
        return {
            "intent": "ASSIGN_ALL",
            "agent_code": "ALL",
            "title": raw if len(raw) > 18 else "Chiến dịch Cao điểm Du lịch Nghỉ dưỡng & MICE Toàn quốc",
            "explanation": "Kích hoạt đồng loạt cả 5 Nhân viên AI thuộc 5 phòng ban phối hợp tác nghiệp.",
        }

    # 2. Lệnh chốt / tính bảng lương tháng
    if any(
        kw in lower
        for kw in [
            "chốt lương",
            "chot luong",
            "tính lương",
            "bảng lương",
            "lập bảng lương",
            "trả lương",
            "duyệt lương",
        ]
    ):
        return {
            "intent": "GENERATE_PAYROLL",
            "agent_code": "FINANCE",
            "title": "Tổng hợp chấm công, đánh giá KPI và lập Bảng lương tháng trình COO & CEO",
            "explanation": "Kích hoạt luồng HR & Kế toán tổng hợp chấm công, tính bảng lương tháng trình duyệt 3 cấp.",
        }

    # 3. Lệnh gửi báo cáo về Discord
    if any(kw in lower for kw in ["discord", "gửi báo cáo", "gui bao cao", "đẩy báo cáo", "báo cáo tổng hợp"]):
        return {
            "intent": "SEND_DISCORD_REPORT",
            "agent_code": "COO",
            "title": "Gửi báo cáo tổng hợp vận hành & tài chính về kênh Discord điều hành",
            "explanation": "Tổng hợp tiến độ 5 phòng ban AI và chỉ số Tài chính gửi về Discord Webhook.",
        }

    # 4. Phân loại theo từng phòng ban chuyên trách
    if any(
        kw in lower
        for kw in ["quảng bá", "marketing", "khuyến mãi", "truyền thông", "chiến dịch", "content", "quảng cáo", "facebook", "tiktok"]
    ):
        return {
            "intent": "ASSIGN_SINGLE",
            "agent_code": "MARKETING",
            "title": raw,
            "explanation": "Giao Phòng Marketing & Truyền thông lên kế hoạch nội dung và chiến dịch quảng bá.",
        }

    if any(
        kw in lower
        for kw in ["điều phối", "điều xe", "xe du lịch", "hướng dẫn viên", "hdv", "quỹ phòng", "khách sạn", "resort", "tài nguyên", "dịch vụ"]
    ):
        return {
            "intent": "ASSIGN_SINGLE",
            "agent_code": "OPS",
            "title": raw,
            "explanation": "Giao Phòng Điều hành & Tài nguyên phân bổ đội xe, HDV và kiểm tra quỹ phòng.",
        }

    if any(kw in lower for kw in ["chấm công", "nhân sự", "nội quy", "kpi", "thưởng phạt", "hồ sơ nhân viên", "văn hóa"]):
        return {
            "intent": "ASSIGN_SINGLE",
            "agent_code": "HR",
            "title": raw,
            "explanation": "Giao Phòng Hành chính - Nhân sự rà soát chấm công, KPI và tuân thủ Nội quy lao động.",
        }

    if any(kw in lower for kw in ["thu chi", "tài chính", "kế toán", "lợi nhuận", "sổ quỹ", "ngân sách", "thuế", "đối soát"]):
        return {
            "intent": "ASSIGN_SINGLE",
            "agent_code": "FINANCE",
            "title": raw,
            "explanation": "Giao Phòng Tài chính - Kế toán đối soát dòng tiền Thu - Chi và phân tích Lợi nhuận ròng.",
        }

    # Mặc định các yêu cầu thiết kế tour, lịch trình, báo giá hoặc địa danh du lịch -> Phòng Kinh doanh (SALES)
    title = raw
    if not any(w in lower for w in ["tour", "lịch trình", "báo giá", "đoàn"]):
        title = f"Thiết kế lịch trình & báo giá chi tiết: {raw}"

    return {
        "intent": "ASSIGN_SINGLE",
        "agent_code": "SALES",
        "title": title,
        "explanation": "Giao Phòng Kinh doanh & Thiết kế Tour xây dựng lịch trình, tính giá vốn và báo giá khách hàng.",
    }


def extract_tour_metadata(title: str) -> Tuple[str, str, int, int]:
    """Trích xuất địa danh, thời lượng tour, số ngày và quy mô đoàn từ câu lệnh tiếng Việt."""
    lower = title.lower()

    destinations = [
        ("phú quốc", "Phú Quốc - Đảo Ngọc Nam Đảo & Grand World"),
        ("sapa", "Sapa - Đỉnh Thiêng Fansipan & Bản Cát Cát"),
        ("sa pa", "Sapa - Đỉnh Thiêng Fansipan & Bản Cát Cát"),
        ("hạ long", "Vịnh Hạ Long - Du thuyền 5 Sao Quốc tế"),
        ("nha trang", "Nha Trang - Vịnh San Hô & VinWonders"),
        ("đà lạt", "Đà Lạt Ngàn Hoa - Săn Mây Cầu Đất"),
        ("hà giang", "Hà Giang - Cao Nguyên Đá Đồng Văn & Sông Nho Quế"),
        ("quy nhơn", "Quy Nhơn - Kỳ Co Eo Gió & Phú Yên Hoa Vàng"),
        ("đà nẵng", "Đà Nẵng - Phố Cổ Hội An - Bà Nà Hills"),
    ]
    dest_label = "Đà Nẵng - Phố Cổ Hội An - Bà Nà Hills"
    for kw, label in destinations:
        if kw in lower:
            dest_label = label
            break

    # Thời lượng
    days = 3
    nights = 2
    m_dn = re.search(r"(\d+)\s*ngày\s*(\d+)\s*đêm", lower)
    if not m_dn:
        m_dn = re.search(r"(\d+)\s*n\s*(\d+)\s*[đd]", lower)
    if m_dn:
        days = max(2, min(7, int(m_dn.group(1))))
        nights = max(1, days - 1)
    elif "4 ngày" in lower or "4n" in lower:
        days, nights = 4, 3
    elif "5 ngày" in lower or "5n" in lower:
        days, nights = 5, 4

    # Số khách
    pax = 25
    m_pax = re.search(r"(\d+)\s*(khách|người|pax)", lower)
    if m_pax:
        pax = max(4, min(200, int(m_pax.group(1))))

    duration_label = f"{days} Ngày {nights} Đêm"
    return dest_label, duration_label, days, pax
