# Cập nhật Apps Script sổ điểm lớp 11: gửi bù Cổng, phản tư

App bản mới vẫn chạy được với Apps Script cũ. Riêng phần gửi bù thì cần Apps Script mới mới chạy.

## Những thay đổi trong Apps Script (file `Mã.gs` của Sheet "Kết quả App Ôn luyện tin THPT")

1. **`doPost`**: thay `lock.waitLock(20000);` bằng `if (!lock.tryLock(28000)) return ContentService.createTextOutput("ban");`, và thêm `if (d.loai === "bu") return ghiBu(d);` ngay sau dòng `const d = JSON.parse(...)`.
2. **`ghiSuKien`**: thay bằng bản mới trong `gui-bu.gs` (phần đầu). Bản mới bỏ qua lượt gửi trùng và thay dòng gửi bù bằng dòng thật khi dòng thật tới.
3. **`docGV`**: mỗi em có thêm `cg` (Cổng, tem từng bài lấy từ cột "Dữ liệu app" ở Tiến độ), và `congDat` tính cả dữ liệu này.
4. **`onOpen`**: thêm mục menu `📥 Gửi bù Cổng, phản tư từ Tiến độ`.
5. Dán thêm toàn bộ phần còn lại của `gui-bu.gs` vào cuối file.

## Sau khi dán

1. Bấm 💾 Lưu.
2. Vào **Triển khai → Quản lý các lượt triển khai → ✏️ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai**. Link `/exec` vẫn giữ nguyên.
3. Mở lại Sheet, chọn menu **Chinh phục Tin 11 → 📥 Gửi bù Cổng, phản tư từ Tiến độ**. Lần đầu chạy, Google sẽ hỏi quyền, cô bấm Cho phép.
