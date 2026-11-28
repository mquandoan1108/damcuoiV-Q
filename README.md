# Đám Cưới Tụi Mình — Anh Quân & Chị Vy

Ứng dụng lập kế hoạch đám cưới dành cho anh Quân & chị Vy: theo dõi ngân sách, định lượng tự động theo số bàn tiệc, biểu đồ phân bổ chi phí, checklist tiến độ và trợ lý tư vấn đám cưới.

## Tính năng chính
- **Tổng quan & Biểu đồ**: Theo dõi tổng dự toán, thực chi, cân đối sau tiền mừng và biểu đồ tỷ trọng theo từng nhóm hạng mục.
- **Dự toán & Định lượng**: Chỉnh sửa trực tiếp số lượng, đơn giá, thực chi (tự động định dạng dấu `.` và cập nhật liên tục), tự đồng bộ các mục tính theo số bàn, xuất file Excel/CSV.
- **Checklist tiến độ**: Quản lý công việc theo từng giai đoạn chuẩn bị và người phụ trách.
- **Trợ lý đám cưới của anh Quân và chị Vy**: Tư vấn chi tiết dựa trên số liệu thực tế của kế hoạch hiện tại.

## Chạy cục bộ (đầy đủ cả Trợ lý AI)
1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Tạo file `.env` từ `.env.example` và điền `GEMINI_API_KEY`:
   ```env
   PORT=3000
   GEMINI_API_KEY=your_api_key_here
   ```
3. Khởi động máy chủ:
   ```bash
   npm start
   ```
   Sau đó mở `http://localhost:3000`.
