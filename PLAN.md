# KẾ HOẠCH KIẾN TRÚC & TRIỂN KHAI HỆ THỐNG: SmartTravel AI-ERP
> **Môn học:** Hội nhập và Quản trị Phần mềm Doanh nghiệp  
> **Dự án:** Hệ thống AI-ERP Quản trị & Vận hành Công ty Lữ hành Thông minh (**SmartTravel AI-ERP**)  
> **Vai trò biên soạn:** Software Architect  
> **Trạng thái:** Đã phê duyệt (Bổ sung 6 ràng buộc kỹ thuật bắt buộc & đang triển khai)

---

## 1. Tổng quan Kiến trúc Hệ thống & Tech Stack

### 1.1. Tầm nhìn Kiến trúc & Bài toán Hội nhập Doanh nghiệp (ERP Integration)
**SmartTravel AI-ERP** được thiết kế như một nền tảng hoạch định và điều hành nguồn lực doanh nghiệp lữ hành tích hợp Trí tuệ Nhân tạo (AI Agents). Hệ thống giải quyết trọn vẹn hai trụ cột cốt lõi của môn học **Hội nhập và Quản trị Phần mềm Doanh nghiệp**:
1. **Hội nhập dữ liệu nội bộ & ngoại vi (Enterprise Integration):** Liên thông dữ liệu xuyên suốt theo thời gian thực giữa Ban Giám đốc và 5 phòng ban cốt lõi (**Kinh doanh → Điều hành → Marketing → Nhân sự → Tài chính**), đồng thời tích hợp cổng giao tiếp ngoại vi với **Google Gemini AI** (xử lý nghiệp vụ thông minh) và **Discord Webhook** (báo cáo điều hành tự động).
2. **Quản trị quy trình & Phân quyền phân cấp (Enterprise Governance):** Chuẩn hóa vòng đời công việc theo 4 bước (*Xuất việc → Giao việc → Kiểm soát → Báo cáo kết quả*) và áp dụng cơ chế kiểm soát phê duyệt đa cấp (**HR lập bảng → COO kiểm tra → CEO phê duyệt & giải ngân**), tự động hạch toán vào Quỹ tiền mặt và Báo cáo Lợi nhuận ròng.

### 1.2. Cơ cấu Tổ chức & Ma trận Phân quyền (RBAC)

| Vai trò / Định danh | Nhân sự đảm nhiệm | Quyền hạn & Trách nhiệm cốt lõi trên hệ thống |
| :--- | :--- | :--- |
| **Giám đốc (CEO)** | **Phạm Minh Dương** | • Phê duyệt cuối cùng và bấm **Chi trả bảng lương** (giải ngân từ Quỹ tiền mặt).<br>• Phê duyệt ngân sách chiến dịch và báo giá tour quy mô lớn.<br>• Ban hành, chỉnh sửa **Nội quy lao động & Văn hóa doanh nghiệp**.<br>• Xem toàn bộ báo cáo tài chính hợp nhất và nhật ký kiểm toán. |
| **Phó Giám đốc (COO)** | **Huỳnh Tuấn Anh** | • Điều hành tác nghiệp hàng ngày bằng **Giọng nói (Voice Command)** & **Quick Actions**.<br>• Giao việc trực tiếp hoặc đồng loạt cho 5 phòng ban AI.<br>• Giám sát tiến độ thời gian thực tại **Văn phòng AI 2D**.<br>• Kiểm tra và **Xác nhận sơ bộ bảng lương** (Bước 2 trước khi trình CEO).<br>• Yêu cầu tổng hợp và đẩy báo cáo điều hành về **Discord**. |
| **Sales Agent** | *AI Phòng Kinh doanh & Thiết kế Tour* | • Thiết kế lịch trình tour chi tiết theo yêu cầu, tính giá vốn & báo giá khách hàng.<br>• Xử lý đơn đặt tour (Booking) và chuyển dữ liệu doanh thu dự kiến/thực thu sang Tài chính. |
| **Marketing Agent** | *AI Phòng Marketing & Truyền thông* | • Viết bài quảng bá tour đa kênh (Facebook, Website, Email), xây dựng kịch bản khuyến mãi theo mùa/sự kiện. |
| **Operations Agent** | *AI Phòng Điều hành & Tài nguyên* | • Điều phối xe du lịch, phân công Hướng dẫn viên (HDV), kiểm tra & giữ chỗ quỹ phòng khách sạn, kiểm soát chất lượng dịch vụ. |
| **HR Agent** | *AI Phòng Hành chính - Nhân sự* | • Quản lý hồ sơ nhân sự, tổng hợp chấm công, kiểm tra tuân thủ Nội quy lao động.<br>• Chấm điểm KPI, ghi nhận thưởng/phạt và lập dự thảo Bảng lương tháng (Bước 1). |
| **Finance Agent** | *AI Phòng Tài chính - Kế toán* | • Ghi nhận phiếu Thu - Chi, quản lý Quỹ tiền mặt.<br>• Tính toán chi tiết Bảng lương (Payroll), thuế/khấu trừ, tính Lợi nhuận ròng và xuất **Phiếu lương (Payslip)**. |

> **Thiết kế tối ưu cho Thuyết trình:** Giao diện trang bị thanh **Chuyển đổi vai trò nhanh (Role Switcher: `COO - Huỳnh Tuấn Anh` ⇄ `CEO - Phạm Minh Dương`)** ngay trên thanh Header kèm huy hiệu nhận diện rõ ràng, giúp nhóm thuyết trình thao tác mượt mà quy trình duyệt lương phân cấp mà không mất thời gian đăng xuất/đăng nhập lại.

### 1.3. Sơ đồ Kiến trúc Tổng thể

```mermaid
flowchart TB
    subgraph Client["Trình duyệt Người dùng (http://localhost:5100)"]
        UI["React + Vite + TailwindCSS UI (Tiếng Việt)"]
        Voice["Web Speech API (Nhận diện giọng nói vi-VN)"]
        Recorder["MediaRecorder API (Quay & Xuất Video Demo)"]
        Voice --> UI
        Recorder --> UI
    end

    subgraph DockerHost["Docker Desktop Network (smarttravel_network)"]
        FE["Container: smarttravel_frontend (Nginx :80 -> Host :5100)"]
        BE["Container: smarttravel_backend (FastAPI :8100 -> Host :8100)"]
        
        subgraph BackendCore["Lõi Nghiệp vụ ERP & Điều phối AI"]
            Orchestrator["Task & Demo Orchestrator (Chu trình 4 bước)"]
            HybridAI["Hybrid AI Engine (Gemini Live + Smart Simulation Fallback)"]
            PayrollEngine["HR & Payroll Engine (Duyệt 3 cấp + Xuất Payslip)"]
            FinanceEngine["Finance Ledger (Quỹ tiền mặt + Thu/Chi/Lợi nhuận)"]
            DiscordSvc["Discord Notification Service (Rich Embeds)"]
        end

        DB[("Docker Volume: smarttravel_data\nSQLite3 WAL (/app/data/smarttravel.db)")]
        
        FE <-->|"REST API / SSE (CORS Safe)"| BE
        BE --> BackendCore
        BackendCore <--> DB
    end

    subgraph External["Dịch vụ Đám mây Tích hợp"]
        Gemini["Google Gemini API (Tùy chọn)"]
        Discord["Discord Server (Webhook Channel)"]
    end

    UI <--> FE
    UI <-->|"HTTP JSON / EventStream"| BE
    HybridAI <-->|"HTTPS (Khi có API Key)"| Gemini
    DiscordSvc -->|"HTTPS POST Embed"| Discord
```

### 1.4. Lựa chọn Tech Stack & Lý giải Kiến trúc

