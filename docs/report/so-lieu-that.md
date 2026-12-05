# Số liệu thật để điền vào báo cáo và slide

Các đề cương trong thư mục này còn nhiều chỗ `[CẦN ĐIỀN]`. Tệp này gom sẵn những gì **đã đo và kiểm chứng**, để bạn chép vào đúng chỗ. Mọi số dưới đây lấy từ lần chạy ngày 03/12/2026 (Node 22.23, PostgreSQL 16, bản `next build`, Chrome hệ thống). Phần "chưa kiểm chứng" ở cuối **không được ghi là đã đạt**.

## 1. Kiểm thử và chất lượng

| Hạng mục | Kết quả | Lệnh / nơi xem |
| --- | --- | --- |
| Kiểm tra kiểu TypeScript strict | Sạch | `npm run typecheck` |
| ESLint | Sạch | `npm run lint` |
| Kiểm thử đơn vị và giao diện (Vitest) | 65 tệp, 419 kiểm thử, đạt hết | `npm test` |
| Trong đó: quyền của Server Action | 45 kiểm thử | `src/app/actions/actions.test.ts` |
| Kiểm thử đầu cuối (Playwright) | 51/51 đạt, chạy 2 lần liên tiếp (khoảng 75 giây mỗi lần) | `npm run test:e2e`, chi tiết ở [e2e-scenarios](../test/e2e-scenarios.md) |
| Lighthouse, 6 trang, desktop | Accessibility 100, Best Practices 100, Performance 99–100 | [checklist](../test/checklist-tiep-can-lighthouse.md) |
| Lighthouse, 6 trang, điện thoại giả lập chậm | Accessibility 100, Best Practices 100; Performance 78–98. Thấp nhất là trang Run (TRACKING): 78–84 giữa các lần đo, sát hoặc dưới mục tiêu 80 | như trên |
| Lighthouse Accessibility, 18 trang, sáng và tối | 100 ở cả 36 lần đo | như trên |

Điểm SEO 66 ở các trang cần đăng nhập là **có chủ ý** (`robots.txt` chặn lập chỉ mục chúng). Hai trang công khai đạt SEO 100.

Ví dụ kiểm thử có đáp án tính tay: số liệu 8 nhóm của lớp demo ([demo-class.md](../demo-class.md)). Trên trang thật, nhóm G1 hiện RMSE **0,09222 rad**, điểm lệch **0,93**; nhóm G5 hiện RMSE **0,20029 rad**, điểm lệch **22,18** và là nhóm duy nhất bị gắn cờ (ngưỡng 3,5).

Ví dụ ước lượng mô hình bậc hai: Run **Bước chuẩn** của bài STEP có vọt lố **12,31 %** và thời gian tăng **0,488 s**, cho ζ ≈ **0,555**, ωn ≈ **3,589 rad/s**, sai số khớp **0,12 %** biên độ bước. Số khớp đẹp vì dữ liệu demo được sinh từ chính một hệ bậc hai; hệ thật sẽ không khớp như vậy.

## 2. Đường đi của một tệp CSV

1. Trình duyệt đọc tệp, gửi nội dung cho `previewRunAction` (xem trước) và sau đó `submitRunAction` (nộp).
2. Máy chủ chạy đường ống `src/lib/pipeline`: đọc CSV bẩn (`src/lib/csv`), tạo báo cáo chất lượng, ghép cột, quy đổi thời gian về giây.
3. `src/lib/metrics` tính chỉ số STEP hoặc TRACKING trên **toàn bộ** mẫu.
4. Khi nộp, máy chủ **tính lại từ đầu** (không tin kết quả xem trước), giảm xuống tối đa 2000 điểm vẽ, rồi lưu `Run` kèm `metrics`, `quality`, `params` (cột đã ghép, hệ số đổi đơn vị, tên tệp).
5. Khi đọc, `src/lib/server/queries.ts` hỏi `can()` và `anonymize` để cắt dữ liệu theo vai trò trước khi trả về trang.

## 3. Cơ sở dữ liệu

11 bảng: `user`, `session`, `account`, `verification` (Better Auth); `lab_group`, `group_member`, `lab_task`, `run`, `tag`, `run_tag`, `comment`. Run thuộc một bài, một nhóm và một tác giả; xóa bài hoặc nhóm thì xóa luôn Run (cascade); xóa người dùng bị chặn nếu còn Run hoặc bình luận (restrict). File: `prisma/schema.prisma`, `prisma/migrations/`.

