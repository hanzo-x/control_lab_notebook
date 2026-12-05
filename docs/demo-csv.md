# Tám CSV dùng để kiểm tra chất lượng

Chạy kiểm tra bằng `npx vitest run src/lib/pipeline/processUpload.test.ts`. Mỗi tệp dùng mapping tự động. Cột bắt buộc gồm thời gian, tín hiệu đặt và tín hiệu đo. Tất cả tám tệp đều có mã thông tin `DELIMITER_DETECTED` vì bộ đọc được yêu cầu tự nhận dạng.

| Tệp trong public/demo | Mong đợi ngoài DELIMITER_DETECTED | ok | Số dòng giữ |
|---|---|---|---:|
| step_ok_comma.csv | Đáp ứng bậc hai sạch, dấu phẩy phân cột | true | 101 |
| tracking_vi_excel.csv | BOM_STRIPPED, DECIMAL_COMMA_DETECTED | true | 101 |
| time_in_ms.csv | UNIT_MS_SUSPECTED. Chọn timeScale = 0.001 để đổi ms thành s | true | 101 |
| dirty_rows.csv | ROW_LENGTH_MISMATCH, NON_NUMERIC_CELL | true | 100 |
| missing_column.csv | MISSING_COLUMN. Giao diện có thể dùng suggestedMapping để hỏi lại | false | 101 sau parse |
| time_backwards.csv | TIME_NOT_INCREASING. Tra số dòng trong báo cáo để sửa thiết bị hoặc file gốc | false | 100 sau lọc |
| duplicate_time.csv | TIME_DUPLICATE. Giữ lần xuất hiện đầu của mốc trùng | true | 100 |
| flatline.csv | FLATLINE. Kiểm tra tín hiệu đo bị giữ ở 0,5 | true | 101 |

Tệp bậc hai dùng hàm đáp ứng (y(t)=1-e^{-2t}[\cos(3t)+(2/3)\sin(3t)]). Đỉnh liên tục ở (t=\pi/3) s. Với bước 0,05 s, đỉnh của dãy mẫu ở 1,05 s. Kiểm thử đối chiếu trực tiếp giá trị công thức tại mẫu đó với cả kết quả chỉ số và đồ thị giảm mẫu.

Tệp Excel mô phỏng dùng quỹ đạo sin chu kỳ 4 s. Sai số khởi đầu 0,2 rad, suy giảm theo hàm mũ, có nhiễu với seed 12345. Chạy `npm run demo` để sinh lại các tệp.
