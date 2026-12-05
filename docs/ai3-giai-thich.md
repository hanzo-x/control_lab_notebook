# Giải thích cho người mới

Một **Run** là một lần chạy thí nghiệm. **Schema** là cấu hình cho biết một bài cần những cột nào và cột nào bắt buộc. **Mapping** là bảng nối vai trò như `time`, `ref`, `y` với tiêu đề thật trong CSV. **Series** là các mảng có cùng số mẫu, trong đó thời gian tăng ngặt.

## Đọc và làm sạch

### src/lib/csv/records.ts
- `records` đọc tuần tự từng ký tự và nhớ mình có đang ở trong dấu nháy kép hay không. Nhờ vậy dấu phẩy trong một ô có nháy vẫn nằm trong ô đó.
- `detectDelimiter` so số cột giữa một số bản ghi đầu để chọn dấu phân cột. `detectDecimal` đếm các ô số có dấu phẩy hoặc dấu chấm thập phân.
- `numberCell` kiểm tra cách viết số rồi đổi thành số hữu hạn. Dạng khoa học như `1.5E+02` cho kết quả 150.

### src/lib/csv/parse.ts
- `parseCsv` kiểm tra dung lượng UTF-8 và số dòng. Nó xử lý BOM (dấu nhận biết mã hóa ở đầu tệp), tiêu đề và hai kiểu xuống dòng thường gặp.
- Dữ liệu được lưu theo cột, ví dụ `data[1][0]` là giá trị đầu tiên của cột thứ hai. Ô hỏng được đánh dấu `NaN` trong bộ nhớ để bước ghép cột quyết định cách xử lý.
- Một thuộc tính ẩn giữ số dòng vật lý, kể cả sau dòng trắng hoặc ô nháy kéo dài nhiều dòng. Chuyển ngay đối tượng parse sang buildSeries trong cùng lần xử lý để giữ được thông tin này.

### src/lib/csv/issues.ts
- Mỗi mã nhận biết một tình huống ổn định để giao diện có thể hiển thị và lọc thông báo.
- `addIssue` thêm lời giải thích tiếng Việt, tên cột và tối đa 20 số dòng minh họa. Mức `error` làm `ok` chuyển sang false.
- `median` tìm trung vị sau khi sắp xếp một bản sao. Với dãy có số phần tử chẵn, hàm lấy trung bình hai phần tử giữa.

### src/lib/csv/mapping.ts
- `suggestMapping` bỏ dấu và phần đơn vị trong tên cột rồi tìm tên tương ứng. Ví dụ “Thời gian (s)” ghép với `time` và “q1-measured” ghép với `y`.
- `buildSeries` bỏ dòng hỏng ở cột bắt buộc, giữ mẫu đầu khi trùng thời gian và từ chối Run có thời gian đi lùi. Nếu một cột tùy chọn có ô hỏng, bỏ tín hiệu tùy chọn đó để giữ được những mẫu tốt của cột chính.
- Có đủ `ref` và `y` thì tính `e = ref − y`. Hệ số đổi thời gian mặc định là 1. Chọn 0,001 cho mili giây và π/180 cho góc đo bằng độ khi đã xác nhận đơn vị gốc.
- Dùng độ lệch chuẩn sau khi chia theo biên độ lớn nhất (ít nhất 1) để nhận tín hiệu gần hằng với ngưỡng 1e−10. Kiểm tra giới hạn cột trên giá trị sau quy đổi.

### src/lib/csv/quality.ts
- `checkSampling` so từng bước thời gian với trung vị. Nó cũng tính hệ số biến thiên bằng độ lệch chuẩn chia trung bình để báo khi vượt 0,2.
- `checkSignals` tìm gai đơn lẻ bằng cửa sổ bảy mẫu. Mẫu trung tâm phải là cực trị cục bộ và lệch khỏi trung vị hơn năm lần MAD. Ba mẫu ở mỗi đầu thiếu cửa sổ đầy đủ.
- Biên độ lớn nhất theo trị tuyệt đối của y gốc trong khoảng (6,5; 400] gợi ý kiểm tra độ/radian khi schema ghi rad. Quá 5% số mẫu u bằng cực đại hoặc cực tiểu của chính Run gợi ý kiểm tra bão hòa. Với Run ngắn, hai cực trị cũng có thể vượt 5%.

