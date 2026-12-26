# AI_LOG.md — Nhật ký làm việc với AI

Dự án được làm theo mô hình **một AI giữ khung + bốn AI làm module**. Người điều phối là Thái Thiên Duy. Mọi mã do AI viết đều phải qua kiểm tra tự động trước khi được nhận vào dự án (xem mục 3).

## 1. Phân công

| Vai | Phụ trách | Nơi nằm trong dự án |
| --- | --- | --- |
| **Claude** (giữ khung, tích hợp) | Hợp đồng kiểu dữ liệu, giới hạn, CSDL Prisma và migration, đăng nhập Better Auth, `proxy.ts`, Server Action, truy vấn có phân quyền, ẩn danh nhóm, tất cả trang và thành phần `components/app`, xuất CSV, seed, Playwright, CI, tài liệu tích hợp | `src/lib/{types,limits,db,auth,dal}.ts`, `src/lib/{domain,schemas,server}/`, `src/app/`, `src/components/app/`, `prisma/`, `e2e/`, `.github/` |
| **AI-1** (tài liệu và hình ảnh) | Logo, wireframe, biểu tượng, chữ giao diện tiếng Việt, hướng dẫn sinh viên và giảng viên, kịch bản E2E, checklist truy cập, đề cương báo cáo, câu hỏi vấn đáp | `docs/design/`, `docs/ui-copy-vi.md`, `docs/guide/`, `docs/test/`, `docs/report/` |
| **AI-2** (chỉ số và mô phỏng) | Chỉ số STEP và TRACKING, so sánh, xếp hạng, phổ và đáp ứng tần số, bộ sinh tín hiệu mô phỏng | `src/lib/metrics/`, `src/lib/sim/` |
| **AI-3** (CSV, chính sách, đường ống) | Đọc CSV bẩn, báo cáo chất lượng, ghép cột, quyền `can()` và ẩn danh, đường ống xử lý tệp, CSV mẫu của lớp | `src/lib/{csv,policy,pipeline}/`, `public/demo/`, `docs/demo-*.md`, `docs/ai3-giai-thich.md` |
| **AI-4** (Scope và thành phần phòng thí nghiệm) | Trình xem kiểu Scope, con trỏ, bảng số liệu thay thế, URL chia sẻ, bảng chỉ số, tải tệp, ghép cột, các biểu đồ phụ | `src/components/scope/`, `src/components/lab/`, `src/app/dev/` |
| **Gemini** (vẽ ảnh minh họa) | 30 ảnh minh họa. Claude viết mô tả (prompt), người điều phối chạy trên Gemini rồi đưa ảnh về. Claude chỉ xóa dấu sao của Gemini, nén và gắn vào trang. Ảnh chỉ để trang trí | `public/illustrations/` (bản web), `docs/design/gemini/` (bản gốc), nguồn gốc ở `docs/design/hinh-minh-hoa.md` |

Claude đọc kết quả của bốn AI kia, sửa chỗ không khớp hợp đồng, rồi nối vào ứng dụng thật. Không tin kết quả chỉ vì nó chạy được một lần: mỗi phần đều có kiểm thử riêng.

## 2. Việc Claude làm trong lần tích hợp cuối

- Dựng khung Next.js 16.5 + Prisma 7 + Better Auth 1.7 + Zod 4 + Tailwind 4, khớp phiên bản đã cài thật.
- Viết hợp đồng `src/lib/types.ts` để bốn module nói cùng một ngôn ngữ.
- Viết 9 Server Action (`tasks`, `groups`, `runs`) và 3 Route Handler (xuất CSV của Run, xuất CSV của Bài, kiểm tra sống).
- Viết lớp truy vấn có phân quyền và ẩn danh (`src/lib/server/queries.ts`): sinh viên không nhận về tác giả, thẻ, bình luận hay báo cáo chất lượng của nhóm khác.
- Viết các trang: đăng nhập, đăng ký, danh sách bài, chi tiết bài, nộp Run (4 bước), chi tiết Run, so sánh, nhóm, tạo bài.
- Viết migration SQL bằng tay (không chạy được `prisma migrate` trong môi trường hạn chế mạng), seed dữ liệu lớp demo, 7 tệp kịch bản Playwright, workflow CI.
- Sửa bốn lỗi tích hợp trong lúc nối (mục 4).

### Lần bổ sung thứ hai (03/12/2026)

Người điều phối giao: "bổ sung những tính năng còn thiếu để hoàn thiện và hay nhất có thể". Claude tự chọn phạm vi:

- **Sửa và xóa những gì mình tạo:** sửa tên và mô tả bài, sửa nhãn và thẻ của Run, xóa bình luận, đổi tên nhóm, rời nhóm, sao chép mã mời; trang **Tài khoản** (đổi tên hiển thị, đổi mật khẩu). Thêm 5 Server Action (tổng 14). Quyền mới nằm trong `can()`, điều kiện sở hữu nằm trong chính câu lệnh ghi.
- **Phân tích:** ước lượng mô hình bậc hai từ Run STEP (`src/lib/domain/model.ts`), đường mô hình chồng lên dữ liệu đo, đồ thị Bode, bản đồ cực–zero; đồ thị toàn lớp có front Pareto ở trang bài. Ba thành phần của AI-4 (Bode, cực–zero, đồ thị phân tán) lần đầu được nối vào trang thật.
- **Báo cáo để in** cho từng Run (`/runs/[id]/report`).
- **Việc cần làm:** khung "Cần xem xét" cho giảng viên, "Run gần đây" cho sinh viên, ô tìm bài không cần gõ dấu.
- **Trang công khai:** `/gioi-thieu`, `robots.txt`, `sitemap.xml`.
- **Gắn 30 ảnh minh họa** vào trang chủ, giới thiệu, đăng nhập, trạng thái rỗng, lỗi 404 và 500. Viết `docs/design/hinh-minh-hoa.md` ghi nguồn gốc, nơi dùng và độ tin cậy của từng nhóm ảnh.
- **Giảm tải cho điện thoại:** đồ thị nằm xa dưới màn hình chỉ được vẽ khi cuộn tới gần (`MiniPlot`); trang báo cáo để in vẽ hết ngay (`EagerPlots`).
- **Cố ý chưa làm:** hạn nộp bài (cần thêm cột CSDL, nên hỏi trước), nối phần sáu khớp vào Run, quên mật khẩu (cần dịch vụ gửi email), chính sách bảo mật nội dung (CSP).

## 3. Cách kiểm chứng

| Lớp kiểm tra | Kết quả lần chạy cuối (03/12/2026, Node 22.23 trong môi trường làm việc) |
| --- | --- |
| `tsc --noEmit` (strict) | Sạch |
| `eslint .` (cấu hình Next 16 + React hooks) | Sạch |
| Vitest | 65 tệp, 419 kiểm thử, đạt hết |
| Playwright (Chrome hệ thống, PostgreSQL 16 thật, bản `next build`) | 51/51 đạt (khoảng 75 giây mỗi lần), chạy 2 lần liên tiếp: lần đầu trên CSDL có bảng dựng từ migration và dữ liệu từ seed, lần hai trên một CSDL khác đã qua nhiều lần chạy kiểm thử trước |
| Lighthouse 13.6 (bản build chạy ở máy, không phải bản triển khai) | Accessibility 100 trên 18 trang ở cả chế độ sáng và tối (36 lần đo); Performance desktop 99–100; điện thoại giả lập chậm 78–98 (thấp nhất là trang Run, 78–84 giữa các lần đo, sát hoặc dưới mục tiêu 80) |

Những điểm kiểm chứng đáng nói:

- **Số liệu lớp demo khớp bảng tính tay.** 16 CSV của 8 nhóm; kịch bản `e2e/class.spec.ts` đọc số RMSE trên trang thật (G1: 0,09222 và điểm 0,93; G5: 0,20029 và điểm 22,18) và đối chiếu với `docs/demo-class.md`. Đúng một nhóm (G5) bị gắn cờ.
- **AI-3 bàn giao hai đợt**, số kiểm thử của riêng phần này tăng từ 55 lên 150 sau lần sửa thứ hai.
- **Sau khi gộp, 4 kiểm thử cũ rớt** vì hành vi đã đổi có chủ đích (ví dụ RMSE chuyển sang trọng số thời gian để công bằng khi mẫu không đều). Claude cập nhật mong đợi theo công thức, không sửa mã cho khớp mong đợi cũ.
- **Quyền được chứng minh ở máy chủ,** không chỉ ở giao diện: `src/app/actions/actions.test.ts` (45 kiểm thử) và `e2e/privacy.spec.ts` (trang Run của nhóm khác không lộ tên, CSV xuất trả 401 khi chưa đăng nhập).

## 4. Lỗi và điểm sai đã bắt được (ghi thật)

