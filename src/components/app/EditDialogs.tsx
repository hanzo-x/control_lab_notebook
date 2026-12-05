'use client';

import { useId } from 'react';

import { renameGroupAction } from '@/app/actions/groups';
import { updateRunAction } from '@/app/actions/runs';
import { updateTaskAction } from '@/app/actions/tasks';
import { FormDialog } from '@/components/app/FormDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MAX_TAG_LENGTH, MAX_TAGS } from '@/lib/limits';

export function splitTags(text: string): string[] {
  return text.split(',').map((part) => part.trim()).filter(Boolean);
}

export function EditTaskDialog({ taskId, title, description }: { taskId: string; title: string; description: string | null }) {
  const ids = { title: useId(), description: useId() };
  return (
    <FormDialog
      triggerLabel="Sửa bài" title="Sửa bài thí nghiệm"
      description="Bạn đổi được tên và mô tả. Chế độ và các cột giữ nguyên vì các Run đã nộp được kiểm tra theo cấu hình đó."
      onSubmit={(form) => updateTaskAction({ taskId, title: String(form.get('title') ?? ''), description: String(form.get('description') ?? '') })}
    >
      <div className="space-y-2">
        <Label htmlFor={ids.title}>Tên bài</Label>
        <Input id={ids.title} name="title" defaultValue={title} required minLength={3} maxLength={120} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={ids.description}>Mô tả (không bắt buộc)</Label>
        <Textarea id={ids.description} name="description" defaultValue={description ?? ''} maxLength={2000} rows={4} />
      </div>
    </FormDialog>
  );
}

export function EditRunDialog({ runId, label, tags }: { runId: string; label: string; tags: string[] }) {
  const ids = { label: useId(), tags: useId(), help: useId() };
  return (
    <FormDialog
      triggerLabel="Sửa nhãn và thẻ" title="Sửa nhãn và thẻ của Run"
      description="Chỉ đổi được tên gọi và thẻ. Dữ liệu và chỉ số của Run giữ nguyên."
      onSubmit={(form) => updateRunAction({ runId, label: String(form.get('label') ?? ''), tags: splitTags(String(form.get('tags') ?? '')) })}
    >
      <div className="space-y-2">
        <Label htmlFor={ids.label}>Tên Run</Label>
        <Input id={ids.label} name="label" defaultValue={label} required maxLength={80} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={ids.tags}>Thẻ (không bắt buộc)</Label>
        <Input id={ids.tags} name="tags" defaultValue={tags.join(', ')} aria-describedby={ids.help} />
        <p id={ids.help} className="text-sm text-muted-foreground">
          Cách nhau bằng dấu phẩy. Tối đa {MAX_TAGS} thẻ, mỗi thẻ {MAX_TAG_LENGTH} ký tự. Ví dụ: kp-2, simulink.
        </p>
      </div>
    </FormDialog>
  );
}

export function RenameGroupDialog({ groupId, name }: { groupId: string; name: string }) {
  const id = useId();
  return (
    <FormDialog
      triggerLabel="Đổi tên" title="Đổi tên nhóm" description="Tên mới hiện với cả nhóm và giảng viên. Bạn cùng lớp ở nhóm khác chỉ thấy tên ẩn danh."
      onSubmit={(form) => renameGroupAction({ groupId, name: String(form.get('name') ?? '') })}
    >
      <div className="space-y-2">
        <Label htmlFor={id}>Tên nhóm</Label>
        <Input id={id} name="name" defaultValue={name} required maxLength={80} />
      </div>
    </FormDialog>
  );
}
