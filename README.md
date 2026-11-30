# BetterThanWolves — Paper Edition 26.3

Plugin Minecraft Paper 26.3 chuyển thể trọn vẹn chiều sâu sinh tồn, chế tạo đa công đoạn, năng lượng cơ học độc lập, 20 máy móc công nghiệp, 5 kỷ nguyên công nghệ, nông nghiệp Hemp, chăn nuôi, cùng **GitHub CI/CD**, **Auto Resource Pack (Java & Bedrock)** và **Resource Lobby**.

## Cấu trúc Repository
```text
BetterThanWolves/
├── .github/workflows/   # build.yml, release.yml, test.yml
├── src/                 # Java 21 source & JUnit 5 tests
├── resourcepack/
│   ├── java/            # Java Edition Resource Pack (CustomModelData + Animations)
│   └── bedrock/         # Bedrock Edition Resource Pack (.mcpack for Geyser)
├── scripts/             # package-resourcepacks.sh
├── docs/                # INSTALL_AND_ADMIN_GUIDE.md
├── build.gradle.kts
├── settings.gradle.kts
└── LICENSE
```

## Tải File JAR Không Cần Tự Biên Dịch
1. Mở tab **Actions** trên GitHub -> chọn lần chạy mới nhất của **Build & Package BetterThanWolves** -> tải `BetterThanWolves.jar` hoặc `BetterThanWolves-1.0.0.jar`.
2. Hoặc tạo Git Tag `git tag v1.0.0 && git push origin v1.0.0` để GitHub Actions tự chạy test, đóng gói JAR + Java/Bedrock Resource Packs + SHA-1 và tạo **GitHub Release**.

## Quy Trình Resource Lobby
Người chơi vào server -> Lưu vị trí cũ -> Tự động gửi Resource Pack -> Dịch chuyển đến `btw_resource_lobby` -> Khóa toàn bộ tương tác/dịch chuyển -> Xác minh trạng thái tải thành công -> Nhấn nút **XÁC NHẬN VÀO GAME** -> Khôi phục vị trí cũ an toàn.