| Lỗi | Ai gây ra | Ai/cái gì bắt được | Cách xử lý |
| --- | --- | --- | --- |
| Tên tệp xuất của bài "Đáp ứng…" ra `dap-…` thay vì `Dap-…` vì phép thay `đ` không phân biệt hoa thường (chữ `Đ` hoa bị đổi thành `d` thường) | Claude (tích hợp) | Kiểm thử đơn vị `csv-response.test.ts` | Tách hai phép thay `đ` và `Đ` |
| `setState` trong `useEffect` ở nút đổi giao diện sáng/tối | Claude (tích hợp) | ESLint (`react-hooks/set-state-in-effect`) | Viết lại bằng `useSyncExternalStore` |
| Đăng nhập liên tiếp trong E2E bị Better Auth chặn ("quá nhiều lần") | Môi trường kiểm thử | Playwright | Hàm `login()` giữ cookie theo từng email và chờ khi bị chặn; không đổi mã ứng dụng |
| Seed báo "Đã tạo 19 Run mới" ở lần chạy thứ hai dù không tạo gì | Claude (tích hợp) | Chạy seed hai lần | `ensureRun` trả `created / exists / skipped` |
| Chữ "tốt hơn", "nghi ngờ" và thông báo lỗi dùng màu cố định, độ tương phản 1,83 : 1 trên nền tối (chuẩn cần 4,5 : 1) | AI-4 (`MetricsTable`, `UploadDropzone`, `ColumnMappingForm`) | Lighthouse chạy ở chế độ tối thật (kết quả lần đầu 96/100 ở trang So sánh) | Thêm biến thể `dark:`; đo lại 100 |
| Lần đo chế độ tối đầu tiên **không** thật sự chạy ở chế độ tối (cờ trình duyệt không có tác dụng) nên cho 100 điểm sai | Claude (cách đo) | Kiểm tra ảnh chụp toàn trang: nền vẫn trắng | Đo lại bằng trình duyệt đã đặt `cln-theme=dark`; ảnh chụp xác nhận nền tối |
| Đồ thị toàn lớp: nhãn các chấm nằm sát nhau chồng thành mảng chữ không đọc được | Claude (lần bổ sung 2) | Nhìn ảnh chụp màn hình thật (không có test nào bắt được) | Đăng ký `LabelLayout` của ECharts và bật `labelLayout.hideOverlap`; thêm test kiểm tuỳ chọn này |
| Chữ giải thích đồ thị toàn lớp và khối "chưa có nhóm lệch" mâu thuẫn: "Nghi ngờ" có hai nghĩa (cờ đỏ do giảng viên đặt, dấu ⚠ vàng do hệ thống gợi ý) mà chữ không phân biệt | Claude (lần bổ sung 2) | Đọc lại chữ giao diện khi chụp ảnh | Viết lại cả hai đoạn, nói rõ chấm nào được vẽ và chấm nào không |
| Ô bình luận bị xóa trắng muộn: gửi bình luận thứ hai ngay sau bình luận đầu thì chữ vừa gõ bị xóa, nút gửi bị khóa | Claude (lần bổ sung 2) | Playwright (`quan-ly.spec.ts`) | Xóa ô ngay khi bấm gửi, khôi phục nếu máy chủ báo lỗi; thêm 5 kiểm thử cho `CommentForm` |
| Kịch bản E2E tìm "Xem bảng dữ liệu" gặp hai kết quả vì đoạn mô tả mới cũng chứa cụm này | Claude (lần bổ sung 2) | Playwright (lỗi strict mode) | Tìm chính xác (`exact: true`) |
| Các đồ thị mới (toàn lớp, Bode, cực–zero, đường mô hình) làm Performance của 4 trang trên điện thoại giả lập rơi xuống 77–79 (mục tiêu ≥ 80), TBT 900–1150 ms | Claude (lần bổ sung 2) | Lighthouse | Chỉ vẽ đồ thị khi hộp của nó sắp lọt vào màn hình; thêm 9 kiểm thử đơn vị và 2 kịch bản E2E. Kết quả ở mục 3 |
| **Đo Lighthouse nhầm máy chủ:** sau khi build lại, máy chủ cũ chưa tắt nên vẫn chạy bản cũ với tệp mới, trang báo lỗi tải tệp mà điểm lại "đẹp" (Performance 93–99) | Claude (cách đo) | Kiểm tra mục `errors-in-console` và `document-title` trong báo cáo Lighthouse, và nhật ký máy chủ báo `EADDRINUSE` | Tắt hẳn tiến trình cũ, chạy bản mới, kiểm tra mọi tệp tĩnh trả 200, đo lại; bỏ hết số đo cũ |
| Hai chú thích trong mã trỏ tới `docs/design/gemini-prompts.md` là tệp không tồn tại | Claude (lần bổ sung 2) | Tìm chuỗi khi viết tài liệu ảnh | Sửa chú thích trỏ tới `docs/design/hinh-minh-hoa.md`, nơi ghi rõ prompt không được lưu trong kho mã |

Bài học: một con số đẹp chưa đủ, phải kiểm tra điều kiện đo có đúng không. Hai lỗi đo (chế độ tối ở lần đầu, máy chủ cũ ở lần bổ sung 2) đều cho điểm cao hơn thực tế.

## 5. Quyết định thiết kế **cần người dùng xác nhận**

Các quyết định này do Claude chọn khi đề bài chưa nói rõ. Đổi được, nhưng cần sửa mã và test.

