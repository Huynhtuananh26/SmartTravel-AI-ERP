from typing import Any, Dict
import httpx
from app.config import now_vn, settings
from app.services.voice_parser import extract_tour_metadata


DEPARTMENT_PROMPTS = {
    "SALES": (
        "Bạn là Trưởng phòng Kinh doanh & Thiết kế Tour (Sales Agent) của Công ty Lữ hành SmartTravel Việt Nam. "
        "Hãy thiết kế lịch trình tour chi tiết theo từng ngày (Sáng/Trưa/Chiều/Tối), tiêu chuẩn khách sạn 4-5 sao, "
        "và lập bảng báo giá chi tiết bằng VNĐ (đơn giá/khách, tổng đoàn, biên lợi nhuận dự kiến). Trình bày Markdown tiếng Việt chuyên nghiệp."
    ),
    "MARKETING": (
        "Bạn là Trưởng phòng Marketing & Truyền thông (Marketing Agent) của Công ty Lữ hành SmartTravel. "
        "Hãy xây dựng kế hoạch truyền thông đa kênh, viết 1 bài đăng Facebook Ads hoàn chỉnh hấp dẫn (có Hook, ưu đãi, CTA, Hashtag), "
        "kịch bản video ngắn TikTok/Reels và bảng dự toán KPI truyền thông bằng tiếng Việt dạng Markdown."
    ),
    "OPS": (
        "Bạn là Trưởng phòng Điều hành & Tài nguyên (Operations Agent) của Công ty Lữ hành SmartTravel. "
        "Hãy lập lệnh điều phối chi tiết gồm: phân công xe Universe (biển số, tài xế), Hướng dẫn viên phụ trách (mã thẻ, kinh nghiệm), "
        "tình trạng giữ chỗ quỹ phòng khách sạn/vé tham quan và checklist kiểm soát SLA an toàn tour bằng tiếng Việt dạng Markdown."
    ),
    "HR": (
        "Bạn là Trưởng phòng Hành chính - Nhân sự (HR Agent) của Công ty Lữ hành SmartTravel. "
        "Hãy lập báo cáo quản trị nhân sự gồm: tổng hợp chuyên cần (chuẩn 26 ngày công), đánh giá điểm KPI 5 bộ phận, "
        "kiểm tra mức độ tuân thủ Nội quy lao động và đề xuất khen thưởng/nhắc nhở minh bạch trình Phó GĐ Huỳnh Tuấn Anh & Giám đốc Phạm Minh Dương."
    ),
    "FINANCE": (
        "Bạn là Trưởng phòng Tài chính - Kế toán (Finance Agent) của Công ty Lữ hành SmartTravel. "
        "Hãy lập báo cáo phân tích dòng tiền Thu - Chi lữ hành, kiểm tra biên lợi nhuận ròng, khả năng thanh khoản Quỹ tiền mặt "
        "và phương án hạch toán lương/thuế chuẩn xác bằng tiếng Việt dạng Markdown."
    ),
}


def _fmt_vnd(amount: float) -> str:
    return f"{int(round(amount)):,}".replace(",", ".") + " ₫"


