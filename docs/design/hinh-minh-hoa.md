# Ảnh minh họa của dự án

Tệp này ghi **ảnh nào từ đâu ra, dùng ở đâu, và ảnh có đáng tin đến mức nào**. Cần khi nộp báo cáo, vì môn học thường hỏi phần nào do AI làm.

## 1. Nguồn gốc (nói thật)

| Nhóm ảnh | Số lượng | Ai làm | Nằm ở đâu |
| --- | --- | --- | --- |
| **Ảnh vẽ minh họa của Gemini** | 30 | Claude viết mô tả (prompt) cho từng ảnh. Người điều phối (Thái Thiên Duy) chạy mô tả trên Gemini rồi đưa ảnh về. Claude chỉ nén và gắn vào trang. | Bản gốc: `docs/design/gemini/`. Bản dùng cho web: `public/illustrations/` |
| Ảnh trạng thái rỗng, lỗi 404/500, logo, biểu tượng, wireframe | khoảng 20 | AI-1 | `docs/design/`, một phần ở `public/illustrations/` |
| Ảnh chụp màn hình thật | 20 | Chụp bằng Playwright từ bản `next build` | `docs/screenshots/` |

**Điều cần nhớ:**

- Ảnh Gemini chỉ để **trang trí và giải thích ý**. Chúng không phải dữ liệu. Có ảnh vẽ chi tiết chưa đúng với thực tế (ví dụ hình sóng, biểu tượng nhỏ). Đừng dùng một ảnh vẽ làm bằng chứng cho một con số. Trang `/gioi-thieu` có ghi chú này ở cuối.
- Ảnh nhỏ chỉ để trang trí có `alt=""` để trình đọc màn hình bỏ qua; ý nghĩa nằm ở chữ bên cạnh. Ảnh rộng minh họa một ý (sơ đồ vòng điều khiển, ví dụ ẩn danh, các ảnh ở `/gioi-thieu`) có `alt` mô tả bằng tiếng Việt.
- **Nội dung chữ của các prompt chưa được lưu trong kho mã.** Nó nằm trong lịch sử trò chuyện với Claude. Nếu giảng viên yêu cầu nộp prompt, hãy chép từ lịch sử đó vào tệp mới, đừng viết lại theo trí nhớ.
- Chưa kiểm tra giấy phép sử dụng của ảnh do Gemini tạo theo điều khoản hiện hành của Google. Hãy tự đọc trước khi công bố bản triển khai công khai.

## 2. Danh mục 30 ảnh Gemini

Cột "Bản web" cho biết định dạng và dung lượng sau khi nén. Mỗi tệp phải ≤ 300 KB; `src/components/app/illustrations.test.ts` kiểm tra điều này và kiểm tra mỗi tệp có được dùng ở ít nhất một nơi trong mã.

### Đợt 1 (15 ảnh)

| Tệp (bỏ đuôi) | Vẽ gì | Bản web | Dùng ở đâu |
| --- | --- | --- | --- |
| `hero-trang-chu` | Sóng dao động tắt dần phát sáng trên nền tối, hai người ngồi trước laptop | webp, 22 KB | Đầu trang chủ |
| `vong-dieu-khien-robot` | Đích, bộ điều khiển, tay robot và vòng phản hồi từ cảm biến | webp, 21 KB | Phần "Một Run là gì?" |
| `buoc-1-tai-csv` | Khay nhận tệp bảng, mũi tên đi lên | png, 157 KB | Bước 1 ở trang chủ |
| `buoc-2-kiem-tra` | Kính lúp trên bảng số liệu và dụng cụ sửa | png, 265 KB | Bước 2 ở trang chủ |
| `buoc-3-chi-so` | Máy hiện sóng có đồng hồ đo | png, 193 KB | Bước 3 ở trang chủ |
| `buoc-4-so-sanh` | Hai máy hiện sóng chồng đường | png, 214 KB | Bước 4 ở trang chủ |
| `vai-tro-sinh-vien` | Sinh viên ngồi với laptop và các thẻ dữ liệu | png, 217 KB | "Dành cho ai" ở trang chủ |
| `vai-tro-giang-vien` | Giảng viên bên bảng có các chấm dữ liệu | png, 181 KB | "Dành cho ai" ở trang chủ |
| `an-danh-nhom` | Dãy hình đại diện đeo mặt nạ, một hình người thật, có khiên | webp, 28 KB | "Công bằng và riêng tư" ở trang chủ |
| `y-tuong-nhom-lech-xa` | Đám chấm gọn gàng và một chấm có cờ nằm xa | webp, 10 KB | "Công bằng và riêng tư" ở trang chủ |
| `empty-no-group` | Người xung quanh dấu cộng, bên cạnh tấm vé có chìa khóa (mã mời) | png, 83 KB | Trạng thái "chưa có nhóm" ở `/groups` |
| `ban-lab` | Bàn thí nghiệm: laptop, vi điều khiển, servo, đồng hồ đo, sổ tay | chỉ có bản gốc | Dự phòng cho báo cáo và slide |
| `csv-ban-thanh-sach` | Bảng bẩn qua phễu thành bảng sạch rồi ra đồ thị | chỉ có bản gốc | Dự phòng cho báo cáo và slide |
| `lam-viec-voi-ai` | Người ngồi ghép mảnh xếp hình với các nhân vật AI nhỏ | chỉ có bản gốc | Dự phòng cho phần "làm việc với AI" của báo cáo |
| `nen-slide` | Nền tối, sóng tắt dần bên trái rồi thành đường phẳng | chỉ có bản gốc | Nền slide |

