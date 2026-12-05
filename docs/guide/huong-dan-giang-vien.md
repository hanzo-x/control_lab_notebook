# Hướng dẫn giảng viên

Địa chỉ ứng dụng: `[CẦN ĐIỀN: địa chỉ ứng dụng của lớp]`.

## 0. Lấy tài khoản giảng viên

Vai trò **giảng viên** không tự chọn được trong ứng dụng. Người quản trị đặt email của giảng viên vào biến môi trường `INSTRUCTOR_EMAILS` (ví dụ `giangvien@example.com`, nhiều email cách nhau bằng dấu phẩy). Sau đó giảng viên **đăng ký** bằng đúng email đó và sẽ có vai trò giảng viên. Ai đăng ký bằng email khác đều là sinh viên.

Giảng viên **tạo, sửa và xóa bài; xem, duyệt, bình luận và xóa Run; xóa mọi bình luận**. Giảng viên **không nộp Run** và **không phân nhóm**: nhóm do sinh viên tự tạo.

## 1. Tạo bài thí nghiệm

1. Mở **Bài thí nghiệm** rồi bấm **Tạo bài thí nghiệm**.
2. Điền **Tên bài** và **Mô tả** (không bắt buộc). Mô tả nên nói rõ sinh viên phải đo gì và nộp những cột nào.
3. Chọn **Kiểu phân tích**:
   - **STEP · Đáp ứng bước:** chỉ số chính để so sánh nhóm là *vọt lố*.
   - **TRACKING · Bám quỹ đạo:** chỉ số chính là *RMSE* (căn của trung bình bình phương sai số bám).
4. Ở **Các cột trong tệp CSV**, với mỗi vai trò (thời gian, tín hiệu mong muốn, tín hiệu đo, tín hiệu điều khiển) chọn **Bắt buộc**, **Tùy chọn** hoặc **Không dùng**. Có thể điền **Đơn vị của tín hiệu đo** và **giá trị nhỏ nhất, lớn nhất cho phép** để hệ thống cảnh báo khi số liệu ngoài khoảng.
5. Bấm **Tạo bài thí nghiệm**. Gửi CSV mẫu cho sinh viên (có sẵn ở thư mục `public/demo/`).

Bài đã tạo sửa được bằng nút **Sửa bài**: chỉ đổi được **tên** và **mô tả**; chế độ và các cột giữ nguyên. Xóa bài bằng nút **Xóa bài** (xóa luôn mọi Run của bài, nên có hộp thoại hỏi lại).

Đầu trang **Bài thí nghiệm** có khung **Cần xem xét**: số Run đang chờ duyệt, số Run đang bị đánh dấu Nghi ngờ, và các Run chờ duyệt lâu nhất (bấm tên Run để mở). Ô **Tìm bài** không cần gõ dấu và lọc được theo chế độ.

<img src="../screenshots/bang-dieu-khien.png" width="560" alt="Trang Bài thí nghiệm của giảng viên với khung Cần xem xét">

## 2. Nhóm

- Sinh viên tự **tạo nhóm** và nhận **mã mời** 8 ký tự, rồi gửi cho bạn cùng nhóm.
- Ở mục **Nhóm**, giảng viên thấy **tất cả nhóm** kèm mã mời, thành viên và số Run. Không cần gán bài cho nhóm: nhóm nào cũng nộp được vào mọi bài.

## 3. Xem và duyệt Run

<img src="../screenshots/giang-vien-bai.png" width="560" alt="Trang bài khi đăng nhập bằng tài khoản giảng viên">

