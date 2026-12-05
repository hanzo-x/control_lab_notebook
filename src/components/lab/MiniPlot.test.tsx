// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('@/components/scope/engine/ChartCanvas', () => ({
  ChartCanvas: () => <div data-testid="canvas" />,
}));

import { EagerPlots } from '@/components/lab/EagerPlots';
import { MiniPlot } from '@/components/lab/MiniPlot';
import type { PlotData } from '@/components/scope/plotModel';

class FakeObserver {
  static instances: FakeObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(private readonly callback: IntersectionObserverCallback, readonly options?: IntersectionObserverInit) {
    FakeObserver.instances.push(this);
  }
  fire(isIntersecting: boolean) {
    this.callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

const withData: PlotData = {
  id: 'p', xLabel: 'Thời gian (s)', yLabel: 'Đáp ứng', marks: [],
  lines: [{ id: 'y', label: 'Đo thật', points: [[0, 0], [1, 1]], stroke: { color: '#125787', width: 2, dash: 'solid' } }],
};
const noData: PlotData = { ...withData, lines: [{ ...withData.lines[0], points: [] }] };
const props = { xRange: [0, 1] as [number, number], yRange: [0, 1] as [number, number] };

beforeEach(() => {
  FakeObserver.instances = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('chưa cuộn tới thì chỉ có khung (vẫn có nhãn cho trình đọc màn hình), chưa dựng đồ thị', () => {
  render(<MiniPlot plot={withData} {...props} />);
  expect(screen.getByRole('img', { name: 'Đáp ứng theo Thời gian (s)' })).toBeTruthy();
  expect(screen.queryByTestId('canvas')).toBeNull();
  expect(FakeObserver.instances).toHaveLength(1);
  expect(FakeObserver.instances[0].options?.rootMargin).toBe('300px 0px');
});

it('hộp ra ngoài màn hình thì vẫn chưa dựng; vào gần màn hình thì dựng và ngừng theo dõi', () => {
  render(<MiniPlot plot={withData} {...props} />);
  const observer = FakeObserver.instances[0];
  act(() => observer.fire(false));
  expect(screen.queryByTestId('canvas')).toBeNull();
  act(() => observer.fire(true));
  expect(screen.getByTestId('canvas')).toBeTruthy();
  expect(observer.disconnect).toHaveBeenCalled();
});

it('đã dựng rồi thì giữ nguyên khi cuộn đi chỗ khác', () => {
  render(<MiniPlot plot={withData} {...props} />);
  act(() => FakeObserver.instances[0].fire(true));
  act(() => FakeObserver.instances[0].fire(false));
  expect(screen.getByTestId('canvas')).toBeTruthy();
});

it('thuộc tính eager dựng ngay và không cần bộ quan sát', () => {
  render(<MiniPlot plot={withData} {...props} eager />);
  expect(screen.getByTestId('canvas')).toBeTruthy();
  expect(FakeObserver.instances).toHaveLength(0);
});

it('nằm trong <EagerPlots> (trang báo cáo để in) thì dựng ngay', () => {
  render(<EagerPlots><MiniPlot plot={withData} {...props} /></EagerPlots>);
  expect(screen.getByTestId('canvas')).toBeTruthy();
  expect(FakeObserver.instances).toHaveLength(0);
});

it('bấm in từ trang thường thì mọi đồ thị chưa cuộn tới được dựng nốt', () => {
  render(<MiniPlot plot={withData} {...props} />);
  expect(screen.queryByTestId('canvas')).toBeNull();
  act(() => { window.dispatchEvent(new Event('beforeprint')); });
  expect(screen.getByTestId('canvas')).toBeTruthy();
});

it('trình duyệt không có IntersectionObserver thì dựng ngay sau lượt vẽ đầu', () => {
  vi.stubGlobal('IntersectionObserver', undefined);
  vi.useFakeTimers();
  render(<MiniPlot plot={withData} {...props} />);
  expect(screen.queryByTestId('canvas')).toBeNull();
  act(() => { vi.runOnlyPendingTimers(); });
  expect(screen.getByTestId('canvas')).toBeTruthy();
});

it('không có dữ liệu thì báo "không có dữ liệu" và không theo dõi gì cả', () => {
  render(<MiniPlot plot={noData} {...props} />);
  expect(screen.queryByTestId('canvas')).toBeNull();
  expect(screen.getByText(/dữ liệu/i)).toBeTruthy();
  expect(FakeObserver.instances).toHaveLength(0);
});

it('rời trang thì ngừng theo dõi để không rò bộ nhớ', () => {
  const { unmount } = render(<MiniPlot plot={withData} {...props} />);
  const observer = FakeObserver.instances[0];
  unmount();
  expect(observer.disconnect).toHaveBeenCalled();
});
