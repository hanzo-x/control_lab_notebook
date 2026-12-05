'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ChartFrame } from '@/components/scope/engine/options';
import type { mountChart } from '@/components/scope/engine/renderer';

export function ChartCanvas(frame: ChartFrame & { onSelectPoint?: (id: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const renderer = useRef<ReturnType<typeof mountChart> | null>(null);
  const latest = useRef(frame);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    latest.current = frame;
    renderer.current?.draw(frame);
  }, [frame]);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let active = true;
    let loading = false;
    function update() {
      if (!node || !node.clientWidth || !node.clientHeight) return;
      if (renderer.current) {
        renderer.current.resize(latest.current);
        return;
      }
      if (loading) return;
      loading = true;
      void import('@/components/scope/engine/renderer').then(({ mountChart }) => {
        if (!active) return;
        loading = false;
        if (!node.clientWidth || !node.clientHeight) return;
        renderer.current = mountChart(node, (id) => latest.current.onSelectPoint?.(id));
        renderer.current.draw(latest.current);
      }).catch(() => {
        if (active) setFailed(true);
      });
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    if (observer) observer.observe(node);
    else window.addEventListener('resize', update);
    update();
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener('resize', update);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  return (
    <>
      <div ref={host} aria-hidden="true" className="cln-scope__canvas" />
      {failed && <p className="cln-scope__empty" role="status">Không thể hiển thị đồ thị. Mở bảng số liệu để xem dữ liệu.</p>}
    </>
  );
}