### Đợt 2 (15 ảnh)

| Tệp (bỏ đuôi) | Vẽ gì | Bản web | Dùng ở đâu |
| --- | --- | --- | --- |
| `dang-nhap` | Cuốn sổ thí nghiệm có khóa và chìa | png, 285 KB | Bên phải trang đăng nhập (ẩn trên điện thoại) |
| `empty-compare` | Hai máy hiện sóng với mũi tên hai chiều | png, 139 KB | Trang So sánh khi chưa chọn đủ Run |
| `empty-no-comments` | Bong bóng thoại và cây bút | png, 129 KB | Phần Bình luận khi chưa có bình luận |
| `empty-no-flagged` | Khiên có dấu tích và hàng chấm đều | png, 92 KB | Trang bài của giảng viên khi hệ thống chưa thấy nhóm nào lệch |
| `upload-thanh-cong` | Hộp thư nhận bảng có dấu tích | png, 195 KB | Báo cáo chất lượng khi tệp đọc được |
| `upload-loi-csv` | Bảng có dấu cảnh báo và cờ lê | png, 187 KB | Báo cáo chất lượng khi tệp có lỗi |
| `tinh-nang-zoom` | Máy hiện sóng có kính lúp | png, 190 KB | Thẻ "Thu phóng và hai con trỏ" ở trang chủ |
| `tinh-nang-bang-so-lieu` | Máy hiện sóng đổi qua bảng số, có loa | png, 113 KB | Thẻ "Bảng số liệu thay thế đồ thị" ở trang chủ |
| `tinh-nang-che-do-toi` | Máy hiện sóng một nửa mặt trời một nửa mặt trăng | png, 190 KB | Thẻ "Giao diện sáng và tối" ở trang chủ |
| `kien-truc-he-thong` | Laptop, khiên, đám mây có đồng hồ, cơ sở dữ liệu | webp, 16 KB | `/gioi-thieu`, phần "Hệ thống gồm những phần nào" |
| `quyen-sinh-vien-giang-vien` | Sinh viên và giảng viên hai bên tủ hồ sơ | webp, 27 KB | `/gioi-thieu`, phần "Ai được làm gì" |
| `kiem-thu-tu-dong` | Bảng kiểm, các vòng tròn và robot bắt lỗi | webp, 32 KB | `/gioi-thieu`, phần "Kiểm thử tự động" |
| `trien-khai-dam-may` | Laptop, tên lửa, đám mây, cơ sở dữ liệu, quả địa cầu | webp, 24 KB | `/gioi-thieu`, phần "Triển khai" |
| `huong-phat-trien` | Tay robot sáu khớp với sáu đường sóng, bản đồ nhiệt, bản đồ cực–zero, lá cờ | webp, 39 KB | `/gioi-thieu`, phần "Hướng phát triển" |
| `nen-cam-on` | Nền tối, sóng tắt dần về đường phẳng có một chấm sáng | webp, 7 KB | Khung kêu gọi ở cuối trang chủ |

## 3. Thêm hoặc đổi ảnh

1. Đặt ảnh gốc vào `docs/design/gemini/` (giữ nguyên để làm lại được).
2. Nén cho web: ảnh rộng 16:9 dùng WebP (các ảnh hiện có đều dưới 40 KB), ảnh vuông nền trong suốt dùng PNG 640×640. Mỗi tệp phải ≤ 300 KB.
3. Đặt vào `public/illustrations/`, dùng bằng `next/image` với `alt=""` (ảnh chỉ để trang trí) hoặc `alt` mô tả (ảnh minh họa một ý), và khai `width`, `height` thật để trang không bị nhảy bố cục.
4. Chạy `npm test`. Bài kiểm tra `illustrations.test.ts` sẽ báo nếu ảnh quá nặng hoặc không được dùng ở đâu.
5. Ghi ảnh mới vào bảng ở trên.

Trong chế độ tối, ảnh rộng nền sáng được làm dịu bằng `dark:brightness-90`; ảnh vuông nền trong suốt (nét vẽ tối) được làm sáng bằng `dark:brightness-150` để nét không chìm vào nền tối.