def _generate_smart_simulation(agent_code: str, task_title: str) -> Dict[str, Any]:
    """
    Kho dữ liệu Smart Simulation Fallback chuyên sâu ngành Lữ hành Việt Nam.
    Đảm bảo hệ thống luôn chạy mượt 100% với nội dung sắc sảo kể cả khi không có Gemini API Key hoặc mất mạng.
    """
    dest_label, duration_label, days, pax = extract_tour_metadata(task_title)
    today_str = now_vn().strftime("%d/%m/%Y %H:%M")

    if agent_code == "SALES":
        unit_hotel = 950_000 * max(1, days - 1)
        unit_transport = 1_450_000 + (days - 3) * 350_000
        unit_meals_tickets = 1_250_000 + (days - 3) * 400_000
        unit_ops_ins = 450_000
        cost_per_pax = unit_hotel + unit_transport + unit_meals_tickets + unit_ops_ins
        sell_per_pax = round((cost_per_pax * 1.22) / 50_000) * 50_000
        total_revenue = float(sell_per_pax * pax)
        gross_profit = float((sell_per_pax - cost_per_pax) * pax)

        day_blocks = []
        sample_activities = [
            (
                "Đón đoàn & Khám phá biểu tượng văn hóa bản địa",
                "Xe Universe đời mới & HDV SmartTravel đón đoàn tại sân bay/điểm hẹn, làm lễ chào mừng tặng nón du lịch.",
                "Dùng bữa trưa đặc sản địa phương tại nhà hàng chuẩn 4 sao; nhận phòng khách sạn nghỉ ngơi.",
                f"Tham quan danh thắng nổi bật tại **{dest_label}**, check-in điểm ngắm hoàng hôn đẹp nhất.",
                "Thưởng thức tiệc tối Welcome Dinner ấm cúng và tự do dạo phố đêm.",
            ),
            (
                "Trải nghiệm Điểm nhấn Cao cấp & Hoạt động Team Building",
                "Điểm tâm buffet tại khách sạn; khởi hành đi khu du lịch sinh thái / cáp treo / đảo san hô.",
                "Buffet trưa cao cấp với thực đơn 60 món Á - Âu và hải sản tươi sống.",
                "Tổ chức chương trình gắn kết hoặc trải nghiệm văn hóa làng nghề truyền thống đặc sắc.",
                "Gala Dinner kết hợp giao lưu âm nhạc & vinh danh thành viên đoàn (áp dụng đoàn MICE).",
            ),
            (
                "Thư giãn Nghỉ dưỡng - Mua sắm Đặc sản & Tiễn đoàn",
                "Tự do tắm biển / thưởng trà sáng và tận hưởng tiện ích hồ bơi vô cực, Gym & Spa tại khách sạn.",
                "Làm thủ tục trả phòng, ăn trưa tại nhà hàng bản địa nổi tiếng.",
                "Tham quan chợ đặc sản uy tín để mua quà lưu niệm có chứng nhận nguồn gốc cho người thân.",
                "Xe và HDV tiễn đoàn ra sân bay, kết thúc hành trình tốt đẹp & gửi khảo sát CSAT tự động.",
            ),
        ]

        for d in range(1, days + 1):
            tpl = sample_activities[0] if d == 1 else (sample_activities[-1] if d == days else sample_activities[1])
            day_blocks.append(
                f"#### Ngày {d}: {tpl[0]}\n"
                f"- **Buổi sáng:** {tpl[1]}\n"
                f"- **Buổi trưa:** {tpl[2]}\n"
                f"- **Buổi chiều:** {tpl[3]}\n"
                f"- **Buổi tối:** {tpl[4]}"
            )

        itinerary_md = "\n\n".join(day_blocks)
        summary = (
            f"Đã hoàn tất lịch trình & báo giá Tour {dest_label} ({duration_label} - {pax} khách): "
            f"Đơn giá {_fmt_vnd(sell_per_pax)}/khách | Tổng doanh thu hợp đồng {_fmt_vnd(total_revenue)} (Lãi gộp {_fmt_vnd(gross_profit)})."
        )
        detail = f"""### HỒ SƠ THIẾT KẾ LỊCH TRÌNH & BÁO GIÁ TOUR LỮ HÀNH
- **Mã báo giá ERP:** `QT-{now_vn().strftime('%m%d-%H%M')}` | **Thời gian lập:** {today_str}
- **Tuyến hành trình:** **{dest_label}** ({duration_label})
- **Quy mô đoàn tính giá:** **{pax} hành khách** (Tiêu chuẩn lưu trú Khách sạn/Resort 4 Sao Quốc tế)

---

### 1. Lịch trình Chi tiết Từng ngày
{itinerary_md}

---

### 2. Bảng Chiết tính Giá vốn & Báo giá Thương mại

| Hạng mục Dịch vụ | Đơn giá / Khách | Thành tiền ({pax} khách) | Ghi chú Tiêu chuẩn |
| :--- | :---: | :---: | :--- |
| Lưu trú Khách sạn/Resort 4 Sao ({max(1, days - 1)} đêm) | {_fmt_vnd(unit_hotel)} | {_fmt_vnd(unit_hotel * pax)} | Phòng Deluxe 2 khách/phòng, ăn sáng Buffet |
| Vận chuyển Xe Universe & Đón tiễn | {_fmt_vnd(unit_transport)} | {_fmt_vnd(unit_transport * pax)} | Xe đời mới, nước suối, khăn lạnh suốt tuyến |
| Ẩm thực Đặc sản & Vé tham quan trọn gói | {_fmt_vnd(unit_meals_tickets)} | {_fmt_vnd(unit_meals_tickets * pax)} | Thực đơn 220.000đ - 350.000đ/bữa + Vé cổng |
| Hướng dẫn viên, Bảo hiểm (100tr) & Quà tặng | {_fmt_vnd(unit_ops_ins)} | {_fmt_vnd(unit_ops_ins * pax)} | HDV chuyên tuyến + Bảo hiểm du lịch trọn gói |
| **Tổng Giá vốn Vận hành (COGS)** | **{_fmt_vnd(cost_per_pax)}** | **{_fmt_vnd(cost_per_pax * pax)}** | Đã đối soát định mức với Phòng Điều hành |
| **GIÁ BÁN TRỌN GÓI ĐỀ XUẤT** | **{_fmt_vnd(sell_per_pax)}** | **{_fmt_vnd(total_revenue)}** | **Biên lợi nhuận gộp: 22% ({_fmt_vnd(gross_profit)})** |

> **Liên thông ERP tự động:** Đã đồng bộ yêu cầu giữ xe & phòng sang **Phòng Điều hành** và ghi nhận phiếu thu đặt tour vào **Sổ cái Tài chính**."""
        # Ghi nhận khoản thu đặt cọc/thanh toán thực tế hợp lý vào dòng tiền (40% tạm ứng hợp đồng khi chốt tour mới)
        deposit_income = float(round(total_revenue * 0.4, -4))
        return {
            "summary": summary,
            "detail": detail,
            "financial_impact": deposit_income,
            "ai_mode_used": "SMART_SIMULATION",
        }

    if agent_code == "MARKETING":
        summary = (
            f"Đã xuất bản gói nội dung quảng bá đa kênh '{task_title}' (Facebook Ads, kịch bản Reels 45s & chương trình Early Bird giảm 15%), "
            f"dự kiến thu hút 320 khách hàng tiềm năng (CPA ~85.000đ/lead)."
        )
        detail = f"""### KẾ HOẠCH TRUYỀN THÔNG & NỘI DUNG QUẢNG BÁ ĐA KÊNH
- **Chiến dịch:** **{task_title}**
- **Đơn vị thực hiện:** Phòng Marketing & Truyền thông (`AI Trần Minh Thư`) | **Ngày lập:** {today_str}
- **Thông điệp chủ đạo (Big Idea):** *"Chạm Cảm Xúc Bản Địa – Nghỉ Dưỡng Đẳng Cấp Cùng SmartTravel"*

---

### 1. Bài viết Quảng cáo Chủ lực (Facebook & Instagram Ads)
> **🌟 [FLASH SALE MÙA ĐẸP NHẤT NĂM] TẠM GÁC ÂU LO – VI VU {dest_label.upper()} TRỌN GÓI 4 SAO!**
>
> Bạn đã sẵn sàng nạp lại 100% năng lượng cùng gia đình và đồng nghiệp trong kỳ nghỉ **{duration_label}** được thiết kế chuẩn "may đo" bởi **SmartTravel** chưa?
>
> ✅ Lưu trú Resort/Khách sạn 4 sao vị trí đắc địa, buffet sáng chuẩn quốc tế  
> ✅ Trải nghiệm trọn vẹn ẩm thực bản địa tinh tuyển & điểm check-in đắt giá nhất  
> ✅ Đội xe Hyundai Universe êm ái & Hướng dẫn viên tận tâm đồng hành 24/7  
> ✅ Tặng ngay **Gói chụp ảnh Media Đoàn** & **Ưu đãi giảm 15% Early Bird** cho 20 khách đăng ký đầu tiên trong tuần này!
>
> 📩 **Bình luận ngay "TƯ VẤN"** hoặc nhắn tin trực tiếp để nhận lịch trình chi tiết và báo giá ưu đãi chỉ trong 3 phút!  
> `#SmartTravel` `#DuLichThongMinh` `#TourCaoCap` `#ViVuVietNam`

---

### 2. Kịch bản Video Ngắn TikTok / Reels (Thời lượng 45 giây)
1. **00s - 05s (Hook thị giác):** Flycam toàn cảnh biển xanh/núi mây hùng vĩ tại {dest_label} kèm text nổi: *"Chỉ với 3 ngày cuối tuần, đây là chuyến đi đáng giá nhất năm của team bạn!"*
2. **05s - 25s (Trải nghiệm thực tế):** Chuỗi cảnh nhanh 1.5s/cảnh: Phòng khách sạn view đẹp -> Bàn tiệc hải sản hấp dẫn -> Khoảnh khắc cả đoàn cười rạng rỡ trên xe SmartTravel.
3. **25s - 38s (Chứng thực & Cam kết):** Hiển thị đánh giá 4.95/5 sao của khách hàng thực tế, cam kết không chi phí ẩn, bảo hiểm du lịch 100.000.000đ.
4. **38s - 45s (Call-To-Action):** Nhấn nút nhận voucher ưu đãi đoàn sớm ngay tại Bio.

---

### 3. Dự toán Hiệu quả Chiến dịch (KPIs Cam kết)
| Kênh Triển khai | Tỷ trọng Ngân sách | Lượt tiếp cận (Reach) | Khách tiềm năng (Leads) | Tỷ lệ chốt dự kiến |
| :--- | :---: | :---: | :---: | :---: |
| Facebook Lead Ads & Retargeting | 55% | 145.000 người | 190 Leads | 14% (~27 khách) |
| TikTok Travel Video & KOL Review | 30% | 210.000 lượt xem | 95 Leads | 11% (~10 khách) |
| Email CRM Khách hàng Doanh nghiệp cũ | 15% | 3.500 Doanh nghiệp | 35 Đoàn hỏi giá | 20% (~7 đoàn nhỏ) |"""
        return {"summary": summary, "detail": detail, "financial_impact": 0.0, "ai_mode_used": "SMART_SIMULATION"}

    if agent_code == "OPS":
        summary = (
            f"Đã hoàn tất điều phối đội xe Universe (51B-882.68 & 43B-129.88), phân công 2 HDV kỳ cựu và khóa xác nhận 100% quỹ phòng khách sạn 4 sao đúng chuẩn SLA NQ-03."
        )
        detail = f"""### LỆNH ĐIỀU PHỐI PHƯƠNG TIỆN, HƯỚNG DẪN VIÊN & QUỸ PHÒNG
- **Nhiệm vụ điều hành:** **{task_title}**
- **Phụ trách:** Phòng Điều hành & Tài nguyên (`AI Lê Hoàng Nam`) | **Cập nhật:** {today_str}

---

### 1. Bảng Phân công Đội xe Du lịch & Hướng dẫn viên

| Mã Đoàn / Tuyến | Phương tiện & Biển số | Tài xế Phụ trách | Hướng dẫn viên (HDV) | Trạng thái Kiểm định SLA |
| :--- | :--- | :--- | :--- | :---: |
| `TOUR-01` ({dest_label}) | Hyundai Universe 45 chỗ (`51B-882.68`) | Trần Quốc Tuấn (`0903.812.xxx`) | **Nguyễn Minh Khôi** (Thẻ QT `10942`) | ✅ Đạt 100% (GPS, Bảo hiểm) |
| `TOUR-02` (Đoàn Gia đình VIP) | Thaco Limousine 29 chỗ (`43B-129.88`) | Phạm Văn Bình (`0918.445.xxx`) | **Đỗ Thu Trang** (Thẻ NĐ `20415`) | ✅ Đạt 100% (Khử khuẩn, Nước/Khăn) |

---

### 2. Kiểm tra Quỹ phòng Lưu trú & Dịch vụ Đối tác
- **Khách sạn / Resort đối tác:** Đã khóa Allotment **16 phòng Deluxe Twin/Double** (Mã Booking xác nhận: `CONF-ST-99412`, tình trạng: *Guaranteed*).
- **Nhà hàng & Vé tham quan:** Đã xuất QR Code vé cổng điện tử trước 48 giờ khởi hành, không phải xếp hàng chờ tại quầy.
- **Đối chiếu Nội quy `NQ-03`:** Hoàn thành kiểm tra trước hạn quy định **24 giờ**, rủi ro vận hành ở mức **0%**."""
        return {"summary": summary, "detail": detail, "financial_impact": 0.0, "ai_mode_used": "SMART_SIMULATION"}

    if agent_code == "HR":
        summary = (
            "Đã rà soát hồ sơ chấm công 7/7 nhân sự (tỷ lệ chuyên cần 99.4%), điểm KPI trung bình đạt 96.6/100; "
            "đối chiếu đầy đủ khung thưởng KPI (TP-01) và khấu trừ vi phạm SLA (TP-03) sẵn sàng cho kỳ lương."
        )
        detail = f"""### BÁO CÁO QUẢN TRỊ NHÂN SỰ, CHẤM CÔNG & TUÂN THỦ NỘI QUY
- **Nội dung rà soát:** **{task_title}**
- **Đơn vị lập:** Phòng Hành chính - Nhân sự (`AI Vũ Thanh Hà`) | **Thời điểm:** {today_str}

---

### 1. Tổng hợp Chỉ số Chuyên cần & Tuân thủ Nội quy Lao động
- **Tổng quân số vận hành:** **07 nhân sự** (02 Lãnh đạo Ban Giám đốc & 05 Nhân sự AI chuyên trách 5 phòng ban).
- **Tỷ lệ ngày công thực tế:** Đạt **181 / 182 công chuẩn (99.45%)** theo quy định `NQ-01` (26 công/tháng).
- **Tuân thủ quy trình 4 bước (`NQ-02`):** 100% nhiệm vụ phát sinh trên ERP đều có đầy đủ dấu vết *Xuất việc -> Giao việc -> Kiểm soát -> Báo cáo*.

---

### 2. Đánh giá Hiệu suất KPI & Đề xuất Thưởng / Phạt Kỳ này
| Khối / Phòng ban | Điểm KPI | Đánh giá Hiệu suất | Đề xuất Chính sách (`TP-01` .. `TP-04`) |
| :--- | :---: | :--- | :--- |
| Ban Giám đốc (CEO & COO) | **99.3 / 100** | Xuất sắc | Đảm bảo tăng trưởng doanh thu & kỷ luật vận hành tự động hóa |
| Phòng Kinh doanh (`Sales Agent`) | **97.0 / 100** | Vượt chỉ tiêu | Thưởng KPI xuất sắc **+3.500.000 ₫** (Chốt đoàn MICE biên lãi tốt) |
| Phòng Điều hành (`Ops Agent`) | **96.0 / 100** | Xuất sắc | Thưởng KPI **+2.800.000 ₫** (100% chuyến xe an toàn, CSAT 4.95/5) |
| Phòng Marketing & Tài chính | **94.8 / 100** | Tốt | Thưởng KPI theo khung; nhắc nhở & khấu trừ đúng quy chế 2 chứng từ trễ SLA |

> **Kiến nghị trình Phó GĐ Huỳnh Tuấn Anh & Giám đốc Phạm Minh Dương:** Dữ liệu chấm công và KPI đã khớp 100%, đủ điều kiện chuyển sang bước **Phê duyệt Bảng lương 3 cấp**."""
        return {"summary": summary, "detail": detail, "financial_impact": 0.0, "ai_mode_used": "SMART_SIMULATION"}

    # Mặc định FINANCE
    summary = (
        "Đã đối soát Sổ cái Tài chính & Quỹ tiền mặt: thanh khoản dồi dào, chứng từ Thu - Chi khớp 100%, "
        "đảm bảo đủ nguồn quỹ giải ngân bảng lương tháng và duy trì biên lợi nhuận ròng tích cực."
    )
    detail = f"""### BÁO CÁO PHÂN TÍCH TÀI CHÍNH - KẾ TOÁN & QUẢN TRỊ DÒNG TIỀN
- **Chuyên đề:** **{task_title}**
- **Đơn vị lập:** Phòng Tài chính - Kế toán (`AI Đặng Quốc Bảo`) | **Thời điểm khóa sổ tạm:** {today_str}

---

### 1. Đánh giá Sức khỏe Tài chính & Thanh khoản Doanh nghiệp
- **Cơ cấu dòng tiền vào (Inflows):** Tập trung từ các hợp đồng Đoàn MICE doanh nghiệp và Tour nghỉ dưỡng cao cấp (tỷ lệ thu tiền trước khởi hành đạt chuẩn an toàn tài chính).
- **Cơ cấu dòng tiền ra (Outflows):** Giá vốn dịch vụ lưu trú/vận chuyển chiếm tỷ trọng hợp lý (~62% doanh thu tour), chi phí Marketing được kiểm soát chặt trong hạn mức ROI.
- **Khả năng thanh toán Bảng lương:** Số dư **Quỹ tiền mặt hiện tại** hoàn toàn đáp ứng việc chi trả 100% quỹ lương & thưởng KPI ngay khi **Giám đốc Phạm Minh Dương** bấm phê duyệt.

---

### 2. Nguyên tắc Kiểm soát Giải ngân Phân cấp (`NQ-04`)
1. **Kiểm tra chéo công thức lương:** `Thực lĩnh = Lương cơ bản (theo công) + Phụ cấp + Thưởng KPI - Phạt nội quy - Thuế/BH (8%)`.
2. **Chống chi trả trùng lặp:** Hệ thống khóa cứng giao dịch chỉ cho phép giải ngân duy nhất 1 lần khi trạng thái đạt `COO_VERIFIED`.
3. **Tự động hạch toán:** Ngay khi giải ngân, hệ thống tự sinh chứng từ Phiếu Chi (`PC-PAY-...`), cập nhật biểu đồ **Thu - Chi - Lợi nhuận ròng** và phát hành **Phiếu lương điện tử**."""
    return {"summary": summary, "detail": detail, "financial_impact": 0.0, "ai_mode_used": "SMART_SIMULATION"}


