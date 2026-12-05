import { Activity, ChartLine, FileCheck2, Gauge, Printer, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { getSessionUser } from '@/lib/dal';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: FileCheck2, title: 'Kiểm tra CSV bẩn',
    text: 'Nhận ra dấu chấm phẩy, dấu phẩy thập phân, BOM, thời gian tính bằng mili giây và các dòng hỏng, rồi báo rõ dòng nào cần sửa.',
  },
  {
    icon: ChartLine, title: 'Đồ thị kiểu Scope',
    text: 'Thu phóng, kéo, hai con trỏ A và B, chế độ tối, bảng số liệu thay cho đồ thị và xuất ảnh PNG hoặc SVG cho báo cáo.',
  },
  {
    icon: Gauge, title: 'Chỉ số tự tính',
    text: 'Vọt lố, thời gian tăng, thời gian xác lập, RMSE, thời gian hội tụ và chỉ số chattering, tính trên toàn bộ mẫu.',
  },
  {
    icon: Users, title: 'So sánh cả lớp',
    text: 'Đặt các Run cạnh nhau, xem hiệu A − B, nhóm khác hiện dưới tên ẩn danh và nhóm lệch xa trung vị của lớp được đánh dấu để giảng viên xem.',
  },
  {
    icon: Activity, title: 'Ước lượng mô hình',
    text: 'Từ một Run STEP, hệ thống ước lượng mô hình bậc hai, vẽ đường mô hình chồng lên dữ liệu đo, rồi cho xem Bode và bản đồ cực–không.',
  },
  {
    icon: Printer, title: 'Báo cáo để in',
    text: 'Mỗi Run có một trang báo cáo gọn gồm đồ thị, chỉ số và mô hình. Bấm in hoặc lưu thành PDF để nộp kèm bài.',
  },
] as const;

const TOOLS = [
  {
    image: '/illustrations/tinh-nang-zoom.png', title: 'Thu phóng và hai con trỏ',
    text: 'Cuộn để phóng to, kéo để di chuyển, đặt con trỏ A và B để đọc chênh lệch thời gian và giá trị giữa hai điểm.',
  },
  {
    image: '/illustrations/tinh-nang-bang-so-lieu.png', title: 'Bảng số liệu thay đồ thị',
    text: 'Mỗi đồ thị có bảng số đi kèm, để người dùng trình đọc màn hình hoặc ai cần con số chính xác vẫn dùng được.',
  },
  {
    image: '/illustrations/tinh-nang-che-do-toi.png', title: 'Giao diện sáng và tối',
    text: 'Đổi bằng một nút và nhớ lựa chọn trên trình duyệt của bạn. Chữ và đồ thị vẫn dễ đọc ở cả hai giao diện.',
  },
] as const;

const STEPS = [
  {
    image: '/illustrations/buoc-1-tai-csv.png', title: 'Tải CSV',
    text: 'Xuất tệp từ MATLAB, Simulink, STM32 hoặc Excel rồi chọn hoặc kéo thả vào trang nộp Run. Tệp tối đa 2 MB.',
  },
  {
    image: '/illustrations/buoc-2-kiem-tra.png', title: 'Kiểm tra dữ liệu',
    text: 'Hệ thống nhận ra dấu phân cách, dấu thập phân và đơn vị thời gian, rồi chỉ rõ dòng nào lỗi và cách sửa.',
  },
  {
    image: '/illustrations/buoc-3-chi-so.png', title: 'Tính chỉ số',
    text: 'Máy chủ tự tính vọt lố, thời gian xác lập, RMSE và các chỉ số khác trên toàn bộ mẫu.',
  },
  {
    image: '/illustrations/buoc-4-so-sanh.png', title: 'So sánh',
    text: 'Đặt các Run cạnh nhau, xem hiệu A − B và đối chiếu với các nhóm khác làm cùng bài.',
  },
] as const;

