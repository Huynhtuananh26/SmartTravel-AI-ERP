# SmartTravel AI-ERP — Bản sao số Doanh nghiệp Lữ hành 5D

![SmartTravel AI-ERP 5D Preview](docs/preview-5d.png)

> **Đồ án Học phần:** Hội nhập và Quản trị Phần mềm Doanh nghiệp  
> **Trường:** Đại học Đại Nam (DNU) — **Lớp:** `CNTT 18-03`  
> **Giảng viên hướng dẫn:** Thầy **Lê Trung Hiếu**, Thầy **Nguyễn Thế Huy Hoàng**

### 👥 Thành viên Thực hiện — Nhóm 9

| Họ và tên | Mã sinh viên | Vai trò trên Hệ thống ERP | Trách nhiệm chính |
| :--- | :---: | :--- | :--- |
| **Phạm Minh Dương** | `1871020182` | **Giám đốc (CEO)** | Phê duyệt & chi trả Bảng lương (Bước 3), duyệt ngân sách, ký ban hành Nội quy & Văn hóa doanh nghiệp. |
| **Huỳnh Tuấn Anh** | `1871020057` | **Phó Giám đốc (COO)** | Ra lệnh Giọng nói, điều phối 5 phòng ban AI, thẩm định Bảng lương (Bước 2), đẩy báo cáo Discord & kiến trúc kỹ thuật. |

---

## ✨ Tính năng Nổi bật

1. **Bản sao số Doanh nghiệp 5D (5D Enterprise Digital Twin — 60 FPS & 100% Offline):**
   - Dựng bằng **Three.js thuần (`InstancedMesh`)**: Đại lộ ven biển, cổng chào phát sáng, 64 cao ốc đô thị, xe buýt 45 chỗ đón khách, vịnh du thuyền, máy bay thương mại và Trụ sở kính 6 khu vực có chế độ **Mở mái** quan sát nội thất chi tiết.
   - **Chiều 4D (Thời gian & Thời tiết):** Chuyển cảnh mượt giữa *Bình minh → Ban ngày → Hoàng hôn → Đêm Neon* (thắp sáng 500+ cửa sổ cao ốc & đèn đường) và mưa sao băng dữ liệu.
   - **Chiều 5D (Dữ liệu sống & Đa giác quan):** Cột biểu đồ Hologram KPI nổi theo số liệu thật, tia năng lượng Bezier, mưa đồng xu vàng & pháo hoa 3D khi chi trả lương, âm thanh Web Audio & giọng đọc AI tiếng Việt (`vi-VN`), chế độ **Cinema Fullscreen** và **Quay Video Demo kèm Micro** trực tiếp trên trình duyệt.
2. **5 Nhân viên AI Chuyên trách (5 Phòng ban cốt lõi):**
   - **Kinh doanh & Thiết kế Tour (`Sales`):** Thiết kế lịch trình tour theo ngày, chiết tính giá vốn & báo giá, tự động hạch toán tạm ứng hợp đồng.
   - **Marketing & Truyền thông (`Marketing`):** Viết bài quảng cáo Facebook Ads, kịch bản TikTok/Reels & dự toán KPI.
   - **Điều hành & Tài nguyên (`Operations`):** Điều phối xe Universe 45 chỗ, phân công HDV và khóa quỹ phòng khách sạn/resort.
   - **Hành chính - Nhân sự (`HR`):** Quản lý chấm công 26 ngày, kiểm tra tuân thủ Nội quy lao động và chấm điểm KPI.
   - **Tài chính - Kế toán (`Finance`):** Quản lý Quỹ tiền mặt, Sổ cái Thu–Chi, Lợi nhuận ròng, tính lương & xuất Phiếu lương.
3. **Ra lệnh Giọng nói Tiếng Việt & Chu trình 4 Bước:**
   - Nhận diện giọng nói tiếng Việt trực tiếp (`Web Speech API`) kèm thanh **Quick Actions 1 chạm** dự phòng hội trường ồn, thực thi khép kín theo 4 bước: *Xuất việc → Giao việc → Kiểm soát → Báo cáo kết quả*.
