'use client';

import { BodePlot } from '@/components/lab/BodePlot';
import { MiniPlot } from '@/components/lab/MiniPlot';
import { PlotTable } from '@/components/lab/PlotTable';
import { PoleZeroMap } from '@/components/lab/PoleZeroMap';
import { formatVi } from '@/components/scope/format';
import { plotYExtent, type PlotData } from '@/components/scope/plotModel';
import { fitVerdict, type ModelAnalysisData } from '@/lib/domain/model';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export type ModelAnalysisProps = ModelAnalysisData & { yLabel: string };

export function ModelAnalysis(props: ModelAnalysisProps) {
  const { response } = props;
  const plot: PlotData = {
    id: 'model-fit', xLabel: 'Thời gian (s)', yLabel: props.yLabel, marks: [], showGrid: true,
    lines: [
      { id: 'measured', label: 'Đo thật', points: response.t.map((x, i) => [x, response.measured[i]]), stroke: { color: '#125787', width: 2, dash: 'solid' } },
      { id: 'model', label: 'Mô hình bậc hai', points: response.t.map((x, i) => [x, response.model[i]]), stroke: { color: '#B45309', width: 2, dash: [6, 4] } },
    ],
  };
  const first = response.t[0] ?? 0;
  const last = response.t[response.t.length - 1] ?? 1;

  return (
    <div className="space-y-6">
      <Table>
        <TableCaption>Thông số của mô hình G(s) = K·ωn² / (s² + 2ζωn·s + ωn²), ước lượng từ vọt lố và thời gian tăng.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Thông số</TableHead>
            <TableHead scope="col" className="text-end">Giá trị</TableHead>
            <TableHead scope="col">Ghi chú</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Hệ số khuếch đại một chiều K</TableCell>
            <TableCell className="num text-end">{formatVi(props.gain, 3)}</TableCell>
            <TableCell className="text-muted-foreground">Giá trị cuối chia cho biên độ bước của tín hiệu mong muốn.</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Hệ số tắt dần ζ</TableCell>
            <TableCell className="num text-end">{formatVi(props.zeta, 3)}</TableCell>
            <TableCell className="text-muted-foreground">
              {props.basis === 'overshoot' ? 'Tính từ độ vọt lố đo được.' : 'Gần như không vọt lố nên coi là tắt dần tới hạn (ζ = 1).'}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Tần số riêng ωn (rad/s)</TableCell>
            <TableCell className="num text-end">{formatVi(props.omegaN, 3)}</TableCell>
            <TableCell className="text-muted-foreground">Tính từ thời gian tăng 10–90 %.</TableCell>
          </TableRow>
          {props.omegaD > 0 && (
            <TableRow>
              <TableCell>Tần số dao động tắt dần ωd (rad/s)</TableCell>
              <TableCell className="num text-end">{formatVi(props.omegaD, 3)}</TableCell>
              <TableCell className="text-muted-foreground">ωd = ωn·√(1 − ζ²).</TableCell>
            </TableRow>
          )}
          <TableRow>
            <TableCell>Vọt lố của mô hình (%)</TableCell>
            <TableCell className="num text-end">{formatVi(props.modelOvershootPct, 2)}</TableCell>
            <TableCell className="text-muted-foreground">
              {props.measuredOvershootPct === null ? 'Run không đo được vọt lố.' : <>Đo thật: <span className="num">{formatVi(props.measuredOvershootPct, 2)}</span> %.</>}
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Thời gian xác lập 2 % của mô hình (s)</TableCell>
            <TableCell className="num text-end">{formatVi(props.modelSettling2pct, 3)}</TableCell>
            <TableCell className="text-muted-foreground">Xấp xỉ 4 / (ζ·ωn).</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Băng thông −3 dB (rad/s)</TableCell>
            <TableCell className="num text-end">{props.bandwidth === null ? '—' : formatVi(props.bandwidth, 3)}</TableCell>
            <TableCell className="text-muted-foreground">Tần số mà biên độ tụt 3 dB so với giá trị một chiều.</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Ổn định</TableCell>
            <TableCell className="text-end">{props.stable ? 'Có' : 'Không'}</TableCell>
            <TableCell className="text-muted-foreground">{props.stable ? 'Mọi cực nằm bên trái trục ảo.' : 'Có cực nằm bên phải hoặc trên trục ảo.'}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Sai lệch giữa mô hình và dữ liệu</TableCell>
            <TableCell className="num text-end">{props.fitErrorPct === null ? '—' : `${formatVi(props.fitErrorPct, 2)} %`}</TableCell>
            <TableCell className="text-muted-foreground">Căn quân phương theo biên độ bước: {fitVerdict(props.fitErrorPct)}.</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <section aria-labelledby="model-fit-heading" className="space-y-2">
        <h3 id="model-fit-heading" className="font-semibold">Dữ liệu đo so với mô hình</h3>
        <MiniPlot plot={plot} xRange={[first, last]} yRange={plotYExtent(plot)} />
        <p className="text-sm text-muted-foreground">Đường liền: dữ liệu đo. Đường đứt nét: mô hình bậc hai, không có độ trễ.</p>
        <PlotTable
          title="Dữ liệu đo so với mô hình" headings={['Thời gian (s)', 'Đo thật', 'Mô hình']}
          rows={response.t.map((x, i) => [x, response.measured[i], response.model[i]])}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <BodePlot data={{ omegaRadPerSec: props.bode.w, magnitudeDb: props.bode.magDb, phaseDeg: props.bode.phaseDeg }} />
        <PoleZeroMap
          poles={props.poles.map((p) => ({ real: p.re, imag: p.im }))}
          zeros={props.zeros.map((z) => ({ real: z.re, imag: z.im }))}
        />
      </div>
    </div>
  );
}
