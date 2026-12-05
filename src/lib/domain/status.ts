export type RunStatusValue = 'PENDING' | 'APPROVED' | 'FLAGGED';

export const STATUS_LABEL: Record<RunStatusValue, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  FLAGGED: 'Nghi ngờ',
};

export const OUTLIER_NOTE = 'Lệch xa so với trung vị của lớp, chờ giảng viên xem.';

export function isRunStatus(value: unknown): value is RunStatusValue {
  return value === 'PENDING' || value === 'APPROVED' || value === 'FLAGGED';
}
