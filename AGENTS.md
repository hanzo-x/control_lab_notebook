# AGENTS.md — Luật dự án Control Lab Notebook

Tệp này dành cho mọi AI hoặc người tham gia sửa mã. Đọc hết trước khi sửa. Nếu một luật ở đây mâu thuẫn với yêu cầu của người dùng, hãy **dừng lại và hỏi**, đừng tự phá luật.

## 1. Dự án là gì

Control Lab Notebook (CLN) là sổ thí nghiệm điều khiển cho môn PHY10615. Sinh viên tải CSV từ MATLAB, Simulink hoặc STM32. Hệ thống kiểm tra CSV bẩn, vẽ đồ thị kiểu Scope, tính chỉ số **STEP** (đáp ứng bước) hoặc **TRACKING** (bám quỹ đạo), so sánh các Run của cùng một bài, rồi đánh dấu nhóm có số liệu lệch xa so với cả lớp. Có hai vai trò: `STUDENT` và `INSTRUCTOR`.

Thuật ngữ dùng thống nhất: **Bài** (LabTask), **Nhóm** (Group), **Run** (một lần chạy thí nghiệm), **Chỉ số** (metrics), **Nhóm lệch xa** (outlier).

## 2. Công nghệ bắt buộc (không đổi, không thêm gói mới khi chưa hỏi)

| Phần | Phiên bản đang dùng |
| --- | --- |
| Next.js App Router + Turbopack | 16.5.0 |
| React / TypeScript (strict) | 19.3.1 / 5.9.3 |
| Tailwind CSS (cấu hình bằng CSS) | 4.3.5 |
| Thành phần giao diện | kiểu shadcn/ui viết tay trên Radix 1.8.1 |
| ORM + CSDL | Prisma 7.10.1 + PostgreSQL (Neon) |
| Đăng nhập | Better Auth 1.7.29 |
| Kiểm tra dữ liệu vào | Zod 4.6.7 |
| Đồ thị | ECharts 6.1.0 |
| Kiểm thử | Vitest 4.1.12 + React Testing Library, Playwright 1.65.2 |
| Node | 24 (`.nvmrc`) |

**Gói cần người dùng xác nhận giữ hay bỏ:** `echarts` (đồ thị Scope) và `tsx` (chạy `prisma/seed.ts` và các script tạo CSV mẫu). Hai gói này được thêm tạm khi tích hợp.

## 3. Luật bắt buộc