4. **Văn hóa Doanh nghiệp, Nội quy Lao động & Quy trình Duyệt Lương 3 Cấp:**
   - Số hóa Tầm nhìn, Sứ mệnh, Giá trị cốt lõi & khung thưởng/phạt theo Nội quy.
   - Công thức lương chuẩn: `Lương cơ bản + Phụ cấp + Thưởng KPI − Phạt nội quy − Thuế/BH = Thực lĩnh`.
   - Kiểm soát phân quyền chặt chẽ: **HR lập bảng → COO Huỳnh Tuấn Anh kiểm tra → CEO Phạm Minh Dương phê duyệt & chi trả** (chống chi trả trùng lặp, tự trừ Quỹ tiền mặt, cập nhật biểu đồ Tài chính & xuất **Phiếu lương `.html` / PDF**).
5. **Hybrid Gemini AI + Smart Simulation Fallback:**
   - Hỗ trợ `gemini-2.5-flash` (timeout cứng `10s`); tự động chuyển tức thì sang kho **Smart Simulation Fallback** chi tiết khi chưa có API Key, hết quota hoặc mất mạng.
6. **Báo cáo Tự động Discord Webhook Real-time:**
   - Tự động gửi thẻ **Discord Rich Embed** phân màu theo phòng ban mỗi khi hoàn thành công việc, khi CEO duyệt chi lương hoặc khi chạy **Kịch bản Demo Tự động (Auto-Pilot)**.

---

## 🐳 Quy hoạch Cổng Docker Desktop

Hệ thống được cấu hình cô lập cổng mạng, **không dùng các cổng phổ biến dễ xung đột** (`3000`, `4000`, `5432`, `6379`...):

| Thành phần | Container | Cổng Host | Địa chỉ Truy cập | Ghi chú Lưu trữ & Công nghệ |
| :--- | :--- | :---: | :--- | :--- |
| **Frontend Web UI** | `smarttravel_frontend` | **`5100`** | http://localhost:5100 | React 18 + TypeScript + Three.js + Font `Be Vietnam Pro` 100% Offline (Nginx `proxy_buffering off`) |
| **Backend API** | `smarttravel_backend` | **`8100`** | http://localhost:8100/docs | Python 3.11 + FastAPI + SSE Real-time + Swagger OpenAPI |
| **Database** | Volume `smarttravel_data` | *Không mở cổng* | `/app/data/smarttravel.db` | SQLite 3 chế độ `WAL` + `asyncio.Lock()` bảo toàn dữ liệu khi restart |

---

## 🚀 Hướng dẫn Cài đặt & Chạy Nhanh (1 Chạm)

### Yêu cầu
- Đã cài đặt và mở sẵn **Docker Desktop**.

### Các bước thực hiện
1. **Clone repository:**
   ```bash
   git clone https://github.com/Huynhtuananh26/SmartTravel-AI-ERP.git
   cd SmartTravel-AI-ERP
   ```
2. **Tạo file cấu hình môi trường `.env`:**
   ```bash
   # Trên Linux/macOS hoặc Git Bash:
   cp .env.example .env
   # Hoặc trên Windows PowerShell: Copy-Item .env.example .env
   ```
   *(Tùy chọn)* Mở `.env` để điền `DISCORD_WEBHOOK_URL` hoặc `GEMINI_API_KEY` của bạn. Nếu để trống, hệ thống vẫn chạy mượt 100% ở chế độ **Smart Simulation**.
3. **Khởi chạy hệ thống:**
   - **Cách 1 (Windows 1 chạm):** Nhấp đúp file **`start.bat`** (tự kiểm tra Docker, tạo `.env`, build container và tự mở trình duyệt).
   - **Cách 2 (Dòng lệnh):**
     ```bash
     docker compose up -d --build
     ```
4. Truy cập giao diện tại **http://localhost:5100** và tài liệu API tại **http://localhost:8100/docs**.