1. Mở bài. Phần **Các nhóm đã nộp** cho mỗi nhóm một dòng, hiện **tên thật** (sinh viên thì chỉ thấy tên ẩn danh). Mỗi nhóm đóng góp **một giá trị**: trung bình chỉ số chính của các Run của nhóm, không tính Run bị đánh dấu *Nghi ngờ*.
2. Cột **Điểm lệch** cho biết nhóm cách xa trung vị của lớp bao nhiêu (theo MAD). Nhóm có điểm tuyệt đối trên 3,5 được gắn nhãn **Nghi ngờ** kèm dòng *Lệch xa so với trung vị của lớp, chờ giảng viên xem*. Cờ này cần ít nhất 5 nhóm và **chỉ là gợi ý**. Bạn quyết định có đo lại hay không. Lý do có thể là cảm biến, đơn vị hoặc điều kiện đo.
3. Bấm vào một Run để xem **chất lượng dữ liệu**, cách ghép cột, đồ thị, **Bảng số liệu** và chỉ số trước khi tin vào kết quả.
4. Dùng **So sánh Run** (tích 2 đến 4 Run) để đặt cạnh nhau, ví dụ nhóm bị gắn cờ và một nhóm bình thường.
5. Trong mục **Duyệt Run**: viết **Ghi chú của giảng viên** (không bắt buộc), rồi bấm **Duyệt Run** hoặc **Đánh dấu Nghi ngờ**. Ghi chú hiện cho nhóm đó, không hiện cho nhóm khác. Run đã **Nghi ngờ** không được tính vào giá trị của nhóm.
6. Ở **Bình luận**, viết nhận xét và có thể gắn vào một **thời điểm (giây)** trên đồ thị.
7. **Xóa Run** xóa được mọi Run (hộp thoại hỏi lại trước khi xóa). Mỗi bình luận cũng có nút **Xóa bình luận** (bạn xóa được bình luận của bất kỳ ai).
8. Với Run STEP, phần **Mô hình bậc hai ước lượng** cho ζ, ωn, đồ thị Bode và bản đồ cực–zero, kèm **Sai lệch giữa mô hình và dữ liệu**. Hãy xem sai lệch này trước: lớn thì mô hình không đáng tin. Đây chỉ là ước lượng gần đúng từ độ vọt lố và thời gian tăng.
9. Trang bài có đồ thị **Toàn lớp trên một đồ thị** (mỗi chấm là một Run, hình thoi là Run thuộc front Pareto) để thấy ngay Run nào tách khỏi cả lớp. **Hai loại “Nghi ngờ” khác nhau:** cờ đỏ là do bạn đánh dấu (Run đó bị loại khỏi giá trị nhóm và khỏi đồ thị); dấu ⚠ vàng là hệ thống gợi ý (Run vẫn được vẽ).
10. Bấm **Báo cáo để in** ở trang Run để có trang báo cáo gọn (đồ thị, chỉ số, mô hình, bình luận). Dùng **In hoặc lưu PDF** để lưu hoặc in.

## 4. Xuất dữ liệu

- **Xuất CSV chỉ số** (trang bài): một dòng cho mỗi Run, gồm nhóm, Run, trạng thái, nhóm lệch xa và mọi chỉ số kèm đơn vị. Dùng để chấm điểm hoặc vẽ thêm bằng Excel hoặc MATLAB.
- **Xuất CSV** và **Xuất CSV cho Excel tiếng Việt** (trang Run): số liệu từng mẫu của một Run.
- Nếu dùng Excel tiếng Việt, chọn bản "cho Excel tiếng Việt" (dấu `;`, dấu phẩy thập phân, có BOM) để Excel mở đúng cột và tiếng Việt có dấu.

## 5. Chuẩn bị CSV mẫu cho sinh viên

Hàng đầu là `time,ref,y,u`. Ghi rõ nguồn dữ liệu, đơn vị thời gian và đơn vị từng tín hiệu. Các đoạn lệnh dưới đây chưa được chạy thử với MATLAB, Simulink, STM32 hay Excel thật, hãy thử trên máy của bạn.

**MATLAB.** Dùng các véc-tơ cùng số mẫu và cùng thứ tự thời gian:

```matlab
T = table(t(:), ref(:), y(:), u(:), 'VariableNames', {'time','ref','y','u'});
writetable(T, 'run_mau.csv');
```

[MathWorks · writetable](https://www.mathworks.com/help/matlab/ref/writetable.html)

**Simulink.** Đặt **To Workspace** ở ba tín hiệu vô hướng, chọn **Timeseries**, đặt tên `ref_log`, `y_log`, `u_log`. Khi kết quả trả vào `out`:

```matlab
r = out.ref_log; y = out.y_log; u = out.u_log;
assert(isequal(r.Time, y.Time, u.Time));
T = table(r.Time(:), r.Data(:), y.Data(:), u.Data(:), ...
    'VariableNames', {'time','ref','y','u'});
writetable(T, 'run_mau_simulink.csv');
```

[MathWorks · To Workspace](https://www.mathworks.com/help/simulink/slref/toworkspace.html)

**STM32 qua UART.** Lưu log từ terminal, chỉ giữ hàng tiêu đề và các dòng đo có đủ cột:

```csv
time,ref,y,u
0.000,0.000,0.000,0.000
```

**Excel.** Chọn trang tính cần xuất. Vào **File → Save As → CSV UTF-8 (Comma delimited)**. Mở lại tệp để chắc dữ liệu đúng trước khi gửi cho lớp.

Xem [hướng dẫn sinh viên](huong-dan-sinh-vien.md) để chia sẻ luồng nộp và đọc kết quả cho lớp.
