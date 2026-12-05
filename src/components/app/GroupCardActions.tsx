'use client';

import { Copy } from 'lucide-react';
import { useState } from 'react';

import { leaveGroupAction } from '@/app/actions/groups';
import { DeleteButton } from '@/components/app/DeleteButton';
import { RenameGroupDialog } from '@/components/app/EditDialogs';
import { Button } from '@/components/ui/button';

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={copy}><Copy aria-hidden="true" />{copied ? 'Đã sao chép' : 'Sao chép mã'}</Button>
      <span role="status" aria-live="polite" className="sr-only">{copied ? 'Đã sao chép mã mời vào bộ nhớ tạm.' : ''}</span>
    </>
  );
}

export function GroupCardActions({ groupId, name, code }: { groupId: string; name: string; code: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyCodeButton code={code} />
      <RenameGroupDialog groupId={groupId} name={name} />
      <DeleteButton
        label="Rời nhóm" title={`Rời nhóm “${name}”?`} redirectTo="/groups"
        description="Run đã nộp vẫn thuộc nhóm nhưng bạn sẽ không xem được cho tới khi vào lại bằng mã mời."
        confirmLabel="Rời nhóm" pendingLabel="Đang rời…"
        onConfirm={() => leaveGroupAction({ groupId })}
      />
    </div>
  );
}
