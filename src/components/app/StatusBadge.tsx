import { Badge } from '@/components/ui/badge';
import { STATUS_LABEL, type RunStatusValue } from '@/lib/domain/status';

const VARIANT = { PENDING: 'secondary', APPROVED: 'success', FLAGGED: 'danger' } as const;
const MARK = { PENDING: '…', APPROVED: '✓', FLAGGED: '⚑' } as const;

export function StatusBadge({ status }: { status: RunStatusValue }) {
  return (
    <Badge variant={VARIANT[status]}>
      <span aria-hidden="true">{MARK[status]}</span>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function ModeBadge({ mode }: { mode: 'STEP' | 'TRACKING' }) {
  return (
    <Badge variant="outline">
      {mode === 'STEP' ? 'STEP · Đáp ứng bước' : 'TRACKING · Bám quỹ đạo'}
    </Badge>
  );
}
