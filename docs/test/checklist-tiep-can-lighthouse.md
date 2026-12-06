# Kiểm tra khả năng truy cập và đo Lighthouse

Thực hiện trên bản tích hợp với dữ liệu đại diện. Ghi kết quả quan sát cho từng mục.

## Kiểm tra tay

- [ ] **Bàn phím.** Dùng Tab và Shift+Tab đi hết thanh điều hướng, tab, nút, ô chọn cột và vùng bình luận theo thứ tự dễ theo dõi. Thử Enter hoặc Space để bấm và Esc để đóng menu/hộp thoại. Sau khi đóng, kiểm tra tiêu điểm trở về nút đã mở.
- [ ] **Vùng tải CSV.** Dùng nút **Chọn tệp CSV** bằng bàn phím. Rà nhãn từng phép gán, đơn vị thời gian và thông báo lỗi được liên kết với trường tương ứng.
- [ ] **Trình đọc màn hình.** Dùng NVDA hoặc VoiceOver. Nghe tiêu đề, tên nút, nhãn cột, trạng thái tải và lỗi. Mở **Bảng số liệu** để kiểm tra cách đọc các mẫu và đơn vị.
- [ ] **Đồ thị.** Kiểm đường tín hiệu được phân biệt bằng nhãn và kiểu nét. Kiểm tra đường dẫn đến mẫu đo hoặc kết quả bằng chữ khi đồ thị dùng thao tác chuột.
- [ ] **Trạng thái.** Kiểm tra cờ **Nghi ngờ** và các mức chất lượng bằng biểu tượng có nhãn, có ghi chú đọc được khi dùng bàn phím.
- [ ] **Tương phản.** Rà chữ, trạng thái, viền tiêu điểm và nét trên Scope, Tối và Báo cáo. Mốc WCAG AA cho chữ thông thường là 4,5:1 và cho chữ lớn là 3:1. [W3C · Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)
- [ ] **Kích thước chữ.** Rà nhãn và đơn vị ở kích thước mặc định rồi phóng to tới 200%. Kiểm tra nút, chú giải và trường nhập vẫn đọc và thao tác được. [W3C · Resize Text](https://www.w3.org/TR/WCAG22/#resize-text)

## Đo Lighthouse

Mục tiêu trên từng trang là Accessibility ≥ 90 và Performance ≥ 80. Dùng bản triển khai hoặc bản build đại diện. Đăng nhập tài khoản thử có quyền xem cả ba trang rồi mở đúng dữ liệu đã chuẩn bị.

1. Mở từng trang trong Chrome. Trong DevTools, chọn **Lighthouse**, chế độ **Navigation** và thiết bị **Desktop** cho ba wireframe desktop.
2. Chọn **Accessibility** và **Performance**, rồi chạy **Analyze page load**. Xác nhận báo cáo thuộc đúng URL và trang được đo là màn hình dự kiến.
3. Lưu báo cáo, ghi môi trường, commit, dữ liệu, vai trò và hai điểm. Nếu điểm dao động, đo lại cùng điều kiện và lưu các lần chạy.
4. Rà từng mục chưa đạt, sửa trong bản tích hợp và đo lại bằng cùng bộ dữ liệu.

[Chrome DevTools · Lighthouse](https://developer.chrome.com/docs/devtools/lighthouse)

### Kết quả đo trên bản chạy ở máy (03/12/2026)

Công cụ: Lighthouse 13.6.0 với Chrome for Testing 158.0.8127.88 (không giao diện), bản `next build` chạy ở `localhost`, PostgreSQL 16 ở máy, dữ liệu demo (đã qua nhiều lần chạy kiểm thử nên có thêm dữ liệu), đăng nhập `sv1@example.com`. **Chưa phải bản triển khai** nên chưa có độ trễ mạng. Máy đo có 2 nhân CPU nên điểm điện thoại giả lập dao động theo từng lần đo.

Sáu trang được đo đầy đủ (lần đo cuối). Mục tiêu của trang W1–W3: Accessibility ≥ 90, Performance ≥ 80.

| Trang | Accessibility (desktop / điện thoại) | Performance, desktop | Performance, điện thoại | TBT điện thoại |
| --- | --- | --- | --- | --- |
| Trang chủ `/` | 100 / 100 | **100** | **95** | 220 ms |
| Giới thiệu `/gioi-thieu` | 100 / 100 | **100** | **98** | 160 ms |
| W1 · Bài thí nghiệm (TRACKING) | 100 / 100 | **99** | **93** | 310 ms |
| W2 · Chi tiết Run (TRACKING) | 100 / 100 | **100** | **78** ⚠ | 960 ms |
| W2 · Chi tiết Run (STEP, có mô hình) | 100 / 100 | **100** | **82** | 740 ms |
| W3 · So sánh | 100 / 100 | **100** | **81** | 770 ms |

Best Practices là 100 ở cả 12 lần đo. Không có lỗi console và trang nào cũng đúng tiêu đề.

"Điện thoại" là cấu hình mặc định của Lighthouse (màn hình hẹp, CPU chậm gấp 4 lần, mạng 4G chậm).

**Điều chưa đạt, nói thẳng:** trang W2 · Chi tiết Run (TRACKING) trên điện thoại giả lập đạt **78**, dưới mục tiêu 80. Ba lần đo hợp lệ gần nhất cho 78–84, nên đây là trang sát ngưỡng chứ không phải trang đạt chắc chắn. Nguyên nhân chính là thời gian chặn luồng chính: dựng React (khoảng 0,9 giây ở CPU chậm gấp 4 lần) và nạp thư viện ECharts (khoảng 551 KB, nén còn khoảng 187 KB). Nhóm **chưa** tối ưu thêm (ví dụ chia nhỏ gói ECharts hay tải trình xem Scope sau).

Diễn biến để đối chiếu: sau khi thêm các đồ thị mới (toàn lớp, Bode, cực–zero, đường mô hình), điểm điện thoại của 4 trang rơi xuống 77–79 (TBT 900–1150 ms). Sau khi cho đồ thị chỉ vẽ khi cuộn tới gần (`MiniPlot` dùng `IntersectionObserver`), các trang là: bài 93–96, Run (TRACKING) 78–84, Run (STEP) 82–84, so sánh 81–84. Đồ thị lười không làm mất nội dung bản in: trang báo cáo vẽ ngay tất cả (có kiểm thử).

Điểm SEO là 100 ở hai trang công khai và 66 ở các trang cần đăng nhập. Đó là có chủ ý: `robots.txt` chặn lập chỉ mục chúng, nên Lighthouse báo "Page is blocked from indexing".

**Khả năng truy cập ở cả hai chế độ sáng và tối:** 18 trang × 2 chế độ = **36 lần đo, tất cả đạt 100** (chỉ chạy hạng mục Accessibility, desktop). Ở mỗi lần đo đã kiểm địa chỉ cuối cùng đúng trang cần đo, và với chế độ tối đã kiểm màu nền trong ảnh chụp toàn trang là tối.

| Nhóm trang | Trang | Sáng | Tối |
| --- | --- | --- | --- |
| Chưa đăng nhập | `/`, `/gioi-thieu`, `/login`, `/signup` | 100 | 100 |
| Sinh viên | `/tasks`, `/groups`, `/account`, bài TRACKING, bài STEP, nộp Run, chi tiết Run (TRACKING và STEP), báo cáo để in, so sánh | 100 | 100 |
| Giảng viên | `/tasks`, bài TRACKING, bài STEP, `/tasks/new` | 100 | 100 |

Ghi chú về cách đo chế độ tối: lần đầu đo bằng cờ trình duyệt không thật sự bật chế độ tối (ảnh chụp toàn trang vẫn nền trắng). Cách làm đúng là đặt `cln-theme=dark` vào `localStorage` trong một trình duyệt dùng chung rồi chạy Lighthouse với `--port` và `--disable-storage-reset`. Cách này đã bắt được lỗi thật: chữ "tốt hơn", "nghi ngờ" và thông báo lỗi dùng màu cố định (độ tương phản 1,83 : 1), đã sửa thêm biến thể `dark:` và đo lại đạt 100.

Một lần đo hiệu năng đã bị loại vì sai điều kiện: máy chủ cũ chưa tắt sau khi build lại, nên trang báo lỗi tải tệp mà điểm lại cao (93–99). Bài học: trước khi tin một con số, kiểm tra lỗi console, tiêu đề trang và địa chỉ cuối cùng của báo cáo. Khi build lại, tắt máy chủ cũ bằng `pkill -f next-server` (tiến trình được đổi tên, nên `pkill -f "next start"` không dừng được nó).

Chưa đo bằng Lighthouse: trạng thái *sau khi tương tác* (ví dụ bước xem trước của trang nộp Run, thông báo lỗi). Các trạng thái này cần thử bằng tay ở mục trên.

### Kết quả đo trên bản triển khai (06/12/2026)

Công cụ: Lighthouse 13.5.0 trong Chrome DevTools (Chrome 158), chế độ Navigation, thiết bị Desktop, giảm tốc kiểu mô phỏng. Địa chỉ đo: `https://control-lab-notebook.vercel.app` (Vercel và Neon thật), đăng nhập `sv1@example.com`, dữ liệu demo. Đo từ 15:52 đến 16:04 (giờ Việt Nam). Mỗi trang lưu một báo cáo trong thư mục [lighthouse-2026-12-06](lighthouse-2026-12-06/).

Ba màn hình chính trong đề xuất M1 (mục tiêu: Accessibility ≥ 90 và Performance ≥ 80):

| Màn hình (wireframe M1) | Trang đã đo | Accessibility | Performance | Best Practices | SEO | Báo cáo |
| --- | --- | --- | --- | --- | --- | --- |
| Tải CSV và xem trước | `/tasks/cmx8si7hc000huowov8tnojq8/upload` | 100 | **100** | 100 | 66 | [06-tai-csv.html](lighthouse-2026-12-06/06-tai-csv.html) |
| Chi tiết Run | `/runs/cmx8si9vh0011uowoor4okpvu` | 100 | **99** | 100 | 66 | [05-chi-tiet-run.html](lighthouse-2026-12-06/05-chi-tiet-run.html) |
| Tổng quan lớp | `/tasks/cmx8si7hc000huowov8tnojq8` | 100 | **95** | 100 | 66 | [04-tong-quan-lop.html](lighthouse-2026-12-06/04-tong-quan-lop.html) |

Đo thêm:

| Trang | Accessibility | Performance | Best Practices | SEO | Báo cáo |
| --- | --- | --- | --- | --- | --- |
| Trang chủ `/` | 100 | 100 | 100 | 100 | [01-trang-chu.html](lighthouse-2026-12-06/01-trang-chu.html) |
| Đăng nhập `/login` | 100 | 100 | 100 | 100 | [02-dang-nhap.html](lighthouse-2026-12-06/02-dang-nhap.html) |
| Danh sách bài `/tasks` | 100 | 93 | 100 | 66 | [03-danh-sach-bai.html](lighthouse-2026-12-06/03-danh-sach-bai.html) |

Ghi chú để đọc đúng kết quả:

- Cả ba màn hình chính đạt mục tiêu. Cả sáu báo cáo không có lỗi console và không có cảnh báo khi chạy.
- Điểm SEO 66 là có chủ ý: các trang cần đăng nhập bị `robots.txt` chặn lập chỉ mục, nên mục duy nhất không đạt là "Page is blocked from indexing".
- **Tổng quan lớp** được đo bằng tài khoản sinh viên, chưa đo bằng tài khoản giảng viên.
- **Chi tiết Run** được đo trên một Run STEP ("Bước chuẩn"). Run TRACKING chưa đo trên bản triển khai.
- Trên bản triển khai chỉ đo chế độ Desktop. Điểm điện thoại giả lập ở phần trên (thấp nhất là 78 ở Run TRACKING) đo ở máy và **chưa** đo lại trên bản triển khai.
- Trang So sánh không nằm trong ba màn hình của M1 nên chưa đo trên bản triển khai. Kết quả đo ở máy nằm ở phần trên.