1. Giá trị của một nhóm = trung bình chỉ số chính của các Run **không bị đánh dấu `FLAGGED`** và có số liệu. Chỉ số chính: STEP → vọt lố, TRACKING → RMSE.
2. Cờ nhóm lệch xa chỉ mang tính **gợi ý**, ngưỡng 3,5 theo điểm MAD, cần tối thiểu 5 nhóm.
3. Sinh viên **xem được Run của mọi nhóm cùng bài nhưng ẩn danh**; giảng viên thấy tên thật, duyệt và xóa được mọi Run, không nộp được Run.
4. **Nhóm do sinh viên tự tạo** và vào bằng mã mời; giảng viên không phân nhóm.
5. Máy chủ **tính lại chỉ số** khi nộp; kết quả xem trước ở trình duyệt chỉ để tham khảo.
6. Giới hạn: 100 Run mỗi người mỗi bài, tệp CSV ≤ 2 MB, so sánh ≤ 4 Run, lưu ≤ 2000 điểm vẽ mỗi Run.
7. Hai gói thêm tạm: `echarts` (đồ thị Scope) và `tsx` (chạy seed và script tạo CSV). Giữ hay bỏ?
8. **Mô hình bậc hai** chỉ hiện cho Run STEP và được ước lượng bằng công thức kinh điển từ độ vọt lố (ζ) và thời gian tăng 10–90% (ωn). Hệ thật có thể khác; trang có ghi rõ là gần đúng.
9. **Rời nhóm không mang Run đi:** Run vẫn thuộc nhóm; vào lại bằng mã mời thì thấy lại. Giảng viên sửa và xóa được mọi bài; sinh viên chỉ sửa nhãn và thẻ của Run mình nộp, chỉ xóa bình luận của mình.
10. **Ảnh minh họa do AI tạo:** dùng cho trang chủ, giới thiệu, đăng nhập và các trạng thái rỗng. Chưa kiểm tra giấy phép sử dụng theo điều khoản hiện hành của Gemini. Giữ, thay hay bỏ?
11. **Làm tiếp hay dừng:** hạn nộp bài (cần thêm cột `dueAt` và migration), quên mật khẩu (cần dịch vụ gửi email), chính sách bảo mật nội dung (CSP).

## 6. Chưa kiểm chứng (không được ghi là đã đạt)

- Chạy trên **Node 24** (môi trường làm việc dùng Node 22.23; `.nvmrc` và `engines` ghi 24).
- Kết nối **Neon**, triển khai **Vercel**, chạy **GitHub Actions** thật, đăng nhập **GitHub OAuth**.
- Điểm Lighthouse **trên bản triển khai** (mới đo trên bản chạy ở máy, không có độ trễ mạng).
- Thử bằng **trình đọc màn hình thật** (NVDA/VoiceOver) và thử bàn phím từng trang bằng tay.
- File migration SQL viết tay có khớp 100% với kết quả `prisma migrate dev` hay không. Cách kiểm tra: chạy `npx prisma migrate dev` trên CSDL trống, nếu báo lệch (drift) thì tạo lại migration.
- Playwright dùng **Chrome hệ thống**, chưa chạy với Chromium do Playwright tải về.
- **Điểm Performance trên điện thoại giả lập dao động** giữa các lần đo (trang Run: 79 và 84 trong hai lần đo liền nhau, cùng máy). Con số phụ thuộc tốc độ máy đo; nên đo lại trên bản triển khai.
- Việc chỉ vẽ đồ thị khi cuộn tới gần dùng `IntersectionObserver`, mới chạy trên Chrome. Chưa thử trên Firefox và Safari. In từ trang Run thường (không phải trang báo cáo) vẽ nốt các đồ thị còn thiếu khi bắt đầu in, nhưng chưa thử bằng máy in thật.
- Ảnh minh họa do AI tạo: chưa kiểm tra giấy phép; một số chi tiết vẽ có thể không đúng về kỹ thuật.

## 7. Nhật ký theo từng thành viên (bổ sung 26/12/2026)

Các mục 1 đến 6 ở trên ghi theo vai trò của từng AI. Mục này bổ sung theo mẫu AI_LOG của môn học, chia theo từng thành viên và có số PR để đối chiếu.

Cách đọc mục này:

