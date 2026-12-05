# Hướng dẫn sinh viên

Địa chỉ ứng dụng: `[CẦN ĐIỀN: địa chỉ ứng dụng của lớp]`. Hỏi giảng viên nếu chưa biết địa chỉ.

**Vài từ cần biết.** *Run* là một lần chạy thí nghiệm. *CSV* là tệp bảng số đơn giản, mỗi dòng là một mốc thời gian. *Nhóm* là nhóm làm thí nghiệm của bạn. *Mã mời* là dãy 8 ký tự để bạn cùng nhóm vào chung một nhóm.

## 1. Bắt đầu: đăng ký và vào nhóm

1. Bấm **Đăng ký**, nhập tên, email, mật khẩu. Sau đó đăng nhập.
2. Bấm **Nhóm** ở thanh trên cùng. Chỉ cần làm **một** trong hai việc:
   - **Tạo nhóm:** gõ tên nhóm rồi bấm **Tạo nhóm**. Màn hình hiện **mã mời**. Gửi mã này cho các bạn cùng nhóm.
   - **Vào nhóm có sẵn:** nhập mã mời vào ô **Mã mời** rồi bấm **Vào nhóm**.
3. Không có nhóm thì chưa nộp Run được (nút trên trang bài sẽ là **Vào nhóm để nộp Run**). Bạn vẫn xem được các bài và Run đã có, nhưng nhóm khác hiện dưới tên ẩn danh.
4. Cũng ở mục **Nhóm**, mỗi nhóm của bạn có ba nút: **Sao chép mã** (để dán mã mời gửi bạn bè), **Đổi tên** và **Rời nhóm**. Rời nhóm **không xóa** Run: Run vẫn thuộc nhóm, và khi bạn vào lại bằng mã mời thì thấy lại.
5. Bấm **Tài khoản** ở thanh trên cùng để đổi **tên hiển thị** (nút **Lưu tên**) hoặc **đổi mật khẩu** (nhập mật khẩu hiện tại, rồi mật khẩu mới hai lần).

Trang **Bài thí nghiệm** (trang đầu sau khi đăng nhập) có khung **Run gần đây của bạn** để mở lại nhanh Run vừa nộp. Ô **Tìm bài** không cần gõ dấu (gõ `bam quy dao` vẫn ra “Bám quỹ đạo”), và có thể lọc theo chế độ STEP hoặc TRACKING.

## 2. Nộp một Run

Mở **Bài thí nghiệm**, chọn bài của lớp, rồi bấm **Nộp Run**. Trang nộp có 4 bước, hiện ở đầu trang:

1. **Chọn tệp.** Bấm **Chọn tệp CSV** hoặc thả tệp vào khung. Tệp tối đa 2 MB. Nếu bạn thuộc nhiều nhóm, chọn nhóm ở ô **Nộp cho nhóm**.
2. **Kiểm tra dữ liệu.** Hệ thống đọc tệp và hiện *báo cáo chất lượng*. Đọc các mục **Lỗi** và **Cảnh báo**. Mỗi mục có lời giải thích và cách sửa. Lỗi nghĩa là chưa nộp được: sửa tệp gốc rồi chọn lại tệp. Cảnh báo nghĩa là nộp được, nhưng nên xem lại.
3. **Ghép cột.** Với mỗi vai trò (thời gian, tín hiệu đặt `ref`, tín hiệu đo `y`, điều khiển `u`), chọn đúng tên cột trong tệp của bạn. Xác nhận **đơn vị thời gian**: **Giây (s)** hoặc **Mili giây (ms)**. Bấm **Xác nhận cột**.
4. **Xem trước và nộp.** Xem đồ thị và các chỉ số tạm tính. Đặt **Tên Run** (ví dụ "Lần đo 1"), có thể thêm **Thẻ** (tối đa 5, ví dụ `matlab, kp-2`). Bấm **Nộp Run**.

Sau khi nộp, bạn được chuyển sang trang chi tiết Run. Chỉ số cuối cùng do **máy chủ tính lại**, nên có thể khác chút xíu so với bản xem trước. Run mới có trạng thái **Chờ duyệt** cho đến khi giảng viên duyệt.

| Khi nộp CSV bẩn | Khi nộp CSV sạch |
| --- | --- |
| <img src="../screenshots/nop-run-csv-ban.png" width="380" alt="Báo cáo chất lượng của tệp CSV có dòng hỏng"> | <img src="../screenshots/nop-run-xem-truoc.png" width="380" alt="Bước xem trước và nộp"> |

### Gặp lỗi thường gặp thì làm gì?

Các tệp để thử nằm ở thư mục `public/demo/` của dự án.

