# Kịch bản showcase 20 phút

Kịch bản dùng khung thời lượng B.6 được ghi trong prompt AI‑1. [CẦN ĐIỀN: đối chiếu phiên bản PDF đầy đủ và quy định quay video của môn.]

## Trước giờ trình bày

- Chuẩn bị một bài đã có dữ liệu cho ít nhất hai nhóm và các tài khoản thử STUDENT, INSTRUCTOR được cấp quyền phù hợp.
- Chọn một CSV sạch và một CSV có lỗi tái hiện được. Mở trước bản gốc, bản đã sửa và Run đã kiểm tra.
- Tải trước ảnh đối chiếu, video, báo cáo test và ảnh Lighthouse thu từ đúng bản demo.
- [CẦN ĐIỀN: người trình bày, URL hoặc máy demo, tên bài, tên tệp và phiên bản repo.]

## Lịch trình

| Mốc | Phần | Nội dung |
| --- | --- | --- |
| 00:00–01:00 | Vấn đề · 1 phút | Số liệu đo nằm trong các tệp Excel cá nhân nên khó đối chiếu nhóm. Nêu đích đến là đưa CSV của cùng bài về một nơi để vẽ, đọc chỉ số và đánh dấu số liệu lệch. |
| 01:00–05:00 | Demo · 4 phút | Đi từ W1 sang W4, W2, W3 rồi thử thao tác duyệt. |
| 05:00–07:00 | Kiến trúc · 2 phút | Theo đường đi của một CSV qua kiểm tra cột, chuẩn hóa, tính chỉ số, lưu và trả kết quả theo quyền. |
| 07:00–09:00 | Chất lượng · 2 phút | Trình bày một kiểm thử có đáp án tính tay, một kịch bản E2E hai vai trò và Lighthouse dựa trên báo cáo thật. |
| 09:00–10:00 | Bài học AI · 1 phút | Chọn một đề xuất AI đã rà lại. Giải thích quyết định của nhóm và bằng chứng trong AI_LOG. |
| 10:00–20:00 | Hỏi đáp · 10 phút | Chuẩn bị mở mã, công thức hoặc màn hình liên quan để minh họa cho câu trả lời. |

## Demo từng bước

| Mốc | Việc làm | Điều cần giải thích |
| --- | --- | --- |
| 01:00–01:45 | Đăng nhập sinh viên, chọn bài trong W1, bấm **Nộp Run** và chọn CSV sạch. | Hiện bài, chế độ và phép gán cột đúng. |
| 01:45–03:00 | Đổi sang CSV bẩn để xem báo cáo. Chỉ vào lỗi có thể tái hiện, đổi sang bản sửa, gán cột và xác nhận đơn vị trước khi tính. | Giải thích vì sao dữ liệu từ các nguồn có định dạng khác nhau và cách phục hồi. |
| 03:00–04:15 | Mở W2, chuyển tab **Bảng số liệu** rồi sang W3 chọn hai Run cùng bài. | Đọc một chỉ số thật. Đối chiếu nhãn nhóm, đường chồng, hiệu A − B và cảnh báo nếu bản demo có kết quả gắn cờ. |
| 04:15–05:00 | Chuyển sang phiên giảng viên đã chuẩn bị, mở Run của bài và duyệt khi đủ điều kiện. | Nói rõ khác biệt hai vai trò bằng thao tác vừa thực hiện. |

[CẦN ĐIỀN: lỗi CSV dùng khi demo, giá trị đọc trực tiếp, đơn vị và Run đã chuẩn bị.]

## Nếu còn thời gian (không bắt buộc, khoảng 1 phút)

Dùng dữ liệu mẫu có sẵn, không cần chuẩn bị thêm:

- Mở Run **Bước chuẩn** của bài STEP, kéo xuống **Mô hình bậc hai ước lượng**. Chỉ vào ζ ≈ 0,555, ωn ≈ 3,589 rad/s, đường mô hình chồng khít dữ liệu đo và **Sai lệch giữa mô hình và dữ liệu** 0,12 %. Nói rõ đây là **ước lượng gần đúng** từ vọt lố 12,31 % và thời gian tăng 0,488 s.
- Bấm **Báo cáo để in**, chỉ ra trang gọn và nút **In hoặc lưu PDF**.
- Mở bài TRACKING, chỉ vào đồ thị **Toàn lớp trên một đồ thị**: nhóm bám chậm (G5, “Tay máy SCARA”) nằm xa cả lớp, khớp với dấu **Nghi ngờ** ở bảng các nhóm.

## Nếu mạng hoặc bản triển khai lỗi

- Dùng bản chạy cục bộ khi đã thử trước rằng ứng dụng, tài khoản và cơ sở dữ liệu hoạt động trong điều kiện tại phòng.
- Nếu bản cục bộ cũng không truy cập được dữ liệu, mở video và ảnh chụp từ lần chạy đã xác nhận. Nêu rõ đang trình bày bản ghi và tiếp tục theo mốc thời gian.
- Dùng tệp CSV gốc, tệp đã sửa và phép tính tay để trả lời phần xử lý dữ liệu.
- [CẦN ĐIỀN: vị trí các tệp, video và ảnh đã kiểm tra trên máy trình bày.]

## Video 3 phút

| Mốc | Hình và lời |
| --- | --- |
| 00:00–00:25 | Nêu vấn đề Excel rải rác và mục tiêu của CLN. |
| 00:25–01:25 | Quay chọn bài, tải CSV bẩn, chỉ ra thông báo, đổi tệp và xác nhận phép gán. |
| 01:25–02:20 | Quay hai ô Scope, bảng dữ liệu và so sánh hai Run. Giải thích một chỉ số từ Run đang hiện. |
| 02:20–02:40 | Chuyển tài khoản giảng viên, minh họa duyệt và nhắc lý do dùng nhãn ẩn danh. |
| 02:40–03:00 | Hiện bằng chứng kiểm thử đã có, tóm tắt một bài học và kết video. |

Dùng phụ đề tiếng Việt. Rà clip để loại thông tin đăng nhập, khóa truy cập và dữ liệu nhận dạng trước khi nộp.