| Tầng hệ thống | Công nghệ lựa chọn | Lý do chọn dưới góc độ Kiến trúc sư Phần mềm |
| :--- | :--- | :--- |
| **Frontend** | **React 18 + TypeScript + Vite + TailwindCSS + Recharts + Lucide Icons** | • **Vite + React** khởi tạo nhanh, bundle gọn nhẹ, phản hồi tức thì khi chuyển tab.<br>• **TailwindCSS** giúp xây dựng giao diện Văn phòng 2D hiện đại, chuẩn font tiếng Việt (`Be Vietnam Pro`), hiển thị sắc nét trên máy chiếu.<br>• **Recharts** vẽ biểu đồ Tài chính (Thu - Chi - Lợi nhuận ròng) trực quan, tự động cập nhật hiệu ứng động khi chi lương.<br>• Hỗ trợ nguyên bản `Web Speech API` (Voice) và `MediaRecorder API` (Quay video). |
| **Backend** | **Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + HTTPX** | • **Xử lý bất đồng bộ (`async/await`) xuất sắc:** Cho phép 5 AI Agents chạy song song mượt mà khi nhận lệnh *"Tất cả làm việc"* hoặc chạy Kịch bản Demo Tự động.<br>• **Tự động sinh tài liệu OpenAPI/Swagger (`/docs`):** Minh chứng trực quan chuẩn tích hợp API doanh nghiệp khi bảo vệ đồ án.<br>• Dễ dàng xây dựng kiến trúc **Hybrid AI** và gửi **Discord Webhook** không chặn luồng chính. |
| **Database** | **SQLite 3 (WAL Mode) + Docker Named Volume** | • Không tốn RAM chạy thêm container DB rời, tránh hoàn toàn nguy cơ xung đột cổng DB (`5432`, `6379`...).<br>• Chế độ **WAL (Write-Ahead Logging)** cho phép đọc/ghi đồng thời tốc độ cao từ 5 Agents.<br>• Lưu trữ file `.db` trong Docker Volume bền vững 100% qua mọi lần restart container. |
| **Đóng gói & Triển khai** | **Docker + Docker Compose + Nginx Alpine + `start.bat`** | • Chuẩn hóa môi trường chạy 1 chạm trên Windows Docker Desktop.<br>• Multi-stage build giảm dung lượng image, cô lập hoàn toàn cổng mạng tại `5100` và `8100`. |

---

## 2. Cấu trúc Thư mục Dự án (File Tree)

```text
De_Tai_Bai_Tap/
├── PLAN.md                              # Tài liệu kiến trúc & kế hoạch triển khai tổng thể
├── README.md                            # Hướng dẫn cài đặt, vận hành & kịch bản thuyết trình
├── .env.example                         # File mẫu cấu hình biến môi trường (Cổng 5100/8100, TZ...)
├── docker-compose.yml                   # Định nghĩa kiến trúc multi-container (prefix smarttravel_)
├── start.bat                            # Script khởi chạy nhanh 1 chạm trên Windows + mở trình duyệt
│
├── backend/                             # Phân hệ Backend API & AI-ERP Core (FastAPI - Cổng 8100)
│   ├── Dockerfile                       # Đóng gói Python 3.11-slim tối ưu tốc độ build
│   ├── requirements.txt                 # Danh sách thư viện Python cố định phiên bản
│   └── app/
│       ├── main.py                      # Điểm vào ứng dụng, cấu hình CORS, Lifespan & Seed DB
│       ├── config.py                    # Quản lý cấu hình hệ thống & biến môi trường
│       ├── database.py                  # Kết nối SQLite (WAL mode, UTF-8) & Session管理
│       ├── models.py                    # Định nghĩa ORM Schema (6 bảng nghiệp vụ cốt lõi)
│       ├── schemas.py                   # Pydantic Schemas kiểm tra dữ liệu đầu vào/đầu ra
│       ├── seed.py                      # Khởi tạo dữ liệu mẫu doanh nghiệp lữ hành Việt Nam
│       ├── routers/
│       │   ├── dashboard.py             # API tổng quan ERP & luồng trạng thái thời gian thực
│       │   ├── agents_tasks.py          # API điều phối 5 AI Agents, Voice Intent & Giao việc
│       │   ├── hr_policies.py           # API Nội quy lao động, Văn hóa DN, Chấm công & KPI
│       │   ├── payroll.py               # API Tính lương, Duyệt 3 cấp (HR->COO->CEO) & Payslip
│       │   ├── finance.py               # API Sổ quỹ tiền mặt, Giao dịch Thu-Chi & Lợi nhuận
│       │   ├── settings_discord.py      # API Cấu hình Hybrid AI, Discord Webhook & Báo cáo
│       │   └── demo.py                  # API Chạy Kịch bản Demo Tự động & Khôi phục dữ liệu mẫu
│       └── services/
│           ├── voice_parser.py          # Bộ phân tích câu lệnh giọng nói tiếng Việt sang Intent
│           ├── hybrid_ai_service.py     # Kết nối Gemini API + Kho kịch bản Smart Fallback phong phú
│           ├── orchestrator_service.py  # Điều phối chu trình 4 bước: Xuất -> Giao -> Kiểm soát -> Báo cáo
│           ├── payroll_service.py       # Công thức tính lương, khấu trừ quỹ & sinh dữ liệu Phiếu lương
│           └── discord_service.py       # Đóng gói & gửi thẻ Discord Rich Embeds phân màu phòng ban
│
└── frontend/                            # Phân hệ Giao diện Người dùng (React + Vite - Cổng 5100)
    ├── Dockerfile                       # Multi-stage build (Node 20 Alpine -> Nginx Alpine)
    ├── nginx.conf                       # Cấu hình phục vụ SPA UTF-8 & hỗ trợ định tuyến mượt mà
    ├── package.json                     # Khai báo dependencies giao diện
    ├── tsconfig.json                    # Cấu hình TypeScript
    ├── vite.config.ts                   # Cấu hình Vite build & port
    ├── tailwind.config.js               # Cấu hình màu sắc thương hiệu & font Be Vietnam Pro
    ├── index.html                       # Khai báo <meta charset="UTF-8"> & nạp font tiếng Việt
    └── src/
        ├── main.tsx                     # Điểm vào ứng dụng React
        ├── App.tsx                      # Khung bố cục tổng thể, Role Switcher & Điều hướng Tab
        ├── types/
        │   └── erp.ts                   # Định nghĩa kiểu dữ liệu TypeScript đồng bộ với Backend
        ├── services/
        │   └── api.ts                   # Tầng giao tiếp HTTP tới http://localhost:8100/api/v1
        ├── hooks/
        │   ├── useVoiceCommand.ts       # Hook tích hợp Web Speech API (vi-VN)
        │   ├── useScreenRecorder.ts     # Hook tích hợp MediaRecorder API quay & tải video demo
        │   └── useRealtimeERP.ts        # Hook đồng bộ trạng thái 5 AI Agents & số dư quỹ tức thì
        └── components/
            ├── layout/
            │   ├── HeaderBar.tsx        # Header: Quỹ tiền mặt, Role Switcher (COO/CEO), Auto-Demo, Quay Video
            │   └── CommandBar.tsx       # Thanh Micro Giọng nói + Ô nhập lệnh + Nút Quick Actions 1 chạm
            ├── office/
            │   ├── LiveOffice2D.tsx     # Sơ đồ Văn phòng AI 2D (Ban GĐ + 5 Phòng ban + Thanh tiến độ)
            │   └── WorkflowTimeline.tsx # Nhật ký trực tiếp theo chu trình 4 bước quản trị
            ├── tasks/
            │   └── TaskOutputBoard.tsx  # Bảng xem chi tiết sản phẩm của 5 AI (Tour, Content, Điều xe...)
            ├── hr/
            │   ├── CulturePolicies.tsx  # Bảng Văn hóa DN & Nội quy lao động (CEO chỉnh sửa được)
            │   └── AttendanceKPI.tsx    # Bảng chấm công, đánh giá KPI & ghi nhận thưởng/phạt
            ├── payroll/
            │   ├── PayrollWorkflow.tsx  # Bảng lương tháng & Thanh tiến trình duyệt 3 cấp (HR->COO->CEO)
            │   └── PayslipModal.tsx     # Phiếu lương chi tiết chuẩn doanh nghiệp (Xem & Tải HTML/In PDF)
            ├── finance/
            │   └── FinanceDashboard.tsx # Biểu đồ Thu - Chi - Lợi nhuận ròng & Sổ cái giao dịch
            └── settings/
                └── SystemSettings.tsx   # Cài đặt Gemini API Key, Discord Webhook, Test kết nối & Reset Demo
```