### src/lib/csv/write.ts
- `toCsv` chuyển tên cột và các hàng thành CSV. Giá trị null tạo ô trống, số âm vẫn có kiểu số khi nhập lại.
- Nếu ô chứa dấu phân cột, nháy kép hoặc xuống dòng, bộ ghi bao ô bằng nháy kép. Mỗi dấu nháy bên trong được ghi thành hai dấu nháy.
- Với chuỗi có tiền tố công thức bảng tính, thêm dấu nháy đơn trước nội dung. Chọn dấu chấm phẩy, dấu phẩy thập phân và BOM để xuất cho Excel tiếng Việt.

### src/lib/csv/joints.ts
- `candidates` gom tên cột theo số khớp. `detectJoints` nhận bốn họ tên cột trong đề, ghép cặp đặt/đo và trả theo thứ tự q1 đến q6.
- `buildJointSeries` kiểm tra cặp thiếu, cặp mơ hồ và cột thời gian. Nếu một khớp thiếu số ở một dòng, cùng một dòng bị bỏ ở tất cả khớp.
- Các khớp cùng trục thời gian giúp so sánh sai số tại đúng thời điểm. Báo cáo gộp chỉ đếm mỗi dòng nguồn một lần.

## Chỉ số và luồng tải lên

### src/lib/stats/outliers.ts
- `flagOutliers` nhận một giá trị hữu hạn cho mỗi đối tượng so sánh. Trung vị là giá trị giữa, MAD là trung vị khoảng cách tới giá trị giữa đó.
- Điểm z hiệu chỉnh dùng hệ số 0,6745. Giới hạn mặc định là 3,5. Nếu MAD bằng 0, giá trị bằng trung vị có điểm 0, giá trị khác nhận dấu âm hoặc dương cùng độ lớn 999.
- Ít hơn năm giá trị hữu hạn thì không gắn cờ. Kết quả giữ id và giá trị để người duyệt xem nguyên nhân.

### src/lib/pipeline/processUploadCore.ts
- `processUploadCore` điều phối đọc, ghép cột và tính chỉ số. Khi cột còn thiếu, trả gợi ý để giao diện cho chọn lại file vừa đọc.
- `analyzeSeries` gọi phép tính STEP hoặc TRACKING trước khi giảm mẫu. Nếu thiếu ref ở bài STEP, lấy trung bình 10% mẫu cuối và ghi chú vào kết quả.
- `plot` dùng cùng dãy chỉ số cho tất cả tín hiệu. `validJson` kiểm soát các giá trị có thể đưa vào JSON. Kết quả từ bộ phân tích có số vô hạn sẽ thành lỗi có lời giải thích.

### src/lib/pipeline/processUpload.ts
- `processUpload` là điểm gọi từ ứng dụng cho một Run. Truyền nội dung CSV, schema của Bài và lựa chọn như timeScale.
- Đối tượng `ai2` nối dữ liệu đã làm sạch với các hàm phân tích thật mà nhóm AI-2 sở hữu. Từng đầu vào được lấy từ `t`, `y`, `e` hoặc `u` theo phép tính.
- So sánh chữ ký của các hàm tại file này khi ghép code. Giá trị trả về và kiểu tham số sẽ được TypeScript kiểm tra.

### src/lib/pipeline/processJoints.ts
- `processJointsUpload` đọc CSV một lần, tìm thời gian và các cặp cột khớp. Có thể truyền `timeColumn` nếu tên cột thời gian riêng.
- Hàm gọi `analyzeJoints` trên dữ liệu đầy đủ của tất cả khớp. Sau đó chuẩn bị chỉ số và đồ thị cho từng khớp.
- Khi gặp lỗi, giao diện nhận báo cáo và danh sách kết quả rỗng. Test dùng robot sáu khớp có sai số từng khớp biết trước.

