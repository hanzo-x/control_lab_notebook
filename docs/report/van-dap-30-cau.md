# 30 câu vấn đáp về Control Lab Notebook

Dùng tài liệu này để hiểu và ôn. Tập giải thích bằng một ví dụ trong repo của nhóm, đối chiếu công thức và luồng chạy trước khi trả lời.

## 1. Control Lab Notebook giúp gì trong buổi thí nghiệm điều khiển?

- Nhận tệp CSV do mô phỏng hoặc thiết bị đo tạo ra.
- Cho sinh viên xem đồ thị, đọc chỉ số và đối chiếu các lần chạy.
- Cho giảng viên quản lý bài và duyệt dữ liệu được nộp.

## 2. Bài thí nghiệm, nhóm và Run khác nhau thế nào?

- Bài thí nghiệm xác định mục tiêu phân tích và vai trò các cột.
- Nhóm là đơn vị sinh viên làm và nộp kết quả.
- Run là một lần chạy có chuỗi dữ liệu và tập chỉ số riêng.

## 3. Em chọn STEP hay TRACKING khi nào?

- STEP dùng khi bài muốn đánh giá đáp ứng trước một lệnh thay đổi dạng bước.
- TRACKING dùng khi tín hiệu mong muốn thay đổi theo thời gian, chẳng hạn quỹ đạo sin.
- Đọc đúng bộ chỉ số và tiêu chí của chế độ đã chọn.

## 4. Các cột thời gian, ref, y, u và e có ý nghĩa gì?

- Thời gian cho biết mẫu được ghi tại mốc nào.
- `ref` là tín hiệu mong muốn, `y` là giá trị đo.
- `u` là điều khiển, còn `e` thường là `ref - y` theo hợp đồng của dự án.

## 5. Vì sao lớp tính toán dùng `Series` chung?

- `Series` đưa các mẫu về các mảng theo cùng chỉ số mẫu.
- Thời gian tăng ngặt và mọi mảng tín hiệu được gán có cùng độ dài.
- Bộ phân tích và đồ thị có thể dùng cùng dữ liệu sau khi chuẩn hóa.

## 6. Vì sao CSV có thể đọc sai dù mở trong Excel thấy đúng?

- Tùy cách xuất, tệp dùng dấu phẩy, chấm phẩy hoặc tab để phân cột.
- Dấu phẩy có thể là dấu thập phân, ví dụ `0,5`.
- Xem dữ liệu thô và báo cáo nhận diện trước khi xác nhận.

## 7. Gán cột để làm gì?

- Tên cột trong tệp từ mỗi nguồn có thể khác nhau.
- Gán tên cột thật với vai trò thời gian hoặc tín hiệu tương ứng.
- Rà các vai trò bắt buộc và một vài dòng xem trước để tránh gán nhầm.

## 8. Vì sao phải xác nhận mili giây và giây?

- Trục thời gian làm chuẩn cho đồ thị, thời gian tăng, thời gian xác lập và tích phân sai số.
- Giá trị tính theo mili giây cần chia cho 1000 để về giây.
- Suy đoán đơn vị chỉ là gợi ý. Kiểm tra nhãn hoặc cấu hình ghi mẫu gốc.

## 9. Xử lý thời gian trùng, đảo thứ tự hoặc bị gián đoạn thế nào?

- Phát hiện mốc trùng, mốc nhỏ hơn mốc trước và khoảng cách mẫu lớn.
- Tôn trọng quy tắc của trình kiểm tra CSV và báo vị trí cần rà.
- Khi sửa thứ tự, sắp cả hàng theo thời gian để giữ tín hiệu đúng mẫu.

## 10. Vì sao máy chủ phải kiểm tra đầu vào khi trình duyệt đã kiểm?

- Kiểm tra trong trình duyệt giúp sinh viên thấy lỗi sớm.
- Máy chủ xác thực quyền và kiểm lại schema, tệp cùng giá trị trước khi lưu.
- Dùng cùng định nghĩa dữ liệu để hai lớp đọc kết quả nhất quán.

## 11. Báo cáo chất lượng khác chỉ số điều khiển ở điểm nào?

- Báo cáo chất lượng cho biết dữ liệu có lỗi định dạng, đơn vị hoặc mẫu bất thường.
- Chỉ số điều khiển đo cách hệ thống phản ứng hoặc bám lệnh trên dữ liệu đã chuẩn hóa.
- Khi dữ liệu thiếu tin cậy, xem báo cáo trước khi kết luận theo chỉ số.