---

## 3. Thiết kế Cơ sở Dữ liệu (SQLite Schema)

Cơ sở dữ liệu SQLite (`smarttravel.db`) được cấu hình chuẩn `UTF-8`, `timeout=30`, bật `PRAGMA journal_mode = WAL;`, `PRAGMA busy_timeout = 5000;` và `PRAGMA foreign_keys = ON;`. Đồng thời Backend sử dụng `asyncio.Lock()` toàn cục để bảo vệ tuyệt đối mọi thao tác ghi DB khi 5 AI Agents chạy song song bất đồng bộ, triệt tiêu hoàn toàn lỗi `database is locked`. Hệ thống gồm **6 bảng chính** liên kết chặt chẽ theo chuẩn ERP:

### 3.1. Sơ đồ Quan hệ Dữ liệu (ERD)

```mermaid
erDiagram
    DEPARTMENTS_AGENTS ||--o{ TASKS : "thực hiện"
    TASKS ||--o{ TASK_LOGS : "ghi nhận 4 bước"
    DEPARTMENTS_AGENTS ||--o{ ATTENDANCE_KPI : "chấm công & đánh giá"
    PAYROLL_PERIODS ||--|{ PAYROLL_ITEMS : "bao gồm chi tiết"
    DEPARTMENTS_AGENTS ||--o{ PAYROLL_ITEMS : "nhận lương"
    PAYROLL_PERIODS ||--o| FINANCIAL_TRANSACTIONS : "tạo phiếu chi lương"
    TASKS ||--o{ FINANCIAL_TRANSACTIONS : "tạo phiếu thu/chi tour"
```

### 3.2. Chi tiết Schema các Bảng

#### Bảng 1: `departments_agents` (Phòng ban & Nhân sự / AI Agents)
Lưu trữ thông tin Ban Giám đốc và 5 Nhân viên AI đại diện cho 5 phòng ban cốt lõi.

| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK, AUTOINCREMENT` | Mã định danh nhân sự / Agent |
| `code` | `VARCHAR(30)` | `UNIQUE, NOT NULL` | Mã định danh (`CEO`, `COO`, `SALES`, `MARKETING`, `OPS`, `HR`, `FINANCE`) |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Tên hiển thị (VD: *Phạm Minh Dương*, *Huỳnh Tuấn Anh*, *AI Sales Specialist*...) |
| `department_name` | `VARCHAR(100)` | `NOT NULL` | Tên phòng ban tiếng Việt |
| `role_type` | `VARCHAR(20)` | `NOT NULL` | Phân loại: `EXECUTIVE` (Lãnh đạo) hoặc `AI_AGENT` (Nhân viên AI) |
| `avatar_color` | `VARCHAR(20)` | `NOT NULL` | Mã màu HEX nhận diện trên Văn phòng 2D & Discord Embed |
| `status` | `VARCHAR(30)` | `DEFAULT 'READY'` | Trạng thái thời gian thực: `READY` / `PROCESSING` / `PENDING_APPROVAL` / `COMPLETED` |
| `progress` | `INTEGER` | `DEFAULT 0` | Phần trăm tiến độ công việc hiện tại (`0` - `100`) |
| `current_task_title` | `VARCHAR(255)` | `NULLABLE` | Tên tác vụ đang xử lý hiển thị trên bàn làm việc 2D |
| `base_salary` | `FLOAT` | `NOT NULL` | Lương cơ bản tháng (VNĐ) |
| `allowance` | `FLOAT` | `NOT NULL` | Phụ cấp chức vụ / ăn trưa / vận hành (VNĐ) |

#### Bảng 2: `tasks` & `task_logs` (Quản lý Công việc & Nhật ký Chu trình 4 Bước)
Theo dõi toàn bộ tác vụ giao bằng giọng nói, nút bấm nhanh hoặc kịch bản tự động.

* **Bảng `tasks`:**
  * `id` (`INTEGER, PK`), `agent_id` (`INTEGER, FK -> departments_agents.id`)
  * `title` (`VARCHAR(255)` - Tên công việc), `command_source` (`VARCHAR(30)` - `VOICE`, `QUICK_ACTION`, `MANUAL`, `AUTO_DEMO`)
  * `assigned_by` (`VARCHAR(100)` - Mặc định: `Phó GĐ Huỳnh Tuấn Anh` hoặc `Giám đốc Phạm Minh Dương`)
  * `workflow_stage` (`VARCHAR(30)` - Bước hiện tại: `INITIATED` [Xuất việc] → `ASSIGNED` [Giao việc] → `MONITORING` [Kiểm soát] → `REPORTED` [Báo cáo kết quả])
  * `status` (`VARCHAR(30)` - `READY`, `PROCESSING`, `PENDING_APPROVAL`, `COMPLETED`)
  * `ai_mode_used` (`VARCHAR(30)` - `GEMINI_LIVE` hoặc `SMART_SIMULATION`)
  * `result_summary` (`TEXT` - Tóm tắt ngắn gọn để đẩy lên Discord Embed)
  * `result_detail` (`TEXT` - Nội dung chi tiết Markdown: lịch trình tour, báo giá, bài MKT, lịch điều xe...)
  * `financial_impact` (`FLOAT, DEFAULT 0` - Giá trị doanh thu/chi phí phát sinh nếu là chốt đơn Tour hoặc chiến dịch)
  * `created_at` (`DATETIME`), `completed_at` (`DATETIME, NULLABLE`)

* **Bảng `task_logs`:**
  * `id` (`INTEGER, PK`), `task_id` (`INTEGER, FK -> tasks.id`), `stage_name` (`VARCHAR(50)` - *Xuất việc / Giao việc / Kiểm soát / Báo cáo kết quả*), `message` (`TEXT`), `timestamp` (`DATETIME`).

#### Bảng 3: `attendance_kpi` (Chấm công, Tuân thủ Nội quy & Đánh giá KPI)
* `id` (`INTEGER, PK`), `agent_id` (`INTEGER, FK -> departments_agents.id`), `month_key` (`VARCHAR(7)` - VD: `2026-12`)
* `work_days` (`INTEGER` - Số ngày công thực tế / 26 ngày chuẩn)
* `tasks_completed` (`INTEGER` - Số đầu việc hoàn thành trong kỳ)
* `kpi_score` (`FLOAT` - Điểm KPI từ `0` đến `120`)
* `kpi_bonus` (`FLOAT` - Tiền thưởng KPI tính theo hiệu suất, VNĐ)
* `rule_violations_count` (`INTEGER` - Số lần vi phạm nội quy / trễ SLA)
* `penalty_amount` (`FLOAT` - Tiền phạt vi phạm nội quy, VNĐ)
* `violation_notes` (`TEXT` - Ghi chú thưởng/phạt cụ thể đối chiếu theo Nội quy lao động)

#### Bảng 4: `payroll_periods` & `payroll_items` (Bảng lương Phân cấp & Phiếu lương)
* **Bảng `payroll_periods` (Đợt trả lương tháng):**
  * `id` (`INTEGER, PK`), `month_key` (`VARCHAR(7)` - VD: `2026-12`), `title` (`VARCHAR(150)`)
  * `approval_status` (`VARCHAR(30)`):
    1. `HR_DRAFT` *(HR Agent vừa lập bảng lương)*
    2. `COO_VERIFIED` *(Phó GĐ Huỳnh Tuấn Anh đã kiểm tra & trình duyệt)*
    3. `CEO_APPROVED_PAID` *(Giám đốc Phạm Minh Dương đã phê duyệt & giải ngân)*
  * `total_gross` (`FLOAT`), `total_deductions` (`FLOAT`), `total_net_payout` (`FLOAT` - Tổng thực lĩnh toàn công ty)
  * `created_by` (`VARCHAR(100)`), `verified_by_coo` (`VARCHAR(100), NULLABLE`), `verified_at` (`DATETIME, NULLABLE`)
  * `approved_by_ceo` (`VARCHAR(100), NULLABLE`), `paid_at` (`DATETIME, NULLABLE`)

* **Bảng `payroll_items` (Chi tiết từng Phiếu lương cá nhân):**
  * `id` (`INTEGER, PK`), `payroll_period_id` (`INTEGER, FK`), `agent_id` (`INTEGER, FK`)
  * `work_days` (`INTEGER`), `base_salary` (`FLOAT`), `allowance` (`FLOAT`), `kpi_bonus` (`FLOAT`)
  * `penalty_amount` (`FLOAT` - Phạt nội quy), `tax_insurance` (`FLOAT` - Thuế TNCN & Khấu trừ BH)
  * `net_salary` (`FLOAT` - **Thực lĩnh** = `base_salary + allowance + kpi_bonus - penalty_amount - tax_insurance`)
  * `payslip_code` (`VARCHAR(40)` - Mã phiếu lương chuẩn, VD: `PS-202612-SALES`)

#### Bảng 5: `financial_transactions` (Sổ cái Giao dịch Tài chính Thu - Chi)
* `id` (`INTEGER, PK`), `tx_code` (`VARCHAR(40), UNIQUE` - Mã chứng từ: `PT-...` hoặc `PC-...`)
* `tx_type` (`VARCHAR(15)` - `INCOME` [Thu] hoặc `EXPENSE` [Chi])
* `category` (`VARCHAR(50)` - `TOUR_REVENUE`, `PAYROLL_EXPENSE`, `MARKETING_COST`, `OPERATIONS_COST`, `INITIAL_CAPITAL`)
* `amount` (`FLOAT` - Số tiền VNĐ), `description` (`TEXT`)
* `reference_type` (`VARCHAR(30)` - `TASK`, `PAYROLL`, `MANUAL`), `reference_id` (`INTEGER, NULLABLE`)
* `approved_by` (`VARCHAR(100)`), `balance_after` (`FLOAT` - Số dư Quỹ tiền mặt ngay sau giao dịch), `created_at` (`DATETIME`)

#### Bảng 6: `company_policies` & `system_configs` (Nội quy, Văn hóa DN & Cấu hình Hệ thống)
* **Bảng `company_policies`:**
  * `id` (`INTEGER, PK`), `section_type` (`VARCHAR(30)` - `VISION`, `MISSION`, `CORE_VALUE`, `LABOR_RULE`, `REWARD_PENALTY_RULE`)
  * `code` (`VARCHAR(30)` - VD: `NQ-01`, `GT-01`), `title` (`VARCHAR(200)`), `content` (`TEXT`)
  * `amount_impact` (`FLOAT, DEFAULT 0` - Mức thưởng/phạt định mức VNĐ nếu có)
  * `issued_by` (`VARCHAR(100)` - Mặc định: `Giám đốc Phạm Minh Dương`), `updated_at` (`DATETIME`)
* **Bảng `system_configs` (Key-Value bền vững):**
  * Lưu trữ: `cash_balance` (Quỹ tiền mặt hiện tại, khởi tạo mặc định `500,000,000 VNĐ`), `gemini_api_key`, `ai_mode_preference` (`HYBRID` / `SIMULATION_ONLY`), `discord_webhook_url`, `auto_discord_notify` (`true`/`false`), `company_name`.

---

## 4. Thiết kế API Endpoints & Luồng Tích hợp

Tất cả API Backend đặt dưới tiền tố `/api/v1`, trả về JSON chuẩn `UTF-8` (`ensure_ascii=False`). Header `X-User-Role` (`COO` hoặc `CEO`) được Frontend đính kèm tự động theo Role Switcher để Backend kiểm soát phân quyền chặt chẽ.

### 4.1. Danh mục RESTful API Endpoints

| Phân hệ | Method & Endpoint | Quyền hạn | Chức năng & Tác động liên thông |
| :--- | :--- | :--- | :--- |
| **Health & Realtime** | `GET /api/v1/health` | Public | Kiểm tra trạng thái container, kết nối SQLite & chế độ AI hiện hành. |
| | `GET /api/v1/dashboard/overview` | All | Trả về toàn bộ snapshot: 5 Agents, Quỹ tiền mặt, Thu/Chi/Lợi nhuận, Log mới nhất. |
| | `GET /api/v1/events/stream` | All | Luồng **Server-Sent Events (SSE)** đẩy trạng thái & % thanh tiến độ thời gian thực lên Văn phòng 2D. |
| **Giao việc & Voice AI** | `POST /api/v1/tasks/voice-command` | COO / CEO | Nhận chuỗi văn bản từ Web Speech API (VD: *"Thiết kế tour Đà Nẵng 3 ngày 2 đêm"*), phân tích Intent và kích hoạt luồng nghiệp vụ tương ứng. |
| | `POST /api/v1/tasks/assign` | COO / CEO | Giao việc cụ thể cho 1 phòng ban AI (chạy nền bất đồng bộ qua 4 bước quản trị). |
| | `POST /api/v1/tasks/assign-all` | COO / CEO | Lệnh *"Tất cả làm việc"*: Giao việc đồng loạt cho cả 5 AI Agents phối hợp chiến dịch lữ hành. |
| | `GET /api/v1/tasks` | All | Lấy danh sách công việc, bộ lọc theo phòng ban và kết quả đầu ra chi tiết. |
| **Nhân sự & Nội quy** | `GET /api/v1/hr/policies` | All | Lấy dữ liệu Văn hóa doanh nghiệp (Tầm nhìn, Sứ mệnh, Giá trị) & Bảng Nội quy lao động. |
| | `PUT /api/v1/hr/policies/{id}` | **Chỉ CEO** | Giám đốc **Phạm Minh Dương** cập nhật / ban hành quy định nội quy, mức thưởng phạt mới. |
| | `GET /api/v1/hr/attendance-kpi` | All | Xem bảng chấm công, điểm KPI, lịch sử thưởng/phạt của toàn bộ nhân sự. |
| | `POST /api/v1/hr/attendance-kpi/adjust` | COO / CEO | Ghi nhận thêm thưởng nóng hoặc biên bản phạt vi phạm nội quy cho nhân sự. |
| **Bảng lương & Duyệt 3 cấp** | `POST /api/v1/payroll/generate` | All (HR/COO) | **Bước 1:** HR Agent tự động tổng hợp chấm công + KPI và tính bảng lương tháng (`HR_DRAFT`). |
| | `POST /api/v1/payroll/{id}/coo-verify` | **COO / CEO** | **Bước 2:** Phó GĐ **Huỳnh Tuấn Anh** kiểm tra số liệu và xác nhận trình Giám đốc (`COO_VERIFIED`). |
| | `POST /api/v1/payroll/{id}/ceo-approve` | **Chỉ CEO** | **Bước 3:** Giám đốc **Phạm Minh Dương** bấm **Phê duyệt & Chi trả** (`CEO_APPROVED_PAID`) → Tự động trừ Quỹ tiền mặt, ghi Sổ cái Chi lương, mở khóa Phiếu lương & gửi Discord. |
| | `GET /api/v1/payroll/{id}/payslip/{item_id}` | All | Xuất dữ liệu & bản in HTML chuẩn tiếng Việt cho **Phiếu lương chi tiết** của từng cá nhân. |
| **Tài chính - Kế toán** | `GET /api/v1/finance/summary` | All | Tổng hợp Quỹ tiền mặt, Tổng Thu, Tổng Chi, Lợi nhuận ròng & dữ liệu chuỗi thời gian vẽ biểu đồ. |
| | `GET /api/v1/finance/transactions` | All | Lịch sử chứng từ Thu - Chi chi tiết kèm số dư lũy kế. |
| | `POST /api/v1/finance/transactions` | COO / CEO | Ghi nhận thêm khoản Thu đặt tour mới hoặc khoản Chi vận hành phát sinh. |
| **Cài đặt, AI & Discord** | `GET /api/v1/settings` | All | Đọc cấu hình hiện tại (ẩn một phần API Key/Webhook để bảo mật khi chiếu màn hình). |
| | `PUT /api/v1/settings` | COO / CEO | Lưu **Gemini API Key**, chế độ AI và **Discord Webhook URL** vào SQLite. |
| | `POST /api/v1/integrations/discord/test` | COO / CEO | Gửi thẻ Embed kiểm tra kết nối tới kênh Discord ngay lập tức. |
| | `POST /api/v1/integrations/discord/report` | COO / CEO | Tổng hợp kết quả công việc 5 phòng ban & bức tranh Tài chính gửi báo cáo về Discord. |
| **Demo Tự động** | `POST /api/v1/demo/autopilot` | All | Kích hoạt **Kịch bản Demo Tự động** chạy trọn vẹn từ đầu đến cuối chỉ với 1 cú nhấp chuột. |
| | `POST /api/v1/demo/reset` | All | Khôi phục toàn bộ dữ liệu mẫu ban đầu sạch đẹp để sẵn sàng cho lượt thuyết trình mới. |

### 4.2. Luồng Tích hợp Liên thông (Backend ↔ AI Engine ↔ Discord)

```mermaid
sequenceDiagram
    actor User as COO Huỳnh Tuấn Anh / CEO Phạm Minh Dương
    participant FE as Frontend (Port 5100)
    participant BE as FastAPI ERP (Port 8100)
    participant AI as Hybrid AI (Gemini / Fallback)
    participant DB as SQLite Volume
    participant DC as Discord Webhook

    User->>FE: Nói lệnh: "Thiết kế tour Đà Nẵng 3 ngày 2 đêm"
    FE->>BE: POST /api/v1/tasks/voice-command
    BE->>DB: Tạo Task (Bước 1: Xuất việc -> Bước 2: Giao Sales Agent)
    BE-->>FE: SSE Update: Sales Agent [Đang xử lý - 25%]
    BE->>AI: Yêu cầu sinh lịch trình + báo giá tour Đà Nẵng 3N2Đ
    alt Có Gemini API Key & Mạng ổn định
        AI-->>BE: Kết quả sinh thực tế từ Google Gemini
    else Không có Key / Mất mạng lúc bảo vệ
        AI-->>BE: Kết quả từ Smart Simulation Engine (Lịch trình & Báo giá Đà Nẵng chi tiết)
    end
    BE->>DB: Cập nhật Bước 3 (Kiểm soát) -> Bước 4 (Hoàn thành) + Ghi nhận Doanh thu dự kiến
    BE-->>FE: SSE Update: Sales Agent [Hoàn thành - 100%] + Cập nhật Dashboard
    opt Đã bật tự động báo cáo Discord
        BE->>DC: POST Rich Embed (Màu xanh Sales, giờ hoàn thành, tóm tắt tour & báo giá)
    end
