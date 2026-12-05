import Link from 'next/link';

import { EmptyState } from '@/components/app/EmptyState';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <EmptyState
      image="error-404" headingLevel={1} title="Không tìm thấy trang"
      action={<Link href="/" className={buttonVariants()}>Về trang chủ</Link>}
    >
      <p>Địa chỉ này không có trang nào, hoặc bạn chưa có quyền xem nội dung.</p>
    </EmptyState>
  );
}