- **Nguồn của số liệu.** Ngày, số PR, số tệp và số tệp kiểm thử lấy từ lịch sử git của repo (nhánh `main`, commit `94d532f`). "Ngày gộp PR" là ngày PR được gộp vào `main` (05 và 06/12/2026), không phải ngày nhờ AI.
- **Công cụ.** Theo phân công ở mục 1: bốn module AI-1 đến AI-4 do ChatGPT thực hiện (xem Bảng 3.5 của báo cáo); Claude dựng khung và tích hợp; Gemini vẽ ảnh minh họa.
- **Prompt.** Nội dung gốc của các prompt không được chép vào kho mã (riêng ảnh minh họa xem `docs/design/hinh-minh-hoa.md`). Cột "Prompt (tóm tắt)" chỉ ghi phạm vi việc đã giao.
- **Review.** Người duyệt và số lượt duyệt của từng PR xem ngay trên trang PR trên GitHub; nhóm chưa tổng hợp lại ở đây.
- **Phần tự đánh giá.** Theo yêu cầu của người điều phối (Duy), phần "Tự đánh giá cuối bài" của cả bốn thành viên do Claude soạn nháp từ lịch sử git và mục 1 đến 6 của nhật ký này. Phần đó chỉ dùng các sự việc đã được ghi ở trên, không thêm lời kể riêng của từng bạn. Từng bạn cần đọc lại phần của mình, sửa bằng lời của mình và xác nhận.

### 7.1. Thái Thiên Duy (23130115): điều phối, module AI-2 (chỉ số và mô phỏng), tích hợp

