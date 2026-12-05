# Dàn ý báo cáo kỹ thuật · 8 đến 12 trang

Chín phần dưới đây là bố cục làm việc dựa trên bối cảnh Control Lab Notebook, với khoảng 10 trang dự kiến. [CẦN ĐIỀN: đối chiếu tên và thứ tự chín mục với B.5 trong PDF đề môn.]

## 1. Bối cảnh và mục tiêu · 1 trang

Mô tả tình huống số liệu nằm rải rác trong các tệp Excel cá nhân và lớp cần xem kết quả các nhóm cùng bài bên cạnh nhau. Đặt mục tiêu đưa dữ liệu về một nơi từ bước đọc CSV đến vẽ đồ thị và đánh dấu số liệu lệch.

- Nguồn dữ liệu gồm mô phỏng MATLAB/Simulink và phép đo từ STM32.
- Sinh viên cần xem lại một lần chạy, đọc đồ thị và giải thích chất lượng điều khiển.
- Bài toán gồm đáp ứng bước (STEP) và bám quỹ đạo (TRACKING).

[CẦN ĐIỀN: thông tin môn, nhóm, tên thành viên và một ví dụ thí nghiệm nhóm đã dùng.]

## 2. Phạm vi và yêu cầu · 1 trang

Mô tả tác vụ chính của từng vai trò và điều kiện để xem là hoàn thành.

- Sinh viên nộp CSV vào bài và đọc báo cáo chất lượng trước khi xác nhận.
- Giảng viên tạo bài và duyệt Run theo quy trình của lớp.
- So sánh nhiều Run và đối chiếu giữa nhóm dùng nhãn ẩn danh.

[CẦN ĐIỀN: các ca sử dụng nhóm đã tích hợp và hình chụp hai vai trò.]

## 3. Kiến trúc và dữ liệu · 1 trang

Vẽ sơ đồ từ giao diện đến xử lý, xác thực và lưu dữ liệu. Gắn nhãn biên giao tiếp giữa các phần.

- App Router kết nối giao diện và bước xử lý ở máy chủ theo trách nhiệm thực tế.
- Hàm dữ liệu thuần nhận CSV hoặc chuỗi tín hiệu và trả kết quả kiểm tra, chỉ số.
- Prisma/PostgreSQL lưu dữ liệu theo schema. Better Auth cấp phiên để kiểm tra quyền.

[CẦN ĐIỀN: sơ đồ kiến trúc, lược đồ cơ sở dữ liệu và đường dẫn tệp xác nhận từ repo.]

## 4. Đọc và chuẩn hóa CSV · 1,5 trang

Ghi đầu vào, quy tắc phát hiện sai và ví dụ minh họa trước/sau ở định dạng bảng.

- CSV có thể dùng dấu phẩy, chấm phẩy hoặc tab và có số thập phân viết bằng dấu phẩy.
- Gán các vai trò thời gian, tín hiệu mong muốn, tín hiệu đo và tín hiệu điều khiển theo bài.
- Thời gian chuẩn là giây và chuỗi thời gian tăng ngặt. Báo lỗi hoặc cảnh báo theo vấn đề phát hiện được.

[CẦN ĐIỀN: tệp sạch và tệp bẩn thực tế, số hàng được giữ/bỏ và ảnh W4 đã tích hợp.]

## 5. Chỉ số và so sánh · 1,5 trang

Ghi ý nghĩa chỉ số, cách tính, đơn vị và điều kiện xử lý chuỗi không đủ dữ liệu.

- STEP dùng vọt lố, thời gian tăng, thời gian xác lập và sai số xác lập để đọc đáp ứng.
- TRACKING quan tâm sai số lớn nhất, RMSE và thời gian hội tụ để đọc khả năng bám.
- Đối chiếu từng Run trên trục thời gian, đặt cờ số liệu lệch xa trung vị và giải thích lý do.
- Từ Run STEP, ước lượng mô hình bậc hai (ζ từ độ vọt lố, ωn từ thời gian tăng) rồi vẽ Bode và bản đồ cực–zero. Nêu rõ đây là **ước lượng gần đúng** và dùng cột sai lệch giữa mô hình và dữ liệu để người đọc tự đánh giá.