```

---

## 5. Thiết kế Giao diện Người dùng (UI/UX Layout & Luồng Tương tác)

Giao diện sử dụng **100% Tiếng Việt**, phong cách **Modern Enterprise Dashboard** sáng sủa, độ tương phản cao, font chữ **`Be Vietnam Pro`** đảm bảo không lỗi dấu trên mọi trình duyệt và dễ đọc từ khoảng cách xa trên máy chiếu giảng đường.

### 5.1. Bố cục Khung Điều hành Chung (Persistent App Shell)
1. **Thanh Header Quản trị (Top Navigation Bar):**
   * **Trái:** Logo **SmartTravel AI-ERP** + Badge trạng thái AI (`Gemini AI Live` màu xanh lá hoặc `Smart Simulation Active` màu xanh lam).
   * **Giữa:** Thẻ hiển thị **Quỹ Tiền Mặt Công Ty** nhảy số động theo thời gian thực (VD: `500.000.000 ₫`) & **Bộ chuyển vai trò 1 chạm**:
     * `[Đang thao tác: Phó GĐ (COO) Huỳnh Tuấn Anh]` ⇄ `[Chuyển sang: Giám đốc (CEO) Phạm Minh Dương]`.
   * **Phải:** Cụm 2 nút trình diễn chiến lược nổi bật:
     * Nút **"Chạy Kịch bản Demo Tự động"** (màu tím/xanh gradient).
     * Nút **"Quay & Xuất Video Demo"** (màu đỏ cam có đèn `REC` nhấp nháy khi đang ghi hình).
2. **Trung tâm Ra lệnh Giọng nói & Lệnh nhanh (Voice & Quick Command Dock):**
   * Nút **Micro thông minh** (bấm để nói tiếng Việt, hiển thị sóng âm và phụ đề câu nói theo thời gian thực) + Ô gõ lệnh tự nhiên.
   * Dải nút **Quick Actions 1 chạm** (dự phòng hoàn hảo khi hội trường ồn hoặc máy không có micro):
     * `🚀 Tất cả làm việc` | `🏖️ Thiết kế tour Đà Nẵng 3N2Đ` | `📣 Chiến dịch Marketing Hè` | `🚌 Điều phối Xe & HDV` | `💰 Chốt lương tháng này` | `📨 Gửi báo cáo Discord`.

### 5.2. Thiết kế Chi tiết 6 Tab Nghiệp vụ

* **Tab 1: Văn phòng AI Trực quan 2D (`Live Office Dashboard` - Mặc định khi mở web)**
  * **Khu vực Trái (70% màn hình) - Mặt bằng Văn phòng 2D:**
    * Tầng điều hành trên cùng: Phòng **Giám đốc Phạm Minh Dương** & Phòng **Phó Giám đốc Huỳnh Tuấn Anh**.
    * Sàn làm việc 5 Phòng ban bên dưới (Sales, Marketing, Operations, HR, Finance): Mỗi ô phòng có màu sắc thương hiệu riêng, Avatar AI chuyển động, nhãn trạng thái (`Sẵn sàng` → `Đang xử lý` → `Chờ duyệt` → `Hoàn thành`), **Thanh tiến độ (0% → 100%)** và tia sáng kết nối dữ liệu khi liên thông ERP. Nhấp vào bất kỳ phòng ban nào sẽ mở ngay popup xem kết quả vừa làm xong.
  * **Khu vực Phải (30% màn hình) - Nhật ký Chu trình Quản trị (Live Workflow Log):**
    * Hiển thị luồng sự kiện trực tiếp gắn thẻ rõ 4 giai đoạn: `[1. Xuất việc]` → `[2. Giao việc]` → `[3. Kiểm soát]` → `[4. Báo cáo kết quả]`.

* **Tab 2: Sản phẩm Công việc & Điều hành Tour (`Kết quả 5 Phòng ban`)**
  * Hiển thị danh sách thẻ kết quả đầu ra chi tiết của 5 AI Agents dưới dạng tài liệu nghiệp vụ chuyên nghiệp: Lịch trình tour từng ngày kèm bảng tính giá tour, bài content quảng cáo kèm hashtag, lệnh điều xe & danh sách HDV, báo cáo rà soát nhân sự, báo cáo đối soát thu chi.

* **Tab 3: Nhân sự, Nội quy & Văn hóa Doanh nghiệp (`HR & Văn hóa DN`)**
  * **Khối Văn hóa Doanh nghiệp:** Trình bày trang trọng **Tầm nhìn**, **Sứ mệnh**, và **5 Giá trị cốt lõi** của SmartTravel.
  * **Khối Nội quy Lao động & Khung Thưởng/Phạt:** Liệt kê các điều khoản nội quy, SLA công việc và mức thưởng KPI / mức phạt vi phạm (Khi ở vai trò **CEO Phạm Minh Dương**, nút *"Ban hành / Chỉnh sửa Nội quy"* được mở khóa).
  * **Khối Chấm công & Đánh giá KPI:** Bảng theo dõi ngày công, số lượng task hoàn thành, điểm KPI và nút ghi nhận thưởng/phạt trực tiếp.

* **Tab 4: Bảng lương Phân cấp & Phiếu lương (`Payroll thật`)**
  * **Thanh Trạng thái Quy trình Duyệt Lương 3 Bước:**
    * `Bước 1: HR Lập bảng lương` ➔ `Bước 2: Phó GĐ Huỳnh Tuấn Anh Kiểm tra` ➔ `Bước 3: Giám đốc Phạm Minh Dương Phê duyệt & Chi trả`.
  * **Bảng tính lương tự động:** Hiển thị đầy đủ các cột theo đúng công thức:
    `Lương cơ bản + Phụ cấp + Thưởng KPI - Phạt nội quy - Thuế/BH = Thực lĩnh`.
  * **Cơ chế khóa quyền minh bạch:** Nếu đang chọn vai trò COO Huỳnh Tuấn Anh, hệ thống cho bấm nút *"Xác nhận & Trình Giám đốc"*, còn nút *"Phê duyệt & Chi trả"* sẽ nhắc chuyển sang vai trò CEO Phạm Minh Dương (có nút chuyển nhanh 1 chạm ngay tại chỗ).
  * **Xuất Phiếu Lương (Payslip):** Sau khi duyệt, mỗi dòng nhân sự có nút **"Xem / Tải Phiếu Lương"** mở ra mẫu phiếu lương chuẩn doanh nghiệp Việt Nam có chữ ký xác nhận điện tử của Giám đốc Phạm Minh Dương, hỗ trợ tải file `.html` độc lập hoặc bấm In/Lưu PDF ngay trên trình duyệt.

* **Tab 5: Tài chính - Kế toán (`Quỹ & Lợi nhuận`)**
  * **4 Thẻ Chỉ số Tài chính lớn:** `Quỹ tiền mặt hiện tại`, `Tổng Thu (Doanh thu Tour)`, `Tổng Chi (Vận hành + Lương)`, `Lợi nhuận ròng (Net Profit)`.
  * **Biểu đồ Trực quan (Recharts):** Biểu đồ cột so sánh Thu - Chi - Lợi nhuận ròng và biểu đồ tròn cơ cấu chi phí (tự động biến đổi ngay khoảnh khắc CEO bấm chi trả lương!).
  * **Sổ cái Giao dịch:** Danh sách phiếu Thu (`PT-...`) và phiếu Chi (`PC-...`) có dấu thời gian và số dư sau giao dịch.

* **Tab 6: Tích hợp AI & Discord (`Cài đặt Hệ thống`)**
  * Khu vực nhập & lưu **Discord Webhook URL** + Nút **"Test Kết nối Discord"** + Nút **"Gửi Báo cáo Tổng hợp Ngay"** + Khung xem trước mẫu thẻ Discord Embed ngay trên giao diện.
  * Khu vực nhập & lưu **Google Gemini API Key** + Công tắc chọn chế độ Hybrid AI / Smart Simulation Fallback.
  * Nút **"Khôi phục Dữ liệu Gốc (Reset Demo)"** giúp đưa quỹ tiền mặt và bảng lương về trạng thái sẵn sàng trước khi lên thuyết trình.

### 5.3. Thiết kế Kỹ thuật Luồng Voice Command & Quay Video Demo
1. **Luồng Nhận diện Giọng nói Tiếng Việt (`useVoiceCommand.ts`):**
   * Sử dụng `window.SpeechRecognition || window.webkitSpeechRecognition` trên Chrome/Edge với cấu hình `lang = 'vi-VN'`, `continuous = false`, `interimResults = true`.
   * Khi người dùng nói xong, chuỗi văn bản tiếng Việt được hiển thị tức thì và gửi xuống `POST /api/v1/tasks/voice-command`.
   * Trường hợp trình duyệt không cấp quyền micro hoặc môi trường không có thiết bị thu âm, UI hiển thị thông báo thân thiện và hướng dẫn bấm thanh **Quick Actions 1 chạm** ngay bên cạnh để không bao giờ gián đoạn buổi bảo vệ.
2. **Luồng Quay & Xuất Video Demo Trực tiếp (`useScreenRecorder.ts`):**
   * Bấm **"Quay & Xuất Video Demo"** → Gọi `navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true, preferCurrentTab: true })`.
   * Khởi tạo `MediaRecorder` (ưu tiên `video/webm;codecs=vp9` hoặc `vp8`), thu các gói dữ liệu (`ondataavailable`) vào mảng bộ nhớ trên trình duyệt, hiển thị đồng hồ đếm thời lượng `REC 00:15`.
   * Khi bấm **"Dừng & Lưu Video"**, hệ thống tự động đóng gói `Blob`, tạo thẻ tải xuống với tên file định dạng `SmartTravel_AI_ERP_Demo_YYYYMMDD_HHMM.webm` lưu thẳng về thư mục Downloads của máy tính để nộp kèm báo cáo môn học.

---

## 6. Kế hoạch Đóng gói Docker Desktop & Quy hoạch Cổng Mạng

### 6.1. Kiểm chứng Quy hoạch Cổng Mạng (Tuân thủ Tuyệt đối)

> **CẢNH BÁO KIẾN TRÚC:** Hệ thống **TUYỆT ĐỐI KHÔNG** sử dụng bất kỳ cổng nào trong danh sách cấm trên máy Host: `3000`, `3001`, `3080`, `4000`, `4001`, `5432`, `5434`, `5435`, `6379`, `6380`.

| Thành phần | Tên Container / Resource | Cổng nội bộ Container | Cổng ánh xạ trên Host | Địa chỉ truy cập từ máy thật |
| :--- | :--- | :---: | :---: | :--- |
| **Frontend Web UI** | `smarttravel_frontend` | `80` (Nginx) | **`5100`** | `http://localhost:5100` |
| **Backend API & Docs** | `smarttravel_backend` | `8100` (Uvicorn) | **`8100`** | `http://localhost:8100` (`/docs`) |
| **Database SQLite** | Volume: `smarttravel_data` | File `/app/data/smarttravel.db` | *Không mở cổng* | Lưu bền vững trong Docker Volume |
| **Mạng nội bộ** | Network: `smarttravel_network` | Bridge driver | *Cô lập hoàn toàn* | Giao tiếp nội bộ giữa các container |

