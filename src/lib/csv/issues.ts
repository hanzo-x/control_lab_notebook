import type { DataIssue, QualityReport } from '@/lib/types';

export const messages = {
  SPIKE_DETECTED: 'Có một mẫu tín hiệu đo nhô lên hoặc tụt xuống khác thường. Hãy đối chiếu dòng này với các mẫu lân cận.',
  SAMPLING_JITTER: 'Khoảng cách giữa các lần lấy mẫu thay đổi nhiều. Hãy kiểm tra đồng hồ và tần số ghi dữ liệu.',
  DEG_RAD_SUSPECTED: 'Biên độ gợi ý cột góc có thể dùng độ. Hãy kiểm tra đơn vị trước khi chọn đổi sang radian.',
  SATURATION_DETECTED: 'Tín hiệu điều khiển ở cực trị trên 5% số mẫu. Hãy đối chiếu với giới hạn của cơ cấu chấp hành.',
  AMBIGUOUS_COLUMN: 'Có nhiều cột phù hợp với cùng một vai trò. Hãy đặt tên riêng cho từng cột và chọn lại.',
  INVALID_SCALE: 'Hệ số đổi đơn vị phải là số hữu hạn lớn hơn 0. Hãy chọn lại đơn vị thời gian hoặc góc.',
  NUMERIC_OVERFLOW: 'Kết quả đổi đơn vị hoặc tính sai số quá lớn. Hãy kiểm tra các dòng được nêu.',
  ANALYSIS_FAILED: 'Chưa thể tính chỉ số. Hãy kiểm tra đơn vị, giá trị và cấu hình phân tích.',
  EMPTY_FILE: 'File chưa có dữ liệu. Hãy xuất lại CSV có tiêu đề và các dòng số liệu.',
  TOO_FEW_ROWS: 'Cần ít nhất 10 dòng dữ liệu hợp lệ. Hãy đo thêm hoặc sửa các dòng lỗi.',
  TOO_LARGE: 'File vượt giới hạn dung lượng. Hãy chia nhỏ file trước khi tải lên.',
  TOO_MANY_ROWS: 'File có quá nhiều dòng. Hãy chia nhỏ dữ liệu rồi tải lại.',
  NO_HEADER: 'Không nhận ra tiêu đề. Đã đặt tên cột tự động; hãy chọn cột đúng trên giao diện.',
  MISSING_COLUMN: 'Thiếu cột bắt buộc. Hãy chọn đúng cột hoặc bổ sung dữ liệu rồi tải lại.',
  NON_NUMERIC_CELL: 'Có ô trống hoặc không phải số. Hãy sửa thành số hợp lệ trong file gốc.',
  ROW_LENGTH_MISMATCH: 'Có dòng sai số cột hoặc dấu nháy. Đã bỏ dòng đó; hãy kiểm tra lại CSV.',
  TIME_NOT_INCREASING: 'Thời gian bị giảm hoặc không hợp lệ. Hãy kiểm tra thứ tự và đơn vị đo.',
  TIME_DUPLICATE: 'Có mốc thời gian trùng. Đã giữ mẫu đầu tiên; hãy kiểm tra dữ liệu đo.',
  TIME_GAP: 'Có khoảng thời gian lấy mẫu quá lớn. Hãy kiểm tra các mẫu bị thiếu.',
  UNIT_MS_SUSPECTED: 'Thời gian có thể tính bằng ms. Hãy xác nhận đơn vị và chọn đổi sang giây nếu cần.',
  FLATLINE: 'Tín hiệu đo gần như không đổi. Hãy kiểm tra cảm biến hoặc quá trình mô phỏng.',
  OUT_OF_RANGE: 'Có giá trị ngoài khoảng cho phép. Hãy kiểm tra đơn vị hoặc cảm biến.',
  DELIMITER_DETECTED: 'Hệ thống đã tự nhận dạng dấu ngăn cột.',
  DECIMAL_COMMA_DETECTED: 'Phát hiện dấu thập phân là dấu phẩy (ví dụ 0,5). Hệ thống đã tự đổi thành 0.5.',
  BOM_STRIPPED: 'Đã bỏ dấu BOM ở đầu file; bạn không cần sửa file.',
} as const;
export type IssueCode = keyof typeof messages;
export function addIssue(report: QualityReport, code: IssueCode, level: DataIssue['level'], rows?: number[], column?: string): void {
  report.issues.push({ code, level, message: messages[code], ...(rows?.length ? { rows: rows.slice(0, 20) } : {}), ...(column ? { column } : {}) });
  if (level === 'error') report.ok = false;
}
