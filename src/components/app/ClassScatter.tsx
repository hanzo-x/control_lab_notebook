'use client';

import { useRouter } from 'next/navigation';

import { ScatterViewer, type RunPoint } from '@/components/lab/ScatterViewer';

export function ClassScatter({ points, xLabel, yLabel, title }: { points: RunPoint[]; xLabel: string; yLabel: string; title: string }) {
  const router = useRouter();
  return <ScatterViewer points={points} xLabel={xLabel} yLabel={yLabel} title={title} onSelectRun={(id) => router.push(`/runs/${id}`)} />;
}