### 6.2. Thiết kế Cấu hình Docker & Xử lý Triệt để 3 Rủi ro Kỹ thuật

1. **Thiết kế `docker-compose.yml`:**
   * Khai báo `name: smarttravel_erp` ở dòng đầu tiên để gom nhóm gọn gàng trên giao diện **Docker Desktop** với prefix đồng nhất `smarttravel_`.
   * Service `smarttravel_backend`: build từ `./backend`, map `8100:8100`, mount volume `smarttravel_data:/app/data`, biến môi trường `TZ=Asia/Ho_Chi_Minh`, có `healthcheck` kiểm tra `/api/v1/health`.
   * Service `smarttravel_frontend`: build từ `./frontend` (truyền `VITE_API_BASE_URL=http://localhost:8100`), map `5100:80`, `depends_on` chờ backend khởi động khỏe mạnh.
2. **Giải pháp Không lỗi CORS giữa cổng `5100` và `8100`:**
   * Cấu hình `CORSMiddleware` trên FastAPI cho phép tường minh danh sách origin: `["http://localhost:5100", "http://127.0.0.1:5100"]`, mở đầy đủ `allow_methods=["*"]`, `allow_headers=["*"]` và `allow_credentials=True`.
   * Đồng thời cấu hình thêm block `/api/` reverse proxy dự phòng trong `frontend/nginx.conf` trỏ về `http://smarttravel_backend:8100/api/` để hệ thống hoạt động trơn tru trong mọi kịch bản gọi mạng.
