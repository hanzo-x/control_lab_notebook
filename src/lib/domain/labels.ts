import type { ColumnRoleKey } from '@/lib/types';

export const ROLE_LABEL: Record<ColumnRoleKey, string> = {
  time: 'Thời gian',
  ref: 'Tín hiệu mong muốn',
  y: 'Tín hiệu đo',
  u: 'Tín hiệu điều khiển',
  e: 'Sai số',
};

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(iso));
}