const ROLES = [
  {
    image: '/illustrations/vai-tro-sinh-vien.png', title: 'Sinh viên',
    points: [
      'Tạo nhóm, hoặc vào nhóm bằng mã mời 8 ký tự.',
      'Nộp nhiều Run cho một bài và gắn thẻ để dễ tìm lại.',
      'Xem Run của các nhóm khác dưới tên ẩn danh để so sánh.',
    ],
  },
  {
    image: '/illustrations/vai-tro-giang-vien.png', title: 'Giảng viên',
    points: [
      'Tạo bài thí nghiệm kiểu STEP hoặc TRACKING.',
      'Xem tên thật, duyệt Run và đánh dấu Nghi ngờ khi số liệu đáng ngờ.',
      'Thấy các nhóm lệch xa trung vị của lớp để hỏi lại sớm.',
    ],
  },
] as const;

const FAIRNESS = [
  {
    image: '/illustrations/an-danh-nhom.webp', title: 'Nhóm khác chỉ hiện tên ẩn danh',
    alt: 'Năm hình đại diện đeo mặt nạ, mỗi hình mang một ký hiệu hình học khác nhau. Hình đầu tiên được tô sáng là của bạn.',
    text: 'Mỗi người xem thấy nhóm mình và các nhóm khác dưới tên như “Nhóm A”, “Nhóm B”. Tên thật bị cắt ngay trên máy chủ, không được gửi về trình duyệt của sinh viên.',
  },
  {
    image: '/illustrations/y-tuong-nhom-lech-xa.webp', title: 'Nhóm lệch xa được đánh dấu',
    alt: 'Các chấm tròn tụ lại quanh một đường trung vị. Một chấm nằm xa bên phải, được cắm cờ.',
    text: 'Khi một bài có từ 5 nhóm trở lên, nhóm có chỉ số lệch xa trung vị của lớp được đánh dấu để giảng viên xem lại. Đây chỉ là gợi ý, giảng viên vẫn là người quyết định.',
  },
] as const;