3. **Giải pháp Không lỗi Font Tiếng Việt & Không mất dữ liệu khi Restart:**
   * **Tiếng Việt 100% Offline:** Mọi file mã nguồn lưu chuẩn `UTF-8`; HTML khai báo `<meta charset="UTF-8">`; cài đặt gói `@fontsource/be-vietnam-pro` trực tiếp trong `frontend/package.json` và import vào `main.tsx` để hiển thị chuẩn tiếng Việt hoàn toàn độc lập không cần mạng Internet; Nginx bật `charset utf-8;`; Python/FastAPI cấu hình `PYTHONIOENCODING=utf-8` và trả response JSON nguyên bản Unicode tiếng Việt.
   * **Lưu bền vững (Persistence) & Chống Lock DB:** Đường dẫn DB đặt cố định tại `/app/data/smarttravel.db` nằm trong Docker Named Volume `smarttravel_data`, kết hợp SQLite `WAL` + `timeout=30` + `busy_timeout=5000` + `asyncio.Lock()`. Khi gọi `docker compose restart` hoặc tắt/bật máy tính, toàn bộ cấu hình Discord Webhook, API Key, lịch sử công việc, bảng lương đã duyệt và số dư Quỹ tiền mặt đều được giữ nguyên vẹn 100%.

### 6.4. Sáu Ràng buộc Kỹ thuật Bắt buộc (Production Hardening Constraints)
1. **Chống lỗi SQLite `database is locked` khi 5 AI Agent chạy song song:**
   * Khởi tạo Engine SQLite với `connect_args={"check_same_thread": False, "timeout": 30}` và thực thi `PRAGMA journal_mode=WAL;`, `PRAGMA busy_timeout=5000;`, `PRAGMA foreign_keys=ON;` trên mọi kết nối.
   * Sử dụng `asyncio.Lock()` bảo vệ toàn bộ giao dịch ghi DB từ 5 AI Agents và các luồng tài chính/bảng lương; không giữ lock trong thời gian chờ I/O mạng bên ngoài.
2. **Đảm bảo Real-time SSE ổn định trên Docker + Nginx:**
   * Endpoint `/api/v1/events/stream` bắt buộc trả đầy đủ headers: `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`.
   * Trong `frontend/nginx.conf`, cấu hình `proxy_buffering off;` cho route `/api/`.
   * Ở Frontend (`useRealtimeERP.ts`), trang bị cơ chế tự động kết nối lại SSE và **fallback polling định kỳ mỗi 2 giây** khi SSE bị gián đoạn để Văn phòng 2D luôn mượt mà.
3. **An toàn tuyệt đối cho Hybrid AI (Gemini API + Smart Simulation Fallback):**
   * Mặc định sử dụng model tốc độ cao `gemini-2.5-flash` (cấu hình linh hoạt qua biến môi trường `GEMINI_MODEL`), khóa cứng `timeout=10` giây cho mọi truy vấn tới Gemini.
   * Mọi trường hợp thiếu Key, sai Key, hết hạn mức (quota), quá 10 giây hoặc mất mạng đều tự động chuyển tức thì sang **Smart Simulation Fallback** với dữ liệu nghiệp vụ lữ hành chi tiết, không bao giờ làm treo Agent.
4. **An toàn Giao dịch Bảng lương (Payroll) & Quỹ tiền mặt:**
   * API `POST /api/v1/payroll/{id}/ceo-approve` bắt buộc kiểm tra trạng thái hiện tại đúng bằng `COO_VERIFIED` (chặn tuyệt đối lỗi chi trả trùng lặp khi bấm đúp) và kiểm tra số dư Quỹ tiền mặt đủ thanh toán trước khi trừ quỹ.
   * API `POST /api/v1/demo/autopilot` được phép thực thi tuần tự trọn vẹn cả bước xác nhận của COO và phê duyệt chi trả của CEO mà không bị chặn bởi header `X-User-Role`.
5. **Nâng cấp Trải nghiệm Quay Video Demo, Auto-Pilot & Discord Toast:**
   * Trong `useScreenRecorder.ts`, bổ sung công tắc bật/tắt **"Ghi âm giọng thuyết minh (Micro)"** (trộn luồng âm thanh `getUserMedia({ audio: true })` qua Web Audio API nếu người dùng bật và máy có micro; tự động bỏ qua an toàn nếu không có micro).
   * Khi chạy **Kịch bản Demo Tự động**, hiển thị thanh **Banner tiến trình 4 bước** nổi trên màn hình và tự động chuyển tab thông minh (*Văn phòng 2D → Bảng lương duyệt 3 cấp → Biểu đồ Tài chính*).
   * Hiển thị **Toast thông báo nổi** ngay trên màn hình mỗi khi gửi báo cáo **Discord Webhook** thành công (kèm mã trạng thái HTTP và tóm tắt nội dung Embed).
6. **Font Tiếng Việt hoạt động 100% Offline:**
   * Đóng gói trực tiếp `@fontsource/be-vietnam-pro` vào `frontend/package.json` và nạp trong `src/main.tsx` để đảm bảo giao diện sắc nét 100% ngay cả khi thuyết trình ở phòng không có Internet.

### 6.3. Trải nghiệm Khởi chạy 1 Chạm trên Windows (`start.bat`)
File `start.bat` tại thư mục gốc sẽ tự động thực hiện tuần tự:
1. Kiểm tra Docker Desktop đã sẵn sàng chưa (`docker info`) — nếu chưa bật sẽ báo thông điệp tiếng Việt rõ ràng.
2. Tự động khởi tạo file `.env` từ `.env.example` nếu chạy lần đầu tiên.
3. Thực thi `docker compose up -d --build` để dựng `smarttravel_backend` (`8100`) và `smarttravel_frontend` (`5100`).
4. Đợi Backend phản hồi `/api/v1/health` thành công rồi tự động mở trình duyệt mặc định truy cập thẳng vào **`http://localhost:5100`**.

