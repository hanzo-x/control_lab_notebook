# So sánh kết quả bám quỹ đạo của 8 nhóm

Mỗi nhóm đo hai lần một quỹ đạo sin chu kỳ 4 s. Mỗi lần chạy gồm 161 mẫu từ 0 đến 8 s, cách nhau 0,05 s. Sai số mô phỏng là `0.35 × exp(−λt) + nhiễu` theo radian. Hệ số λ càng nhỏ thì sai số ban đầu giảm càng chậm. Mỗi cặp nhóm/lần chạy có một seed cố định.

## Kết quả của các CSV bàn giao

| Nhóm | λ (1/s) | RMSE lần 1 (rad) | RMSE lần 2 (rad) | Trung bình (rad) | Điểm z hiệu chỉnh |
|---|---:|---:|---:|---:|---:|
| G1 | 0,90 | 0,09218 | 0,09225 | 0,09222 | 0,93 |
| G2 | 0,94 | 0,09036 | 0,09037 | 0,09037 | 0,56 |
| G3 | 0,98 | 0,08848 | 0,08829 | 0,08839 | 0,17 |
| G4 | 1,02 | 0,08660 | 0,08667 | 0,08664 | −0,17 |
| **G5** | **0,18** | **0,20034** | **0,20023** | **0,20029** | **22,18** |
| G6 | 1,06 | 0,08501 | 0,08507 | 0,08504 | −0,49 |
| G7 | 1,10 | 0,08340 | 0,08362 | 0,08351 | −0,79 |
| G8 | 1,14 | 0,08200 | 0,08199 | 0,08200 | −1,08 |

RMSE ở đây là RMSE theo trọng số thời gian, đúng như hệ thống tính: căn bậc hai của (tích phân bình phương sai số `ref − y` theo thời gian, quy tắc hình thang) chia cho thời gian đo. Cách này công bằng cả khi các mẫu không cách đều nhau. Lấy trung bình hai RMSE để mỗi nhóm đóng góp một giá trị. Với tám giá trị này, tính trung vị m, rồi tính MAD là trung vị của |x − m|. Điểm so sánh bằng `0.6745 × (x − m) / MAD`.

Chỉ G5 vượt ngưỡng |điểm| > 3,5. Khi demo, sinh viên có thể mở G5 và G1 cạnh nhau để giải thích vì sao tín hiệu G5 bám chậm hơn. Giảng viên quyết định có cần đo lại sau khi xem điều kiện thí nghiệm.

Hai tệp G7 xuất theo Excel tiếng Việt. Mỗi tệp có một dòng chèn thêm ở dòng vật lý 42 chứa chữ “mất mẫu”. Bộ đọc nhận dạng dấu phân cột, đổi dấu thập phân và báo đúng dòng. Sau khi bỏ dòng hỏng, G7 vẫn có đủ 161 mẫu để tính chỉ số.

Chạy `npx vitest run scripts/make-demo-class.test.ts` để đối chiếu 16 tệp. Các số trong bảng được làm tròn sau khi tính trên toàn bộ mẫu. Nếu AI-2 dùng bộ sinh nhiễu khác, khi tạo lại CSV, chữ số cuối có thể thay đổi.
