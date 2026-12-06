# Control Lab Notebook (CLN)

![Đường tín hiệu đi về mức ổn định](docs/design/readme-banner.png)

**Control Lab Notebook** là *sổ thí nghiệm điều khiển* của lớp PHY10615. Trước đây số liệu thí nghiệm nằm rải rác trong các tệp Excel cá nhân. Giờ mỗi nhóm tải tệp CSV (xuất từ MATLAB, Simulink, STM32 hoặc Excel) lên một nơi chung. Hệ thống:

1. **Kiểm tra CSV bẩn** và nói rõ cách sửa bằng tiếng Việt.
2. **Vẽ đồ thị kiểu Scope** (zoom, kéo, con trỏ A/B, bảng số liệu thay thế).
3. **Tính chỉ số điều khiển** cho bài STEP (đáp ứng bước) hoặc TRACKING (bám quỹ đạo).
4. **So sánh các Run** của cùng một bài, trong đó nhóm khác được **ẩn danh**.
5. **Đánh dấu nhóm có số liệu lệch xa** so với cả lớp để giảng viên xem lại.

> Sinh viên thực hiện: Thái Thiên Duy (23130115), Phạm Hoàng Hải (23130120), Nguyễn Võ Hoàng Phúc (23130203), Nguyễn Trần Khánh Duy (23130114) · Lớp 23VLTH · Mã nguồn: https://github.com/hanzo-x/control_lab_notebook · Bản triển khai: https://control-lab-notebook.vercel.app

## Ảnh chụp màn hình

Chụp từ bản `next build` chạy thật với dữ liệu demo. Ảnh lớn hơn nằm trong [`docs/screenshots/`](docs/screenshots/).

| | |
| --- | --- |
| <img src="docs/screenshots/bai-bam-quy-dao.png" width="420" alt="Trang một bài thí nghiệm: bảng các nhóm, nhóm khác hiện tên ẩn danh, một nhóm bị gắn cờ lệch xa"> | <img src="docs/screenshots/so-sanh.png" width="420" alt="Trang so sánh hai Run: đồ thị Scope ba khung, bảng chỉ số và bảng chênh lệch A trừ B"> |
| **Một bài thí nghiệm.** Nhóm khác hiện là "Nhóm A, B…". | **So sánh hai Run.** Có đồ thị hiệu A − B và dải dung sai. |
| <img src="docs/screenshots/nop-run-csv-ban.png" width="420" alt="Nộp Run: báo cáo chất lượng của tệp CSV có dòng hỏng"> | <img src="docs/screenshots/chi-tiet-run.png" width="420" alt="Chi tiết một Run: Scope, chỉ số và bình luận"> |
| **Nộp CSV bẩn.** Báo lỗi, cảnh báo và gợi ý sửa. | **Chi tiết một Run.** Đồ thị, chỉ số, bảng số liệu, bình luận. |
| <img src="docs/screenshots/che-do-toi.png" width="420" alt="Chế độ tối"> | <img src="docs/screenshots/dien-thoai.png" width="200" alt="Giao diện trên điện thoại"> |
| **Chế độ tối.** | **Điện thoại.** Không tràn ngang. |
| <img src="docs/screenshots/trang-chu-day-du.png" width="420" alt="Trang chủ đầy đủ với ảnh minh họa, các bước dùng và lời kêu gọi ở cuối trang"> | <img src="docs/screenshots/bang-dieu-khien.png" width="420" alt="Trang Bài thí nghiệm với khung Cần xem xét và ô tìm bài"> |
| **Trang chủ.** Giới thiệu, 4 bước dùng, ảnh minh họa. | **Bảng việc.** Khung “Cần xem xét” và ô tìm bài không cần gõ dấu. |
| <img src="docs/screenshots/mo-hinh-bac-hai.png" width="420" alt="Phần mô hình bậc hai ước lượng: bảng thông số, đồ thị so với dữ liệu đo, Bode và bản đồ cực–zero"> | <img src="docs/screenshots/bieu-do-ca-lop.png" width="420" alt="Biểu đồ cả lớp: mỗi chấm là một Run, hai trục là RMSE và sai số lớn nhất, đường nét đứt nối các Run thuộc front Pareto"> |
| **Mô hình bậc hai ước lượng** từ Run STEP (chỉ là gần đúng). | **Toàn lớp trên một đồ thị.** Mỗi chấm là một Run; hình thoi là Run thuộc front Pareto. |
| <img src="docs/screenshots/bao-cao-in.png" width="420" alt="Trang báo cáo để in của một Run"> | <img src="docs/screenshots/tai-khoan.png" width="420" alt="Trang tài khoản: đổi tên hiển thị và đổi mật khẩu"> |
| **Báo cáo để in** hoặc lưu PDF. | **Tài khoản.** Đổi tên hiển thị, đổi mật khẩu. |
| <img src="docs/screenshots/gioi-thieu.png" width="420" alt="Trang Giới thiệu và kỹ thuật, mở được khi chưa đăng nhập"> | |
| **Giới thiệu và kỹ thuật.** Công khai, không cần đăng nhập. | |