## Quyền truy cập và dữ liệu nhập

### src/lib/policy/can.ts
- `can` kiểm tra người thực hiện, hành động và ngữ cảnh của Run. Server cần lấy danh tính và danh sách nhóm từ phiên đăng nhập thật.
- Sinh viên tạo, đọc, bình luận Run trong nhóm của mình. Xóa Run còn yêu cầu khớp mã tác giả.
- Giảng viên quản lý bài, duyệt Run và xem toàn bộ nhóm. Hành động thiếu quyền trả false.

### src/lib/policy/anonymize.ts
- `anonymizeForViewer` giữ danh tính các nhóm mà người xem tham gia. Với nhóm khác, hàm thay tên và mã nhóm, để trống mã và tên tác giả.
- `letters` sinh A, B, …, AA theo danh sách mã nhóm đã sắp xếp. Cùng một tập nhóm cho cùng bí danh khi đảo thứ tự hàng. Tập nhóm thay đổi có thể làm đổi nhãn.
- Server truyền danh sách hàng so sánh phẳng của một Bài. Trường phụ lồng nhau hoặc chứa tên/mã thật sẽ bị từ chối. Tên quá ngắn trùng nội dung trường phụ cũng có thể bị chặn.

### src/lib/schemas/actions.ts
- Zod là thư viện đối chiếu dữ liệu đầu vào với quy tắc. `createTaskSchema` kiểm tra tiêu đề, chế độ và `taskSchema`, gồm các vai trò cột, đơn vị, biên giá trị.
- `createGroupSchema` kiểm tra tên nhóm, `joinGroupSchema` kiểm tra mã tham gia. `uploadRunSchema` kiểm tra tên Run, bài, `mappingSchema` và hệ số thời gian.
- `reviewRunSchema` kiểm tra trạng thái duyệt cùng ghi chú. `commentSchema` kiểm tra nội dung bình luận và mốc thời gian. `flattenActionError` gom lỗi theo tên trường nhờ Zod 4.

### src/lib/schemas/index.ts
- File này xuất lại các schema và hàm xử lý lỗi từ actions.ts.
- Server Action có thể nhập các bộ kiểm tra từ cùng một đường dẫn `@/lib/schemas`.
- Sau `safeParse`, đọc `data` khi thành công hoặc chuyển `error` cho `flattenActionError` để hiện dưới ô nhập.

## Tạo ví dụ

### scripts/make-demo-csv.ts
- Dùng `timeGrid` để tạo trục thời gian đều. `secondOrderStep`, `sineRef` và `expError` mô phỏng đáp ứng bước, tín hiệu sin và sai số giảm dần.
- `addNoise` thêm nhiễu có seed cố định. Hàm `csv` ghi dữ liệu vào thư mục public/demo, dùng chính `toCsv` để định dạng.
- Script thay đổi một số mẫu để tạo tình huống thiếu cột, trùng thời gian, đi lùi và tín hiệu đứng yên. Kết quả mong đợi nằm trong demo-csv.md.

### scripts/make-demo-class.ts
- Tạo hai Run cho mỗi nhóm từ G1 đến G8. Mỗi cặp nhóm/lần chạy có seed riêng.
- G5 có hệ số suy giảm nhỏ, nên tín hiệu đo bám chậm. G7 có thêm một dòng chữ và dùng định dạng Excel tiếng Việt.
- Hai vòng lặp ghi 16 tệp vào public/demo/class. Xem demo-class.md để tính lại bảng so sánh.

## Tệp kiểm thử

Mỗi dòng dưới đây là một file test. Cột giữa cho biết dữ liệu đưa vào. Cột cuối là kết quả được đối chiếu bằng Vitest.

