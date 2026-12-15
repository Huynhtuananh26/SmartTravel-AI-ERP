from datetime import timedelta
from sqlalchemy.orm import Session
from app.config import now_vn, settings
from app.models import (
    AttendanceKPI,
    CompanyPolicy,
    DepartmentAgent,
    FinancialTransaction,
    PayrollItem,
    PayrollPeriod,
    SystemConfig,
    Task,
    TaskLog,
)


def _get_or_set_config(db: Session, key: str, default_val: str) -> None:
    cfg = db.query(SystemConfig).filter(SystemConfig.key == key).first()
    if not cfg:
        db.add(SystemConfig(key=key, value=default_val, updated_at=now_vn()))


def seed_initial_data(db: Session, force_reset: bool = False) -> dict:
    """
    Khởi tạo dữ liệu mẫu doanh nghiệp lữ hành SmartTravel AI-ERP.
    Nếu force_reset=True: xóa dữ liệu nghiệp vụ để phục vụ demo mới nhưng GIỮ NGUYÊN API Key & Discord Webhook.
    """
    existing_agents = db.query(DepartmentAgent).count()
    if existing_agents > 0 and not force_reset:
        # Đồng bộ tự động biến môi trường DISCORD_WEBHOOK_URL / GEMINI_API_KEY từ .env vào SQLite nếu có
        updated_env = False
        if settings.DISCORD_WEBHOOK_URL:
            wh_row = db.query(SystemConfig).filter(SystemConfig.key == "discord_webhook_url").first()
            if not wh_row:
                db.add(SystemConfig(key="discord_webhook_url", value=settings.DISCORD_WEBHOOK_URL, updated_at=now_vn()))
                updated_env = True
            elif not (wh_row.value or "").strip():
                wh_row.value = settings.DISCORD_WEBHOOK_URL
                wh_row.updated_at = now_vn()
                updated_env = True

            auto_row = db.query(SystemConfig).filter(SystemConfig.key == "auto_discord_notify").first()
            if not auto_row:
                db.add(SystemConfig(key="auto_discord_notify", value="true", updated_at=now_vn()))
                updated_env = True

        if settings.GEMINI_API_KEY:
            gk_row = db.query(SystemConfig).filter(SystemConfig.key == "gemini_api_key").first()
            if not gk_row:
                db.add(SystemConfig(key="gemini_api_key", value=settings.GEMINI_API_KEY, updated_at=now_vn()))
                updated_env = True
            elif not (gk_row.value or "").strip():
                gk_row.value = settings.GEMINI_API_KEY
                gk_row.updated_at = now_vn()
                updated_env = True

        if updated_env:
            db.commit()
        return {"seeded": False, "message": "Dữ liệu đã tồn tại trong SQLite Volume (đã đồng bộ cấu hình .env)."}

    # Bảo toàn cấu hình tích hợp nếu người dùng đã nhập trước khi Reset Demo
    saved_configs = {}
    if force_reset:
        for cfg in db.query(SystemConfig).all():
            if cfg.key in ("gemini_api_key", "gemini_model", "discord_webhook_url", "ai_mode_preference", "auto_discord_notify"):
                saved_configs[cfg.key] = cfg.value

        db.query(TaskLog).delete()
        db.query(Task).delete()
        db.query(PayrollItem).delete()
        db.query(PayrollPeriod).delete()
        db.query(AttendanceKPI).delete()
        db.query(FinancialTransaction).delete()
        db.query(CompanyPolicy).delete()
        db.query(DepartmentAgent).delete()
        db.query(SystemConfig).delete()
        db.flush()

    base_time = now_vn()
    month_key = base_time.strftime("%Y-%m")

    # 1. Cơ cấu tổ chức: Ban Giám đốc & 5 Nhân viên AI thuộc 5 Phòng ban cốt lõi
    staff_seed = [
        {
            "code": "CEO",
            "full_name": "Phạm Minh Dương",
            "department_name": "Ban Giám đốc Điều hành",
            "title_label": "Giám đốc (CEO)",
            "role_type": "EXECUTIVE",
            "avatar_color": "#DC2626",
            "status": "READY",
            "progress": 100,
            "current_task_title": "Quản trị chiến lược, phê duyệt ngân sách & bảng lương",
            "base_salary": 35_000_000.0,
            "allowance": 8_000_000.0,
            "sort_order": 1,
        },
        {
            "code": "COO",
            "full_name": "Huỳnh Tuấn Anh",
            "department_name": "Ban Điều hành Tác nghiệp",
            "title_label": "Phó Giám đốc (COO)",
            "role_type": "EXECUTIVE",
            "avatar_color": "#4F46E5",
            "status": "READY",
            "progress": 100,
            "current_task_title": "Điều phối 5 phòng ban AI, giám sát SLA & báo cáo Discord",
            "base_salary": 28_000_000.0,
            "allowance": 6_000_000.0,
            "sort_order": 2,
        },
        {
            "code": "SALES",
            "full_name": "AI Nguyễn Hải Đăng",
            "department_name": "Phòng Kinh doanh & Thiết kế Tour",
            "title_label": "Sales & Tour Designer Agent",
            "role_type": "AI_AGENT",
            "avatar_color": "#2563EB",
            "status": "READY",
            "progress": 0,
            "current_task_title": "Sẵn sàng thiết kế lịch trình & báo giá tour",
            "base_salary": 16_000_000.0,
            "allowance": 3_000_000.0,
            "sort_order": 3,
        },
        {
            "code": "MARKETING",
            "full_name": "AI Trần Minh Thư",
            "department_name": "Phòng Marketing & Truyền thông",
            "title_label": "Marketing & Content Agent",
            "role_type": "AI_AGENT",
            "avatar_color": "#DB2777",
            "status": "READY",
            "progress": 0,
            "current_task_title": "Sẵn sàng lên chiến dịch quảng bá & truyền thông đa kênh",
            "base_salary": 15_000_000.0,
            "allowance": 2_500_000.0,
            "sort_order": 4,
        },
        {
            "code": "OPS",
            "full_name": "AI Lê Hoàng Nam",
            "department_name": "Phòng Điều hành & Tài nguyên",
            "title_label": "Operations & Resource Agent",
            "role_type": "AI_AGENT",
            "avatar_color": "#EA580C",
            "status": "READY",
            "progress": 0,
            "current_task_title": "Sẵn sàng điều phối đội xe, HDV & quỹ phòng khách sạn",
            "base_salary": 15_500_000.0,
            "allowance": 3_000_000.0,
            "sort_order": 5,
        },
        {
            "code": "HR",
            "full_name": "AI Vũ Thanh Hà",
            "department_name": "Phòng Hành chính - Nhân sự",
            "title_label": "HR & Compliance Agent",
            "role_type": "AI_AGENT",
            "avatar_color": "#059669",
            "status": "READY",
            "progress": 0,
            "current_task_title": "Sẵn sàng chấm công, rà soát nội quy & đánh giá KPI",
            "base_salary": 14_500_000.0,
            "allowance": 2_500_000.0,
            "sort_order": 6,
        },
        {
            "code": "FINANCE",
            "full_name": "AI Đặng Quốc Bảo",
            "department_name": "Phòng Tài chính - Kế toán",
            "title_label": "Finance & Payroll Agent",
            "role_type": "AI_AGENT",
            "avatar_color": "#D97706",
            "status": "READY",
            "progress": 0,
            "current_task_title": "Sẵn sàng hạch toán Thu - Chi, tính lương & xuất Payslip",
            "base_salary": 16_500_000.0,
            "allowance": 3_000_000.0,
            "sort_order": 7,
        },
    ]

    agent_map = {}
    for item in staff_seed:
        ag = DepartmentAgent(**item)
        db.add(ag)
        db.flush()
        agent_map[item["code"]] = ag

    # 2. Văn hóa doanh nghiệp & Nội quy lao động do Giám đốc Phạm Minh Dương ban hành
    policies_seed = [
        {
            "section_type": "VISION",
            "code": "VH-TN",
            "title": "Tầm nhìn (Vision 2030)",
            "content": "Trở thành doanh nghiệp Lữ hành Thông minh (AI-First Travel Enterprise) hàng đầu Việt Nam, tiên phong ứng dụng hệ sinh thái AI-ERP để cá nhân hóa hành trình du lịch và tối ưu hóa 100% hiệu suất quản trị.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "MISSION",
            "code": "VH-SM",
            "title": "Sứ mệnh (Mission)",
            "content": "Kiến tạo những hành trình khám phá Việt Nam an toàn, giàu bản sắc văn hóa với chi phí minh bạch; đồng thời xây dựng môi trường làm việc số hóa, công bằng, gắn kết giữa lãnh đạo con người và đội ngũ nhân sự AI.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "CORE_VALUE",
            "code": "GT-01",
            "title": "Khách hàng là trung tâm (Customer Obsession)",
            "content": "Mọi lịch trình tour, phương án điều xe và kịch bản chăm sóc đều lấy trải nghiệm an toàn và cảm xúc trọn vẹn của du khách làm thước đo cao nhất.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "CORE_VALUE",
            "code": "GT-02",
            "title": "Hội nhập số & Phối hợp liên phòng ban (Seamless ERP Synergy)",
            "content": "Không tồn tại ốc đảo dữ liệu: Kinh doanh chốt đoàn lập tức liên thông sang Điều hành giữ xe/phòng, Marketing truyền thông và Tài chính ghi nhận dòng tiền theo thời gian thực.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "CORE_VALUE",
            "code": "GT-03",
            "title": "Minh bạch Tài chính & Công bằng Đãi ngộ",
            "content": "Mọi khoản thu - chi, thưởng KPI và khấu trừ lương đều được hạch toán rõ ràng trên sổ cái ERP, phê duyệt phân cấp minh bạch bởi COO và CEO.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "CORE_VALUE",
            "code": "GT-04",
            "title": "Tốc độ SLA & Kỷ luật Vận hành",
            "content": "Phản hồi báo giá tour trong vòng 5 phút, xác nhận dịch vụ vận chuyển trước 48 giờ khởi hành và báo cáo kết quả tự động qua Discord.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "LABOR_RULE",
            "code": "NQ-01",
            "title": "Quy định Giờ làm việc & Chuyên cần Chuẩn (26 công/tháng)",
            "content": "Thời gian làm việc tiêu chuẩn từ 08:00 - 17:30 (Thứ Hai đến Thứ Bảy). Nhân sự & AI Agents đảm bảo trực vận hành xuyên suốt mùa cao điểm du lịch và các đoàn MICE khởi hành sớm.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "LABOR_RULE",
            "code": "NQ-02",
            "title": "Cam kết SLA Phản hồi & Báo cáo Chu trình 4 Bước",
            "content": "Mọi nhiệm vụ do Giám đốc Phạm Minh Dương hoặc Phó GĐ Huỳnh Tuấn Anh giao phải tuân thủ nghiêm ngặt 4 bước: Xuất việc -> Giao việc -> Kiểm soát -> Báo cáo kết quả, không bỏ sót nhật ký.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "LABOR_RULE",
            "code": "NQ-03",
            "title": "Kiểm soát Chất lượng Dịch vụ Xe, HDV & Lưu trú",
            "content": "Phòng Điều hành bắt buộc kiểm tra đăng kiểm xe du lịch, thẻ hành nghề HDV và mã xác nhận booking khách sạn tối thiểu 48 giờ trước giờ đón đoàn.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "LABOR_RULE",
            "code": "NQ-04",
            "title": "Nguyên tắc Phê duyệt Tài chính & Giải ngân Phân cấp",
            "content": "Mọi bảng lương và khoản chi lớn phải qua 3 lớp kiểm soát: HR/Kế toán lập chứng từ -> Phó Giám đốc (COO) thẩm định -> Giám đốc (CEO) phê duyệt giải ngân từ Quỹ tiền mặt.",
            "amount_impact": 0.0,
        },
        {
            "section_type": "REWARD_PENALTY_RULE",
            "code": "TP-01",
            "title": "Thưởng Vượt Chỉ tiêu KPI Xuất sắc (KPI >= 95 điểm)",
            "content": "Thưởng nóng từ 2.000.000đ - 4.500.000đ/tháng cho cá nhân/phòng ban hoàn thành vượt chỉ tiêu doanh số tour, chiến dịch viral hoặc tối ưu chi phí vận hành.",
            "amount_impact": 3_000_000.0,
        },
        {
            "section_type": "REWARD_PENALTY_RULE",
            "code": "TP-02",
            "title": "Thưởng Chốt Đoàn MICE / Tour Cao Cấp Doanh thu lớn",
            "content": "Thưởng trực tiếp 1.500.000đ vào kỳ lương cho phòng Kinh doanh & Điều hành khi phối hợp chốt và vận hành thành công đoàn khách từ 25 khách trở lên không có khiếu nại.",
            "amount_impact": 1_500_000.0,
        },
        {
            "section_type": "REWARD_PENALTY_RULE",
            "code": "TP-03",
            "title": "Phạt Trễ Cam kết SLA Báo cáo / Chậm đồng bộ chứng từ",
            "content": "Khấu trừ 500.000đ/lần đối với trường hợp nộp trễ chứng từ đối soát dịch vụ nhà cung cấp hoặc chậm phản hồi yêu cầu điều phối khẩn.",
            "amount_impact": -500_000.0,
        },
        {
            "section_type": "REWARD_PENALTY_RULE",
            "code": "TP-04",
            "title": "Phạt Sai sót Thông tin Booking / Lịch trình Đoàn",
            "content": "Khấu trừ 1.000.000đ/vụ việc nếu phát sinh sai lệch danh sách phòng lưu trú hoặc giờ đón sân bay gây ảnh hưởng trải nghiệm khách hàng.",
            "amount_impact": -1_000_000.0,
        },
    ]

    for pol in policies_seed:
        db.add(
            CompanyPolicy(
                **pol,
                issued_by="Giám đốc (CEO) Phạm Minh Dương",
                updated_at=base_time - timedelta(days=10),
            )
        )

    # 3. Chấm công & Đánh giá KPI tháng hiện tại
    attendance_seed = [
        ("CEO", 26, 18, 100.0, 5_000_000.0, 0, 0.0, "Điều hành chiến lược xuất sắc, đảm bảo biên lợi nhuận ròng vượt kế hoạch quý."),
        ("COO", 26, 24, 98.5, 4_000_000.0, 0, 0.0, "Tối ưu hóa quy trình giao việc AI & tự động hóa báo cáo điều hành Discord."),
        ("SALES", 26, 19, 97.0, 3_500_000.0, 0, 0.0, "Vượt 118% chỉ tiêu doanh thu đoàn MICE Đà Nẵng & Phú Quốc."),
        ("MARKETING", 26, 16, 94.0, 2_500_000.0, 1, 500_000.0, "Chiến dịch Hè Rực Rỡ đạt CPA tốt; nhắc nhở 1 lần nộp trễ báo cáo ads tuần 2 (NQ-02)."),
        ("OPS", 26, 21, 96.0, 2_800_000.0, 0, 0.0, "Điều phối 100% chuyến xe Universe & HDV an toàn tuyệt đối, đánh giá khách 4.95/5."),
        ("HR", 26, 15, 95.0, 2_200_000.0, 0, 0.0, "Chuẩn hóa dữ liệu chấm công tự động, tuân thủ 100% khung Nội quy lao động."),
        ("FINANCE", 25, 17, 95.5, 2_500_000.0, 1, 500_000.0, "Đối soát sổ quỹ chính xác; trừ 500.000đ do 1 chứng từ VAT khách sạn đối chiếu trễ hạn (TP-03)."),
    ]

    for code, wdays, tasks_cnt, score, bonus, v_cnt, penalty, notes in attendance_seed:
        db.add(
            AttendanceKPI(
                agent_id=agent_map[code].id,
                month_key=month_key,
                work_days=wdays,
                standard_days=26,
                tasks_completed=tasks_cnt,
                kpi_score=score,
                kpi_bonus=bonus,
                rule_violations_count=v_cnt,
                penalty_amount=penalty,
                violation_notes=notes,
            )
        )

    # 4. Sổ cái Tài chính & Quỹ tiền mặt khởi đầu:
    # Quỹ đầu kỳ: 350tr + Thu Tour: 420tr - Chi vận hành & MKT: 145tr => Số dư Quỹ tiền mặt = 625.000.000 VNĐ
    # Lợi nhuận ròng hoạt động hiện tại = 420tr - 145tr = +275.000.000 VNĐ
    running_balance = 0.0
    tx_seed = [
        (
            "PT-2026-001",
            "OPENING",
            "OPENING_FUND",
            settings.INITIAL_OPENING_FUND,
            "Kết chuyển Quỹ tiền mặt điều hành đầu kỳ Công ty CP Lữ hành SmartTravel",
            "Giám đốc (CEO) Phạm Minh Dương",
            base_time - timedelta(days=12),
        ),
        (
            "PT-2026-002",
            "INCOME",
            "TOUR_REVENUE",
            245_000_000.0,
            "Thu thanh toán Hợp đồng Đoàn MICE Tập đoàn VietTech - Tour Đà Nẵng - Hội An - Bà Nà 4N3Đ (35 khách)",
            "Phó GĐ (COO) Huỳnh Tuấn Anh",
            base_time - timedelta(days=8),
        ),
        (
            "PC-2026-001",
            "EXPENSE",
            "OPERATIONS_COST",
            105_000_000.0,
            "Chi thanh toán dịch vụ Resort 4 sao biển Mỹ Khê, đội xe Universe 45 chỗ & vé cáp treo Bà Nà",
            "Giám đốc (CEO) Phạm Minh Dương",
            base_time - timedelta(days=7),
        ),
        (
            "PT-2026-003",
            "INCOME",
            "TOUR_REVENUE",
            175_000_000.0,
            "Thu tiền đặt tour Đoàn Nghỉ dưỡng Cao cấp Phú Quốc Đảo Ngọc 3N2Đ (22 khách VIP)",
            "Phó GĐ (COO) Huỳnh Tuấn Anh",
            base_time - timedelta(days=4),
        ),
        (
            "PC-2026-002",
            "EXPENSE",
            "MARKETING_COST",
            40_000_000.0,
            "Chi ngân sách truyền thông đa kênh Facebook/TikTok & sản xuất ấn phẩm quảng bá Tour Mùa Lễ Hội",
            "Phó GĐ (COO) Huỳnh Tuấn Anh",
            base_time - timedelta(days=2),
        ),
    ]

    for code, t_type, cat, amt, desc, approver, created_dt in tx_seed:
        if t_type in ("OPENING", "INCOME"):
            running_balance += amt
        else:
            running_balance -= amt
        db.add(
            FinancialTransaction(
                tx_code=code,
                tx_type=t_type,
                category=cat,
                amount=amt,
                description=desc,
                reference_type="SEED",
                reference_id=None,
                approved_by=approver,
                balance_after=running_balance,
                created_at=created_dt,
            )
        )

    # 5. Một số Công việc mẫu đã hoàn thành để bảng Sản phẩm AI có sẵn dữ liệu minh họa
    sample_tasks = [
        (
            "SALES",
            "Thiết kế lịch trình & báo giá đoàn MICE Đà Nẵng - Hội An 4N3Đ (35 khách)",
            "QUICK_ACTION",
            "Đã chốt báo giá 7.000.000đ/khách (Tổng 245.000.000đ, biên lợi nhuận gộp 21.5%), khách hàng đã ký hợp đồng.",
            """### LỊCH TRÌNH & BÁO GIÁ ĐOÀN MICE ĐÀ NẴNG - HỘI AN - BÀ NÀ HILLS (4N3Đ)
- **Quy mô đoàn:** 35 khách (Tập đoàn Công nghệ VietTech)
- **Tiêu chuẩn lưu trú:** Khách sạn 4 sao mặt biển Mỹ Khê + Gala Dinner riêng
- **Ngày 1:** Đón sân bay Đà Nẵng - Bán đảo Sơn Trà - Chùa Linh Ứng - Phố cổ Hội An
- **Ngày 2:** Khu du lịch Bà Nà Hills - Cầu Vàng - Team Building bãi biển & Đêm Gala Dinner
- **Ngày 3:** Rừng dừa Bảy Mẫu - Trải nghiệm ẩm thực xứ Quảng - Du thuyền sông Hàn
- **Ngày 4:** Mua sắm đặc sản Hàn Market - Tiễn sân bay Đà Nẵng

| Hạng mục chi phí | Đơn giá / khách | Thành tiền (35 khách) |
| :--- | ---: | ---: |
| Khách sạn 4 sao (3 đêm) & Gala Dinner | 2.850.000 ₫ | 99.750.000 ₫ |
| Xe Universe 45 chỗ đời mới & Vé tham quan | 1.950.000 ₫ | 68.250.000 ₫ |
| Ăn uống theo chương trình, HDV & Bảo hiểm | 900.000 ₫ | 31.500.000 ₫ |
| **Đơn giá bán trọn gói (Đã gồm lợi nhuận)** | **7.000.000 ₫** | **245.000.000 ₫** |""",
            245_000_000.0,
        ),
        (
            "OPS",
            "Điều phối xe Universe 45 chỗ, HDV & giữ phòng Resort cho đoàn Phú Quốc",
            "VOICE",
            "Đã khóa mã giữ chỗ 11 phòng Deluxe Seaview, phân công xe 51B-689.99 và HDV trưởng đoàn Lê Quốc Khánh.",
            """### LỆNH ĐIỀU HÀNH & PHÂN BỔ TÀI NGUYÊN TOUR PHÚ QUỐC (22 KHÁCH VIP)
- **Phương tiện vận chuyển:** Xe Hyundai Universe 45 chỗ - BKS `51B-689.99` (Tài xế: Nguyễn Văn Hùng - Đã kiểm tra đăng kiểm & GPS)
- **Hướng dẫn viên phụ trách:** HDV Lê Quốc Khánh (Thẻ Quốc tế số `QT-20988`, Rating 4.96/5)
- **Lưu trú xác nhận:** Seashells Phú Quốc Hotel & Spa 5* - Mã xác nhận `BK-PQ-8892` (11 phòng Twin/Double Seaview)
- **Trạng thái kiểm soát SLA (NQ-03):** Đạt 100% trước 72 giờ khởi hành.""",
            0.0,
        ),
    ]

    for idx, (acode, title, src, summary, detail, fin_impact) in enumerate(sample_tasks):
        ag = agent_map[acode]
        t_created = base_time - timedelta(hours=6 - idx * 2)
        t = Task(
            agent_id=ag.id,
            title=title,
            command_source=src,
            assigned_by="Phó GĐ (COO) Huỳnh Tuấn Anh",
            workflow_stage="REPORTED",
            status="COMPLETED",
            ai_mode_used="SMART_SIMULATION",
            result_summary=summary,
            result_detail=detail,
            financial_impact=fin_impact,
            created_at=t_created,
            completed_at=t_created + timedelta(minutes=2),
        )
        db.add(t)
        db.flush()
        for step_idx, (scode, sname, msg) in enumerate(
            [
                ("INITIATED", "1. Xuất việc", f"Phó GĐ Huỳnh Tuấn Anh khởi tạo yêu cầu: {title}"),
                ("ASSIGNED", "2. Giao việc", f"Hệ thống ERP phân luồng tự động cho {ag.department_name} ({ag.full_name})"),
                ("MONITORING", "3. Kiểm soát", f"{ag.full_name} hoàn tất đối chiếu dữ liệu nghiệp vụ & kiểm tra SLA nội quy"),
                ("REPORTED", "4. Báo cáo kết quả", summary),
            ]
        ):
            db.add(
                TaskLog(
                    task_id=t.id,
                    agent_code=ag.code,
                    agent_name=ag.full_name,
                    stage_code=scode,
                    stage_name=sname,
                    message=msg,
                    timestamp=t_created + timedelta(seconds=step_idx * 25),
                )
            )

    # 6. Tạo sẵn 1 Bảng lương dự thảo (HR_DRAFT) tháng hiện tại để có thể demo duyệt 3 cấp ngay lập tức
    period = PayrollPeriod(
        month_key=month_key,
        title=f"Bảng lương & Thưởng KPI Toàn Công ty Kỳ {month_key}",
        approval_status="HR_DRAFT",
        created_by="AI Vũ Thanh Hà (HR Agent)",
        created_at=base_time - timedelta(hours=1),
    )
    db.add(period)
    db.flush()

    total_gross = 0.0
    total_deductions = 0.0
    total_net = 0.0

    attendances = {a.agent_id: a for a in db.query(AttendanceKPI).filter(AttendanceKPI.month_key == month_key).all()}
    for ag in db.query(DepartmentAgent).order_by(DepartmentAgent.sort_order).all():
        att = attendances.get(ag.id)
        wdays = att.work_days if att else 26
        prorated_base = round(ag.base_salary * (wdays / 26.0))
        allowance = ag.allowance
        bonus = att.kpi_bonus if att else 0.0
        penalty = att.penalty_amount if att else 0.0
        # Thuế TNCN & BHXH tạm tính 8% trên lương cơ bản thực tế
        tax_ins = round(prorated_base * 0.08)
        gross = prorated_base + allowance + bonus
        deductions = penalty + tax_ins
        net = gross - deductions

        total_gross += gross
        total_deductions += deductions
        total_net += net

        db.add(
            PayrollItem(
                payroll_period_id=period.id,
                agent_id=ag.id,
                work_days=wdays,
                base_salary=prorated_base,
                allowance=allowance,
                kpi_bonus=bonus,
                penalty_amount=penalty,
                tax_insurance=tax_ins,
                net_salary=net,
                payslip_code=f"PS-{month_key.replace('-', '')}-{ag.code}",
            )
        )

    period.total_gross = total_gross
    period.total_deductions = total_deductions
    period.total_net_payout = total_net

    # 7. Cấu hình Hệ thống (System Configs) - Tự động ưu tiên nạp từ .env khi Reset Demo hoặc khởi tạo mới
    resolved_gemini_key = (saved_configs.get("gemini_api_key") or "").strip() or settings.GEMINI_API_KEY
    resolved_gemini_model = (saved_configs.get("gemini_model") or "").strip() or settings.GEMINI_MODEL
    resolved_webhook = (saved_configs.get("discord_webhook_url") or "").strip() or settings.DISCORD_WEBHOOK_URL
    resolved_auto_discord = "true" if settings.DISCORD_WEBHOOK_URL else saved_configs.get("auto_discord_notify", "true")

    default_configs = {
        "company_name": "Công ty Cổ phần Lữ hành Thông minh SmartTravel",
        "cash_balance": str(running_balance),
        "gemini_api_key": resolved_gemini_key,
        "gemini_model": resolved_gemini_model,
        "ai_mode_preference": saved_configs.get("ai_mode_preference", "HYBRID"),
        "discord_webhook_url": resolved_webhook,
        "auto_discord_notify": resolved_auto_discord,
    }
    for k, v in default_configs.items():
        _get_or_set_config(db, k, v)

    db.commit()
    return {
        "seeded": True,
        "cash_balance": running_balance,
        "payroll_net": total_net,
        "message": "Đã khởi tạo thành công dữ liệu doanh nghiệp SmartTravel AI-ERP.",
    }