## 12. Em sẽ giải thích vọt lố như thế nào?

- Đo mức đáp ứng vượt qua giá trị đích theo chiều của bước.
- Chia phần vượt cho biên độ bước rồi đổi thành phần trăm.
- Kiểm tra chiều bước âm và độ lớn bước khi lấy ví dụ.

## 13. Thời gian tăng được xác định thế nào?

- Dùng hai ngưỡng tính theo phần biên độ của bước.
- Tìm lúc đáp ứng qua mỗi ngưỡng theo chiều bước.
- Lấy hiệu hai thời điểm. Đối chiếu ngưỡng và cách nội suy với tùy chọn trong repo.

## 14. Thời gian xác lập khác thời gian tăng ở điểm nào?

- Thời gian tăng đo khoảng giữa hai ngưỡng trong quá trình đáp ứng.
- Thời gian xác lập tính đến lúc đường đáp ứng vào và giữ trong dải quanh giá trị cuối.
- Tính từ mốc đầu của Run và kiểm tra trường hợp đường còn rung hoặc lần đo quá ngắn.

## 15. Sai số xác lập là gì?

- Sai số còn lại ở vùng đáp ứng đã ổn định.
- Đối chiếu tín hiệu mong muốn và tín hiệu đo trong vùng cuối được chọn.
- Giải thích cửa sổ cuối và cách xử lý dấu từ công thức trong repo.

## 16. RMSE nói gì trong bài bám quỹ đạo?

- Bình phương sai số từng mẫu, lấy trung bình rồi căn bậc hai.
- Sai số lớn có ảnh hưởng mạnh hơn do được bình phương.
- Kết quả có cùng đơn vị với tín hiệu. Xác nhận công thức theo mẫu hoặc theo thời gian của repo.

## 17. Sai số lớn nhất và thời gian hội tụ bổ sung gì cho RMSE?

- Sai số lớn nhất cho biết độ lệch tệ nhất trong khoảng đo.
- Thời gian hội tụ cho biết khi nào sai số đã vào và giữ trong dải cho phép.
- Đọc cùng RMSE để giải thích cả sai lệch tức thời lẫn tổng thể.

## 18. IAE, ISE và ITAE có khác nhau thế nào?

- IAE tích phân trị tuyệt đối của sai số theo thời gian.
- ISE tích phân bình phương sai số nên nhấn mạnh sai số lớn.
- ITAE nhân trị tuyệt đối của sai số với thời gian tính từ mốc đầu, nhấn mạnh phần sai số muộn.

## 19. Chattering thể hiện điều gì?

- Nó mô tả dao động nhanh của tín hiệu điều khiển.
- So sánh cùng điều kiện lấy mẫu và cùng thang đo của tín hiệu.
- Mở mã để giải thích cách CLN định lượng dao động và kiểm chứng bằng một chuỗi đơn giản.

## 20. Vì sao có chỉ số mang giá trị null?

- Một ngưỡng có thể chưa được đạt trong lần đo hoặc thiếu tín hiệu cần thiết.
- `null` biểu diễn chưa xác định và đi cùng ghi chú khi áp dụng.
- Giao diện hiển thị “Chưa tính được” và giải thích nguyên nhân nếu có.

## 21. Vì sao dùng trung vị và MAD để phát hiện giá trị lệch?

- Trung vị là giá trị trung tâm sau khi sắp xếp dữ liệu.
- MAD là trung vị của các độ lệch tuyệt đối so với trung vị.
- Hai đại lượng ít bị kéo lệch bởi vài Run cực đoan. Tra điều kiện nhóm ít mẫu và MAD bằng 0 trong repo.

## 22. Cờ “Nghi ngờ” nên được hiểu thế nào?

- Nó đánh dấu chỉ số lệch xa so với mốc đối chiếu của lớp.
- Xem file gốc, cách gán cột và bối cảnh thí nghiệm trước khi kết luận.
- Giảng viên xem xét kết quả và trạng thái duyệt theo quy trình của lớp.

## 23. Vì sao nội suy trước khi lấy hiệu A − B?

- Hai Run có thể lấy mẫu ở các mốc thời gian khác nhau.
- Nội suy ước lượng giá trị của từng tín hiệu ở cùng mốc thuộc khoảng giao nhau.
- Trừ đúng cặp giá trị cùng mốc rồi vẽ cùng dải dung sai.