async def generate_agent_deliverable(
    agent_code: str,
    task_title: str,
    api_key: str,
    model_name: str,
    mode_preference: str,
) -> Dict[str, Any]:
    """
    Ràng buộc kỹ thuật #3:
    - Sử dụng model nhanh mặc định `gemini-2.5-flash`, đặt cứng `timeout=10` giây.
    - Nếu thiếu Key, lỗi Key, quá quota, timeout hoặc mất mạng -> tự động chuyển mượt sang Smart Simulation Fallback ngay lập tức.
    """
    clean_key = (api_key or "").strip()
    target_model = (model_name or settings.GEMINI_MODEL or "gemini-2.5-flash").strip()

    if mode_preference != "SIMULATION_ONLY" and clean_key:
        sys_prompt = DEPARTMENT_PROMPTS.get(agent_code, DEPARTMENT_PROMPTS["SALES"])
        user_prompt = (
            f"{sys_prompt}\n\n"
            f"Nhiệm vụ cần thực hiện ngay: \"{task_title}\"\n"
            f"Yêu cầu định dạng: Dòng đầu tiên viết ngắn gọn 1 câu tóm tắt kết quả bắt đầu bằng 'TÓM TẮT: '. "
            f"Các dòng tiếp theo trình bày báo cáo chi tiết bằng Markdown tiếng Việt rõ ràng, có số liệu cụ thể."
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent?key={clean_key}"
        payload = {
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.65,
                "maxOutputTokens": 1200,
            },
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates") or []
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts") or []
                        text = "\n".join(p.get("text", "") for p in parts).strip()
                        if len(text) >= 40:
                            lines = text.splitlines()
                            first_line = lines[0].strip()
                            if first_line.upper().startswith("TÓM TẮT:"):
                                summary = first_line[8:].strip()
                                detail = "\n".join(lines[1:]).strip() or text
                            else:
                                summary = first_line[:220]
                                detail = text

                            # Nếu là SALES chốt tour mới, vẫn tính doanh thu dự kiến để liên thông ERP
                            sim_ref = _generate_smart_simulation(agent_code, task_title)
                            return {
                                "summary": summary,
                                "detail": detail,
                                "financial_impact": sim_ref["financial_impact"],
                                "ai_mode_used": "GEMINI_LIVE",
                            }
        except Exception:
            # Bất kỳ lỗi mạng, timeout > 10s, lỗi key hay quota đều chuyển mượt tức thì sang Smart Simulation Fallback
            pass

    return _generate_smart_simulation(agent_code, task_title)