| Ngày gộp PR | Công cụ | Việc nhờ AI | Prompt (tóm tắt) | Kết quả dùng thế nào | Mình đã kiểm chứng / sửa gì | Commit/PR |
| --- | --- | --- | --- | --- | --- | --- |
| 05/12 | Claude | Khung dự án: cấu hình, lược đồ CSDL Prisma, kiểu dữ liệu chung `src/lib/types.ts` | Giao khung và hợp đồng kiểu dữ liệu để các module dùng chung (mục 1 và 2) | Gộp vào `main`: 13 tệp, không có tệp kiểm thử. | PR là khung cấu hình và lược đồ, chưa có kiểm thử riêng; các lớp kiểm tra nằm ở mục 3. | [#12](https://github.com/hanzo-x/control_lab_notebook/pull/12) |
| 05/12 | ChatGPT (AI-2) | Bộ tạo tín hiệu và chỉ số đáp ứng bước | Giao module AI-2: chỉ số STEP và bộ mô phỏng (mục 1) | Gộp vào `main`: 7 tệp, 3 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 3 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#18](https://github.com/hanzo-x/control_lab_notebook/pull/18) |
| 05/12 | ChatGPT (AI-2) | Chỉ số bám quỹ đạo, so sánh và xếp hạng | Giao module AI-2: chỉ số TRACKING, so sánh, xếp hạng | Gộp vào `main`: 8 tệp, 4 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 4 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#19](https://github.com/hanzo-x/control_lab_notebook/pull/19) |
| 05/12 | ChatGPT (AI-2) | Phổ tần số: FFT, giảm số điểm vẽ, quét tần số | Giao module AI-2: phổ và đáp ứng tần số | Gộp vào `main`: 10 tệp, 5 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 5 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#20](https://github.com/hanzo-x/control_lab_notebook/pull/20) |
| 05/12 | ChatGPT (AI-2) | Mô phỏng đáp ứng bước và đáp ứng tần số, tệp `index` | Giao module AI-2: bộ sinh tín hiệu mô phỏng | Gộp vào `main`: 7 tệp, 3 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 3 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#21](https://github.com/hanzo-x/control_lab_notebook/pull/21) |
| 06/12 | Claude | Toàn bộ phần còn lại: giao diện, máy chủ (Server Action, truy vấn có phân quyền), kiểm thử E2E, CI, ảnh minh họa | Giao Claude tích hợp bốn module thành ứng dụng chạy được (mục 2) | Gộp vào `main`: 182 tệp, 27 tệp kiểm thử. Đây là PR lớn nhất vì Claude tích hợp phần còn lại trong một đợt. | Bộ kiểm thử, Playwright và CI ở mục 3; các lỗi bắt được ở mục 4. | [#35](https://github.com/hanzo-x/control_lab_notebook/pull/35) |
| 06/12 | Claude | Điền thông tin nộp bài vào README | Giao Claude điền thông tin nộp bài vào README | Gộp vào `main`: 1 tệp, không có tệp kiểm thử. | PR chỉ sửa README. | [#36](https://github.com/hanzo-x/control_lab_notebook/pull/36) |
| 06/12 | Claude | Báo cáo Lighthouse trên bản triển khai Vercel cho 3 màn hình (`docs/test/lighthouse-2026-12-06/`) | Giao Claude đo Lighthouse trên bản triển khai Vercel và viết báo cáo | Gộp vào `main`: 7 tệp, không có tệp kiểm thử. | Kết quả đo nằm trong thư mục tài liệu của PR. | [#37](https://github.com/hanzo-x/control_lab_notebook/pull/37) |

**Tự đánh giá cuối bài** (Claude soạn nháp, xem ghi chú ở đầu mục 7):

- Phần mình tự làm hoàn toàn: điều phối cả dự án: chia việc cho bốn AI và bốn bạn (mục 1), chạy các prompt ảnh trên Gemini rồi đưa ảnh về (mục 1), xem lại mã, kiểm thử và ảnh minh họa, và đứng tên 8 PR (#12, #18 đến #21, #35 đến #37).
- Phần AI giúp nhiều nhất và mình đã hiểu nó thế nào: Claude dựng khung và nối bốn module thành ứng dụng chạy được (PR #12 và #35). Cách mình hiểu luồng chính: sinh viên nộp một Run, máy chủ tự tính lại chỉ số (kết quả xem trước ở trình duyệt chỉ để tham khảo), lưu vào CSDL, rồi các trang chỉ lấy dữ liệu qua lớp truy vấn có phân quyền và ẩn danh nhóm khác (mục 2 và mục 5).
- Một lần AI sai và cách mình phát hiện: lần đo Lighthouse "chế độ tối" đầu tiên không thật sự chạy ở chế độ tối nên cho 100 điểm sai; lỗi do cách đo của Claude, phát hiện khi kiểm tra ảnh chụp toàn trang thấy nền vẫn trắng, rồi đo lại với trình duyệt đã đặt `cln-theme=dark` (mục 4). Bài học: một con số đẹp chưa đủ, phải kiểm tra điều kiện đo có đúng không.

### 7.2. Phạm Hoàng Hải (23130120): module AI-4 (Scope và thành phần phòng thí nghiệm)

| Ngày gộp PR | Công cụ | Việc nhờ AI | Prompt (tóm tắt) | Kết quả dùng thế nào | Mình đã kiểm chứng / sửa gì | Commit/PR |
| --- | --- | --- | --- | --- | --- | --- |
| 05/12 | ChatGPT (AI-4) | Nền tảng Scope: kiểu dữ liệu và trạng thái xem | Giao module AI-4: trình xem kiểu Scope (mục 1) | Gộp vào `main`: 12 tệp, 4 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 4 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#22](https://github.com/hanzo-x/control_lab_notebook/pull/22) |
| 06/12 | ChatGPT (AI-4) | Xử lý dữ liệu cho engine vẽ và giao diện `ScopeViewer` | Giao module AI-4: Scope, con trỏ, bảng số liệu | Gộp vào `main`: 17 tệp, 3 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 3 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#31](https://github.com/hanzo-x/control_lab_notebook/pull/31) |
| 06/12 | ChatGPT (AI-4) | Bảng chỉ số, chọn Run và đồ thị mini | Giao module AI-4: bảng chỉ số, các biểu đồ phụ | Gộp vào `main`: 13 tệp, 5 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 5 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#32](https://github.com/hanzo-x/control_lab_notebook/pull/32) |
| 06/12 | ChatGPT (AI-4) | Các đồ thị lớn: Bode, hội tụ, cực–zero, khớp, phân tán | Giao module AI-4: các biểu đồ phụ | Gộp vào `main`: 12 tệp, 6 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 6 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#33](https://github.com/hanzo-x/control_lab_notebook/pull/33) |
| 06/12 | ChatGPT (AI-4) | Tải tệp, ghép cột, thanh công cụ xuất hình và trang `dev` | Giao module AI-4: tải tệp và ghép cột | Gộp vào `main`: 12 tệp, 4 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 4 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#34](https://github.com/hanzo-x/control_lab_notebook/pull/34) |

**Tự đánh giá cuối bài** (Claude soạn nháp, xem ghi chú ở đầu mục 7):

- Phần mình tự làm hoàn toàn: mình đứng tên 5 PR cho module Scope và lab (#22, #31 đến #34; 66 tệp, 22 tệp kiểm thử). Mã của các PR này do ChatGPT viết theo phân công ở mục 1; nhật ký chưa ghi phần nào mình tự viết tay.
- Phần AI giúp nhiều nhất và mình đã hiểu nó thế nào: ChatGPT viết trình xem kiểu Scope (con trỏ, bảng số liệu thay thế, URL chia sẻ) và các thành phần lab (bảng chỉ số, tải tệp, ghép cột, biểu đồ phụ). Cách mình hiểu: phần của mình chỉ hiển thị và nhận tệp; chỉ số cuối cùng do máy chủ tính lại khi nộp (mục 5, quyết định 5). Ba đồ thị (Bode, cực–zero, phân tán) lần đầu được nối vào trang thật ở lần bổ sung thứ hai (mục 2).
- Một lần AI sai và cách mình phát hiện: màu chữ cố định trong `MetricsTable`, `UploadDropzone` và `ColumnMappingForm` (phần AI-4) cho độ tương phản 1,83 : 1 trên nền tối, trong khi chuẩn cần 4,5 : 1. Không kiểm thử nào bắt được; Lighthouse chạy ở chế độ tối thật bắt được (trang So sánh 96/100). Đã thêm biến thể `dark:` và đo lại được 100 (mục 4); bản của các tệp này trong PR #32 và #34 đã có `dark:`.

### 7.3. Nguyễn Võ Hoàng Phúc (23130203): module AI-3 (CSV, quyền, đường ống xử lý tệp)

| Ngày gộp PR | Công cụ | Việc nhờ AI | Prompt (tóm tắt) | Kết quả dùng thế nào | Mình đã kiểm chứng / sửa gì | Commit/PR |
| --- | --- | --- | --- | --- | --- | --- |
| 05/12 | ChatGPT (AI-3) | Chính sách quyền `can()` và ẩn danh nhóm | Giao module AI-3: quyền và ẩn danh (mục 1) | Gộp vào `main`: 3 tệp, 1 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 1 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#13](https://github.com/hanzo-x/control_lab_notebook/pull/13) |
| 05/12 | ChatGPT (AI-3) | Bộ đọc và ghi CSV cơ bản, thống kê | Giao module AI-3: đọc CSV bẩn | Gộp vào `main`: 9 tệp, 3 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 3 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#14](https://github.com/hanzo-x/control_lab_notebook/pull/14) |
| 05/12 | ChatGPT (AI-3) | Báo cáo chất lượng CSV, ghép cột và khớp gốc | Giao module AI-3: báo cáo chất lượng, ghép cột | Gộp vào `main`: 6 tệp, 3 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 3 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#15](https://github.com/hanzo-x/control_lab_notebook/pull/15) |
| 05/12 | ChatGPT (AI-3) | Lõi xử lý tệp tải lên của đường ống | Giao module AI-3: đường ống xử lý tệp | Gộp vào `main`: 2 tệp, 1 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 1 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#16](https://github.com/hanzo-x/control_lab_notebook/pull/16) |
| 05/12 | ChatGPT (AI-3) | 8 tệp CSV mẫu và tài liệu giải thích `docs/ai3-giai-thich.md` | Giao module AI-3: CSV mẫu và giải thích | Gộp vào `main`: 10 tệp, không có tệp kiểm thử. | PR chỉ có tài liệu hoặc hình, không có kiểm thử tự động. | [#17](https://github.com/hanzo-x/control_lab_notebook/pull/17) |
| 05/12 | ChatGPT (AI-3) | Đường ống xử lý tệp tải lên và khớp gốc | Giao module AI-3: đường ống xử lý tệp | Gộp vào `main`: 4 tệp, 2 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 2 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#23](https://github.com/hanzo-x/control_lab_notebook/pull/23) |
| 05/12 | ChatGPT (AI-3) | CSV mẫu cả lớp (16 lần đo của 8 nhóm) và script tạo CSV | Giao module AI-3: CSV mẫu của lớp | Gộp vào `main`: 20 tệp, 1 tệp kiểm thử. | Kiểm thử đi kèm trong PR: 1 tệp; sau khi tích hợp, chúng nằm trong bộ 419 kiểm thử ở mục 3. | [#24](https://github.com/hanzo-x/control_lab_notebook/pull/24) |

Ghi chú có sẵn ở mục 3: phần AI-3 được bàn giao hai đợt, số kiểm thử riêng của phần này tăng từ 55 lên 150 sau lần sửa thứ hai.

**Tự đánh giá cuối bài** (Claude soạn nháp, xem ghi chú ở đầu mục 7):

- Phần mình tự làm hoàn toàn: mình đứng tên 7 PR cho module CSV, quyền và đường ống (#13 đến #17, #23, #24; 54 tệp, 11 tệp kiểm thử). Mã do ChatGPT viết theo phân công ở mục 1; nhật ký chưa ghi phần nào mình tự viết tay.
- Phần AI giúp nhiều nhất và mình đã hiểu nó thế nào: ChatGPT viết bộ đọc CSV bẩn, báo cáo chất lượng, ghép cột, hàm quyền `can()` và đường ống xử lý tệp, cùng 8 tệp CSV mẫu và CSV mẫu của cả lớp. Cách mình hiểu phần quyền: quyền được quyết định ở `can()` và ở điều kiện sở hữu trong chính câu lệnh ghi (mục 2), và được kiểm ở máy chủ chứ không chỉ ở giao diện (mục 3: `actions.test.ts` 45 kiểm thử và `e2e/privacy.spec.ts`).
- Một lần AI sai và cách mình phát hiện: mục 4 chưa ghi lỗi cụ thể nào do AI-3 gây ra. Điều đã ghi ở mục 3 là phần AI-3 phải bàn giao hai đợt, số kiểm thử riêng tăng từ 55 lên 150 sau lần sửa thứ hai. Nhật ký không ghi lại lỗi cụ thể của lần bàn giao đầu, nên mình không kể thêm.

### 7.4. Nguyễn Trần Khánh Duy (23130114): module AI-1 (tài liệu và hình ảnh)

| Ngày gộp PR | Công cụ | Việc nhờ AI | Prompt (tóm tắt) | Kết quả dùng thế nào | Mình đã kiểm chứng / sửa gì | Commit/PR |
| --- | --- | --- | --- | --- | --- | --- |
| 05/12 | ChatGPT (AI-1) | Mẫu PR, chữ giao diện tiếng Việt (`docs/ui-copy-vi.md`) và hướng dẫn cho sinh viên, giảng viên | Giao module AI-1: tài liệu giao diện và hướng dẫn (mục 1) | Gộp vào `main`: 4 tệp, không có tệp kiểm thử. | PR chỉ có tài liệu hoặc hình, không có kiểm thử tự động. | [#27](https://github.com/hanzo-x/control_lab_notebook/pull/27) |
| 05/12 | ChatGPT (AI-1) | Kịch bản kiểm thử E2E, checklist tiếp cận, đề cương báo cáo và slide, bộ 30 câu vấn đáp | Giao module AI-1: tài liệu kiểm thử và báo cáo | Gộp vào `main`: 7 tệp, không có tệp kiểm thử. | PR chỉ có tài liệu hoặc hình, không có kiểm thử tự động. | [#28](https://github.com/hanzo-x/control_lab_notebook/pull/28) |
| 06/12 | ChatGPT (AI-1) | Logo, wireframe, ảnh trạng thái rỗng và trang lỗi 404/500 | Giao module AI-1: hình ảnh giao diện | Gộp vào `main`: 20 tệp, không có tệp kiểm thử. | PR chỉ có tài liệu hoặc hình, không có kiểm thử tự động. | [#29](https://github.com/hanzo-x/control_lab_notebook/pull/29) |
| 05/12 | Gemini (prompt do Claude viết, người điều phối chạy) | 30 ảnh minh họa, bản gốc trong `docs/design/gemini/` | Claude viết mô tả cho từng ảnh; Duy chạy trên Gemini rồi đưa ảnh về (xem `docs/design/hinh-minh-hoa.md`) | Gộp vào `main`: 30 tệp, không có tệp kiểm thử. | Ảnh chỉ để trang trí. Chưa kiểm tra giấy phép của ảnh Gemini (mục 5 và `hinh-minh-hoa.md`). | [#30](https://github.com/hanzo-x/control_lab_notebook/pull/30) |

**Tự đánh giá cuối bài** (Claude soạn nháp, xem ghi chú ở đầu mục 7):

- Phần mình tự làm hoàn toàn: mình đứng tên 4 PR về tài liệu và hình (#27 đến #30; 61 tệp, không có tệp kiểm thử vì chỉ là tài liệu và hình). Nội dung do ChatGPT soạn theo phân công ở mục 1; 30 ảnh minh họa do Gemini vẽ theo mô tả Claude viết, Duy chạy. Nhật ký chưa ghi phần nào mình tự viết tay.
- Phần AI giúp nhiều nhất và mình đã hiểu nó thế nào: ChatGPT soạn mẫu PR, chữ giao diện tiếng Việt, hướng dẫn cho sinh viên và giảng viên, kịch bản kiểm thử, đề cương báo cáo, bộ 30 câu vấn đáp, logo và wireframe. Cách mình hiểu: đây là tài liệu và hình, không chạy trong ứng dụng nên không có kiểm thử tự động; độ đúng của chúng phải kiểm bằng cách đọc và đối chiếu với ứng dụng thật.
- Một lần AI sai và cách mình phát hiện: mục 4 chưa ghi lỗi nào do AI-1 gây ra và được bắt. Điều gần nhất là hai rủi ro còn mở ở mục 5 và mục 6: ảnh Gemini chưa kiểm tra giấy phép sử dụng, và một số chi tiết vẽ có thể sai về kỹ thuật. Đây là điểm cần kiểm chứng tiếp, chưa phải lỗi đã bắt được, nên mình không kể như một lỗi đã xảy ra.

### 7.5. Cập nhật cho mục 6 (kiểm chứng sau ngày 03/12/2026)

Mục 6 viết trước khi triển khai. Sau đó có thêm ba việc đã kiểm chứng:

- Triển khai Neon và Vercel: ứng dụng chạy tại https://control-lab-notebook.vercel.app (xem README, PR #36).
- Lighthouse trên bản triển khai: đo ngày 06/12/2026, kết quả ở `docs/test/lighthouse-2026-12-06/` (PR #37).
- GitHub Actions: lần chạy #6 trên `main` (commit `94d532f`) thành công sau 4 phút 2 giây.

Các việc còn lại ở mục 6 chưa có thêm kiểm chứng, trong đó có thử bằng trình đọc màn hình thật, thử trên Firefox và Safari, và đăng nhập GitHub OAuth.