## 24. Vì sao giảm số điểm khi vẽ mà vẫn giữ cực trị từng đoạn?

- Vẽ toàn bộ mẫu trên màn hình có thể làm giao diện chậm.
- Giữ cực trị giúp còn thấy đỉnh, đáy hoặc xung ngắn trong mỗi đoạn.
- Tách chuỗi dùng để tính chỉ số khỏi chuỗi rút gọn dùng để vẽ nếu repo thiết kế như vậy.

## 25. Vì sao ẩn danh nhóm phải làm từ máy chủ?

- Dữ liệu gửi đến trình duyệt của sinh viên chỉ cần nhãn được phép xem.
- Kiểm tra quyền trước khi lấy hoặc trả dữ liệu đối chiếu.
- Rà cả bảng, chú giải, xuất dữ liệu và phản hồi máy chủ để giữ nhất quán.

## 26. STUDENT và INSTRUCTOR được làm gì?

- STUDENT làm việc với bài, nhóm và Run theo quyền được cấp.
- INSTRUCTOR tạo bài, xem kết quả và duyệt Run thuộc phạm vi của mình.
- Phiên đăng nhập xác định người dùng. Quyền trên tài nguyên cần kiểm riêng.

## 27. Em sẽ kiểm chứng các chỉ số mà không tự dùng đáp án do hàm trả ra thế nào?

- Dùng chuỗi ngắn có đáp án tính tay hoặc một trường hợp biết kết quả theo công thức.
- Kiểm cả biên như bước giảm, thời gian lệch mốc đầu và tín hiệu chưa xác lập.
- Đo sai số tính toán với ngưỡng phù hợp khi kết quả dùng số thực.

## 28. Vitest, React Testing Library và Playwright chia việc ra sao?

- Vitest chạy kiểm thử hàm nhỏ. Dữ liệu mẫu và đáp án phải tái lập được.
- React Testing Library kiểm tình trạng giao diện theo thao tác người dùng.
- Playwright chạy luồng đầu cuối có đăng nhập, tải tệp, duyệt hoặc mở link chia sẻ.

## 29. Em sẽ đo hiệu năng và kiểm tra khả năng truy cập như thế nào?

- Dùng Lighthouse trên bản chạy có cấu hình đo được ghi lại.
- Kiểm bàn phím, nhãn đọc được và việc đọc chỉ số bên ngoài nét vẽ.
- Đối chiếu báo cáo thật với mục tiêu rồi chỉ ra ảnh hưởng của dữ liệu và môi trường.

## 30. Nhóm dùng AI ở đâu và đã kiểm chứng thế nào?

- Gọi tên phần việc đã dùng AI, ví dụ lên wireframe hoặc soạn thông báo CSV.
- Chỉ ra một chỗ phải đối chiếu và cách nhóm đã xác nhận bằng tài liệu hoặc chạy thử.
- Dẫn mục ghi thật trong `AI_LOG.md` và tự diễn giải quyết định từ repo của nhóm.

---

## Phần bổ sung: bốn câu về các tính năng thêm ở vòng hoàn thiện

Bốn câu dưới đây **không thuộc 30 câu của đề**. Chúng hỏi về những phần thêm sau, nên người chấm dễ hỏi thử xem nhóm có hiểu mã của mình không.

## 31. Mô hình bậc hai được ước lượng từ đáp ứng bước thế nào, và đáng tin tới đâu?

- Từ **độ vọt lố** Mp tính hệ số tắt dần ζ = −ln(Mp) / √(π² + ln²(Mp)). Nếu vọt lố dưới 0,5 % thì coi ζ = 1 (không dao động).
- Từ **thời gian tăng 10–90 %** tính tần số riêng ωn: lấy thời gian tăng của hệ chuẩn có ωn = 1 (cùng ζ) chia cho thời gian tăng đo được.
- Ví dụ Run **Bước chuẩn** của bài STEP: vọt lố 12,31 %, thời gian tăng 0,488 s cho ζ ≈ 0,555 và ωn ≈ 3,589 rad/s. Sai số khớp là 0,12 % biên độ bước. Con số đẹp này vì dữ liệu demo **được sinh từ chính một hệ bậc hai**; hệ thật hiếm khi khớp đến vậy.
- Giới hạn cần nói thẳng: chỉ dùng hai con số để suy ra hai tham số, nên đây là **ước lượng gần đúng**, không phải nhận dạng hệ thống. Hệ có zero, có trễ hoặc bậc cao sẽ lệch. Trang có dòng nhận xét bằng chữ theo sai số khớp (dưới 5 % khớp tốt, dưới 15 % tạm được, từ 15 % trở lên khớp kém). Đồ thị Bode và bản đồ cực–zero vẽ từ mô hình này, nên cũng chỉ để tham khảo.