1. **Mọi Server Action bắt đầu bằng `requireUser()`** (`src/lib/dal.ts`). Chưa đăng nhập thì chuyển về `/login`, không đụng tới CSDL.
2. **Route Handler dùng `getSessionUser()`** và trả JSON `401` khi chưa đăng nhập. Lỗi luôn có dạng `{ "error": "thông báo tiếng Việt" }`.
3. **Mọi quyền đi qua `can(actor, action, ctx)`** (`src/lib/policy/can.ts`). Không viết `if (role === ...)` rải rác. Ẩn nút trên giao diện chỉ là tiện lợi, **máy chủ mới là nơi chặn thật** (có test chứng minh ở `src/app/actions/actions.test.ts`).
4. **Lọc quyền sở hữu nằm ngay trong câu lệnh ghi:** `updateMany` / `deleteMany` có `where` chứa `authorId`, `groupId`. Không "tìm rồi ghi" rời nhau.
5. **Mọi dữ liệu từ trình duyệt đi qua Zod** (`src/lib/schemas/`). Schema dùng `z.strictObject` để từ chối trường lạ như `status`, `authorId`, `metrics`. Lỗi trả bằng `z.flattenError`.
6. **Máy chủ tự tính lại chỉ số khi nộp Run.** Kết quả xem trước ở trình duyệt chỉ để tham khảo, không bao giờ được tin.
7. **Ẩn danh bằng cách cắt dữ liệu ở máy chủ** (`src/lib/policy/anonymize.ts`, `src/lib/server/queries.ts`), không bằng CSS. Sinh viên thấy Run của nhóm khác dưới tên "Nhóm A, B…" và không thấy tác giả, thẻ, bình luận, báo cáo chất lượng hay ghi chú duyệt.
8. **Không có bí mật trong `NEXT_PUBLIC_*`.** Không commit `.env`. Không ghi mật khẩu thật vào mã hay tài liệu (chỉ mật khẩu demo).
9. **Chữ trên giao diện bằng tiếng Việt, có gợi ý cách sửa** ("Thiếu cột `y`. Hãy thêm cột này vào tệp rồi chọn lại."). Chuỗi dùng chung nằm ở `src/components/lab/strings.ts` và `docs/ui-copy-vi.md`.
10. **Truy cập được:** mọi đồ thị có bảng số liệu thay thế; có `aria-label`, nhãn cho ô nhập, `role="alert"` cho lỗi; không dùng màu làm tín hiệu duy nhất; **mọi màu chữ cố định phải có biến thể `dark:`** (đã từng sai ở bảng so sánh).
11. **Không dùng `middleware.ts`.** Next 16 dùng `src/proxy.ts`.
12. **`/dev/*` chỉ chạy khi không phải production** (`src/app/dev/layout.tsx` trả 404 ở production).
13. **Đồ thị phụ (`MiniPlot`) chỉ được dựng khi hộp của nó sắp lọt vào màn hình** (`IntersectionObserver`, cách màn hình 300 px) để trang nhiều đồ thị không nặng máy yếu. Trang cần đủ đồ thị ngay (trang báo cáo để in) bọc phần đó trong `<EagerPlots>`. Khung đồ thị luôn có `role="img"` và `aria-label`, bảng số liệu thay thế nằm ngoài phần dựng chậm. Đồ thị Scope chính ở đầu trang vẫn dựng ngay.
14. **Ảnh minh họa nằm ở `public/illustrations/`, mỗi tệp ≤ 300 KB và phải được dùng ở ít nhất một nơi** (`src/components/app/illustrations.test.ts` kiểm tra cả hai). Ảnh chỉ để trang trí có `alt=""`; ảnh mang ý nghĩa có `alt` tiếng Việt. Ảnh do AI tạo phải được ghi nguồn gốc ở `docs/design/hinh-minh-hoa.md` và không dùng làm bằng chứng cho một con số.
15. **Nhãn chấm trên đồ thị phân tán dùng `labelLayout.hideOverlap`** (cần `LabelLayout` đã đăng ký ở `src/components/scope/engine/renderer.ts`) để các nhãn sát nhau không chồng thành mảng chữ.

## 4. Bản đồ mã nguồn

```
src/lib/types.ts           Hợp đồng kiểu dữ liệu dùng chung (Series, Metrics, QualityReport, Actor…)
src/lib/limits.ts          Giới hạn: MAX_CSV_BYTES, MAX_PLOT_POINTS, MAX_COMPARE_RUNS, MAX_TAGS
src/lib/csv/               Đọc CSV bẩn: dấu phân cách, phẩy thập phân, BOM, hàng lỗi
src/lib/pipeline/          CSV -> chuỗi tín hiệu chuẩn hóa (giây), báo cáo chất lượng
src/lib/metrics/           Chỉ số STEP / TRACKING (RMSE tính theo thời gian, hình thang)
src/lib/stats/             Trung vị, MAD, điểm lệch (flagOutliers)
src/lib/sim/               Mô phỏng tạo dữ liệu mẫu
src/lib/domain/            Nhãn, trạng thái, chỉ số chính, ẩn danh nhóm, chú thích đồ thị, model.ts (ước lượng mô hình bậc hai từ Run STEP)
src/lib/policy/            can() và ẩn danh
src/lib/schemas/           Zod cho Server Action
src/lib/server/            analyze (CSV -> Run), queries (đọc có phân quyền), csv-response
src/app/actions/           Server Action: tasks (tạo, sửa, xóa), groups (tạo, vào, đổi tên, rời), runs (xem trước, nộp, duyệt, xóa, sửa nhãn, bình luận, xóa bình luận)
src/app/                   Trang: /, /gioi-thieu, /login, /signup, /tasks, /tasks/[id] (+ upload, compare), /runs/[id] (+ report), /groups, /account
src/app/api/               auth, health, xuất CSV của Run và của Bài
src/components/scope/      Trình xem kiểu Scope (đồ thị, con trỏ, bảng, URL chia sẻ)
src/components/lab/        Thành phần phòng thí nghiệm: tải tệp, ghép cột, bảng chỉ số, so sánh
src/components/app/        Thành phần của từng trang (DashboardPanel, ModelAnalysis, ClassScatter, ReportChart, CommentForm…)
prisma/                    schema, migration SQL, seed
public/demo/               CSV mẫu (sạch, bẩn, mili giây, dữ liệu cả lớp)
public/illustrations/      Ảnh minh họa do AI tạo, đã nén (bản gốc ở docs/design/gemini/)
e2e/                       Kịch bản Playwright
docs/                      Hướng dẫn, kiểm thử, thiết kế, báo cáo
```