| File | Đầu vào tiêu biểu | Điều cần đúng |
|---|---|---|
| src/lib/csv/parse.test.ts | 4 định dạng, file rỗng, nhị phân, nháy nhiều dòng, 200.000 dòng | Dữ liệu đúng tới 1e−9, đúng mã lỗi, đúng số dòng vật lý. |
| src/lib/csv/mapping.test.ts | Tiêu đề có dấu, cột lỗi, ms, thời gian trùng hoặc lùi, giá trị ngoài miền | Mapping đúng và Series hữu hạn, tăng ngặt. |
| src/lib/csv/quality.test.ts | Gai âm/dương, bước lấy mẫu dao động, góc lớn, cực trị u | Đúng vị trí và biên ngưỡng của bốn cảnh báo P2. |
| src/lib/csv/write.test.ts | Ô có nháy, dấu phân cột, tiền tố công thức hoặc số âm | Chuỗi CSV được bao nháy, bảo vệ và đổi thập phân đúng. |
| src/lib/csv/joints.test.ts | 13 cột với bốn kiểu tên, cặp thiếu hoặc mơ hồ | Nhận đúng từng khớp và lọc đồng bộ. |
| src/lib/stats/outliers.test.ts | MAD bằng 0, bốn đối tượng, số rất lớn, tập có 50 | Điểm hữu hạn, đúng nhóm bị nghi ngờ. |
| src/lib/pipeline/processUploadCore.test.ts | Các hàm phân tích thay thế trong test | Metrics nhận đủ mẫu, tách đồ thị, chặn kết quả không lưu được. |
| src/lib/pipeline/processUpload.test.ts | Tám CSV, hàm đáp ứng bậc hai, điều khiển hằng | Đúng mã, số mẫu, giá trị đỉnh, năng lượng và luồng chọn lại cột. |
| src/lib/pipeline/processJoints.test.ts | Sáu khớp, sai số hằng từ 1 đến 6 | RMSE mỗi khớp đúng, khớp xấu nhất là q6. |
| src/lib/policy/policy.test.ts | Hai vai trò, mọi hành động, các nhóm và trường phụ | Quyền đúng bảng, tên/mã được thay, chặn dữ liệu phụ làm lộ danh tính. |
| src/lib/schemas/actions.test.ts | Dữ liệu hợp lệ, quá dài, sai kiểu, toàn khoảng trắng | Sáu schema báo lỗi theo trường đúng quy tắc. |
| scripts/make-demo-class.test.ts | Đọc cả 16 tệp, tính độc lập sai số từ ref và y | G7 báo đúng dòng 42. Trong tám nhóm chỉ G5 vượt ngưỡng. |

## Chạy riêng khi chưa có repo nhóm

| File | Vai trò | Phạm vi |
|---|---|---|
| kiem-tra/contract.fixture.ts | Bản kiểu lõi từ file 00 và các khai báo thử cho phần mở rộng | Giúp typecheck độc lập. Khi tích hợp lấy types.ts của nhóm. |
| kiem-tra/generators.fixture.ts | Công thức bậc hai dưới tắt dần, sin, hàm mũ và nhiễu Gaussian | Tạo dữ liệu thử có thể tái lập ở môi trường độc lập. |
| kiem-tra/metrics.fixture.ts | Các hàm thay thế có cùng điểm gọi, tính một số đại lượng kiểm chứng được | Một số trường có giá trị giữ chỗ. Ứng dụng cần bộ tính AI-2 thật. |
| kiem-tra/resolve.mjs | Hướng dẫn Node 24 tìm đường dẫn bắt đầu bằng @/ khi chạy script | Bình thường tìm bộ sinh thật. Trong gói riêng mới dùng bộ sinh thử. |
| package.json, package-lock.json | Lệnh và phiên bản phụ thuộc đã kiểm tra của gói thực hành | npm ci dùng danh sách khóa để tái lập cài đặt. |
| tsconfig.json, vitest.config.ts, eslint.config.mjs | Cấu hình strict, chạy test và lint | Dùng tại thư mục giải nén. Repo CLN tiếp tục dùng cấu hình của nhóm. |