## Công nghệ (phiên bản thật trong `package.json`)

| Phần | Công nghệ |
| --- | --- |
| Ứng dụng | Next.js **16.5.0** (App Router, Turbopack), React **19.3.1**, TypeScript **5.9.3** strict |
| Giao diện | Tailwind CSS **4.3.5** (cấu hình bằng CSS), thành phần kiểu shadcn/ui trên Radix **1.8.1** |
| Đồ thị | Apache ECharts **6.1.0** |
| Dữ liệu | Prisma ORM **7.10.1** + PostgreSQL (Neon) qua `@prisma/adapter-pg` |
| Đăng nhập | Better Auth **1.7.29** (email + mật khẩu; GitHub tùy chọn) |
| Kiểm tra dữ liệu vào | Zod **4.6.7** |
| Kiểm thử | Vitest **4.1.12** + React Testing Library, Playwright **1.65.2** |
| Môi trường | Node.js **24** (xem `.nvmrc`) |

Hai gói `echarts` và `tsx` được thêm trong lúc tích hợp và **đang chờ chủ dự án xác nhận giữ hay bỏ** (xem [AI_LOG.md](AI_LOG.md)).

## Chạy trên máy

Bạn cần: **Node.js 24**, **PostgreSQL** (cài trên máy, chạy bằng Docker, hoặc dùng [Neon](https://neon.tech) miễn phí) và `git`.

```bash
# 1. Cài thư viện (tự chạy `prisma generate` ở cuối)
npm ci

# 2. Tạo tệp cấu hình riêng từ mẫu, rồi mở .env điền giá trị (xem bảng bên dưới)
#    (Windows cmd dùng: copy .env.example .env  —  PowerShell và macOS/Linux dùng cp)
cp .env.example .env

# 3. Tạo các bảng trong cơ sở dữ liệu (chạy file SQL trong prisma/migrations)
npm run db:deploy

# 4. Nạp dữ liệu demo: tài khoản, nhóm, bài và 19 Run
npm run db:seed

# 5. Chạy
npm run dev
```

Mở <http://localhost:3000>. Nếu chưa có PostgreSQL, cách nhanh nhất là Docker:

```bash
docker run --name cln-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=cln -p 5432:5432 -d postgres:16
# rồi đặt trong .env:  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cln"
```

Khi chạy kiểu sản xuất: `npm run build` rồi `npm run start`.

### Biến môi trường

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL. Neon: `postgresql://USER:PASSWORD@HOST/DB?sslmode=require` |
| `BETTER_AUTH_SECRET` | Có | Khóa bí mật cho phiên đăng nhập, ít nhất 32 ký tự. Tạo bằng `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Có | Địa chỉ gốc của ứng dụng: `http://localhost:3000` khi chạy máy, địa chỉ Vercel khi triển khai |
| `INSTRUCTOR_EMAILS` | Có | Các email giảng viên, cách nhau bằng dấu phẩy. Ai **đăng ký** bằng email này sẽ là `INSTRUCTOR`, mọi người khác là `STUDENT` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Không | Bật đăng nhập bằng GitHub (chưa kiểm chứng) |
| `SEED_PASSWORD` | Không | Mật khẩu của tài khoản demo khi chạy seed (mặc định `Demo@12345`) |

Không đặt bí mật vào biến có tiền tố `NEXT_PUBLIC_`, vì trình duyệt đọc được.

## Tài khoản và dữ liệu demo

Sau `npm run db:seed` (chạy lại nhiều lần vẫn an toàn, không tạo trùng):

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Giảng viên | `giangvien@example.com` | `Demo@12345` |
| Sinh viên | `sv1@example.com` … `sv9@example.com` | `Demo@12345` |

- `sv1` đến `sv8` đã ở trong 8 nhóm (`sv1` ở "Cánh tay 6 bậc", `sv5` ở "Tay máy SCARA"…). Mã mời của nhóm là `DEMOG1` … `DEMOG8`.
- `sv9` **chưa có nhóm**, dùng để thử "tạo nhóm", "vào nhóm bằng mã mời" và nộp Run đầu tiên.
- Bài **"Bám quỹ đạo sin khớp 1 (lớp demo)"** có 16 Run của 8 nhóm. Nhóm "Tay máy SCARA" cố ý đo kém hơn hẳn nên bị gắn cờ *Lệch xa so với trung vị* (xem [docs/demo-class.md](docs/demo-class.md)).
- Bài **"Đáp ứng bước 1 rad (STEP)"** có 3 Run, trong đó một Run bị giảng viên gắn cờ.
- Các CSV mẫu để tự thử nộp nằm ở `public/demo/` (sạch, dấu chấm phẩy kiểu Excel tiếng Việt, tính bằng mili giây, thiếu cột, dòng hỏng, thời gian đi lùi hoặc trùng, tín hiệu phẳng). Danh sách và ý nghĩa ở [docs/demo-csv.md](docs/demo-csv.md).

> **Khi triển khai công khai,** hãy đặt `SEED_PASSWORD` khác hoặc không nạp tài khoản demo, vì mật khẩu mặc định đã nằm trong tài liệu này.

## Cách dùng nhanh

**Sinh viên:** đăng ký → tạo nhóm (hoặc vào nhóm bằng mã mời) → chọn bài → *Nộp Run* → chọn tệp CSV → xem báo cáo chất lượng → *Xác nhận cột* → xem trước và nộp. Xem [hướng dẫn sinh viên](docs/guide/huong-dan-sinh-vien.md).

**Giảng viên:** đăng ký bằng email nằm trong `INSTRUCTOR_EMAILS` → *Tạo bài thí nghiệm* → xem các nhóm đã nộp → *Duyệt* hoặc *Gắn cờ* Run, bình luận tại một mốc thời gian. Xem [hướng dẫn giảng viên](docs/guide/huong-dan-giang-vien.md).

## Tính năng

| Nhóm | Có gì |
| --- | --- |
| Tài khoản | Đăng ký, đăng nhập, đăng xuất; hai vai trò; chuyển hướng về trang đang xem sau khi đăng nhập. Trang **Tài khoản** để đổi tên hiển thị và đổi mật khẩu |
| Bài và nhóm | Giảng viên tạo, sửa tên và mô tả, xóa bài STEP hoặc TRACKING, và khai báo cột. Sinh viên tạo nhóm, vào nhóm bằng mã mời 8 ký tự, sao chép mã mời, đổi tên nhóm, rời nhóm (Run vẫn ở lại nhóm, vào lại bằng mã mời) |
| Nộp Run | 4 bước: chọn tệp → kiểm tra → ghép cột → xem trước và nộp. Có nhãn và tối đa 5 thẻ cho mỗi Run; người nộp sửa được nhãn và thẻ sau đó |
| Kiểm tra CSV | Tự nhận dấu `,` hoặc `;`, số thập phân `.` hoặc `,`, BOM, dòng hỏng, thời gian trùng hoặc đi lùi, đơn vị mili giây, tín hiệu phẳng, gai đơn lẻ, nghi nhầm độ/radian, nghi bão hòa, lấy mẫu không đều |
| Scope | Zoom và kéo, con trỏ A/B, nhiều khung, thiết lập sẵn, xuất PNG và SVG, bộ ảnh kiểu báo cáo, chia sẻ góc nhìn qua URL, **Bảng số liệu** thay cho đồ thị |
| Chỉ số | STEP: vọt lố, thời gian tăng, thời gian xác lập, sai số xác lập, thời gian đạt đỉnh, IAE, ISE, ITAE. TRACKING: RMSE (theo trọng số thời gian), sai số lớn nhất, thời gian hội tụ, RMSE xác lập, sai số ban đầu, IAE, ISE, ITAE. Thêm chỉ số của tín hiệu điều khiển `u` (chattering, năng lượng, bão hòa, phổ) khi có cột `u` |
| So sánh | Chọn 2 đến 4 Run cùng bài; đồ thị chồng, đồ thị hiệu A − B với dải dung sai, bảng chỉ số và bảng chênh lệch |
| Mô hình ước lượng | Với Run STEP, hệ thống ước lượng mô hình bậc hai từ độ vọt lố và thời gian tăng (hệ số tắt dần ζ, tần số riêng ωn), vẽ đường mô hình lên dữ liệu đo, kèm đồ thị Bode và bản đồ cực–zero. Đây là **ước lượng gần đúng**, hệ thật có thể khác |
| Cả lớp | Trang một bài có đồ thị **toàn lớp** (mỗi chấm là một Run, hai chỉ số của bài, đường front Pareto, bấm chấm để mở Run) bên cạnh bảng các nhóm |
| Nhóm lệch xa | Điểm MAD > 3,5 so với trung vị lớp (cần ít nhất 5 nhóm), chỉ mang tính gợi ý |
| Ẩn danh | Sinh viên thấy Run của nhóm khác dưới tên "Nhóm A…", không thấy tác giả, thẻ, bình luận, báo cáo chất lượng. Cắt dữ liệu ở máy chủ, không dùng CSS |
| Duyệt | Giảng viên duyệt, gắn cờ kèm ghi chú, xóa Run; bình luận theo mốc thời gian. Giảng viên xóa được mọi bình luận, sinh viên xóa bình luận của mình |
| Việc cần làm | Đầu trang Bài thí nghiệm: giảng viên có khung **Cần xem xét** (Run chờ duyệt lâu nhất, số Run bị đánh dấu Nghi ngờ), sinh viên thấy Run gần đây của mình. Ô tìm bài không cần gõ dấu và lọc theo chế độ |
| Báo cáo in | Mỗi Run có trang báo cáo gọn (đồ thị, chỉ số, mô hình, bình luận). Dùng hộp thoại in của trình duyệt để in hoặc lưu PDF |
| Xuất dữ liệu | CSV của một Run và CSV bảng chỉ số của cả bài (có chế độ Excel tiếng Việt: `;` + phẩy thập phân + BOM) |
| Trang công khai | Trang chủ và trang **Giới thiệu và kỹ thuật** mở được khi chưa đăng nhập; có `robots.txt` và `sitemap.xml`. Trang riêng tư không cho công cụ tìm kiếm lập chỉ mục |
| Giao diện | Tiếng Việt, chế độ sáng/tối/theo hệ thống, dùng được trên điện thoại. Ảnh minh họa do AI tạo, chỉ để trang trí (xem [docs/design/hinh-minh-hoa.md](docs/design/hinh-minh-hoa.md)). Đồ thị nằm xa dưới màn hình chỉ được vẽ khi cuộn tới gần, để trang mở nhanh hơn trên máy yếu |

Thư viện thành phần mở rộng (`src/components/lab/`) có kiểm thử. Đồ thị Bode, bản đồ cực–zero và đồ thị toàn lớp (có front Pareto) **đã gắn vào trang**. Bản đồ nhiệt sáu khớp, nhiều khung sáu khớp và đường hội tụ **chưa gắn vào luồng chính**; xem thử ở <http://localhost:3000/dev/lab> khi chạy `npm run dev`. Các trang `/dev/*` tự tắt (trả 404) ở bản production.

## Kiểm thử

```bash
npm run typecheck      # TypeScript strict
npm run lint           # ESLint
npm test               # Vitest: logic, thành phần giao diện, quyền của Server Action
npm run build          # build thật
npm run test:e2e       # Playwright: cần CSDL đã seed (cần `npx playwright install chromium` lần đầu)
```

Kết quả lần kiểm tra cuối (03/12/2026, môi trường làm việc dùng **Node 22.23**, PostgreSQL 16, bản `next build`):

| Kiểm tra | Kết quả |
| --- | --- |
| `tsc --noEmit` | Sạch |
| `eslint .` | Sạch |
| Vitest | **65 tệp, 419 kiểm thử, đạt hết** (khoảng 28 giây) |
| Playwright (Chrome hệ thống) | **51 kịch bản đạt** (khoảng 75 giây mỗi lần). Chạy 2 lần liên tiếp: lần đầu trên CSDL có bảng dựng từ file migration và dữ liệu từ seed, lần hai trên một CSDL khác đã qua nhiều lần chạy kiểm thử trước; cả hai đều 51/51 |
| Lighthouse 13.6, 18 trang, sáng và tối | **Accessibility 100** ở cả 36 lần đo |
| Lighthouse 6 trang, desktop | Accessibility 100, Best Practices 100, Performance 99–100 |
| Lighthouse 6 trang, điện thoại giả lập chậm | Accessibility 100, Best Practices 100, Performance **78–98** (thấp nhất là trang Run) |

Cách đọc kết quả Lighthouse: đo trên **bản chạy ở máy, không phải bản triển khai**, nên chưa có độ trễ mạng. Lighthouse chỉ bắt được một phần lỗi truy cập. Vẫn cần thử bàn phím và trình đọc màn hình bằng tay (xem [docs/test/checklist-tiep-can-lighthouse.md](docs/test/checklist-tiep-can-lighthouse.md)).

Hai điều nói thẳng về điểm đo:

- **Điểm Performance của trang Run (TRACKING) trên điện thoại giả lập dao động 78–84 giữa các lần đo,** sát hoặc dưới mục tiêu 80 của checklist. Phần nặng là dựng React và nạp thư viện ECharts (khoảng 551 KB, nén còn khoảng 187 KB) trên CPU giả lập chậm gấp 4 lần. Nhóm đã giảm bằng cách chỉ vẽ đồ thị khi cuộn tới gần (trang bài từ 78 lên 93–96) nhưng chưa tối ưu thêm. Các trang khác trên điện thoại: 81–98.
- **Điểm SEO 66 ở các trang cần đăng nhập là có chủ ý:** `robots.txt` chặn lập chỉ mục chúng, Lighthouse báo "Page is blocked from indexing". Hai trang công khai (`/`, `/gioi-thieu`) đạt SEO 100.

Kịch bản E2E và ánh xạ sang 15 kịch bản của đề ở [docs/test/e2e-scenarios.md](docs/test/e2e-scenarios.md).

### CI

`.github/workflows/ci.yml` có 2 việc: **check** (kiểu, lint, Vitest, build) và **e2e** (PostgreSQL 16, migrate, seed, build, Playwright). *Đã chạy trên GitHub Actions, kết quả xem ở tab Actions của repo.*

## Triển khai (Vercel + Neon)

*Các bước 1 đến 4 đã được làm trên Neon và Vercel thật ngày 06/12/2026, bản chạy ở địa chỉ đầu tệp. Bước 5 (đo Lighthouse trên địa chỉ thật) chưa làm.*

1. Tạo project trên [Neon](https://neon.tech), sao chép chuỗi kết nối vào `DATABASE_URL`.
2. Từ máy bạn: `npm run db:deploy` rồi `npm run db:seed` (nhớ đặt `SEED_PASSWORD` riêng nếu công khai).
3. Đẩy mã lên GitHub, nhập repo vào [Vercel](https://vercel.com). Khai báo `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (địa chỉ Vercel), `INSTRUCTOR_EMAILS`.
4. Vercel chạy `npm run build` (đã gồm `prisma generate`). Tệp CSV tải lên tối đa 2 MB (Server Action cho phép 3 MB). Hãy kiểm tra giới hạn kích thước yêu cầu hiện hành của Vercel.
5. Đo lại Lighthouse trên địa chỉ thật và điền vào [docs/test/checklist-tiep-can-lighthouse.md](docs/test/checklist-tiep-can-lighthouse.md).

## Cấu trúc thư mục

```
src/app/            Trang, Server Action (actions/), API (api/)
src/components/     scope/ (trình xem Scope), lab/ (thành phần phòng thí nghiệm), app/ (thành phần trang), ui/
src/lib/            csv, pipeline, metrics, policy (quyền), schemas (Zod), server (truy vấn), domain, sim, stats
prisma/             schema.prisma, migrations/, seed.ts
public/demo/        CSV mẫu
public/illustrations/  Ảnh minh họa do AI tạo, đã nén (WebP và PNG, mỗi ảnh dưới 300 KB)
e2e/                Kịch bản Playwright
docs/               Hướng dẫn, kiểm thử, thiết kế (có ảnh gốc từ Gemini), báo cáo, ảnh chụp màn hình
AGENTS.md           Luật dự án cho người và AI
AI_LOG.md           Nhật ký làm việc với AI
```

## Quyết định kỹ thuật

- **Máy chủ là nơi quyết định quyền.** Mọi Server Action bắt đầu bằng `requireUser()`, mọi quyền qua `can()`, điều kiện sở hữu nằm ngay trong câu lệnh ghi. 45 kiểm thử chứng minh sinh viên không duyệt, xóa hay tạo bài được dù gửi thẳng yêu cầu.
- **Máy chủ tự tính lại chỉ số khi nộp.** Kết quả xem trước ở trình duyệt chỉ để tham khảo.
- **Ẩn danh bằng cắt dữ liệu ở máy chủ,** để dữ liệu thật không bao giờ rời máy chủ.
- **Thời gian quy về giây** trước khi vẽ và tính. CSV tính bằng mili giây phải được người nộp xác nhận.
- **RMSE tính theo trọng số thời gian** (quy tắc hình thang) để công bằng khi các mẫu không cách đều.
- **Chỉ lưu tối đa 2000 điểm vẽ mỗi Run;** chỉ số vẫn tính trên toàn bộ mẫu.
- **Nhóm lệch xa dùng trung vị và MAD** thay vì trung bình và độ lệch chuẩn, vì chính nhóm lệch sẽ kéo lệch trung bình.

Các quy ước chi tiết và quyết định cần chủ dự án xác nhận nằm ở [AGENTS.md](AGENTS.md) và [AI_LOG.md](AI_LOG.md).

## Giới hạn đã biết

- Chưa chạy với **GitHub OAuth**. Neon, Vercel và GitHub Actions đã chạy thật (06/12/2026); Vercel đặt Node.js **24.x** trong Settings.
- Chưa thử bằng **trình đọc màn hình thật**; chưa thử bàn phím từng trang bằng tay.
- File migration SQL được viết tay theo mẫu Prisma. Trước khi nộp, nên chạy `npx prisma migrate dev` trên CSDL trống để chắc là không báo lệch (drift).
- Mỗi bài chỉ phân tích **một khớp** (một cột `y`). Phần sáu khớp (`src/lib/csv/joints.ts`, `src/lib/pipeline/processJoints.ts`) có sẵn và có test nhưng chưa nối vào trang.
- Playwright chạy bằng Chrome cài sẵn trong máy làm việc, chưa chạy với Chromium do Playwright tải.
- Đồ thị chỉ vẽ khi cuộn tới gần dùng `IntersectionObserver`; mới thử trên Chrome, **chưa thử Firefox và Safari**. Bản in mới kiểm bằng giả lập in của Chrome, **chưa in ra máy in thật**.
- Điểm Performance của trang Run trên điện thoại giả lập là **78–84** (mục tiêu 80), nhóm chưa tối ưu thêm. Xem mục Kiểm thử.
- **Mô hình bậc hai chỉ là ước lượng gần đúng** từ hai con số (độ vọt lố và thời gian tăng). Hệ bậc cao, có trễ hoặc phi tuyến sẽ cho kết quả lệch; cột “Sai lệch giữa mô hình và dữ liệu” cho biết mô hình khớp tới đâu.
- **Ảnh minh họa do AI tạo** chỉ để trang trí, có thể không chính xác về chi tiết kỹ thuật, nên không dùng làm hình vẽ trong báo cáo kỹ thuật. Lời nhắc (prompt) tạo ảnh không còn được lưu và **giấy phép dùng ảnh Gemini chưa được kiểm**; xem [docs/design/hinh-minh-hoa.md](docs/design/hinh-minh-hoa.md).
- **Chưa làm:** hạn nộp bài (cần thêm cột vào CSDL), quên mật khẩu (cần dịch vụ gửi email), chính sách bảo mật nội dung (CSP).
- Chụp ảnh toàn trang để làm tài liệu cần cuộn qua trang trước, vì đồ thị phía dưới chỉ được vẽ khi cuộn tới gần.

## Sự cố thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `Thiếu biến môi trường DATABASE_URL` | Chưa có `.env`. Chạy `cp .env.example .env` rồi điền. |
| `npm run db:deploy` báo không kết nối được | PostgreSQL chưa chạy hoặc sai `DATABASE_URL`. |
| Đăng nhập báo "quá nhiều lần" | Better Auth giới hạn vài lần đăng nhập mỗi 10 giây. Chờ 10 giây. |
| `prisma generate` không tải được engine (mạng chặn `binaries.prisma.sh`) | Đặt `PRISMA_SCHEMA_ENGINE_BINARY` trỏ tới một tệp bất kỳ chạy được, ví dụ `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true npx prisma generate`. Việc sinh client không cần engine này. |
| Trang `/dev/lab` báo 404 | Đúng thiết kế ở bản production. Dùng `npm run dev`. |

## Tài liệu khác

- [Hướng dẫn sinh viên](docs/guide/huong-dan-sinh-vien.md) · [Hướng dẫn giảng viên](docs/guide/huong-dan-giang-vien.md)
- [Kịch bản kiểm thử E2E](docs/test/e2e-scenarios.md) · [Kiểm tra truy cập và Lighthouse](docs/test/checklist-tiep-can-lighthouse.md)
- [Dữ liệu demo của lớp](docs/demo-class.md) · [CSV mẫu](docs/demo-csv.md) · [Giải thích mã đọc CSV](docs/ai3-giai-thich.md)
- [Chữ giao diện tiếng Việt](docs/ui-copy-vi.md) · [Thiết kế (logo, wireframe)](docs/design/) · [Ảnh minh họa do AI tạo: nguồn gốc và nơi dùng](docs/design/hinh-minh-hoa.md)
- [Số liệu thật để điền vào báo cáo](docs/report/so-lieu-that.md) · [Đề cương báo cáo, slide, bài trình bày 20 phút, 30 câu vấn đáp và 4 câu bổ sung](docs/report/)

## Nhật ký AI

Xem [AI_LOG.md](AI_LOG.md): ai làm phần nào, đã kiểm chứng bằng gì, lỗi nào đã bắt được và còn gì chưa kiểm chứng.