## 5. Quy tắc nghiệp vụ đã chốt

- **Chỉ số chính để xếp hạng nhóm:** STEP → vọt lố (`overshootPct`), TRACKING → `rmse`.
- **Giá trị của một nhóm** = trung bình chỉ số chính của các Run **không** bị `FLAGGED` và có số liệu.
- **Cờ "Lệch xa so với trung vị"** dùng điểm MAD: `0,6745 · (x − trung vị) / MAD`, ngưỡng 3,5, cần ít nhất 5 nhóm. Cờ chỉ mang tính gợi ý, giảng viên quyết định.
- **Nhóm do sinh viên tạo** và vào bằng mã mời 8 ký tự. Giảng viên không phân nhóm, không nộp Run, nhưng duyệt và xóa được mọi Run.
- **Giới hạn:** tệp CSV ≤ 2.000.000 byte; ≤ 100 Run mỗi người mỗi bài; ≤ 5 thẻ (mỗi thẻ ≤ 24 ký tự); so sánh ≤ 4 Run; lưu ≤ 2000 điểm vẽ mỗi Run (chỉ số vẫn tính trên toàn bộ mẫu).
- Thời gian luôn quy về **giây** trước khi vẽ và tính. CSV tính bằng mili giây phải được người dùng xác nhận (hệ số `timeScale`).
- **Quyền sửa và xóa:** giảng viên tạo, sửa (tên, mô tả), xóa bài và xóa mọi bình luận. Sinh viên chỉ sửa nhãn và thẻ của Run mình nộp, chỉ xóa Run và bình luận của mình, chỉ đổi tên hoặc rời nhóm mình là thành viên. **Rời nhóm không mang Run đi:** Run vẫn thuộc nhóm; vào lại bằng mã mời thì thấy lại.
- **Mô hình bậc hai** (chỉ cho Run STEP, `src/lib/domain/model.ts`): ζ = −ln(Mp) / √(π² + ln²(Mp)) từ độ vọt lố, ωn từ thời gian tăng 10–90%. Đây là **ước lượng gần đúng**, giao diện luôn nói rõ điều đó.
- **"Nghi ngờ" có hai nghĩa, đừng lẫn:** cờ đỏ ⚑ do giảng viên đặt (Run bị loại khỏi giá trị nhóm và khỏi đồ thị toàn lớp) và dấu ⚠ vàng do hệ thống gợi ý (Run vẫn được vẽ để thấy nó lệch ở đâu).

## 6. Quy trình làm việc

```bash
npm run typecheck     # tsc --noEmit, phải sạch
npm run lint          # ESLint, phải sạch
npm test              # Vitest
npm run build         # prisma generate + next build
npm run test:e2e      # Playwright, cần CSDL đã seed và máy chủ đang chạy hoặc để cấu hình tự bật
```

- Sửa logic thì **thêm hoặc cập nhật test trong cùng lần sửa**. Số liệu mong đợi phải tính độc lập (tay hoặc công thức), không chép từ kết quả chương trình.
- Đã từng có lỗi chỉ lộ ra nhờ kiểm thử: chữ `Đ` bị bỏ dấu sai khi đặt tên tệp, `setState` trong `useEffect` làm ESLint báo lỗi, giới hạn đăng nhập của Better Auth làm E2E rớt, màu chữ cố định không đọc được ở chế độ tối. Đừng bỏ qua bước kiểm tra.
- Ghi lại mỗi phần việc do AI làm và cách kiểm chứng trong [`AI_LOG.md`](AI_LOG.md).
- **Đo Lighthouse hoặc chạy E2E sau khi build lại:** tắt hẳn máy chủ cũ trước (tiến trình có tên `next-server`, nên `pkill -f "next start"` không bắt được; dùng `ps` rồi `kill`). Máy chủ cũ còn sống sẽ phục vụ bản cũ với tệp mới và cho số đo sai. Sau khi bật bản mới, kiểm tra báo cáo không có lỗi trong console (`errors-in-console`) và tiêu đề trang đúng.
- Chụp ảnh toàn trang để làm tài liệu: cuộn qua trang trước khi chụp, vì đồ thị xa dưới màn hình chỉ dựng khi cuộn tới gần.
- Prisma 7 trong môi trường hạn chế mạng: nếu `prisma generate` không tải được engine, xem phần "Sự cố thường gặp" trong `README.md`.