export default async function HomePage() {
  if (await getSessionUser()) redirect('/tasks');
  return (
    <div className="space-y-12">
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden rounded-2xl border bg-[#0f1a1f] text-white">
        <div className="relative z-10 space-y-4 px-6 py-10 sm:min-h-[26rem] sm:max-w-[26rem] sm:py-16 sm:ps-10 lg:max-w-[31rem]">
          <h1 id="hero-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Sổ thí nghiệm điều khiển</h1>
          <p className="text-lg text-white/85">
            Tải CSV từ MATLAB, Simulink hoặc STM32, xem đồ thị như trên Scope, tính chỉ số điều khiển
            và so sánh kết quả giữa các nhóm làm cùng một bài.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/signup" className={cn(buttonVariants({ size: 'lg' }), 'bg-[#3cc4bb] text-[#0f1a1f] hover:bg-[#3cc4bb]/90')}>
              Tạo tài khoản
            </Link>
            <Link
              href="/login"
              className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white')}
            >
              Đăng nhập
            </Link>
          </div>
        </div>
        <div className="relative h-44 sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-[70%] sm:[mask-image:linear-gradient(to_right,transparent,black_30%)]">
          <Image
            src="/illustrations/hero-trang-chu.webp" alt="" fill preload
            sizes="(min-width: 1152px) 784px, (min-width: 640px) 70vw, 100vw"
            className="object-cover object-right"
          />
        </div>
      </section>

      <section aria-labelledby="run-la-gi" className="grid items-center gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 id="run-la-gi" className="text-xl font-semibold">Một Run là gì?</h2>
          <p className="text-muted-foreground">
            Bộ điều khiển so sánh giá trị mục tiêu với giá trị cảm biến đo được, rồi chỉnh lệnh gửi cho robot.
            Dữ liệu ghi lại trong một lần chạy như vậy là một Run.
          </p>
          <p className="text-muted-foreground">
            Mỗi nhóm có thể nộp nhiều Run cho cùng một bài, ví dụ mỗi lần đổi một hệ số điều khiển,
            rồi đặt chúng cạnh nhau để xem hệ số nào tốt hơn.
          </p>
        </div>
        <figure className="overflow-hidden rounded-xl border bg-card">
          <Image
            src="/illustrations/vong-dieu-khien-robot.webp" width={1200} height={675}
            alt="Sơ đồ vòng điều khiển: mục tiêu đi vào bộ so sánh, rồi tới bộ điều khiển và cánh tay robot. Cảm biến đo kết quả và đưa ngược về bộ so sánh."
            sizes="(min-width: 1152px) 548px, (min-width: 768px) 48vw, 100vw"
            className="h-auto w-full dark:brightness-90"
          />
        </figure>
      </section>

      <section aria-labelledby="cach-hoat-dong" className="space-y-4">
        <h2 id="cach-hoat-dong" className="text-xl font-semibold">Cách hoạt động</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Card className="h-full">
                <CardContent className="space-y-2 pt-5 text-center">
                  <Image
                    src={step.image} alt="" width={640} height={640} sizes="144px"
                    className="mx-auto size-28 sm:size-36 dark:brightness-150"
                  />
                  <p className="num text-sm font-medium text-primary">Bước {index + 1}</p>
                  <h3 className="text-lg leading-tight font-semibold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="features" className="space-y-4">
        <h2 id="features" className="text-xl font-semibold">Dùng để làm gì</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="flex items-center gap-2 text-lg leading-tight font-semibold">
                    <Icon aria-hidden="true" className="size-5 text-primary" />{title}
                  </h3>
                  <CardDescription className="text-base">{text}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="do-thi-de-doc" className="space-y-4">
        <h2 id="do-thi-de-doc" className="text-xl font-semibold">Đồ thị dễ đọc ở mọi nơi</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.title}>
              <Card className="h-full">
                <CardContent className="space-y-2 pt-5 text-center">
                  <Image
                    src={tool.image} alt="" width={640} height={640} sizes="144px"
                    className="mx-auto size-28 sm:size-36 dark:brightness-150"
                  />
                  <h3 className="text-lg leading-tight font-semibold">{tool.title}</h3>
                  <p className="text-sm text-muted-foreground">{tool.text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="danh-cho-ai" className="space-y-4">
        <h2 id="danh-cho-ai" className="text-xl font-semibold">Dành cho ai</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {ROLES.map((role) => (
            <li key={role.title}>
              <Card className="h-full">
                <CardContent className="flex flex-col items-center gap-4 pt-5 sm:flex-row">
                  <Image
                    src={role.image} alt="" width={640} height={640} sizes="160px"
                    className="size-40 shrink-0 dark:brightness-150"
                  />
                  <div className="space-y-2">
                    <h3 className="text-lg leading-tight font-semibold">{role.title}</h3>
                    <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">
                      {role.points.map((point) => <li key={point}>{point}</li>)}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cong-bang" className="space-y-4">
        <h2 id="cong-bang" className="text-xl font-semibold">Công bằng và riêng tư</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {FAIRNESS.map((item) => (
            <figure key={item.title} className="space-y-3">
              <div className="overflow-hidden rounded-xl border bg-card">
                <Image
                  src={item.image} alt={item.alt} width={1200} height={675}
                  sizes="(min-width: 1152px) 548px, (min-width: 768px) 48vw, 100vw"
                  className="h-auto w-full dark:brightness-90"
                />
              </div>
              <figcaption className="space-y-1">
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="bat-dau" className="relative isolate overflow-hidden rounded-2xl border bg-[#0f1a1f] text-white">
        <Image
          src="/illustrations/nen-cam-on.webp" alt="" fill sizes="(min-width: 1152px) 1088px, 100vw"
          className="-z-20 object-cover object-left"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[#0f1a1f]/75 sm:bg-transparent sm:bg-gradient-to-l sm:from-[#0f1a1f] sm:from-45% sm:to-transparent sm:to-70%"
        />
        <div className="space-y-3 px-6 py-10 sm:ml-auto sm:max-w-xl sm:px-10 sm:py-14">
          <h2 id="bat-dau" className="text-2xl font-bold">Bắt đầu với Run đầu tiên của bạn</h2>
          <p className="text-white/85">
            Tạo tài khoản, vào nhóm rồi tải tệp CSV. Muốn biết hệ thống làm việc thế nào trước khi dùng thì đọc phần giới thiệu kỹ thuật.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/signup" className={cn(buttonVariants({ size: 'lg' }), 'bg-[#3cc4bb] text-[#0f1a1f] hover:bg-[#3cc4bb]/90')}>
              Đăng ký ngay
            </Link>
            <Link
              href="/gioi-thieu"
              className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white')}
            >
              Xem phần kỹ thuật
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
