export const LAB_TEXT = {
  upload: {
    title: 'Tệp CSV', input: 'Tệp CSV trên thiết bị', drop: 'Kéo tệp CSV vào đây hoặc chọn từ thiết bị.',
    pick: 'Chọn tệp CSV', reading: 'Đang đọc tệp…', one: 'Chọn đúng một tệp CSV.',
    extension: 'Tệp phải có đuôi .csv.', size: 'Tệp vượt quá dung lượng cho phép.',
    readError: 'Không thể đọc tệp. Chọn lại tệp CSV.', limit: 'Tối đa',
  },
  quality: {
    title: 'Chất lượng dữ liệu', ok: 'Có thể dùng để phân tích', failed: 'Dữ liệu cần được sửa',
    read: 'Dòng đã đọc', kept: 'Dòng giữ lại', dropped: 'Dòng bỏ qua',
    error: 'Lỗi', warning: 'Cảnh báo', info: 'Thông tin', rows: 'Dòng',
    column: 'Cột', more: 'dòng khác', clear: 'Không có vấn đề được báo cáo.',
  },
  mapping: {
    title: 'Ghép cột CSV', blank: 'Chưa chọn cột', required: 'bắt buộc',
    submit: 'Xác nhận cột', badChoice: 'Cột đã chọn không có trong tệp.',
    missing: 'Chọn cột bắt buộc.', duplicate: 'Cột này đã ghép với tín hiệu khác.',
    unitQuestion: 'Thời gian tính bằng mili giây?',
    unitHelp: 'Xác nhận đơn vị của cột thời gian để quy đổi mẫu về giây.',
    seconds: 'Giây (s)', milliseconds: 'Mili giây (ms)',
    roles: { time: 'Thời gian', ref: 'Tham chiếu', y: 'Đo được', u: 'Điều khiển', e: 'Sai số' },
  },
  metrics: {
    caption: 'So sánh chỉ số', heading: 'Chỉ số', better: 'Tốt hơn', flagged: 'Cần kiểm tra',
  },
  toolbar: {
    title: 'Công cụ đồ thị', preset: 'Kiểu đồ thị', scope: 'Scope', dark: 'Tối', report: 'Báo cáo',
    reset: 'Đặt lại góc nhìn', cursors: 'Con trỏ A/B', png: 'Xuất PNG', svg: 'Xuất SVG',
  },
  runs: { title: 'Chọn Run để so sánh', minimum: 'Chọn ít nhất hai Run để so sánh.' },
  plots: {
    noData: 'Chưa có dữ liệu để vẽ.', openJoint: 'Mở đồ thị', joints: 'Đồ thị sáu khớp',
    heatmap: 'Chỉ số theo khớp', joint: 'Khớp', pareto: 'Thuộc front Pareto',
    other: 'Run khác', selectRun: 'Chọn Run', scatter: 'Tham số và chỉ số',
    history: 'Lịch sử tối ưu', iteration: 'Vòng lặp', objective: 'Hàm mục tiêu',
    log: 'Trục tung logarit', logHint: 'Thang logarit hiển thị các giá trị dương.',
    table: 'Xem bảng dữ liệu', bode: 'Đồ thị Bode', omega: 'Tần số góc (rad/s)',
    magnitude: 'Biên độ (dB)', phase: 'Pha (°)', gainCrossover: 'Cắt biên', phaseCrossover: 'Cắt pha',
    gainMargin: 'Dự trữ biên', phaseMargin: 'Dự trữ pha', stable: 'Vùng ổn định',
    poleZero: 'Bản đồ cực và zero', poles: 'Cực', zeros: 'Zero', real: 'Phần thực', imaginary: 'Phần ảo',
    position: 'position (rad)', trackingError: 'Tracking Error', control: 'control', reference: 'reference (rad)',
  },
} as const;