## 4. Quyết định thiết kế để nêu trong báo cáo

Xem danh sách đầy đủ ở [AI_LOG.md](../../AI_LOG.md#5-quyết-định-thiết-kế-cần-người-dùng-xác-nhận). Ba điểm nên nhấn mạnh khi vấn đáp:

- **Vì sao dùng trung vị và MAD** để phát hiện nhóm lệch: trung bình và độ lệch chuẩn bị chính nhóm lệch kéo theo.
- **Vì sao máy chủ tính lại chỉ số:** không thể tin dữ liệu từ trình duyệt.
- **Vì sao ẩn danh ở máy chủ:** ẩn bằng CSS thì dữ liệu thật vẫn nằm trong gói trả về.

## 5. Ảnh chụp dùng được cho báo cáo và slide

Tất cả nằm ở [`docs/screenshots/`](../screenshots/), 20 ảnh chụp từ bản chạy thật (không phải wireframe), trên dữ liệu seed nguyên vẹn:
`trang-chu`, `trang-chu-day-du`, `trang-chu-toi`, `gioi-thieu`, `dang-nhap`, `danh-sach-bai`, `nhom`, `tai-khoan`, `bai-bam-quy-dao`, `so-sanh`, `chi-tiet-run`, `mo-hinh-bac-hai`, `bao-cao-in`, `nop-run-csv-ban`, `nop-run-xem-truoc`, `dien-thoai`, `che-do-toi`, `bang-dieu-khien`, `giang-vien-bai`, `bieu-do-ca-lop`. Wireframe, logo và ảnh minh họa do AI tạo ở [`docs/design/`](../design/).

## 6. Lỗi đã bắt được nhờ kiểm tra (dùng cho phần "bài học khi làm việc với AI")

Bảng đầy đủ ở [AI_LOG.md](../../AI_LOG.md#4-lỗi-và-điểm-sai-đã-bắt-được-ghi-thật). Ba ví dụ mạnh nhất:

- **Chế độ tối.** Lighthouse chạy ở chế độ tối thật phát hiện chữ có độ tương phản 1,83 : 1 (chuẩn 4,5 : 1) ở bảng so sánh, dù điểm đo ở chế độ sáng là 100. Và lần đo chế độ tối đầu tiên của chính nhóm **sai** vì cờ trình duyệt không có tác dụng; ảnh chụp toàn trang cho thấy nền vẫn trắng. Lần quét cuối đã kiểm màu nền từ ảnh chụp của cả 18 lần đo tối.
- **Đo nhầm máy chủ.** Sau khi build lại, máy chủ cũ chưa tắt nên vẫn phục vụ trang cũ với tệp mới. Trang báo lỗi tải tệp mà điểm Performance lại "đẹp" (93–99). Phát hiện nhờ mục kiểm tra lỗi console và tiêu đề trang của chính Lighthouse; số đó bị bỏ và đo lại.
- **Đồ thị mới làm trang chậm đi.** Thêm đồ thị toàn lớp, Bode, cực–zero làm điểm điện thoại giả lập của 4 trang rơi xuống 77–79. Cách sửa (chỉ vẽ khi cuộn tới gần) đưa trang bài lên 93–96 nhưng trang Run vẫn 78–84, nên báo cáo thẳng là sát mục tiêu chứ không nói là đã đạt.

## 7. Chưa kiểm chứng

Node 24, Neon, Vercel, GitHub Actions thật, GitHub OAuth, Lighthouse trên bản triển khai, trình đọc màn hình thật, thử bàn phím từng trang bằng tay, so khớp file migration viết tay với kết quả của `prisma migrate dev`, Playwright với Chromium do Playwright tải (đã chạy bằng Chrome hệ thống), Firefox và Safari (đồ thị chỉ vẽ khi cuộn tới gần dùng `IntersectionObserver`; đã có kiểm thử cho trường hợp trình duyệt không có API này, nhưng chưa thử trên trình duyệt thật), in ra giấy hoặc PDF bằng máy in thật (mới kiểm bằng giả lập in của Chrome), giấy phép sử dụng của ảnh do Gemini tạo.