| Hệ thống báo | Nghĩa là | Cách sửa |
| --- | --- | --- |
| *Thiếu cột bắt buộc* | Tệp không có cột `ref`, `y` hoặc thời gian | Thêm cột vào tệp gốc (hoặc chọn đúng cột ở bước Ghép cột) rồi chọn lại tệp (`missing_column.csv`) |
| *Phát hiện dấu thập phân là dấu phẩy* | Excel tiếng Việt xuất `0,5` thay vì `0.5` | Không cần làm gì, hệ thống tự đổi (`tracking_vi_excel.csv`) |
| *Thời gian có thể tính bằng ms* | Các mốc thời gian là 0, 20, 40… | Ở bước Ghép cột chọn **Mili giây (ms)** (`time_in_ms.csv`) |
| *Thời gian bị giảm hoặc không hợp lệ* | Có dòng thời gian đi lùi | Sửa thứ tự hoặc xuất lại từ thiết bị (`time_backwards.csv`) |
| *Có dòng sai số cột hoặc dấu nháy* / *ô không phải số* | Có dòng hỏng; hệ thống đã bỏ dòng đó | Kiểm tra số dòng được nêu trong tệp gốc (`dirty_rows.csv`) |
| *Cần ít nhất 10 dòng dữ liệu hợp lệ* | Tệp quá ngắn hoặc quá nhiều dòng hỏng | Đo thêm hoặc sửa các dòng lỗi |
| *Tín hiệu đo gần như không đổi* | Cảm biến hoặc mô phỏng đứng yên | Kiểm tra cảm biến (`flatline.csv`) |

## 3. Đọc trang chi tiết Run

<img src="../screenshots/chi-tiet-run.png" width="560" alt="Trang chi tiết một Run">

- **Đồ thị** kiểu máy hiện sóng (Scope): cuộn chuột để phóng to, giữ Shift và kéo để dịch, bấm đúp để đặt lại. Có thể dùng bàn phím: phím mũi tên dịch con trỏ, `0` đặt lại.
- **Con trỏ A/B** đo hiệu số giữa hai mốc thời gian.
- **Bảng số liệu** là cách đọc đồ thị bằng bảng chữ và số, dành cho trình đọc màn hình. Ai cũng dùng được.
- **Bảng chỉ số** cho từng chỉ số kèm đơn vị. Chỉ số chưa tính được hiện *Chưa tính được* thay vì để trống.
- **Xuất PNG / SVG** lưu đồ thị làm ảnh. **Chia sẻ góc nhìn** tạo liên kết giữ nguyên đoạn bạn đang xem. Chỉ người có quyền xem Run mới mở được.
- **Xuất CSV** lưu số liệu của Run. Dùng **Xuất CSV cho Excel tiếng Việt** nếu Excel của bạn dùng dấu `;`.
- Ở phần **Bình luận**, bạn và giảng viên trao đổi. Có thể gắn bình luận vào một mốc thời gian.
- Chỉ người đã nộp Run (và giảng viên) mới **xóa** được Run đó.
- Người nộp bấm **Sửa nhãn và thẻ** để đổi tên Run và thẻ (tối đa 5 thẻ, thẻ trùng chỉ giữ một).
- Mỗi bình luận có nút **Xóa bình luận**: bạn xóa được bình luận của chính mình, giảng viên xóa được mọi bình luận.
- Bấm **Báo cáo để in** để mở một trang gọn gồm đồ thị, chỉ số, mô hình và bình luận. Bấm **In hoặc lưu PDF**, rồi trong hộp thoại in chọn “Lưu thành PDF” nếu muốn có tệp để nộp.

### Phần “Mô hình bậc hai ước lượng” (chỉ có ở Run STEP)

Hệ thống thử xem Run của bạn giống một hệ **bậc hai** nào (hình dung một quả nặng gắn lò xo có giảm chấn). Từ hai con số đọc được trên đồ thị là **độ vọt lố** và **thời gian tăng**, nó tính ra:

- **Hệ số tắt dần ζ**: càng nhỏ thì đáp ứng càng dao động nhiều; gần 1 thì mượt, ít vọt lố.
- **Tần số riêng ωn**: hệ càng “nhanh” thì số này càng lớn.
- **Sai lệch giữa mô hình và dữ liệu**: càng nhỏ thì đường mô hình càng khớp đường bạn đo. Nếu số này lớn, đừng tin mô hình.

Đồ thị **Dữ liệu đo so với mô hình** vẽ hai đường chồng lên nhau để bạn nhìn khớp tới đâu. **Đồ thị Bode** cho biết hệ khuếch đại hay làm yếu từng tần số. **Bản đồ cực và zero** cho biết hệ có ổn định không: các cực nằm bên trái trục dọc là ổn định. **Đây chỉ là ước lượng gần đúng**; hệ thật có thể phức tạp hơn nhiều.

