import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export const metadata: Metadata = {
  title: 'Giới thiệu và kỹ thuật',
  description: 'Control Lab Notebook được xây dựng thế nào, ai được làm gì, cách kiểm thử, và những việc chưa làm.',
};

const SECTIONS = [
  {
    id: 'kien-truc', title: 'Hệ thống gồm những phần nào', image: '/illustrations/kien-truc-he-thong.webp',
    alt: 'Sơ đồ: máy tính của người dùng gửi yêu cầu qua một lớp kiểm tra quyền hình chiếc khiên tới máy chủ, rồi tới cơ sở dữ liệu.',
    points: [
      'Trình duyệt hiển thị giao diện viết bằng Next.js, React và Tailwind CSS.',
      'Máy chủ Next.js kiểm tra quyền, đọc tệp CSV và tính chỉ số. Con số tính trong trình duyệt chỉ để xem trước, khi nộp máy chủ tính lại từ tệp gốc.',
      'PostgreSQL lưu người dùng, nhóm, bài, Run và bình luận, truy cập qua Prisma.',
      'Better Auth lo đăng nhập và phiên làm việc. Đồ thị vẽ bằng ECharts, mỗi đồ thị đều có bảng số liệu đi kèm.',
    ],
  },
  {
    id: 'kiem-thu', title: 'Kiểm thử tự động', image: '/illustrations/kiem-thu-tu-dong.webp',
    alt: 'Tấm bảng kẹp giấy có các dấu tích, những vòng tròn kiểm thử chạy quanh và một con bọ robot bị bắt.',
    points: [
      'Kiểm thử đơn vị bằng Vitest cho phần tính chỉ số, đọc CSV, quyền hạn, ước lượng mô hình và các Server Action.',
      'Kiểm thử trên trình duyệt thật bằng Playwright cho các luồng chính: đăng ký, nộp Run, so sánh, duyệt, sửa và xóa.',
      'Kiểm tra trợ năng và hiệu năng bằng Lighthouse, cùng TypeScript chặt và ESLint.',
      'Số lượng và kết quả đo cụ thể nằm trong README, được cập nhật sau mỗi lần chạy lại.',
    ],
  },
  {
    id: 'trien-khai', title: 'Triển khai', image: '/illustrations/trien-khai-dam-may.webp',
    alt: 'Máy tính xách tay, một tên lửa, đám mây, cơ sở dữ liệu và quả địa cầu nối với nhau.',
    points: [
      'Kế hoạch: web chạy trên Vercel, cơ sở dữ liệu PostgreSQL trên Neon, kiểm tra tự động bằng GitHub Actions. Các bước nằm trong README.',
      'Hiện chưa triển khai công khai, nên chưa có số đo hiệu năng trên môi trường thật.',
    ],
  },
  {
    id: 'phat-trien', title: 'Hướng phát triển', image: '/illustrations/huong-phat-trien.webp',
    alt: 'Cánh tay robot cạnh sáu đường sóng, một bản đồ nhiệt, một bản đồ cực–không và một lá cờ.',
    points: [
      'Nộp dữ liệu của cả sáu khớp robot trong một lần và so sánh từng khớp.',
      'Hạn nộp bài và nhắc việc cho sinh viên.',
      'Quên mật khẩu qua email (cần dịch vụ gửi thư).',
      'Chính sách bảo mật nội dung (CSP) chặt hơn, và ước lượng mô hình bậc cao hơn bậc hai.',
    ],
  },
] as const;