[CẦN ĐIỀN: công thức đối chiếu mã nguồn, một phép tính tay, bảng số liệu thật và bằng chứng kiểm thử.]

## 6. Giao diện và trải nghiệm · 1 trang

Đặt các màn hình cạnh nhau theo luồng từ chọn bài đến xem và so sánh kết quả.

- W1 hiển thị bài, chế độ và kết quả nộp theo nhóm.
- W2 dùng hai ô Scope, bảng chỉ số, tab dữ liệu và bình luận.
- W3 hiển thị đồ thị chồng và hiệu A − B. W4 hướng dẫn gán cột và xác nhận đơn vị.
- Màn hình thêm sau: bảng việc “Cần xem xét”, đồ thị toàn lớp, phần mô hình bậc hai, báo cáo để in, trang Giới thiệu và kỹ thuật, trang Tài khoản. Ảnh chụp thật nằm ở `docs/screenshots/`.

[CẦN ĐIỀN: ảnh chụp các màn hình sau tích hợp, ghi rõ đâu là wireframe và đâu là ảnh chạy thực tế.]

## 7. Kiểm thử và chất lượng · 1 trang

Tóm tắt các kiểm thử logic, giao diện, đầu cuối và lần đo khả năng truy cập/hiệu năng.

- Vitest kiểm tra các hàm tính toán và dữ liệu theo công thức.
- Kiểm thử giao diện và Playwright đi qua luồng CSV, hai vai trò và chia sẻ.
- Lighthouse đo Accessibility và Performance ở các trang chính (desktop và điện thoại giả lập chậm), cùng Accessibility ở mọi trang chính ở cả chế độ sáng và tối, kèm kiểm tra tay bằng bàn phím. Số liệu thật ở [so-lieu-that.md](so-lieu-that.md).
- Nên kể một lỗi do kiểm tra bắt được và một lỗi **do cách đo** (ví dụ lần đo chế độ tối đầu tiên không thật sự tối; lần đo nhầm vào máy chủ cũ) để cho thấy phải kiểm tra điều kiện đo.

[CẦN ĐIỀN: số test, kết quả typecheck/lint, cấu hình đo, điểm Lighthouse và ảnh hoặc link báo cáo.]

## 8. Quy trình làm việc và nhật ký AI · 1 trang

Giải thích phân công, hợp đồng dữ liệu và cách nhóm đánh giá phần AI hỗ trợ.

- Mỗi module có thư mục chịu trách nhiệm, với hợp đồng kiểu dữ liệu dùng chung.
- Các đề xuất từ AI cần được đối chiếu với công thức, đặc tả và lần chạy thực tế.
- Nêu một quyết định nhóm đã kiểm tra và điều chỉnh, kèm bằng chứng.
- **Khai báo ảnh do AI tạo:** 30 ảnh minh họa do Gemini vẽ theo mô tả Claude viết, chỉ để trang trí; nguồn gốc, nơi dùng và giới hạn ở [hinh-minh-hoa.md](../design/hinh-minh-hoa.md).

[CẦN ĐIỀN: tên người phụ trách, link PR, commit, nhật ký AI và ví dụ sửa thực tế.]

## 9. Kết quả, giới hạn và hướng phát triển · 1 trang

Kết luận theo các mục tiêu ở phần 1 và chỉ ra điểm nhóm còn cần cải thiện.

- Tổng hợp các luồng đã chạy theo cả vai trò sinh viên và giảng viên.
- Chọn một bài STEP hoặc TRACKING để minh họa kết quả đã đo và diễn giải.
- Ghi giới hạn đã quan sát về dữ liệu, trực quan hóa hoặc môi trường triển khai.

[CẦN ĐIỀN: URL hoặc ảnh demo, kết quả đo thực tế, các tồn tại đã xác nhận và hướng xử lý.]
