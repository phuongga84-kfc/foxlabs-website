# FoxLabs Student Space

Ứng dụng quản lý lớp học FoxLabs gồm API NestJS và giao diện React/Vite trong cùng npm workspace.

## Yêu cầu

- Node.js 20 trở lên và npm
- MongoDB có thể truy cập từ máy chạy API

## Chạy local

1. Sao chép `.env.example` thành `.env` và cấu hình MongoDB. `MONGODB_DATABASE` mặc định là `foxlabs`; nếu MongoDB yêu cầu đăng nhập, điền username/password.
2. Đặt `JWT_SECRET` thành chuỗi ngẫu nhiên dài (ít nhất 32 ký tự).
3. Chạy `npm install`, sau đó `npm run create-admin` để tạo tài khoản admin đầu tiên.
4. Chạy `npm run dev`. API chạy ở `http://localhost:3000/api`, giao diện ở `http://localhost:5173`.

## Các lệnh

- `npm run dev` — chạy API và giao diện
- `npm run build` — build cả hai ứng dụng
- `npm run create-admin` — tạo admin bằng thông tin nhập trong terminal

BCS tự đăng ký từ màn hình đăng nhập. File mẫu Excel `.xlsx` tải trong trang danh sách lớp; mã sinh viên phải duy nhất trong mỗi lớp. Tài khoản và lớp được lưu trong database `foxlabs` để các dịch vụ nội bộ có thể tích hợp sau này.

## API

API dùng tiền tố `/api`. Nhóm endpoint gồm `/auth`, `/classes`, `/classes/:classId/students`, `/classes/:classId/funds`, `/funds/:fundId/transactions`, `/funds/:fundId/rounds`, `/funds/:fundId/dashboard`, `/funds/:fundId/export` và `/admin/accounts/bcs`. Request cần gửi JWT bằng header `Authorization: Bearer <token>`, ngoại trừ đăng ký và đăng nhập.

Tài khoản BCS mới cần cung cấp họ tên. Dữ liệu quỹ dùng MongoDB database `foxlabs`, trong các collection `funds`, `fund_transactions`, `fund_rounds` và `fund_payments`. Đánh dấu một khoản đóng là đã nộp sẽ tạo giao dịch thu được liên kết với khoản đó; bỏ đánh dấu sẽ gỡ giao dịch được tạo tự động. File Excel xuất từ quỹ có ba trang tính: Giao dịch, Đợt đóng quỹ và Dashboard.
