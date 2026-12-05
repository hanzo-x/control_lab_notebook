import { LineChart, ScatterChart } from 'echarts/charts';
import {
  GridComponent, LegendComponent, MarkAreaComponent, MarkLineComponent, MarkPointComponent,
} from 'echarts/components';
import { init, use as registerCharts } from 'echarts/core';
import { LabelLayout } from 'echarts/features';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';

import { sameRange } from '@/components/scope/viewState';
import { axisOptions, chartOptions, type ChartFrame } from '@/components/scope/engine/options';

registerCharts([
  LineChart, ScatterChart, GridComponent, LegendComponent, MarkAreaComponent,
  MarkLineComponent, MarkPointComponent, LabelLayout, CanvasRenderer, SVGRenderer,
]);

export function mountChart(node: HTMLDivElement, onSelectPoint: (id: string) => void) {
  const instance = init(node, undefined, {
    renderer: 'canvas', devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
  });
  let previous: ChartFrame | undefined;
  let width = 0;
  instance.on('click', (event) => {
    if (event.seriesType !== 'scatter') return;
    const group = previous?.plot.markers?.find((series) => series.id === event.seriesName);
    const id = group?.points[event.dataIndex]?.id;
    if (id !== undefined) onSelectPoint(id);
  });

  function draw(frame: ChartFrame) {
    const nextWidth = instance.getWidth();
    if (!previous || previous.plot !== frame.plot || previous.preset !== frame.preset || width !== nextWidth) {
      instance.setOption(chartOptions(frame, nextWidth), { notMerge: true, silent: true });
    } else {
      const updateX = !sameRange(previous.xRange, frame.xRange);
      const updateY = !sameRange(previous.yRange, frame.yRange);
      if (updateX || updateY) {
        const { xAxis, yAxis } = axisOptions(frame);
        instance.setOption({
          ...(updateX ? { xAxis } : {}),
          ...(updateY ? { yAxis } : {}),
        }, { lazyUpdate: true, silent: true });
      }
    }
    previous = frame;
    width = nextWidth;
  }

  return {
    draw,
    resize(frame: ChartFrame) {
      if (node.clientWidth !== instance.getWidth() || node.clientHeight !== instance.getHeight()) {
        instance.resize({ silent: true });
      }
      draw(frame);
    },
    dispose: () => instance.dispose(),
  };
}

function exportSingle(frame: ChartFrame, format: 'png' | 'svg', width: number, height: number) {
  const instance = format === 'svg'
    ? init(null, undefined, { renderer: 'svg', width, height, ssr: true })
    : init(document.createElement('div'), undefined, { renderer: 'canvas', width, height, devicePixelRatio: 1 });
  try {
    instance.setOption(chartOptions(frame, width, true), { notMerge: true });
    return format === 'svg' ? instance.renderToSVGString() : instance.renderToCanvas({ pixelRatio: 1 });
  } finally {
    instance.dispose();
  }
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Trình duyệt không thể tạo ảnh PNG.'));
    }, 'image/png');
  });
}

export async function renderImage(
  frames: ChartFrame[],
  format: 'png' | 'svg',
  width: number,
  height: number,
): Promise<Blob> {
  if (!frames.length || !Number.isInteger(width) || !Number.isInteger(height) ||
    width < 160 || width > 4096 || height < 150 * frames.length || height > 4096) {
    throw new Error('Kích thước ảnh hoặc số ô đồ thị không hợp lệ.');
  }

  if (format === 'png') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');
    frames.forEach((frame, index) => {
      const y = Math.round(height * index / frames.length);
      const bottom = Math.round(height * (index + 1) / frames.length);
      const image = exportSingle(frame, 'png', width, bottom - y);
      if (typeof image !== 'string') context.drawImage(image, 0, y);
    });
    return toPng(canvas);
  }

  const svgNs = 'http://www.w3.org/2000/svg';
  const outer = document.createElementNS(svgNs, 'svg');
  outer.setAttribute('width', String(width));
  outer.setAttribute('height', String(height));
  outer.setAttribute('viewBox', [0, 0, width, height].join(' '));
  frames.forEach((frame, index) => {
    const y = Math.round(height * index / frames.length);
    const bottom = Math.round(height * (index + 1) / frames.length);
    const image = exportSingle(frame, 'svg', width, bottom - y);
    if (typeof image !== 'string') return;
    const inner = new DOMParser().parseFromString(image, 'image/svg+xml').documentElement;
    if (inner.localName !== 'svg') throw new Error('Trình duyệt không thể tạo ảnh SVG.');
    inner.setAttribute('y', String(y));
    outer.append(document.importNode(inner, true));
  });
  return new Blob([new XMLSerializer().serializeToString(outer)], { type: 'image/svg+xml' });
}