const PERMISSIONS: { action: string; student: string; instructor: string }[] = [
  { action: 'Tạo nhóm, vào nhóm bằng mã mời, đổi tên hoặc rời nhóm', student: 'Có', instructor: 'Không' },
  { action: 'Nộp Run', student: 'Có, cho nhóm của mình', instructor: 'Không' },
  { action: 'Xem Run của nhóm khác', student: 'Có, dưới tên ẩn danh và không thấy bình luận', instructor: 'Có, thấy tên thật' },
  { action: 'Sửa tên và thẻ của Run', student: 'Chỉ Run do mình nộp', instructor: 'Không' },
  { action: 'Xóa Run', student: 'Chỉ Run do mình nộp', instructor: 'Mọi Run' },
  { action: 'Bình luận', student: 'Run của nhóm mình', instructor: 'Mọi Run' },
  { action: 'Xóa bình luận', student: 'Bình luận của mình', instructor: 'Mọi bình luận' },
  { action: 'Duyệt Run, đánh dấu Nghi ngờ', student: 'Không', instructor: 'Có' },
  { action: 'Tạo, sửa, xóa bài thí nghiệm', student: 'Không', instructor: 'Có' },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">Giới thiệu và kỹ thuật</h1>
        <p className="max-w-3xl text-lg text-muted-foreground">
          Control Lab Notebook là sổ thí nghiệm cho môn PHY10615. Sinh viên nộp tệp CSV của mỗi lần chạy robot hoặc mô phỏng.
          Hệ thống kiểm tra tệp, vẽ đồ thị, tính chỉ số điều khiển và đặt các nhóm cạnh nhau để so sánh.
          Trang này nói ngắn gọn hệ thống được dựng thế nào, ai được làm gì, và những gì chưa làm.
        </p>
      </header>

      {SECTIONS.slice(0, 1).map((section) => <AboutSection key={section.id} section={section} />)}

      <section aria-labelledby="quyen" className="space-y-4">
        <h2 id="quyen" className="text-xl font-semibold">Ai được làm gì</h2>
        <div className="grid items-center gap-6 md:grid-cols-2">
          <figure className="overflow-hidden rounded-xl border bg-card">
            <Image
              src="/illustrations/quyen-sinh-vien-giang-vien.webp" width={1200} height={675}
              alt="Hai nhân vật: một sinh viên với thư mục Run của nhóm, một giảng viên với thư mục của cả lớp."
              sizes="(min-width: 1024px) 480px, (min-width: 768px) 45vw, 100vw" className="h-auto w-full dark:brightness-90"
            />
          </figure>
          <ul className="list-disc space-y-2 ps-5 text-muted-foreground">
            <li>Quyền được kiểm tra trên máy chủ ở mọi thao tác, không chỉ ẩn nút trên giao diện.</li>
            <li>Vai trò giảng viên do danh sách email cấu hình trên máy chủ quyết định. Không ai tự chọn được khi đăng ký.</li>
            <li>Tên thật của nhóm khác bị cắt ngay trên máy chủ, không gửi về trình duyệt của sinh viên.</li>
          </ul>
        </div>
        <Table>
          <TableCaption>Bảng quyền theo vai trò, đúng với quy tắc đang chạy trong mã nguồn.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Việc</TableHead>
              <TableHead scope="col">Sinh viên</TableHead>
              <TableHead scope="col">Giảng viên</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PERMISSIONS.map((row) => (
              <TableRow key={row.action}>
                <TableCell className="font-medium">{row.action}</TableCell>
                <TableCell>{row.student}</TableCell>
                <TableCell>{row.instructor}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {SECTIONS.slice(1).map((section) => <AboutSection key={section.id} section={section} />)}

      <section aria-labelledby="gioi-han" className="space-y-3">
        <h2 id="gioi-han" className="text-xl font-semibold">Những điều cần biết khi dùng kết quả</h2>
        <ul className="list-disc space-y-2 ps-5 text-muted-foreground">
          <li>Mô hình bậc hai chỉ là ước lượng gần đúng từ vọt lố và thời gian tăng. Hệ thật có thể bậc cao hơn, có độ trễ hoặc phi tuyến.</li>
          <li>Nhóm bị đánh dấu Nghi ngờ chỉ là gợi ý để giảng viên xem lại, không phải kết luận. Cần ít nhất 5 nhóm có kết quả thì hệ thống mới đánh dấu.</li>
          <li>Ảnh minh họa do Gemini tạo theo mô tả rồi được xử lý thêm. Ảnh chỉ để trang trí, có chỗ vẽ không đúng chi tiết và không phải dữ liệu thật.</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/" className={buttonVariants({ variant: 'outline' })}>Về trang chủ</Link>
        <Link href="/login" className={buttonVariants()}>Đăng nhập để dùng thử</Link>
      </div>
    </div>
  );
}

function AboutSection({ section }: { section: (typeof SECTIONS)[number] }) {
  return (
    <section aria-labelledby={section.id} className="grid items-center gap-6 md:grid-cols-2">
      <div className="space-y-3">
        <h2 id={section.id} className="text-xl font-semibold">{section.title}</h2>
        <ul className="list-disc space-y-2 ps-5 text-muted-foreground">
          {section.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
      </div>
      <figure className="overflow-hidden rounded-xl border bg-card">
        <Image
          src={section.image} width={1200} height={675} alt={section.alt}
          sizes="(min-width: 1024px) 480px, (min-width: 768px) 45vw, 100vw" className="h-auto w-full dark:brightness-90"
        />
      </figure>
    </section>
  );
}
