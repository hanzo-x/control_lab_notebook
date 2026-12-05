export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

export type ModeFilter = 'ALL' | 'STEP' | 'TRACKING';

export function filterTasks<T extends { title: string; description: string | null; mode: 'STEP' | 'TRACKING' }>(
  tasks: readonly T[], query: string, mode: ModeFilter,
): T[] {
  const needle = fold(query.trim());
  return tasks.filter((task) => (mode === 'ALL' || task.mode === mode)
    && (needle === '' || fold(`${task.title} ${task.description ?? ''}`).includes(needle)));
}