## 32. Vì sao có hai thứ cùng gọi là "Nghi ngờ", và chúng khác nhau thế nào?

- **Cờ đỏ ⚑ (FLAGGED)** do người có quyền duyệt đặt bằng tay. Run bị cờ đỏ bị **loại** khỏi đồ thị toàn lớp và khỏi giá trị đại diện của nhóm.
- **Gợi ý vàng ⚠** do máy chủ tự tính cho nhóm lệch xa: điểm = 0,6745 × (giá trị − trung vị) / MAD, vượt 3,5 là nghi ngờ. Chỉ tính khi lớp có **ít nhất 5 nhóm**. Đây chỉ là gợi ý: Run vẫn được vẽ và vẫn được tính.
- Dùng trung vị và MAD thay vì trung bình và độ lệch chuẩn vì nhóm lệch sẽ kéo lệch chính trung bình. Trên lớp demo, nhóm G5 có điểm lệch 22,18 và là nhóm duy nhất bị gợi ý.
- Lý do tách đôi: máy chỉ **gợi ý**, con người **quyết định**. Gợi ý không tự xóa dữ liệu của ai.

## 33. Vì sao đồ thị chỉ được vẽ khi cuộn tới gần, và việc đó có cái giá nào?

- Vẽ một đồ thị ECharts tốn thời gian của luồng chính. Trang có nhiều đồ thị nhỏ (đáp ứng, Bode, cực–zero, so sánh) làm điện thoại giả lập chậm bị chặn lâu: trước khi sửa, điểm Performance trên điện thoại giả lập của trang bài và trang Run chỉ khoảng 77–82.
- Cách sửa: mỗi đồ thị nhỏ chỉ vẽ khi khung của nó cách màn hình dưới 300 px (dùng `IntersectionObserver`), và đã vẽ rồi thì giữ nguyên. Trình xem Scope ở đầu trang vẫn vẽ ngay.
- Kết quả đo ba lần gần nhất, bản chạy ở máy: trang bài 93–96 (trước 78), trang Run 78–84, trang Run (STEP) 82–84, trang so sánh 81–84. Trên desktop mọi trang đạt 99–100. Điểm điện thoại dao động theo độ mạnh của máy đo, nên báo cáo dưới dạng khoảng.
- Cái giá và cách giữ trung thực: trang Run (TRACKING) vẫn **sát hoặc dưới** mục tiêu 80 ở một số lần đo; phần nặng còn lại là dựng React và nạp thư viện ECharts (khoảng 551 KB, nén còn khoảng 187 KB), không phải do đồ thị lười. Khi **in báo cáo**, mọi đồ thị buộc phải vẽ hết (trang báo cáo dùng chế độ vẽ ngay, và sự kiện `beforeprint` cũng ép vẽ), nếu không bản in sẽ có khoảng trống. Có kiểm thử riêng cho cả hai chiều này.

## 34. Ảnh minh họa do AI tạo được dùng thế nào, và nhóm khai báo ra sao?

- 30 ảnh do Gemini tạo theo mô tả (prompt) do Claude viết; người điều phối chạy trên Gemini rồi đưa ảnh về. Sau đó ảnh được xử lý: xóa dấu sao của công cụ, tách nền, nén còn tối đa 300 KB mỗi ảnh. Ảnh dùng ở trang chủ, trang Giới thiệu và các trạng thái trống.
- Ảnh chỉ **trang trí**, không chứa dữ liệu. Một số ảnh minh họa mạch hoặc đồ thị chỉ mang tính gợi ý và có thể không chính xác về kỹ thuật; số liệu thật luôn lấy từ trang và bảng dữ liệu.
- Nguồn gốc và nơi dùng từng ảnh ghi ở `docs/design/hinh-minh-hoa.md`; việc dùng AI ghi ở `AI_LOG.md`. Chữ của các prompt **chưa được lưu trong kho mã** (nằm trong lịch sử trò chuyện). Giấy phép dùng ảnh Gemini **chưa được kiểm**; chủ dự án cần tự đọc điều khoản trước khi công bố.
- Tính trung thực: nếu bị hỏi, nói rõ ảnh do AI tạo, nhóm không vẽ tay.