## 4. So sánh Run

1. Ở trang của bài, tích vào ô vuông cạnh 2 đến 4 Run, rồi bấm **So sánh Run**.
2. Chọn **Run A** và **Run B** để xem đồ thị hiệu **A − B**. Hai đường nét đứt **+Dung sai** và **−Dung sai** là dải cho phép; đoạn hiệu số vượt dải được tô màu cảnh báo.
3. Đọc **Bảng chỉ số**: chữ **Tốt hơn** chỉ Run có chỉ số tốt nhất ở hàng đó.
4. **Nhóm khác hiện dưới tên ẩn danh** như "Nhóm A", "Nhóm B". Bạn không thấy tên người nộp, thẻ, bình luận hay báo cáo chất lượng của nhóm khác. Giảng viên thấy tên thật.
5. Nếu thấy nhãn **Nghi ngờ** hoặc dòng **Cần kiểm tra** (*Lệch xa so với trung vị của lớp, chờ giảng viên xem*), nghĩa là chỉ số chính của nhóm đó khác hẳn cả lớp. Đây chỉ là *gợi ý*, giảng viên mới quyết định. Hãy kiểm tra lại đơn vị và điều kiện đo trước khi kết luận.

<img src="../screenshots/so-sanh.png" width="560" alt="Trang so sánh hai Run">

### Xem cả lớp trên một đồ thị

Ở trang của một bài có đồ thị **Toàn lớp trên một đồ thị**: mỗi chấm là một Run, hai trục là hai chỉ số của bài. Chấm hình thoi là Run **thuộc front Pareto**, nghĩa là không Run nào khác tốt hơn nó ở cả hai chỉ số cùng lúc. Bấm vào một chấm để mở Run đó (Run của nhóm khác vẫn hiện ẩn danh). Run bị giảng viên đánh dấu **Nghi ngờ** (cờ đỏ) không được vẽ. Nhóm có dấu ⚠ vàng (hệ thống gợi ý) vẫn được vẽ để bạn thấy nó lệch ở đâu. Cần con số chính xác thì mở **Xem bảng dữ liệu** bên dưới đồ thị.

<img src="../screenshots/bieu-do-ca-lop.png" width="560" alt="Đồ thị toàn lớp: mỗi chấm là một Run, đường nét đứt nối các Run thuộc front Pareto">

## 5. Cách xuất CSV từ công cụ của bạn

Dòng đầu là **tên cột**. Mỗi dòng sau là một mốc thời gian cùng các giá trị tại mốc đó. Tên cột nên là `time`, `ref`, `y`, `u` để hệ thống tự ghép. Kiểm tra đơn vị và bỏ thông tin cá nhân khỏi tệp trước khi nộp.

> Các đoạn lệnh dưới đây chưa được chạy thử với MATLAB, Simulink, STM32 hay Excel thật. Hãy thử trên máy của bạn.

**MATLAB.** Với các véc-tơ cùng số mẫu `t`, `ref`, `y`, `u`:

```matlab
T = table(t(:), ref(:), y(:), u(:), 'VariableNames', {'time','ref','y','u'});
writetable(T, 'run.csv');
```

[MathWorks · writetable](https://www.mathworks.com/help/matlab/ref/writetable.html)

**Simulink.** Gắn ba khối **To Workspace** cho ba tín hiệu vô hướng, đặt tên biến `ref_log`, `y_log`, `u_log`, mục *Save format* chọn **Timeseries**. Giả sử bật *Single simulation output* và kết quả tên `out`:

```matlab
refLog = out.ref_log; yLog = out.y_log; uLog = out.u_log;
assert(isequal(refLog.Time, yLog.Time, uLog.Time));
T = table(refLog.Time(:), refLog.Data(:), yLog.Data(:), uLog.Data(:), ...
    'VariableNames', {'time','ref','y','u'});
writetable(T, 'run_simulink.csv');
```

Nếu các tín hiệu lấy mẫu ở những mốc khác nhau, hãy đưa về cùng lưới thời gian trước khi tạo bảng. [MathWorks · To Workspace](https://www.mathworks.com/help/simulink/slref/toworkspace.html)

**STM32 qua UART.** Cho chương trình in một dòng tiêu đề rồi mỗi mẫu một dòng số. Lưu phần log từ cửa sổ terminal nối tiếp thành tệp `.csv`:

```csv
time,ref,y,u
0.000,0.000,0.000,0.000
0.010,1.000,0.120,0.800
```

**Excel.** Đặt tên cột ở dòng đầu của trang tính, rồi chọn **File → Save As → CSV UTF-8 (Comma delimited)**. Hệ thống tự nhận dấu `;` và dấu phẩy thập phân của Excel tiếng Việt, nên không cần sửa tay.