---

## 7. Lộ trình Triển khai (Phases) & Bộ Checklist Kiểm thử

### 7.1. Lộ trình Triển khai chia theo 5 Giai đoạn (Phases)

* **Phase 1 — Xây dựng Nền tảng Backend, Database SQLite & Seed Dữ liệu Doanh nghiệp:**
  * Khởi tạo cấu trúc thư mục `backend/`, cấu hình SQLite WAL mode, định nghĩa 6 bảng ORM Models và Pydantic Schemas.
  * Viết module `seed.py` nạp sẵn hồ sơ Giám đốc **Phạm Minh Dương**, Phó GĐ **Huỳnh Tuấn Anh**, 5 AI Agents, Quỹ tiền mặt khởi đầu `500.000.000 VNĐ`, Nội quy lao động, Văn hóa SmartTravel và dữ liệu chấm công/giao dịch mẫu.
* **Phase 2 — Phát triển Động cơ Nghiệp vụ AI-ERP, Payroll 3 Cấp & Tích hợp Discord:**
  * Xây dựng **Hybrid AI Service** (tích hợp Gemini API + bộ kịch bản Smart Simulation Fallback chuyên sâu ngành du lịch lữ hành Việt Nam).
  * Xây dựng bộ phân tích lệnh giọng nói tiếng Việt (`voice_parser.py`) và bộ điều phối chu trình 4 bước (`orchestrator_service.py`) kèm luồng SSE thời gian thực.
  * Hoàn thiện luồng tính lương, quy trình duyệt 3 bước (`HR -> COO -> CEO`), tự động khấu trừ Quỹ tiền mặt, xuất Phiếu lương HTML và gửi thẻ báo cáo **Discord Rich Embeds**.
  * Xây dựng kịch bản **Auto-Pilot Demo** chạy tự động toàn trình.
* **Phase 3 — Xây dựng Giao diện Frontend Tiếng Việt & Văn phòng AI 2D:**
  * Khởi tạo `frontend/` với React + TypeScript + Vite + TailwindCSS + Recharts + Font `Be Vietnam Pro`.
  * Phát triển Header Quản trị (Role Switcher COO/CEO, Quỹ tiền mặt động), Thanh Micro Voice Command (`Web Speech API`) + Quick Actions, và tính năng Quay & Xuất Video Demo (`MediaRecorder API`).
  * Hoàn thiện trọn vẹn 6 Tab: *Văn phòng AI 2D*, *Kết quả Công việc*, *Nhân sự & Nội quy/Văn hóa*, *Bảng lương & Phiếu lương*, *Tài chính - Kế toán*, và *Cài đặt AI/Discord*.
* **Phase 4 — Đóng gói Docker Desktop & Tự động hóa Khởi chạy (`5100` / `8100`):**
  * Viết `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.env.example`, `start.bat` và tài liệu hướng dẫn `README.md`.
* **Phase 5 — Kiểm thử Tích hợp Toàn diện (End-to-End Verification):**
  * Build thực tế trên Docker Desktop, kiểm tra toàn bộ API, giao diện, phân quyền, bảo toàn dữ liệu qua Volume và rà soát theo Checklist nghiệm thu.

### 7.2. Bộ Checklist Kiểm thử Trước khi Nộp bài & Bảo vệ

- [ ] **1. Kiểm thử Cổng mạng & Docker Desktop:**
  - [ ] Hai container `smarttravel_frontend` và `smarttravel_backend` lên trạng thái `Up (healthy)` bằng lệnh `start.bat`.
  - [ ] Truy cập mượt giao diện tại `http://localhost:5100` và Swagger API tại `http://localhost:8100/docs`.
  - [ ] Tuyệt đối không chạm vào bất kỳ cổng cấm nào (`3000, 3001, 3080, 4000, 4001, 5432, 5434, 5435, 6379, 6380`).
  - [ ] Không phát sinh bất kỳ lỗi CORS nào trong tab Console / Network của trình duyệt.
- [ ] **2. Kiểm thử Giao diện Tiếng Việt & Văn phòng AI 2D:**
  - [ ] Font tiếng Việt hiển thị đẹp, rõ dấu 100% ở mọi tiêu đề, biểu đồ, log và phiếu lương.
  - [ ] 5 Nhân viên AI trên mặt bằng Văn phòng 2D đổi trạng thái mượt mà (`Sẵn sàng → Đang xử lý → Chờ duyệt → Hoàn thành`), thanh tiến độ chạy từ 0% → 100% và log hiển thị đủ 4 bước (*Xuất việc → Giao việc → Kiểm soát → Báo cáo kết quả*).
- [ ] **3. Kiểm thử Voice Command & Quick Actions:**
  - [ ] Micro nhận diện tốt tiếng Việt và thực thi đúng các câu lệnh: *"Tất cả làm việc"*, *"Thiết kế tour Đà Nẵng 3 ngày 2 đêm"*, *"Chốt lương tháng này"*, *"Gửi báo cáo về Discord"*.
  - [ ] Thanh nút lệnh nhanh **Quick Actions 1 chạm** hoạt động tức thì khi không dùng micro.
- [ ] **4. Kiểm thử Phân quyền Lãnh đạo, Trả lương & Tài chính:**
  - [ ] Bảng Nội quy lao động & Văn hóa doanh nghiệp hiển thị đầy đủ; CEO **Phạm Minh Dương** cập nhật được nội quy.
  - [ ] Bảng lương tính đúng công thức: `Lương cơ bản + Phụ cấp + Thưởng KPI - Phạt nội quy/Thuế = Thực lĩnh`.
  - [ ] Đúng quy trình duyệt phân cấp: HR lập bảng → COO **Huỳnh Tuấn Anh** kiểm tra xác nhận → CEO **Phạm Minh Dương** bấm **Phê duyệt & Chi trả**.
  - [ ] Ngay khi CEO chi trả: Số dư **Quỹ tiền mặt** tự động trừ đúng bằng tổng thực lĩnh, Sổ cái ghi nhận phiếu Chi lương, Biểu đồ **Thu - Chi - Lợi nhuận ròng** cập nhật tức thì, và tải/in được **Phiếu lương** chi tiết.
- [ ] **5. Kiểm thử Hybrid AI, Discord Webhook & Lưu trữ Bền vững:**
  - [ ] Khi không nhập Gemini API Key (hoặc tắt Wi-Fi giả lập sự cố rớt mạng), hệ thống vẫn chạy mượt 100% nhờ **Smart Simulation Fallback** với nội dung tour/marketing/tài chính phong phú.
  - [ ] Khi nhập Gemini API Key, AI sinh nội dung thực tế chuẩn xác; khi nhập Discord Webhook URL, nút Test và tính năng đẩy thẻ báo cáo **Discord Embed** phân màu theo phòng ban hoạt động chính xác.
  - [ ] Chạy `docker compose restart`, mở lại `http://localhost:5100` kiểm tra toàn bộ dữ liệu (số dư quỹ, bảng lương đã trả, cấu hình Webhook) vẫn còn nguyên vẹn nhờ Docker Volume.
- [ ] **6. Kiểm thử Kịch bản Tự động & Xuất Video Demo:**
  - [ ] Nút **"Chạy Kịch bản Demo Tự động"** tự động trình diễn trọn vẹn luồng liên thông từ giao việc 5 phòng ban → chốt & chi trả lương → báo cáo Discord mà không cần can thiệp thủ công.
  - [ ] Nút **"Quay & Xuất Video Demo"** ghi lại được màn hình thao tác và tải thành công file video về máy tính, mở xem lại rõ nét.
