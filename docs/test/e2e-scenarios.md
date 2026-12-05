# Kịch bản kiểm thử đầu cuối

E2E là kiểm thử theo luồng sử dụng hoàn chỉnh. Bảng đầu là tiêu chí của đề. Bảng "Kết quả" ở cuối cho biết kịch bản nào đã được kiểm bằng Playwright, kịch bản nào được kiểm bằng kiểm thử đơn vị, và kịch bản nào còn thiếu.

## Chuẩn bị

- Dữ liệu kiểm thử do `npm run db:seed` tạo: 1 giảng viên, 9 sinh viên, 8 nhóm, 2 bài (TRACKING và STEP) và 19 Run. Tài khoản và mã mời ở [README](../../README.md#tài-khoản-và-dữ-liệu-demo).
- CSV dùng để thử nằm ở `public/demo/`: sạch (`step_ok_comma.csv`), thiếu cột (`missing_column.csv`), dấu chấm phẩy và phẩy thập phân (`tracking_vi_excel.csv`, các tệp nhóm G7), mili giây (`time_in_ms.csv`).
- Số liệu mong đợi của lớp demo tính độc lập, ghi ở [demo-class.md](../demo-class.md).
- Chạy: `npm run build && npm run db:seed && npm run test:e2e`.

| Kịch bản | Cho | Khi | Thì |
| --- | --- | --- | --- |
| 1. Đăng nhập sinh viên | Tài khoản STUDENT có bài được cấp quyền | Đăng nhập và mở **Bài thí nghiệm** | Thấy bài được cấp quyền và nút nộp phù hợp với nhóm. |
| 2. Đăng nhập và tạo bài | Tài khoản INSTRUCTOR đã được cấp quyền | Đăng nhập, bấm **Tạo bài thí nghiệm**, chọn STEP hoặc TRACKING, khai báo các cột và lưu | Bài xuất hiện và hiển thị đúng huy hiệu cùng các cột đã chọn. |
| 3. Tạo nhóm | Giảng viên có bài đã tạo | Tạo nhóm cho bài, gán sinh viên kiểm thử và mở lại với tài khoản sinh viên | Nhóm xuất hiện trong đúng bài và sinh viên nhìn thấy lựa chọn của mình. |
| 4. Nộp CSV sạch | Sinh viên trong nhóm có tệp đủ hàng và cột hợp lệ | Mở **Nộp Run**, tải tệp, xác nhận phép gán và đơn vị | Run được lưu và mở đúng trong **Chi tiết Run**. |
| 5. Sửa CSV bẩn theo báo cáo | Tệp dùng chấm phẩy, phẩy thập phân và thiếu một cột bắt buộc | Tải tệp, xem gợi ý, thêm cột còn thiếu vào tệp gốc rồi tải lại | Báo cáo chỉ ra cột thiếu, sau khi thêm thì gán được cột và nộp được Run. Các số thập phân được đọc đúng. |
| 6. Chuẩn hóa thời gian | CSV kiểm thử có các mốc 0, 20 và 40 mili giây cùng dữ liệu phù hợp với bài | Xác nhận **Mili giây (ms)** và mở **Bảng số liệu** | Các mốc tương ứng là 0, 0,02 và 0,04 giây. |
| 7. Xem chỉ số STEP | Run kiểm thử đi từ 0 rad đến đích 1 rad, có đỉnh 1,1 rad và đủ mẫu ở 1 rad để xác định giá trị cuối | Mở **Chi tiết Run** và đọc vọt lố | Vọt lố hiển thị 10% trong dung sai làm tròn của giao diện. |
| 8. Xem chỉ số TRACKING | Run kiểm thử có sai số có độ lớn 0,1 rad ở tất cả các mẫu | Mở **Chi tiết Run** của bài TRACKING | RMSE và sai số lớn nhất hiển thị 0,1 rad trong dung sai làm tròn. |
| 9. So sánh và ẩn danh | Hai nhóm cùng bài có Run được phép đối chiếu và tên thật khác nhau | Dùng tài khoản sinh viên để chọn hai Run và xem bảng, chú giải cùng dữ liệu trả về cho trang | Nhóm khác xuất hiện dưới nhãn ẩn danh như “Nhóm A”, “Nhóm B”. Dữ liệu đối chiếu chỉ chứa thông tin được phép xem. |
| 10. Chọn đủ Run và đọc hiệu | Bài có ít nhất bốn Run so sánh được, trong đó cặp A và B có một khoảng thời gian chung | Thử chọn một Run rồi chọn từ hai đến bốn Run và xem đồ thị | Một Run hiện hướng dẫn chọn thêm. Từ hai đến bốn Run có đồ thị chồng và hiệu A − B theo cặp đã ghi nhãn. |
| 11. Xem đánh dấu ngoại lệ | Đủ kết quả đã kiểm chứng bằng phép tính của bộ phát hiện ngoại lệ | Mở bảng chỉ số giữa nhóm và đặt tiêu điểm vào chỉ số bị gắn cờ | Ô hiển thị nhãn **Nghi ngờ** kèm ghi chú về trung vị của lớp. |
| 12. Duyệt Run | INSTRUCTOR phụ trách có Run **Chờ duyệt** | Mở Run, bấm **Duyệt Run** và tải lại trang | Trạng thái là **Đã duyệt** sau khi tải lại. |
| 13. Kiểm tra quyền duyệt | STUDENT được đọc Run đang chờ duyệt | Mở Run với phiên sinh viên theo kịch bản kiểm thử quyền | Giao diện chỉ có tác vụ đúng quyền và trạng thái duyệt giữ nguyên. |
| 14. Xuất CSV | Run hợp lệ và người dùng có quyền xuất | Mở **Bảng số liệu**, bấm **Xuất CSV** rồi đọc tệp | Tệp có đúng hàng tên cột, số hàng và giá trị xem trước đối chiếu với Run. |
| 15. URL chia sẻ giữ góc nhìn | Đồ thị đã được thu phóng và người nhận link có quyền xem Run | Sao chép URL chia sẻ, mở trong phiên mới được cấp quyền | Trang mở đúng Run, đúng khoảng thời gian và đúng các tùy chọn góc nhìn mà tính năng chia sẻ hỗ trợ. |


## Kết quả

Chạy ngày 03/12/2026 trên bản `next build`, PostgreSQL 16 thật, Chrome hệ thống, Node 22.23. Tổng cộng: **51 kịch bản Playwright đạt**, nằm trong 10 tệp: `auth` 4, `class` 2, `compare` 2, `flow` 7, `instructor` 2, `landing` 3, `phan-tich` 14, `privacy` 5, `quan-ly` 10, `share` 2.

Chạy hai lần liên tiếp, cả hai đều **51/51**:

| Lần | Cơ sở dữ liệu | Thời gian |
| --- | --- | --- |
| 1 | CSDL mới: bảng dựng từ file migration SQL, dữ liệu từ seed | 74 giây |
| 2 | CSDL khác, đã qua nhiều lần chạy kiểm thử trước (có nhiều dữ liệu do kiểm thử tạo ra) | 76 giây |

Ký hiệu: ✅ kiểm bằng Playwright · 🧪 kiểm bằng kiểm thử đơn vị · ◐ kiểm một phần (nói rõ phần còn thiếu).

| # | Kịch bản | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 1 | Đăng nhập sinh viên | ✅ | `e2e/auth.spec.ts` (đăng ký → đăng xuất → đăng nhập, sai mật khẩu, chuyển hướng về trang đang xem), `e2e/flow.spec.ts` |
| 2 | Đăng nhập và tạo bài | ✅ | `e2e/instructor.spec.ts` tạo bài STEP, thấy huy hiệu và cột, rồi xóa; sinh viên bị chặn ở `/tasks/new` |
| 3 | Tạo nhóm | ✅ *(đã đổi cho khớp thiết kế)* | `e2e/flow.spec.ts`. Trong dự án này **sinh viên tự tạo nhóm** và vào bằng mã mời (giảng viên không phân nhóm), nên kịch bản kiểm: sinh viên chưa có nhóm tạo nhóm, mã sai báo lỗi, mã đúng thì vào được |
| 4 | Nộp CSV sạch | ✅ | `e2e/flow.spec.ts`: chọn tệp → kiểm tra → xác nhận cột → xem trước → nộp → mở đúng trang Run |
| 5 | Sửa CSV bẩn theo báo cáo | ◐ | ✅ Tệp thiếu cột bị báo lỗi và không cho nộp (`e2e/flow.spec.ts`). 🧪 Dấu `;`, phẩy thập phân, BOM, dòng hỏng được kiểm ở `src/lib/csv/*.test.ts` và `processUpload.test.ts`. Thêm vào đó, hai tệp nhóm G7 dạng Excel tiếng Việt (có dòng hỏng) được nạp qua cùng đường ống và `e2e/class.spec.ts` đọc đúng số RMSE trên trang. *Chưa có E2E "thêm cột rồi tải lại tệp".* |
| 6 | Chuẩn hóa thời gian | ◐ | ✅ `e2e/flow.spec.ts` hỏi lại đơn vị, chọn **Mili giây (ms)** và nộp được. 🧪 `processUpload.test.ts` kiểm quy đổi với `timeScale = 0.001`. *Chưa có E2E đọc các mốc 0 / 0,02 / 0,04 s trong Bảng số liệu.* |
| 7 | Chỉ số STEP (vọt lố 10%) | ✅ + 🧪 | `e2e/quan-ly.spec.ts` nộp một tệp tự dựng (đỉnh 1,1 rad, đích 1 rad) rồi đọc **Vọt lố** trên trang Run: 10,0x %. `src/lib/metrics/step.test.ts` so với công thức đáp ứng bậc hai |
| 8 | Chỉ số TRACKING | ✅ + 🧪 | `e2e/class.spec.ts`: G1 RMSE 0,09222; G5 RMSE 0,20029. `src/lib/metrics/tracking.test.ts` kiểm sai số không đổi 0,1 rad |
| 9 | So sánh và ẩn danh | ✅ + 🧪 | `e2e/privacy.spec.ts`: nhóm khác là "Nhóm A…", trang Run của nhóm khác không lộ tên; `e2e/compare.spec.ts`; `src/lib/policy/policy.test.ts` |
| 10 | Chọn đủ Run và đọc hiệu | ✅ | `e2e/compare.spec.ts`: một Run thì nút bị khóa kèm gợi ý, hai Run thì có đồ thị và bảng **Chênh lệch giữa A và B** |
| 11 | Đánh dấu ngoại lệ | ✅ | `e2e/class.spec.ts`: đúng một nhóm (G5, điểm 22,18) bị gắn nhãn *Lệch xa so với trung vị*; điểm khớp [demo-class.md](../demo-class.md) |
| 12 | Duyệt Run | ✅ | `e2e/flow.spec.ts`: giảng viên **Đánh dấu Nghi ngờ** rồi **Duyệt Run**, tải lại vẫn **Đã duyệt** |
| 13 | Kiểm tra quyền duyệt | ✅ + 🧪 | Sinh viên không thấy nút duyệt (`flow.spec.ts`). Máy chủ từ chối dù gửi thẳng yêu cầu: `src/app/actions/actions.test.ts` (45 kiểm thử) |
| 14 | Xuất CSV | ✅ | `e2e/privacy.spec.ts`: chưa đăng nhập 401; đăng nhập 200, đúng tên cột `t,ref,y,e`, 162 dòng, có chế độ Excel với BOM; Run không tồn tại 404. *Nút nằm ở trang Run, không phải trong tab Bảng số liệu.* |
| 15 | URL chia sẻ giữ góc nhìn | ✅ | `e2e/share.spec.ts`: kiểu đồ thị và con trỏ nằm trong URL và được khôi phục khi mở ở thẻ mới; bảng số liệu có hơn 100 dòng |

Việc còn lại (chưa có E2E): kịch bản 5 phần "sửa rồi tải lại", kịch bản 6 phần đọc mốc thời gian trong Bảng số liệu.

## Kịch bản bổ sung ngoài 15 kịch bản của đề

Do lần bổ sung tính năng thứ hai (03/12/2026). Tất cả đều ✅ kiểm bằng Playwright.

| Nhóm | Tệp | Kiểm gì |
| --- | --- | --- |
| Sửa và xóa những gì mình tạo | `e2e/quan-ly.spec.ts` (10 kịch bản, chạy nối tiếp) | Đăng ký, tạo nhóm, sao chép mã mời (đọc lại từ bộ nhớ tạm), đổi tên nhóm. Nộp Run STEP rồi sửa nhãn và thẻ (thẻ trùng chỉ còn một). Phần mô hình bậc hai có bảng thông số, Bode, bản đồ cực–zero. Vọt lố 10% đọc trên giao diện. Đồ thị nằm xa dưới màn hình chưa được vẽ cho tới khi cuộn tới. Sinh viên xóa bình luận của mình, giảng viên xóa bình luận của sinh viên. Trang báo cáo để in: vẽ đủ đồ thị, ẩn đầu trang khi in, tạo được PDF. Trang tài khoản: đổi tên, báo lỗi mật khẩu sai, đổi mật khẩu. Rời nhóm |
| Phân tích, bảng việc, trang công khai | `e2e/phan-tich.spec.ts` (14 kịch bản) | Run STEP có mô hình bậc hai, Run TRACKING thì không. Biểu đồ cả lớp và bảng thay thế. Trang so sánh khi chưa chọn Run. Biểu ngữ báo tệp thiếu cột. Khối "Cần xem xét" của giảng viên, "Run gần đây của bạn" của sinh viên. Ô tìm bài không cần gõ dấu, lọc theo chế độ. Giảng viên sửa tên, mô tả rồi xóa bài; sinh viên không có nút sửa. Trang Giới thiệu, `robots.txt`, `sitemap.xml`, chuyển hướng `/account` khi chưa đăng nhập, ảnh ở trang đăng nhập |
| Trang chủ | `e2e/landing.spec.ts` (3 kịch bản) | Đủ các phần và mọi ảnh minh họa tải được; chế độ tối; điện thoại 360 px không tràn ngang |
