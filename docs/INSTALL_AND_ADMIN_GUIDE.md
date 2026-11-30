# BetterThanWolves: Paper Edition 26.3 — Hướng Dẫn Cài Đặt & Quản Trị

## 1. Yêu Cầu Hệ Thống
- **Server:** Paper 26.3 (Java 21+)
- **Database:** SQLite (tích hợp sẵn, không cần cài thêm) hoặc MySQL 8+ / MariaDB 10.6+
- **Tương thích Bedrock (tùy chọn):** Geyser-Spigot + Floodgate 2.2+

## 2. Biên Dịch Thành File JAR
```bash
./gradlew clean shadowJar
```
File JAR đầu ra nằm tại: `build/libs/BetterThanWolves-1.0.0-Paper-26.3.jar`

## 3. Cài Đặt Lên Server
1. Sao chép file JAR vào thư mục `plugins/`.
2. Khởi động máy chủ để sinh `plugins/BetterThanWolves/config.yml`, `messages_vi.yml`, `messages_en.yml` và `betterthanwolves.db`.
3. (Tùy chọn) Chuyển `database.type: mysql` trong `config.yml` nếu dùng mạng lưới nhiều server.

## 4. Quy Tắc Sinh Tồn (Không Hardcore)
- Người chơi chết hồi sinh bình thường tại giường/spawn.
- **Không** xóa Age, không xóa công nghệ đã mở khóa, không xóa nhiệm vụ và không khóa tài khoản.
- Hỗ trợ bật `survival.keep-inventory: true` hoặc sử dụng gamerule `keepInventory` của server.

## 5. Danh Sách Lệnh
### Người chơi (`btw.use`)
- `/btw menu` — Mở bảng điều khiển tổng hợp (Java & Bedrock 1-chạm)
- `/btw guide` — Sách hướng dẫn tiến trình & sơ đồ cơ khí
- `/btw age` — Xem tiến độ 5 Age và điều kiện mở khóa
- `/btw machines` — Danh sách 20 máy móc và thông số năng lượng
- `/btw recipes` — Tra cứu công thức chế tạo nhiều bước
- `/btw quests` — Theo dõi nhiệm vụ đang làm và nhận thưởng
- `/btw stats` — Thống kê sản lượng nhà máy

### Quản trị (`btw.admin`)
- `/btw admin give <player> <item_id> [amount]`
- `/btw admin unlock <player> <age 1-5>`
- `/btw admin reset <player>`
- `/btw admin reload`
- `/btw admin machine inspect`
- `/btw admin debug` — Hiển thị báo cáo Profiler thời gian tick từng module
- `/btw admin backup` — Tạo bản sao lưu SQLite tức thì
