import type { Metadata } from 'next';

import { EmptyState } from '@/components/app/EmptyState';
import { GroupCardActions } from '@/components/app/GroupCardActions';
import { GroupForms } from '@/components/app/GroupForms';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/lib/dal';
import { listGroupsFor } from '@/lib/server/queries';

export const metadata: Metadata = { title: 'Nhóm' };

export default async function GroupsPage() {
  const user = await requireUser();
  const groups = await listGroupsFor(user);
  const instructor = user.role === 'INSTRUCTOR';

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">{instructor ? 'Tất cả các nhóm' : 'Nhóm của bạn'}</h1>
        <p className="max-w-3xl text-muted-foreground">
          {instructor
            ? 'Danh sách nhóm của lớp. Giảng viên thấy tên thật của mọi nhóm.'
            : 'Run được nộp theo nhóm. Hãy tạo nhóm mới hoặc nhập mã mời mà bạn cùng nhóm gửi cho bạn.'}
        </p>
      </header>

      {!instructor && <GroupForms />}

      {groups.length === 0 ? (
        <EmptyState image={instructor ? 'empty-no-runs' : 'empty-no-group'} title={instructor ? 'Chưa có nhóm nào' : 'Bạn chưa thuộc nhóm nào'}>
          <p>{instructor ? 'Khi sinh viên tạo nhóm, nhóm sẽ hiện ở đây.' : 'Tạo nhóm mới hoặc nhập mã mời ở phía trên để bắt đầu nộp Run.'}</p>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <li key={group.id}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>{group.name}</CardTitle>
                  <CardDescription>
                    <span className="num">{group.members.length}</span> thành viên · <span className="num">{group.runCount}</span> Run đã nộp
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p>
                    Mã mời: <code className="num rounded bg-muted px-2 py-1 font-mono text-base">{group.code}</code>
                  </p>
                  {!instructor && <GroupCardActions groupId={group.id} name={group.name} code={group.code} />}
                  <div>
                    <h2 className="font-medium">Thành viên</h2>
                    <ul className="list-disc ps-5">
                      {group.members.map((member) => <li key={member.id}>{member.name}</li>)}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
