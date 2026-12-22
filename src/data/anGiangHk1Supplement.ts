import type { Question } from '../types/math';

/** 12 đề Word và 70 câu khách quan trong PDF do giáo viên cung cấp; đã hiệu chỉnh lỗi nguồn. */
export const AN_GIANG_HK1_SUPPLEMENT: Question[] = [
  {
    "id": "ag2627-de01-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Nghiệm của phương trình $(x - 5)(x + 2) = 0$ là:",
    "options": [
      "A. $x = 5$ hoặc $x = -2$",
      "B. $x = -5$ hoặc $x = 2$",
      "C. $x = 5$ hoặc $x = 2$",
      "D. $x = -5$ hoặc $x = -2$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$x-5=0$ hoặc $x+2=0$, nên $x=5$ hoặc $x=-2$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Cặp số nào sau đây là nghiệm của phương trình 3x − y = 4?",
    "options": [
      "A. $(1; 1)$",
      "B. $(0; 4)$",
      "C. $(2; 2)$",
      "D. $(-1; 1)$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Thay $(2;2)$ được $3\\cdot2-2=4$; các cặp còn lại không thỏa.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} x + 2y = 7 \\\\ x - y = 1 \\end{matrix} \\right.$ có nghiệm duy nhất là:",
    "options": [
      "A. $(2; 3)$",
      "B. $(3; 2)$",
      "C. $(1; 3)$",
      "D. $(5; 1)$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Giải hệ được $x=3,y=2$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de01-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Cho a > b. Khẳng định nào sau đây sai?",
    "options": [
      "A. $a + 2 > b + 2$",
      "B. $a - 5 > b - 5$",
      "C. $3a > 3b$",
      "D. $-2a > -2b$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Nhân với $-2<0$ phải đổi chiều: $-2a<-2b$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình 3x − 9 < 0 là:",
    "options": [
      "A. $x < 3$",
      "B. $x > 3$",
      "C. $x \\le  3$",
      "D. $x \\ge  3$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$3x<9\\Leftrightarrow x<3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de01-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt{49} + \\sqrt[3]{- 8}$ bằng:",
    "options": [
      "A. $9$",
      "B. $3$",
      "C. $5$",
      "D. $-5$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$7+(-2)=5$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Điều kiện xác định của căn thức $\\sqrt{x + 4}$ là:",
    "options": [
      "A. $x > 4$",
      "B. $x \\ge  4$",
      "C. $x > -4$",
      "D. $x \\ge  -4$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$x+4\\ge0\\Leftrightarrow x\\ge-4$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Cho tam giác MNP vuông tại M. Tỉ số lượng giác cos N bằng:",
    "options": [
      "A. $\\frac{MP}{NP}$",
      "B. $\\frac{MN}{NP}$",
      "C. $\\frac{MP}{MN}$",
      "D. $\\frac{MN}{MP}$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$\\cos N=MN/NP$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có BC = 10 cm và ∠C = 30°. Độ dài cạnh AB bằng:",
    "options": [
      "A. $5$ cm",
      "B. $10$ cm",
      "C. $5\\sqrt{3}$ cm",
      "D. $20$ cm"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$AB=BC\\sin C=10\\sin30^\\circ=5$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de01-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 6 cm) và (O'; 2 cm). Nếu OO' = 10 cm thì hai đường tròn:",
    "options": [
      "A. Cắt nhau.",
      "B. Tiếp xúc ngoài.",
      "C. Đựng nhau.",
      "D. Ở ngoài nhau."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$10>6+2=8$ nên hai đường tròn ở ngoài nhau.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Hai đường tròn (O; 7 cm) và (O'; R) với R < 7 cm tiếp xúc trong khi OO' = 3 cm. Giá trị của R là:",
    "options": [
      "A. $10$ cm",
      "B. $4$ cm",
      "C. $3$ cm",
      "D. $5$ cm"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Tiếp xúc trong: $3=7-R\\Rightarrow R=4$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de01-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Cho hai điểm A, B thuộc đường tròn (O) sao cho số đo cung nhỏ AB bằng 110°. Số đo góc ở tâm ∠AOB bằng:",
    "options": [
      "A. $55^\\circ$",
      "B. $250^\\circ$",
      "C. $110^\\circ$",
      "D. $70^\\circ$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Góc ở tâm bằng số đo cung nhỏ bị chắn, tức $110^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de01-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho hai số thực m, n thỏa mãn m ≤ n và bất phương trình 4x − 8 > 0. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "m − 5 ≤ n − 5.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng cùng số bảo toàn thứ tự; nhân với số âm đổi chiều. $4x-8>0\\Leftrightarrow x>2$. Số hộp tối đa là $\\left\\lfloor(50-14)/6\\right\\rfloor=6$, không phải 7."
      },
      {
        "id": "b",
        "statement": "−3m ≤ −3n.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Cộng cùng số bảo toàn thứ tự; nhân với số âm đổi chiều. $4x-8>0\\Leftrightarrow x>2$. Số hộp tối đa là $\\left\\lfloor(50-14)/6\\right\\rfloor=6$, không phải 7."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 4x − 8 > 0 là x > 2.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. Cộng cùng số bảo toàn thứ tự; nhân với số âm đổi chiều. $4x-8>0\\Leftrightarrow x>2$. Số hộp tối đa là $\\left\\lfloor(50-14)/6\\right\\rfloor=6$, không phải 7."
      },
      {
        "id": "d",
        "statement": "Một thùng hàng nặng tối đa 50 kg. Hiện thùng đã có 14 kg hàng; mỗi hộp xếp thêm nặng 6 kg. Số hộp xếp thêm nhiều nhất là 7 hộp.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Cộng cùng số bảo toàn thứ tự; nhân với số âm đổi chiều. $4x-8>0\\Leftrightarrow x>2$. Số hộp tối đa là $\\left\\lfloor(50-14)/6\\right\\rfloor=6$, không phải 7."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. Cộng cùng số bảo toàn thứ tự; nhân với số âm đổi chiều. $4x-8>0\\Leftrightarrow x>2$. Số hộp tối đa là $\\left\\lfloor(50-14)/6\\right\\rfloor=6$, không phải 7.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de01-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 3 cm) và đường thẳng d có khoảng cách từ tâm O đến d bằng h. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu h = 4 cm thì đường thẳng d cắt đường tròn (O).",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. So sánh khoảng cách $h$ với bán kính 3: $h=4$ không giao, $h=3$ tiếp xúc. $MA=\\sqrt{5^2-3^2}=4$ cm. Chu vi $OAMB=3+4+4+3=14$ cm."
      },
      {
        "id": "b",
        "statement": "Nếu h = 3 cm thì đường thẳng d là tiếp tuyến của đường tròn (O).",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. So sánh khoảng cách $h$ với bán kính 3: $h=4$ không giao, $h=3$ tiếp xúc. $MA=\\sqrt{5^2-3^2}=4$ cm. Chu vi $OAMB=3+4+4+3=14$ cm."
      },
      {
        "id": "c",
        "statement": "Từ điểm M với OM = 5 cm kẻ tiếp tuyến MA tới (O), khi đó độ dài đoạn MA = 4 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. So sánh khoảng cách $h$ với bán kính 3: $h=4$ không giao, $h=3$ tiếp xúc. $MA=\\sqrt{5^2-3^2}=4$ cm. Chu vi $OAMB=3+4+4+3=14$ cm."
      },
      {
        "id": "d",
        "statement": "Kẻ thêm tiếp tuyến MB tới (O), khi đó chu vi tứ giác OAMB bằng 16 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. So sánh khoảng cách $h$ với bán kính 3: $h=4$ không giao, $h=3$ tiếp xúc. $MA=\\sqrt{5^2-3^2}=4$ cm. Chu vi $OAMB=3+4+4+3=14$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Sai; b) Đúng; c) Đúng; d) Sai. So sánh khoảng cách $h$ với bán kính 3: $h=4$ không giao, $h=3$ tiếp xúc. $MA=\\sqrt{5^2-3^2}=4$ cm. Chu vi $OAMB=3+4+4+3=14$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de01-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{36} - \\sqrt{9} + \\sqrt[3]{27}$.",
    "shortAnswerKey": "6",
    "explanation": "A = 6 − 3 + 3 = 6.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de01-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(4 - \\sqrt{7})}^{2}} + \\sqrt{7}$.",
    "shortAnswerKey": "4",
    "explanation": "Vì 4 > √7 nên B = 4 − √7 + √7 = 4.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de01-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag1-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/1aeac0b515a490a36d.png",
        "alt": "Hình minh họa Câu 17, đề 1"
      }
    ],
    "type": "short_answer",
    "prompt": "Một cột cờ AB đứng vuông góc với mặt đất có bóng AC trên mặt đất dài 10 m khi tia nắng mặt trời tạo với mặt đất góc 50° (hình vẽ). Tính chiều cao của cột cờ theo mét (làm tròn đến hàng phần mười).",
    "shortAnswerKey": "11,9",
    "explanation": "AB = 10 · tan 50° ≈ 10 · 1,1918 ≈ 11,9 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de01-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag1-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/5d2592e4350bc00b4e.png",
        "alt": "Hình minh họa Câu 18, đề 1"
      }
    ],
    "type": "short_answer",
    "prompt": "Một bồn hoa hình vành khuyên giới hạn bởi hai đường tròn đồng tâm có bán kính R = 5 m và r = 3 m (hình vẽ). Tính diện tích bồn hoa theo m² (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "50,2",
    "explanation": "S = π(5² − 3²) = 16π ≈ 16 · 3,14 = 50,24 ≈ 50,2 (m²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de01-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(2x - 6)(x + 4) = 0$.",
    "essaySolution": "• 2x − 6 = 0 ⇔ x = 3 (0,2đ).\n• x + 4 = 0 ⇔ x = −4 (0,2đ).\n• Kết luận: Phương trình có nghiệm x = 3 hoặc x = −4 (0,1đ).",
    "explanation": "• 2x − 6 = 0 ⇔ x = 3 (0,2đ).\n• x + 4 = 0 ⇔ x = −4 (0,2đ).\n• Kết luận: Phương trình có nghiệm x = 3 hoặc x = −4 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de01-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{x - 4}{\\sqrt{x} + 2} - \\sqrt{x}$ (với x ≥ 0), rồi tính giá trị của P khi x = 25.",
    "essaySolution": "$x-4=(\\sqrt x-2)(\\sqrt x+2)$, $\\sqrt x+2>0$. Do đó $P=\\sqrt x-2-\\sqrt x=-2$. Tại $x=25$, $P=-2$.",
    "explanation": "$x-4=(\\sqrt x-2)(\\sqrt x+2)$, $\\sqrt x+2>0$. Do đó $P=\\sqrt x-2-\\sqrt x=-2$. Tại $x=25$, $P=-2$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de01-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Bạn Minh mua 5 quyển vở và 3 chiếc bút hết 62 000 đồng. Bạn Lan mua 3 quyển vở và 2 chiếc bút cùng loại hết 38 000 đồng. Tính giá tiền mỗi quyển vở và mỗi chiếc bút.",
    "essaySolution": "• Gọi x, y (đồng) là giá 1 quyển vở và 1 chiếc bút (x, y > 0) (0,2đ).\n• Lập hệ: 5x + 3y = 62 000 và 3x + 2y = 38 000 (0,3đ).\n• Giải hệ: x = 10 000; y = 4 000 (TMĐK) (0,35đ).\n• Kết luận: Mỗi quyển vở giá 10 000 đồng, mỗi chiếc bút giá 4 000 đồng (0,15đ).",
    "explanation": "• Gọi x, y (đồng) là giá 1 quyển vở và 1 chiếc bút (x, y > 0) (0,2đ).\n• Lập hệ: 5x + 3y = 62 000 và 3x + 2y = 38 000 (0,3đ).\n• Giải hệ: x = 10 000; y = 4 000 (TMĐK) (0,35đ).\n• Kết luận: Mỗi quyển vở giá 10 000 đồng, mỗi chiếc bút giá 4 000 đồng (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de01-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 1 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag1-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/fd950678536268ed2d.png",
        "alt": "Hình minh họa Bài 4, đề 1"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 4 cm) và điểm M nằm ngoài đường tròn sao cho OM = 8 cm. Kẻ hai tiếp tuyến MA, MB với (O) (A, B là các tiếp điểm).\na) (0,5 điểm) Chứng minh OM là đường trung trực của đoạn thẳng AB và tính số đo góc ∠AOB.\nb) (0,5 điểm) Tính diện tích phần hình phẳng (phần tô đậm trên hình vẽ) giới hạn bởi hai tiếp tuyến MA, MB và cung nhỏ AB (kết quả viết theo π và căn thức).",
    "essaySolution": "a) OA = OB = R và MA = MB ⇒ OM là trung trực của AB (0,25đ). Tam giác vuông OAM có cos(∠AOM) = OA/OM = 4/8 = 1/2 ⇒ ∠AOM = 60° ⇒ ∠AOB = 120° (0,25đ).\nb) MA = √(8² − 4²) = 4√3 cm ⇒ S_OAMB = 2 · (1/2 · 4 · 4√3) = 16√3 (cm²) (0,2đ). S_quạt OAB = (π · 4² · 120)/360 = 16π/3 (cm²) (0,15đ). Diện tích phần tô đậm: S = 16√3 − 16π/3 (cm²) (0,15đ).",
    "explanation": "a) OA = OB = R và MA = MB ⇒ OM là trung trực của AB (0,25đ). Tam giác vuông OAM có cos(∠AOM) = OA/OM = 4/8 = 1/2 ⇒ ∠AOM = 60° ⇒ ∠AOB = 120° (0,25đ).\nb) MA = √(8² − 4²) = 4√3 cm ⇒ S_OAMB = 2 · (1/2 · 4 · 4√3) = 16√3 (cm²) (0,2đ). S_quạt OAB = (π · 4² · 120)/360 = 16π/3 (cm²) (0,15đ). Diện tích phần tô đậm: S = 16√3 − 16π/3 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de02-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Điều kiện xác định của phương trình $\\frac{x + 1}{x - 3} = 2$ là:",
    "options": [
      "A. $x \\ne  -1$",
      "B. $x \\ne  3$",
      "C. $x \\ne  -3$",
      "D. $x \\ne  0$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Mẫu $x-3\\ne0\\Rightarrow x\\ne3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Hệ phương trình nào sau đây là hệ hai phương trình bậc nhất hai ẩn?",
    "options": [
      "A. $\\left\\{ \\begin{matrix} x^{2} + y = 1 \\\\ x - y = 2 \\end{matrix} \\right.$",
      "B. $\\left\\{ \\begin{matrix} 0x + 0y = 3 \\\\ x + y = 1 \\end{matrix} \\right.$",
      "C. $\\left\\{ \\begin{matrix} xy = 4 \\\\ x + y = 5 \\end{matrix} \\right.$",
      "D. $\\left\\{ \\begin{matrix} 2x - y = 3 \\\\ x + 0y = 4 \\end{matrix} \\right.$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Hệ D gồm hai phương trình bậc nhất hai ẩn; A có $x^2$, B có phương trình $0x+0y=3$, C có $xy$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} 2x + y = 4 \\\\ 4x + 2y = 5 \\end{matrix} \\right.$ có bao nhiêu nghiệm?",
    "options": [
      "A. Vô nghiệm.",
      "B. Có nghiệm duy nhất.",
      "C. Có vô số nghiệm.",
      "D. Có hai nghiệm."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Hai vế trái tỉ lệ 2 nhưng $5\\ne2\\cdot4$, nên hệ vô nghiệm.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de02-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Giá trị x = 3 là một nghiệm của bất phương trình nào sau đây?",
    "options": [
      "A. $x + 2 < 4$",
      "B. $2x - 7 > 0$",
      "C. $3x - 5 \\ge  4$",
      "D. $-x > 0$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Thay $x=3$ được $3x-5=4\\ge4$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình −4x + 12 ≥ 0 là:",
    "options": [
      "A. $x \\ge  3$",
      "B. $x \\le  3$",
      "C. $x \\ge  -3$",
      "D. $x \\le  -3$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$-4x\\ge-12\\Leftrightarrow x\\le3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de02-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Căn bậc ba của −64 bằng:",
    "options": [
      "A. $4$",
      "B. $8$",
      "C. $-8$",
      "D. $-4$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$(-4)^3=-64$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Điều kiện xác định của căn thức $\\sqrt{5 - x}$ là:",
    "options": [
      "A. $x \\le  5$",
      "B. $x \\ge  5$",
      "C. $x < 5$",
      "D. $x > 5$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$5-x\\ge0\\Leftrightarrow x\\le5$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Trong tam giác vuông, tỉ số giữa cạnh đối và cạnh kề của góc nhọn α là:",
    "options": [
      "A. sin α.",
      "B. cos α.",
      "C. tan α.",
      "D. cot α."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Tỉ số cạnh đối trên cạnh kề là $\\tan\\alpha$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác DEF vuông tại D có DE = 8 cm, ∠E = 45°. Độ dài cạnh DF bằng:",
    "options": [
      "A. $4$ cm",
      "B. $4\\sqrt{2}$ cm",
      "C. $8\\sqrt{2}$ cm",
      "D. $8$ cm"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$DF=DE\\tan45^\\circ=8$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de02-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Hai đường tròn (O; 5 cm) và (O'; 4 cm) có OO' = 6 cm. Vị trí tương đối của chúng là:",
    "options": [
      "A. Cắt nhau.",
      "B. Tiếp xúc ngoài.",
      "C. Tiếp xúc trong.",
      "D. Ngoài nhau."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$|5-4|<6<5+4$, nên hai đường tròn cắt nhau.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Hai đường tròn (O; 5 cm) và (O'; 3 cm) tiếp xúc ngoài nhau. Khoảng cách hai tâm OO' bằng:",
    "options": [
      "A. $2$ cm",
      "B. $4$ cm",
      "C. $8$ cm",
      "D. $15$ cm"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Tiếp xúc ngoài: $OO\\prime=5+3=8$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de02-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O), hai điểm C, D tạo thành cung nhỏ CD có số đo 70°. Số đo cung lớn CD bằng:",
    "options": [
      "A. $110^\\circ$",
      "B. $290^\\circ$",
      "C. $140^\\circ$",
      "D. $70^\\circ$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Cung lớn $CD=360^\\circ-70^\\circ=290^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de02-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho x < y và xét bất phương trình 5 − x > 2. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "2x > 2y.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Nhân với 2 giữ chiều và cộng 10 giữ chiều. $5-x>2\\Leftrightarrow x<3$. Sau khi mua nước còn 85000 đồng, mua tối đa $\\lfloor85000/12000\\rfloor=7$ gói."
      },
      {
        "id": "b",
        "statement": "x + 10 < y + 10.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Nhân với 2 giữ chiều và cộng 10 giữ chiều. $5-x>2\\Leftrightarrow x<3$. Sau khi mua nước còn 85000 đồng, mua tối đa $\\lfloor85000/12000\\rfloor=7$ gói."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 5 − x > 2 là x > 3.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. Nhân với 2 giữ chiều và cộng 10 giữ chiều. $5-x>2\\Leftrightarrow x<3$. Sau khi mua nước còn 85000 đồng, mua tối đa $\\lfloor85000/12000\\rfloor=7$ gói."
      },
      {
        "id": "d",
        "statement": "Một người có 100 000 đồng, cần mua 1 chai nước giá 15 000 đồng và x gói bánh giá 12 000 đồng/gói. Số gói bánh mua được nhiều nhất là 7 gói.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. Nhân với 2 giữ chiều và cộng 10 giữ chiều. $5-x>2\\Leftrightarrow x<3$. Sau khi mua nước còn 85000 đồng, mua tối đa $\\lfloor85000/12000\\rfloor=7$ gói."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Sai; b) Đúng; c) Sai; d) Đúng. Nhân với 2 giữ chiều và cộng 10 giữ chiều. $5-x>2\\Leftrightarrow x<3$. Sau khi mua nước còn 85000 đồng, mua tối đa $\\lfloor85000/12000\\rfloor=7$ gói.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de02-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 6 cm) và tiếp tuyến AB tại tiếp điểm B sao cho OA = 10 cm. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Tam giác OBA vuông tại B.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OB\\perp AB$ nên tiếp tuyến có đúng một điểm chung. $AB=\\sqrt{10^2-6^2}=8$ cm. Diện tích $OBAC=2\\cdot\\frac12\\cdot6\\cdot8=48$ cm²."
      },
      {
        "id": "b",
        "statement": "Đường thẳng AB cắt đường tròn (O) tại hai điểm phân biệt.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $OB\\perp AB$ nên tiếp tuyến có đúng một điểm chung. $AB=\\sqrt{10^2-6^2}=8$ cm. Diện tích $OBAC=2\\cdot\\frac12\\cdot6\\cdot8=48$ cm²."
      },
      {
        "id": "c",
        "statement": "Độ dài đoạn tiếp tuyến AB bằng 6 cm.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $OB\\perp AB$ nên tiếp tuyến có đúng một điểm chung. $AB=\\sqrt{10^2-6^2}=8$ cm. Diện tích $OBAC=2\\cdot\\frac12\\cdot6\\cdot8=48$ cm²."
      },
      {
        "id": "d",
        "statement": "Nếu kẻ thêm tiếp tuyến AC với (O) thì diện tích tứ giác OBAC bằng 48 cm².",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. $OB\\perp AB$ nên tiếp tuyến có đúng một điểm chung. $AB=\\sqrt{10^2-6^2}=8$ cm. Diện tích $OBAC=2\\cdot\\frac12\\cdot6\\cdot8=48$ cm²."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Sai; d) Đúng. $OB\\perp AB$ nên tiếp tuyến có đúng một điểm chung. $AB=\\sqrt{10^2-6^2}=8$ cm. Diện tích $OBAC=2\\cdot\\frac12\\cdot6\\cdot8=48$ cm².",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de02-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{81} - \\sqrt[3]{125}$.",
    "shortAnswerKey": "4",
    "explanation": "A = 9 − 5 = 4.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de02-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(\\sqrt{10} - 3)}^{2}} - \\sqrt{10}$.",
    "shortAnswerKey": "-3",
    "explanation": "Vì √10 > 3 nên B = √10 − 3 − √10 = −3.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de02-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag2-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/13c268cd067641d0b1.png",
        "alt": "Hình minh họa Câu 17, đề 2"
      }
    ],
    "type": "short_answer",
    "prompt": "Một con thuyền cách chân ngọn hải đăng 150 m. Từ thuyền nhìn lên đỉnh ngọn hải đăng theo góc nâng 25° (hình vẽ). Tính chiều cao ngọn hải đăng theo mét (làm tròn đến hàng đơn vị).",
    "shortAnswerKey": "70",
    "explanation": "h = 150 · tan 25° ≈ 150 · 0,4663 ≈ 69,95 ≈ 70 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de02-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag2-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/19f456fb1dea30884b.png",
        "alt": "Hình minh họa Câu 18, đề 2"
      }
    ],
    "type": "short_answer",
    "prompt": "Kim phút của một đồng hồ dài 12 cm. Khi kim phút quay một góc 150° (hình vẽ), đầu kim phút vạch nên một cung tròn dài bao nhiêu cm? (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "31,4",
    "explanation": "l = (π · 12 · 150)/180 = 10π ≈ 31,4 (cm).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de02-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $\\frac{x + 2}{x - 1} = 2$.",
    "essaySolution": "• ĐKXĐ: x ≠ 1 (0,15đ).\n• Quy đồng khử mẫu: x + 2 = 2(x − 1) ⇔ x = 4 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 4 (0,1đ).",
    "explanation": "• ĐKXĐ: x ≠ 1 (0,15đ).\n• Quy đồng khử mẫu: x + 2 = 2(x − 1) ⇔ x = 4 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 4 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de02-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{x - 9}{\\sqrt{x} - 3} - 3$ (với x ≥ 0, x ≠ 9), rồi tính giá trị của P khi x = 16.",
    "essaySolution": "$P=\\frac{(\\sqrt x-3)(\\sqrt x+3)}{\\sqrt x-3}-3=\\sqrt x$. Tại $x=16$ thỏa điều kiện, $P=4$.",
    "explanation": "$P=\\frac{(\\sqrt x-3)(\\sqrt x+3)}{\\sqrt x-3}-3=\\sqrt x$. Tại $x=16$ thỏa điều kiện, $P=4$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de02-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một mảnh vườn hình chữ nhật có chu vi là 60 m. Nếu tăng chiều dài thêm 5 m và giảm chiều rộng đi 3 m thì diện tích mảnh vườn giảm đi 25 m². Tính chiều dài và chiều rộng ban đầu của mảnh vườn.",
    "essaySolution": "• Gọi chiều dài x, chiều rộng y (m; x > y > 3) (0,2đ).\n• Lập hệ: x + y = 30 và (x + 5)(y − 3) = xy − 25 ⇔ −3x + 5y = −10 (0,3đ).\n• Giải hệ: x = 20; y = 10 (TMĐK) (0,35đ).\n• Kết luận: Chiều dài 20 m, chiều rộng 10 m (0,15đ).",
    "explanation": "• Gọi chiều dài x, chiều rộng y (m; x > y > 3) (0,2đ).\n• Lập hệ: x + y = 30 và (x + 5)(y − 3) = xy − 25 ⇔ −3x + 5y = −10 (0,3đ).\n• Giải hệ: x = 20; y = 10 (TMĐK) (0,35đ).\n• Kết luận: Chiều dài 20 m, chiều rộng 10 m (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de02-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 2 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag2-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/e34a2ef954bd3373c5.png",
        "alt": "Hình minh họa Bài 4, đề 2"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 6 cm) và điểm A nằm ngoài (O) sao cho OA = 6√2 cm. Từ A kẻ hai tiếp tuyến AB, AC đến (O) (B, C là các tiếp điểm).\na) (0,5 điểm) Chứng minh tứ giác OBAC là hình vuông.\nb) (0,5 điểm) Tính diện tích hình viên phân (phần tô đậm trên hình vẽ) giới hạn bởi dây BC và cung nhỏ BC (kết quả viết theo π).",
    "essaySolution": "a) Xét ΔOBA vuông tại B: cos(∠AOB) = OB/OA = 6/(6√2) = √2/2 ⇒ ∠AOB = 45°. Tương tự ∠AOC = 45° ⇒ ∠BOC = 90°. Tứ giác OBAC có ∠OBA = ∠OCA = ∠BOC = 90° và OB = OC = R nên là hình vuông (0,5đ).\nb) S_quạt OBC = (π · 6² · 90)/360 = 9π (cm²) (0,2đ). S_ΔOBC = 1/2 · OB · OC = 18 (cm²) (0,15đ). Diện tích hình viên phân: S = 9π − 18 (cm²) (0,15đ).",
    "explanation": "a) Xét ΔOBA vuông tại B: cos(∠AOB) = OB/OA = 6/(6√2) = √2/2 ⇒ ∠AOB = 45°. Tương tự ∠AOC = 45° ⇒ ∠BOC = 90°. Tứ giác OBAC có ∠OBA = ∠OCA = ∠BOC = 90° và OB = OC = R nên là hình vuông (0,5đ).\nb) S_quạt OBC = (π · 6² · 90)/360 = 9π (cm²) (0,2đ). S_ΔOBC = 1/2 · OB · OC = 18 (cm²) (0,15đ). Diện tích hình viên phân: S = 9π − 18 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de03-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Tập nghiệm của phương trình x(x − 4) = 0 là:",
    "options": [
      "A. ${4}$",
      "B. ${0; -4}$",
      "C. ${0; 4}$",
      "D. ${-4}$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$x=0$ hoặc $x=4$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Nghiệm tổng quát của phương trình 2x − y = 5 là:",
    "options": [
      "A. $(x; 2x - 5)$ với $x \\in  \\mathbb R$",
      "B. $(x; 2x + 5)$ với $x \\in  \\mathbb R$",
      "C. $(x; 5 - 2x)$ với $x \\in  \\mathbb R$",
      "D. $(2y - 5; y)$ với $y \\in  \\mathbb R$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$y=2x-5$, $x\\in\\mathbb R$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Cặp số (2; −1) là nghiệm của hệ phương trình nào sau đây?",
    "options": [
      "A. $\\left\\{ \\begin{matrix} x + y = 3 \\\\ x - y = 1 \\end{matrix} \\right.$",
      "B. $\\left\\{ \\begin{matrix} 2x + y = 5 \\\\ x + y = 1 \\end{matrix} \\right.$",
      "C. $\\left\\{ \\begin{matrix} x - 2y = 0 \\\\ x + y = 1 \\end{matrix} \\right.$",
      "D. $\\left\\{ \\begin{matrix} x + y = 1 \\\\ 2x - y = 5 \\end{matrix} \\right.$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Thay $(2;-1)$: $x+y=1$, $2x-y=5$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de03-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Bất đẳng thức nào sau đây đúng với mọi số thực a?",
    "options": [
      "A. $a - 1 > a$",
      "B. $a + 3 > a + 1$",
      "C. $-a > a$",
      "D. $2a > 3a$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$a+3-(a+1)=2>0$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình 5x − 2 ≤ 3x + 6 là:",
    "options": [
      "A. $x \\ge  4$",
      "B. $x \\le  2$",
      "C. $x \\le  4$",
      "D. $x < 4$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$2x\\le8\\Leftrightarrow x\\le4$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de03-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của $\\sqrt{100} - \\sqrt[3]{1}$ bằng:",
    "options": [
      "A. $9$",
      "B. $11$",
      "C. $99$",
      "D. $10$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$10-1=9$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Căn thức $\\sqrt{3x - 12}$ xác định khi:",
    "options": [
      "A. $x > 4$",
      "B. $x \\ge  4$",
      "C. $x \\le  4$",
      "D. $x \\ge  -4$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$3x-12\\ge0\\Leftrightarrow x\\ge4$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Với hai góc nhọn phụ nhau α và β (α + β = 90°), khẳng định nào đúng?",
    "options": [
      "A. sin α = sin β.",
      "B. tan α = tan β.",
      "C. cos α = cot β.",
      "D. sin α = cos β."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Hai góc phụ nhau có $\\sin\\alpha=\\cos\\beta$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có AB = 3 cm, AC = 4 cm. Giá trị sin B bằng:",
    "options": [
      "A. $\\frac{3}{5}$",
      "B. $\\frac{3}{4}$",
      "C. $\\frac{4}{5}$",
      "D. $\\frac{4}{3}$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$BC=5$ cm, $\\sin B=AC/BC=4/5$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de03-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Hai đường tròn cắt nhau có bao nhiêu điểm chung?",
    "options": [
      "A. $1$",
      "B. $2$",
      "C. $0$",
      "D. Vô số."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Hai đường tròn cắt nhau có đúng hai điểm chung.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 8 cm) và (O'; 3 cm). Để hai đường tròn đựng nhau thì khoảng cách OO' phải thỏa mãn:",
    "options": [
      "A. OO' > 11 cm.",
      "B. OO' = 5 cm.",
      "C. 5 cm < OO' < 11 cm.",
      "D. OO' < 5 cm."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Đựng nhau khi $OO\\prime<8-3=5$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de03-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Góc ở tâm chắn nửa đường tròn có số đo bằng:",
    "options": [
      "A. $180^\\circ$",
      "B. $90^\\circ$",
      "C. $360^\\circ$",
      "D. $60^\\circ$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Góc ở tâm chắn nửa đường tròn là $180^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de03-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho a ≥ b và xét bất phương trình 3x + 6 ≤ 0. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "a + 7 ≥ b + 7.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng hoặc nhân với 4 giữ chiều. $3x+6\\le0\\Leftrightarrow x\\le-2$. Điều kiện $2x-9>0$ cho $x>4,5$, số nguyên dương nhỏ nhất là 5."
      },
      {
        "id": "b",
        "statement": "4a ≥ 4b.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng hoặc nhân với 4 giữ chiều. $3x+6\\le0\\Leftrightarrow x\\le-2$. Điều kiện $2x-9>0$ cho $x>4,5$, số nguyên dương nhỏ nhất là 5."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 3x + 6 ≤ 0 là x ≤ 2.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. Cộng hoặc nhân với 4 giữ chiều. $3x+6\\le0\\Leftrightarrow x\\le-2$. Điều kiện $2x-9>0$ cho $x>4,5$, số nguyên dương nhỏ nhất là 5."
      },
      {
        "id": "d",
        "statement": "Số nguyên dương nhỏ nhất thỏa mãn bất phương trình 2x − 9 > 0 là x = 4.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Cộng hoặc nhân với 4 giữ chiều. $3x+6\\le0\\Leftrightarrow x\\le-2$. Điều kiện $2x-9>0$ cho $x>4,5$, số nguyên dương nhỏ nhất là 5."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Đúng; c) Sai; d) Sai. Cộng hoặc nhân với 4 giữ chiều. $3x+6\\le0\\Leftrightarrow x\\le-2$. Điều kiện $2x-9>0$ cho $x>4,5$, số nguyên dương nhỏ nhất là 5.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de03-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 4 cm) và điểm M cách O một đoạn 8 cm. Kẻ tiếp tuyến MA với (O) (A là tiếp điểm). Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Đường thẳng MA đi qua tâm O.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $OA\\perp MA$ nên tiếp tuyến không đi qua tâm. $\\sin\\widehat{OMA}=4/8=1/2$ nên góc là $30^\\circ$. $MA=\\sqrt{64-16}=4\\sqrt3$ cm."
      },
      {
        "id": "b",
        "statement": "OA ⊥ MA tại A.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OA\\perp MA$ nên tiếp tuyến không đi qua tâm. $\\sin\\widehat{OMA}=4/8=1/2$ nên góc là $30^\\circ$. $MA=\\sqrt{64-16}=4\\sqrt3$ cm."
      },
      {
        "id": "c",
        "statement": "Số đo góc ∠OMA bằng 60°.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $OA\\perp MA$ nên tiếp tuyến không đi qua tâm. $\\sin\\widehat{OMA}=4/8=1/2$ nên góc là $30^\\circ$. $MA=\\sqrt{64-16}=4\\sqrt3$ cm."
      },
      {
        "id": "d",
        "statement": "Độ dài đoạn tiếp tuyến MA bằng 4√3 cm.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. $OA\\perp MA$ nên tiếp tuyến không đi qua tâm. $\\sin\\widehat{OMA}=4/8=1/2$ nên góc là $30^\\circ$. $MA=\\sqrt{64-16}=4\\sqrt3$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Sai; b) Đúng; c) Sai; d) Đúng. $OA\\perp MA$ nên tiếp tuyến không đi qua tâm. $\\sin\\widehat{OMA}=4/8=1/2$ nên góc là $30^\\circ$. $MA=\\sqrt{64-16}=4\\sqrt3$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de03-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{25} + \\sqrt[3]{64}$.",
    "shortAnswerKey": "9",
    "explanation": "A = 5 + 4 = 9.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de03-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{18} - \\sqrt{8} - \\sqrt{2}$.",
    "shortAnswerKey": "0",
    "explanation": "B = 3√2 − 2√2 − √2 = 0.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de03-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag3-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/ff0c2c759728fb8731.png",
        "alt": "Hình minh họa Câu 17, đề 3"
      }
    ],
    "type": "short_answer",
    "prompt": "Một bạn nhỏ thả diều với dây diều dài 40 m căng thẳng tạo với phương ngang một góc 30°. Biết tay cầm diều cách mặt đất 1,2 m (hình vẽ). Hỏi cánh diều đang ở độ cao bao nhiêu mét so với mặt đất?",
    "shortAnswerKey": "21,2",
    "explanation": "H = 1,2 + 40 · sin 30° = 1,2 + 20 = 21,2 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de03-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag3-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/638a520a29b3040636.png",
        "alt": "Hình minh họa Câu 18, đề 3"
      }
    ],
    "type": "short_answer",
    "prompt": "Một miếng bánh pizza có dạng hình quạt tròn bán kính R = 15 cm và góc ở tâm 60° (hình vẽ). Tính diện tích bề mặt miếng bánh theo cm² (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "117,8",
    "explanation": "S = (π · 15² · 60)/360 = 37,5π ≈ 117,75 ≈ 117,8 (cm²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de03-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(3x + 9)(x - 7) = 0$.",
    "essaySolution": "• 3x + 9 = 0 ⇔ x = −3 (0,2đ).\n• x − 7 = 0 ⇔ x = 7 (0,2đ).\n• Kết luận: x = −3 hoặc x = 7 (0,1đ).",
    "explanation": "• 3x + 9 = 0 ⇔ x = −3 (0,2đ).\n• x − 7 = 0 ⇔ x = 7 (0,2đ).\n• Kết luận: x = −3 hoặc x = 7 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de03-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{\\sqrt{x} + 1}{\\sqrt{x}} - \\frac{1}{\\sqrt{x}}$ (với x > 0), rồi tính giá trị của P khi x = 4.",
    "essaySolution": "$P=\\frac{\\sqrt x+1-1}{\\sqrt x}=1$ vì $x>0$. Tại $x=4$, $P=1$.",
    "explanation": "$P=\\frac{\\sqrt x+1-1}{\\sqrt x}=1$ vì $x>0$. Tại $x=4$, $P=1$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de03-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một ca nô chạy xuôi dòng trên một khúc sông dài 60 km, rồi chạy ngược dòng 48 km hết tổng thời gian là 6 giờ. Nếu ca nô chạy xuôi dòng 40 km và ngược dòng 80 km thì hết tổng thời gian là 7 giờ. Tính vận tốc riêng của ca nô và vận tốc dòng nước.",
    "essaySolution": "• Gọi x, y (km/h) là vận tốc xuôi dòng và ngược dòng (x > y > 0) (0,15đ).\n• Lập hệ: 60/x + 48/y = 6 và 40/x + 80/y = 7 (0,3đ).\n• Đặt u = 1/x, v = 1/y ⇒ u = 1/20, v = 1/16 ⇒ x = 20, y = 16 (0,35đ).\n• Suy ra v_canô = (20+16)/2 = 18 km/h; v_nước = (20−16)/2 = 2 km/h (0,2đ).",
    "explanation": "• Gọi x, y (km/h) là vận tốc xuôi dòng và ngược dòng (x > y > 0) (0,15đ).\n• Lập hệ: 60/x + 48/y = 6 và 40/x + 80/y = 7 (0,3đ).\n• Đặt u = 1/x, v = 1/y ⇒ u = 1/20, v = 1/16 ⇒ x = 20, y = 16 (0,35đ).\n• Suy ra v_canô = (20+16)/2 = 18 km/h; v_nước = (20−16)/2 = 2 km/h (0,2đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de03-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 3 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag3-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/2c18da7c572021819d.png",
        "alt": "Hình minh họa Bài 4, đề 3"
      }
    ],
    "type": "essay",
    "prompt": "Cho hai đường tròn đồng tâm (O; R) và (O; r) với R > r. Một dây AB của đường tròn lớn (O; R) tiếp xúc với đường tròn nhỏ (O; r) tại H (hình vẽ).\na) (0,5 điểm) Chứng minh H là trung điểm của dây AB.\nb) (0,5 điểm) Biết độ dài dây AB = 12 cm. Tính diện tích hình vành khuyên (phần tô đậm trên hình vẽ) tạo bởi hai đường tròn (O; R) và (O; r) (kết quả viết theo π).",
    "essaySolution": "a) Vì AB tiếp xúc với (O; r) tại H nên OH ⊥ AB. Xét ΔOAB cân tại O (OA = OB = R) có OH là đường cao nên đồng thời là trung tuyến ⇒ H là trung điểm của AB (0,5đ).\nb) Ta có HB = AB/2 = 6 cm. Áp dụng định lí Pythagore cho ΔOHB vuông tại H: R² − r² = OB² − OH² = HB² = 36 (0,25đ). Diện tích hình vành khuyên: S = π(R² − r²) = 36π (cm²) (0,25đ).",
    "explanation": "a) Vì AB tiếp xúc với (O; r) tại H nên OH ⊥ AB. Xét ΔOAB cân tại O (OA = OB = R) có OH là đường cao nên đồng thời là trung tuyến ⇒ H là trung điểm của AB (0,5đ).\nb) Ta có HB = AB/2 = 6 cm. Áp dụng định lí Pythagore cho ΔOHB vuông tại H: R² − r² = OB² − OH² = HB² = 36 (0,25đ). Diện tích hình vành khuyên: S = π(R² − r²) = 36π (cm²) (0,25đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de04-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Nghiệm của phương trình $\\frac{2x}{x + 3} = 1$ là:",
    "options": [
      "A. $x = -3$",
      "B. $x = 1$",
      "C. $x = -1$",
      "D. $x = 3$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$x\\ne-3$; $2x=x+3\\Rightarrow x=3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Đường thẳng biểu diễn tập nghiệm của phương trình 0x + y = 3 là đường thẳng:",
    "options": [
      "A. Song song trục Oy.",
      "B. Song song trục Ox và $qua (0; 3)$",
      "C. Đi qua gốc tọa độ O.",
      "D. Cắt trục Ox tại (3; 0)."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$y=3$ là đường thẳng song song trục $Ox$, đi qua $(0;3)$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Nghiệm của hệ phương trình $\\left\\{ \\begin{matrix} 3x + y = 10 \\\\ 2x - y = 5 \\end{matrix} \\right.$ là:",
    "options": [
      "A. $(2; 4)$",
      "B. $(4; -2)$",
      "C. $(3; 1)$",
      "D. $(1; 7)$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Cộng hai phương trình: $5x=15$, nên $x=3,y=1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de04-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Bất phương trình nào sau đây là bất phương trình bậc nhất một ẩn?",
    "options": [
      "A. $-5x + 1 > 0$",
      "B. $0x - 4 \\le  0$",
      "C. $x^2 + 1 > 0$",
      "D. $x + y < 2$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Chỉ $-5x+1>0$ có hệ số bậc nhất khác 0.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình 2(x − 1) > 4 là:",
    "options": [
      "A. $x > 2$",
      "B. $x < 3$",
      "C. $x \\ge  3$",
      "D. $x > 3$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$2x-2>4\\Rightarrow x>3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de04-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của $\\sqrt{121} - \\sqrt[3]{27}$ bằng:",
    "options": [
      "A. $14$",
      "B. $8$",
      "C. $9$",
      "D. $7$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$11-3=8$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Điều kiện xác định của biểu thức $\\sqrt{4 - 2x}$ là:",
    "options": [
      "A. $x \\ge  2$",
      "B. $x > 2$",
      "C. $x \\le  2$",
      "D. $x < 2$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$4-2x\\ge0\\Rightarrow x\\le2$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Giá trị của sin 30° bằng:",
    "options": [
      "A. $\\frac{1}{2}$",
      "B. $\\frac{\\sqrt{3}}{2}$",
      "C. $\\frac{\\sqrt{2}}{2}$",
      "D. $1$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$\\sin30^\\circ=1/2$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có AC = 6 cm, tan B = 3/4. Độ dài cạnh AB bằng:",
    "options": [
      "A. $4,5$ cm",
      "B. $8$ cm",
      "C. $10$ cm",
      "D. $7,5$ cm"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$\\tan B=AC/AB=3/4$, nên $AB=6\\cdot4/3=8$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de04-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Hai đường tròn tiếp xúc ngoài có bao nhiêu điểm chung?",
    "options": [
      "A. $0$",
      "B. $2$",
      "C. $1$",
      "D. $3$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Hai đường tròn tiếp xúc ngoài có một điểm chung.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho (O; 9 cm) và (O'; 5 cm) có OO' = 4 cm. Vị trí tương đối của hai đường tròn là:",
    "options": [
      "A. Tiếp xúc trong.",
      "B. Tiếp xúc ngoài.",
      "C. Cắt nhau.",
      "D. Đựng nhau."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$OO\\prime=9-5=4$ cm, nên tiếp xúc trong.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de04-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O), hai bán kính OA, OB vuông góc với nhau. Số đo cung nhỏ AB bằng:",
    "options": [
      "A. $45^\\circ$",
      "B. $180^\\circ$",
      "C. $270^\\circ$",
      "D. $90^\\circ$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Hai bán kính vuông góc tạo góc ở tâm $90^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de04-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho a > b và xét bất phương trình −3x + 9 < 0. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "a − 4 < b − 4.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $a>b\\Rightarrow a-4>b-4$ và $-a<-b$. $-3x+9<0\\Leftrightarrow x>3$. Thang máy chở được tối đa $\\lfloor(600-70)/50\\rfloor=10$ kiện."
      },
      {
        "id": "b",
        "statement": "−a > −b.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $a>b\\Rightarrow a-4>b-4$ và $-a<-b$. $-3x+9<0\\Leftrightarrow x>3$. Thang máy chở được tối đa $\\lfloor(600-70)/50\\rfloor=10$ kiện."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình −3x + 9 < 0 là x > 3.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $a>b\\Rightarrow a-4>b-4$ và $-a<-b$. $-3x+9<0\\Leftrightarrow x>3$. Thang máy chở được tối đa $\\lfloor(600-70)/50\\rfloor=10$ kiện."
      },
      {
        "id": "d",
        "statement": "Một thang máy chở tối đa 600 kg. Biết người lái nặng 70 kg và mỗi kiện hàng nặng 50 kg. Số kiện hàng chở được nhiều nhất trong một chuyến là 10 kiện.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. $a>b\\Rightarrow a-4>b-4$ và $-a<-b$. $-3x+9<0\\Leftrightarrow x>3$. Thang máy chở được tối đa $\\lfloor(600-70)/50\\rfloor=10$ kiện."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Sai; b) Sai; c) Đúng; d) Đúng. $a>b\\Rightarrow a-4>b-4$ và $-a<-b$. $-3x+9<0\\Leftrightarrow x>3$. Thang máy chở được tối đa $\\lfloor(600-70)/50\\rfloor=10$ kiện.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de04-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 5 cm) và đường thẳng d đi qua điểm A thuộc (O) sao cho d ⊥ OA. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Đường thẳng d là tiếp tuyến của đường tròn (O).",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $d\\perp OA$ tại $A$ thuộc đường tròn nên $d$ là tiếp tuyến; khoảng cách bằng 5 cm, chỉ có một điểm chung. $OM=\\sqrt{5^2+12^2}=13$ cm."
      },
      {
        "id": "b",
        "statement": "Khoảng cách từ tâm O đến đường thẳng d bằng 5 cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $d\\perp OA$ tại $A$ thuộc đường tròn nên $d$ là tiếp tuyến; khoảng cách bằng 5 cm, chỉ có một điểm chung. $OM=\\sqrt{5^2+12^2}=13$ cm."
      },
      {
        "id": "c",
        "statement": "Đường thẳng d có hai điểm chung với đường tròn (O).",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $d\\perp OA$ tại $A$ thuộc đường tròn nên $d$ là tiếp tuyến; khoảng cách bằng 5 cm, chỉ có một điểm chung. $OM=\\sqrt{5^2+12^2}=13$ cm."
      },
      {
        "id": "d",
        "statement": "Lấy điểm M ∈ d sao cho AM = 12 cm, khi đó khoảng cách OM bằng 17 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $d\\perp OA$ tại $A$ thuộc đường tròn nên $d$ là tiếp tuyến; khoảng cách bằng 5 cm, chỉ có một điểm chung. $OM=\\sqrt{5^2+12^2}=13$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Đúng; c) Sai; d) Sai. $d\\perp OA$ tại $A$ thuộc đường tròn nên $d$ là tiếp tuyến; khoảng cách bằng 5 cm, chỉ có một điểm chung. $OM=\\sqrt{5^2+12^2}=13$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de04-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{4} \\cdot \\sqrt{9} + \\sqrt[3]{1}$.",
    "shortAnswerKey": "7",
    "explanation": "A = 2 · 3 + 1 = 7.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de04-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(5 - \\sqrt{3})}^{2}} + \\sqrt{3}$.",
    "shortAnswerKey": "5",
    "explanation": "Vì 5 > √3 nên B = 5 − √3 + √3 = 5.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de04-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag4-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/1e452afa8214316737.png",
        "alt": "Hình minh họa Câu 17, đề 4"
      }
    ],
    "type": "short_answer",
    "prompt": "Một cầu trượt thẳng dài 6 m đặt từ độ cao 3 m xuống mặt đất phẳng (hình vẽ). Tính góc nghiêng α (độ) của cầu trượt so với mặt đất.",
    "shortAnswerKey": "30",
    "explanation": "sin α = 3/6 = 1/2 ⇒ α = 30°.",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de04-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag4-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/772b0eafeae91bc40c.png",
        "alt": "Hình minh họa Câu 18, đề 4"
      }
    ],
    "type": "short_answer",
    "prompt": "Một vòi phun tưới nước tự động quay một góc 120° với tầm phun xa R = 9 m (hình vẽ). Tính diện tích bãi cỏ được tưới theo m² (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "84,8",
    "explanation": "S = (π · 9² · 120)/360 = 27π ≈ 27 · 3,14 = 84,78 ≈ 84,8 (m²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de04-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(x - 4)(2x + 10) = 0$.",
    "essaySolution": "• x − 4 = 0 ⇔ x = 4 (0,2đ).\n• 2x + 10 = 0 ⇔ x = −5 (0,2đ).\n• Kết luận: x = 4 hoặc x = −5 (0,1đ).",
    "explanation": "• x − 4 = 0 ⇔ x = 4 (0,2đ).\n• 2x + 10 = 0 ⇔ x = −5 (0,2đ).\n• Kết luận: x = 4 hoặc x = −5 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de04-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{x - 1}{\\sqrt{x} + 1} + 1$ (với x ≥ 0), rồi tính giá trị của P khi x = 36.",
    "essaySolution": "$P=\\frac{(\\sqrt x-1)(\\sqrt x+1)}{\\sqrt x+1}+1=\\sqrt x$. Tại $x=36$, $P=6$.",
    "explanation": "$P=\\frac{(\\sqrt x-1)(\\sqrt x+1)}{\\sqrt x+1}+1=\\sqrt x$. Tại $x=36$, $P=6$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de04-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Hai phân xưởng cùng sản xuất một loại sản phẩm. Nếu phân xưởng I làm trong 3 ngày và phân xưởng II làm trong 4 ngày thì tổng số sản phẩm làm được là 380 sản phẩm. Nếu phân xưởng I làm trong 5 ngày và phân xưởng II làm trong 2 ngày thì tổng số sản phẩm làm được là 400 sản phẩm. Hỏi mỗi ngày mỗi phân xưởng làm được bao nhiêu sản phẩm?",
    "essaySolution": "• Gọi x, y (sản phẩm/ngày) là năng suất của phân xưởng I và II (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: 3x + 4y = 380 và 5x + 2y = 400 (0,3đ).\n• Giải hệ: x = 60; y = 50 (TMĐK) (0,35đ).\n• Kết luận: Phân xưởng I làm 60 sản phẩm/ngày, phân xưởng II làm 50 sản phẩm/ngày (0,15đ).",
    "explanation": "• Gọi x, y (sản phẩm/ngày) là năng suất của phân xưởng I và II (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: 3x + 4y = 380 và 5x + 2y = 400 (0,3đ).\n• Giải hệ: x = 60; y = 50 (TMĐK) (0,35đ).\n• Kết luận: Phân xưởng I làm 60 sản phẩm/ngày, phân xưởng II làm 50 sản phẩm/ngày (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de04-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 4 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag4-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/196ce7734e42d7ea92.png",
        "alt": "Hình minh họa Bài 4, đề 4"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 6 cm) và điểm M nằm ngoài đường tròn sao cho OM = 12 cm. Kẻ tiếp tuyến MA với (O) (A là tiếp điểm); đoạn thẳng OM cắt đường tròn (O) tại E (hình vẽ).\na) (0,5 điểm) Tính độ dài đoạn tiếp tuyến MA và số đo góc ∠AOM.\nb) (0,5 điểm) Tính diện tích phần tam giác OAM nằm ngoài đường tròn (O) (phần tô đậm trên hình vẽ, kết quả viết theo π và căn thức).",
    "essaySolution": "a) ΔOAM vuông tại A ⇒ MA = √(12² − 6²) = 6√3 (cm) (0,25đ). cos(∠AOM) = OA/OM = 6/12 = 1/2 ⇒ ∠AOM = 60° (0,25đ).\nb) S_ΔOAM = 1/2 · OA · MA = 1/2 · 6 · 6√3 = 18√3 (cm²) (0,2đ). S_quạt OAE = (π · 6² · 60)/360 = 6π (cm²) (0,15đ). Diện tích phần tô đậm: S = 18√3 − 6π (cm²) (0,15đ).",
    "explanation": "a) ΔOAM vuông tại A ⇒ MA = √(12² − 6²) = 6√3 (cm) (0,25đ). cos(∠AOM) = OA/OM = 6/12 = 1/2 ⇒ ∠AOM = 60° (0,25đ).\nb) S_ΔOAM = 1/2 · OA · MA = 1/2 · 6 · 6√3 = 18√3 (cm²) (0,2đ). S_quạt OAE = (π · 6² · 60)/360 = 6π (cm²) (0,15đ). Diện tích phần tô đậm: S = 18√3 − 6π (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de05-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Tổng các nghiệm của phương trình $(x - 2)(3x + 6) = 0$ bằng:",
    "options": [
      "A. $0$",
      "B. $4$",
      "C. $-4$",
      "D. $2$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Nghiệm $2,-2$ có tổng 0.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Đường thẳng biểu diễn tập nghiệm của phương trình 3x + 0y = 6 là:",
    "options": [
      "A. Đường thẳng y = 2.",
      "B. Đường thẳng x = 2 song song trục Oy.",
      "C. Đường thẳng x = 6.",
      "D. Đường thẳng đi qua gốc O."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$3x=6\\Rightarrow x=2$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Cho hệ phương trình $\\left\\{ \\begin{matrix} x - 2y = 3 \\\\ 2x + y = 1 \\end{matrix} \\right.$ có nghiệm (x₀; y₀). Giá trị của biểu thức x₀ · y₀ bằng:",
    "options": [
      "A. $1$",
      "B. $0$",
      "C. $-1$",
      "D. $-2$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Giải hệ được $x=1,y=-1$, tích bằng $-1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de05-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Nếu a + 5 < b + 5 thì khẳng định nào sau đây đúng?",
    "options": [
      "A. $a > b$",
      "B. $2a > 2b$",
      "C. $-a < -b$",
      "D. $a - 3 < b - 3$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$a+5<b+5\\Rightarrow a<b\\Rightarrow a-3<b-3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Giá trị nguyên nhỏ nhất của x thỏa mãn bất phương trình 3x − 7 > 2 là:",
    "options": [
      "A. $x = 3$",
      "B. $x = 4$",
      "C. $x = 2$",
      "D. $x = 5$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$3x>9\\Rightarrow x>3$; số nguyên nhỏ nhất là 4.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de05-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Tính $\\sqrt{144} : \\sqrt{9}$ được kết quả là:",
    "options": [
      "A. $4$",
      "B. $16$",
      "C. $3$",
      "D. $12$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$12/3=4$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt{{(x - 5)}^{2}}$ khi x = 2 là:",
    "options": [
      "A. $-3$",
      "B. $7$",
      "C. $3$",
      "D. $-7$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$\\sqrt{(2-5)^2}=|-3|=3$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Trong một tam giác vuông, biết sin α = 0,6 và cos α = 0,8. Giá trị của tan α bằng:",
    "options": [
      "A. $\\frac{4}{3}$",
      "B. $0,48$",
      "C. $1,4$",
      "D. $0,75$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$\\tan\\alpha=\\sin\\alpha/\\cos\\alpha=0,6/0,8=0,75$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có AB = 5 cm, AC = 12 cm. Giá trị của cos B bằng:",
    "options": [
      "A. $\\frac{5}{13}$",
      "B. $\\frac{12}{13}$",
      "C. $\\frac{5}{12}$",
      "D. $\\frac{12}{5}$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$BC=13$ cm; $\\cos B=AB/BC=5/13$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de05-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 6 cm) và (O'; 4 cm). Nếu OO' = 1 cm thì hai đường tròn:",
    "options": [
      "A. Cắt nhau.",
      "B. Tiếp xúc trong.",
      "C. Đựng nhau.",
      "D. Ngoài nhau."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$1<6-4=2$ nên hai đường tròn đựng nhau.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Hai đường tròn (O; 5 cm) và (O'; 3 cm) cắt nhau khi khoảng cách OO' thỏa mãn:",
    "options": [
      "A. OO' > 8 cm.",
      "B. OO' < 2 cm.",
      "C. OO' = 8 cm.",
      "D. 2 cm < OO' < 8 cm."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Cắt nhau khi $|5-3|<OO\\prime<5+3$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de05-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O), hai điểm A, B nằm về hai phía đối với tâm O (AB là đường kính). Số đo cung AB bằng:",
    "options": [
      "A. $90^\\circ$",
      "B. $180^\\circ$",
      "C. $360^\\circ$",
      "D. $120^\\circ$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Cung ứng với đường kính có số đo $180^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de05-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho bất đẳng thức x > y và bất phương trình 4 − 2x ≤ 10. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "x − 1 > y − 1.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $x>y\\Rightarrow x-1>y-1$, $-5x<-5y$. $4-2x\\le10\\Leftrightarrow x\\ge-3$, có các nghiệm nguyên âm $-3,-2,-1$."
      },
      {
        "id": "b",
        "statement": "−5x > −5y.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $x>y\\Rightarrow x-1>y-1$, $-5x<-5y$. $4-2x\\le10\\Leftrightarrow x\\ge-3$, có các nghiệm nguyên âm $-3,-2,-1$."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 4 − 2x ≤ 10 là x ≥ −3.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $x>y\\Rightarrow x-1>y-1$, $-5x<-5y$. $4-2x\\le10\\Leftrightarrow x\\ge-3$, có các nghiệm nguyên âm $-3,-2,-1$."
      },
      {
        "id": "d",
        "statement": "Không có số nguyên âm nào là nghiệm của bất phương trình 4 − 2x ≤ 10.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $x>y\\Rightarrow x-1>y-1$, $-5x<-5y$. $4-2x\\le10\\Leftrightarrow x\\ge-3$, có các nghiệm nguyên âm $-3,-2,-1$."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $x>y\\Rightarrow x-1>y-1$, $-5x<-5y$. $4-2x\\le10\\Leftrightarrow x\\ge-3$, có các nghiệm nguyên âm $-3,-2,-1$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de05-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 5 cm) và đường thẳng d. Gọi h là khoảng cách từ O đến d. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu d là tiếp tuyến của (O) thì h = 5 cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Điều kiện tiếp xúc là $h=R=5$ cm. Với $h=3<5$, đường thẳng cắt đường tròn, dây dài $2\\sqrt{25-9}=8$ cm. Với $OM=10$, tiếp tuyến dài $5\\sqrt3$ cm."
      },
      {
        "id": "b",
        "statement": "Nếu h = 3 cm thì d và (O) không có điểm chung.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Điều kiện tiếp xúc là $h=R=5$ cm. Với $h=3<5$, đường thẳng cắt đường tròn, dây dài $2\\sqrt{25-9}=8$ cm. Với $OM=10$, tiếp tuyến dài $5\\sqrt3$ cm."
      },
      {
        "id": "c",
        "statement": "Khi h = 3 cm, độ dài dây cung cắt bởi d trên (O) bằng 8 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. Điều kiện tiếp xúc là $h=R=5$ cm. Với $h=3<5$, đường thẳng cắt đường tròn, dây dài $2\\sqrt{25-9}=8$ cm. Với $OM=10$, tiếp tuyến dài $5\\sqrt3$ cm."
      },
      {
        "id": "d",
        "statement": "Từ một điểm M cách O một đoạn 10 cm kẻ tiếp tuyến MA tới (O), khi đó MA = 5 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Điều kiện tiếp xúc là $h=R=5$ cm. Với $h=3<5$, đường thẳng cắt đường tròn, dây dài $2\\sqrt{25-9}=8$ cm. Với $OM=10$, tiếp tuyến dài $5\\sqrt3$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. Điều kiện tiếp xúc là $h=R=5$ cm. Với $h=3<5$, đường thẳng cắt đường tròn, dây dài $2\\sqrt{25-9}=8$ cm. Với $OM=10$, tiếp tuyến dài $5\\sqrt3$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de05-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{16} \\cdot \\sqrt{25} - \\sqrt[3]{64}$.",
    "shortAnswerKey": "16",
    "explanation": "A = 4 · 5 − 4 = 16.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de05-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Rút gọn và tính giá trị biểu thức $B = \\frac{1}{\\sqrt{3} - 1} - \\frac{1}{\\sqrt{3} + 1}$.",
    "shortAnswerKey": "1",
    "explanation": "B = ((√3+1) − (√3−1)) / (3 − 1) = 2/2 = 1.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de05-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag5-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/a4ce0c8d7164079f79.png",
        "alt": "Hình minh họa Câu 17, đề 5"
      }
    ],
    "type": "short_answer",
    "prompt": "Một máy bay cất cánh bay thẳng lên tạo với mặt đất nằm ngang một góc 20° (hình vẽ). Khi máy bay đạt độ cao 2 000 m so với mặt đất thì quãng đường máy bay đã bay được dài bao nhiêu mét? (làm tròn đến hàng đơn vị).",
    "shortAnswerKey": "5848",
    "explanation": "d = 2000 / sin 20° ≈ 2000 / 0,34202 ≈ 5847,6 ≈ 5848 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de05-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag5-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/5b8c3e63075701321d.png",
        "alt": "Hình minh họa Câu 18, đề 5"
      }
    ],
    "type": "short_answer",
    "prompt": "Bánh xe đạp của bạn An có bán kính R = 35 cm (hình vẽ). Khi bánh xe lăn đều trên đường thẳng đúng 10 vòng thì xe đi được quãng đường dài bao nhiêu mét? (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "22,0",
    "explanation": "S = 10 · 2πR = 700π ≈ 700 · 3,14 = 2198 cm ≈ 22,0 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de05-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $\\frac{3x - 1}{x + 2} = 2$.",
    "essaySolution": "• ĐKXĐ: x ≠ −2 (0,15đ).\n• Quy đồng khử mẫu: 3x − 1 = 2(x + 2) ⇔ x = 5 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 5 (0,1đ).",
    "explanation": "• ĐKXĐ: x ≠ −2 (0,15đ).\n• Quy đồng khử mẫu: 3x − 1 = 2(x + 2) ⇔ x = 5 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 5 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de05-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{x - 2\\sqrt{x}}{\\sqrt{x} - 2} + 3$ (với x > 0, x ≠ 4), rồi tính giá trị của P khi x = 49.",
    "essaySolution": "$P=\\frac{\\sqrt x(\\sqrt x-2)}{\\sqrt x-2}+3=\\sqrt x+3$. Tại $x=49$, $P=10$.",
    "explanation": "$P=\\frac{\\sqrt x(\\sqrt x-2)}{\\sqrt x-2}+3=\\sqrt x+3$. Tại $x=49$, $P=10$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de05-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Hai ô tô khởi hành cùng một lúc từ hai tỉnh A và B cách nhau 220 km, đi ngược chiều nhau và gặp nhau sau 2 giờ. Biết rằng mỗi giờ xe đi từ A chạy nhanh hơn xe đi từ B là 10 km. Tính vận tốc của mỗi xe.",
    "essaySolution": "• Gọi x, y (km/h) là vận tốc xe đi từ A và xe đi từ B (x > y > 0) (0,2đ).\n• Lập hệ: 2x + 2y = 220 ⇔ x + y = 110 và x − y = 10 (0,3đ).\n• Giải hệ: x = 60; y = 50 (TMĐK) (0,35đ).\n• Kết luận: Xe từ A đi 60 km/h, xe từ B đi 50 km/h (0,15đ).",
    "explanation": "• Gọi x, y (km/h) là vận tốc xe đi từ A và xe đi từ B (x > y > 0) (0,2đ).\n• Lập hệ: 2x + 2y = 220 ⇔ x + y = 110 và x − y = 10 (0,3đ).\n• Giải hệ: x = 60; y = 50 (TMĐK) (0,35đ).\n• Kết luận: Xe từ A đi 60 km/h, xe từ B đi 50 km/h (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de05-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 5 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag5-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/610629d1826c10dd70.png",
        "alt": "Hình minh họa Bài 4, đề 5"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 6 cm) đường kính AB. Lấy điểm C trên đường tròn sao cho ∠CAB = 30°. Tiếp tuyến tại C của (O) cắt tia AB tại D (hình vẽ).\na) (0,5 điểm) Chứng minh OC ⊥ CD và tam giác BCD là tam giác cân.\nb) (0,5 điểm) Tính diện tích phần tam giác ACD nằm ngoài đường tròn (O) (phần tô đậm trên hình vẽ, kết quả viết theo π và căn thức).",
    "essaySolution": "a) Vì $CD$ là tiếp tuyến tại $C$ nên $OC\\perp CD$. Tam giác $OAC$ cân tại $O$, $\\widehat{OAC}=30^\\circ$ nên $\\widehat{AOC}=120^\\circ$, $\\widehat{BOC}=60^\\circ$. Suy ra $OBC$ đều, $\\widehat{CBD}=120^\\circ$. Trong tam giác vuông $OCD$, $\\widehat{ODC}=30^\\circ$, do đó $\\widehat{BCD}=30^\\circ=\\widehat{BDC}$: tam giác $BCD$ cân tại $B$. (0,5 điểm)\nb) $OD=6/\\cos60^\\circ=12$ cm, $AD=18$ cm. Gọi $H$ là chân đường vuông góc từ $C$ xuống $AD$ thì $CH=6\\sin60^\\circ=3\\sqrt3$ cm. Diện tích tam giác $ACD$ bằng $27\\sqrt3$ cm². Diện tích phần hình tròn nằm trong tam giác $ACD$ bằng diện tích nửa hình tròn trừ hình viên phân chắn dây $AC$, tức $18\\pi-(12\\pi-9\\sqrt3)=6\\pi+9\\sqrt3$ cm². Vậy phần nằm ngoài hình tròn có diện tích $S=27\\sqrt3-(6\\pi+9\\sqrt3)=18\\sqrt3-6\\pi$ cm². (0,5 điểm)",
    "explanation": "a) Vì $CD$ là tiếp tuyến tại $C$ nên $OC\\perp CD$. Tam giác $OAC$ cân tại $O$, $\\widehat{OAC}=30^\\circ$ nên $\\widehat{AOC}=120^\\circ$, $\\widehat{BOC}=60^\\circ$. Suy ra $OBC$ đều, $\\widehat{CBD}=120^\\circ$. Trong tam giác vuông $OCD$, $\\widehat{ODC}=30^\\circ$, do đó $\\widehat{BCD}=30^\\circ=\\widehat{BDC}$: tam giác $BCD$ cân tại $B$. (0,5 điểm)\nb) $OD=6/\\cos60^\\circ=12$ cm, $AD=18$ cm. Gọi $H$ là chân đường vuông góc từ $C$ xuống $AD$ thì $CH=6\\sin60^\\circ=3\\sqrt3$ cm. Diện tích tam giác $ACD$ bằng $27\\sqrt3$ cm². Diện tích phần hình tròn nằm trong tam giác $ACD$ bằng diện tích nửa hình tròn trừ hình viên phân chắn dây $AC$, tức $18\\pi-(12\\pi-9\\sqrt3)=6\\pi+9\\sqrt3$ cm². Vậy phần nằm ngoài hình tròn có diện tích $S=27\\sqrt3-(6\\pi+9\\sqrt3)=18\\sqrt3-6\\pi$ cm². (0,5 điểm)",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de06-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Phương trình $\\frac{x}{x + 2} = \\frac{1}{x - 2}$ có điều kiện xác định là:",
    "options": [
      "A. $x \\ne  2$",
      "B. $x \\ne  -2$",
      "C. $x \\ne  0$",
      "D. $x \\ne  \\pm 2$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Các mẫu khác 0: $x\\ne-2$ và $x\\ne2$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Cặp số (1; −2) là nghiệm của phương trình nào sau đây?",
    "options": [
      "A. $2x + y = 0$",
      "B. $x - y = 1$",
      "C. $3x + 2y = 1$",
      "D. $x + 2y = 3$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$2\\cdot1+(-2)=0$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} x - 2y = 1 \\\\ - 2x + 4y = - 2 \\end{matrix} \\right.$ có:",
    "options": [
      "A. Một nghiệm duy nhất.",
      "B. Vô số nghiệm.",
      "C. Vô nghiệm.",
      "D. Hai nghiệm."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Phương trình thứ hai bằng $-2$ lần phương trình thứ nhất nên hệ vô số nghiệm.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de06-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Phép biến đổi nào sau đây giữ nguyên chiều của bất đẳng thức a < b?",
    "options": [
      "A. Nhân hai vế với $-2$",
      "B. Đổi dấu hai vế nhưng giữ nguyên chiều bất đẳng thức.",
      "C. Cộng 2026 vào hai vế.",
      "D. Nhân hai vế với $0$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Cộng cùng số 2026 vào hai vế giữ nguyên chiều; ba phép biến đổi còn lại không bảo toàn bất đẳng thức nghiêm ngặt đã cho.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Tập nghiệm của bất phương trình 5 − x ≥ 2x − 1 là:",
    "options": [
      "A. $x \\ge  2$",
      "B. $x < 2$",
      "C. $x > 2$",
      "D. $x \\le  2$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$5-x\\ge2x-1\\Rightarrow x\\le2$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de06-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Căn bậc hai số học của 0,49 là:",
    "options": [
      "A. $\\pm 0,7$",
      "B. $0,7$",
      "C. $-0,7$",
      "D. $0,07$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$0,7\\ge0$ và $0,7^2=0,49$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Với giá trị nào của x thì $\\sqrt[3]{x - 1}$ xác định?",
    "options": [
      "A. Mọi x ∈ ℝ.",
      "B. $x \\ge  1$",
      "C. $x > 1$",
      "D. $x \\le  1$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Căn bậc ba xác định với mọi số thực.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Cho góc nhọn α. Khẳng định nào sau đây luôn đúng?",
    "options": [
      "A. sin²α − cos²α = 1.",
      "B. tan α = cos α / sin α.",
      "C. sin²α + cos²α = 1.",
      "D. tan α · cot α = 0."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$\\sin^2\\alpha+\\cos^2\\alpha=1$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác PQR vuông tại P có PQ = 4 cm, ∠R = 30°. Độ dài cạnh QR bằng:",
    "options": [
      "A. $2$ cm",
      "B. $4\\sqrt{3}$ cm",
      "C. $2\\sqrt{3}$ cm",
      "D. $8$ cm"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$QR=PQ/\\sin R=4/\\sin30^\\circ=8$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de06-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Mỗi đường tròn có bao nhiêu tâm đối xứng?",
    "options": [
      "A. $1$",
      "B. $2$",
      "C. $4$",
      "D. Vô số."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Đường tròn có đúng một tâm đối xứng là tâm của nó.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 10 cm) và (O'; 4 cm). Nếu hai đường tròn tiếp xúc trong thì khoảng cách OO' bằng:",
    "options": [
      "A. $14$ cm",
      "B. $6$ cm",
      "C. $40$ cm",
      "D. $2,5$ cm"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Tiếp xúc trong: $OO\\prime=10-4=6$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de06-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O), cung nhỏ AB có số đo 65°. Số đo cung lớn AB là:",
    "options": [
      "A. $115^\\circ$",
      "B. $245^\\circ$",
      "C. $295^\\circ$",
      "D. $130^\\circ$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Cung lớn $AB=360^\\circ-65^\\circ=295^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de06-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho a, b là các số thực thỏa mãn a > b > 0. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "a + 2027 > b + 2027.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng 2027 giữ chiều, nhân với $-3$ đổi chiều. $2x-1<5\\Leftrightarrow x<3$. Cước taxi $12000+15000d\\le150000$ cho $d\\le9,2$ km, không đạt 10 km."
      },
      {
        "id": "b",
        "statement": "−3a > −3b.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Cộng 2027 giữ chiều, nhân với $-3$ đổi chiều. $2x-1<5\\Leftrightarrow x<3$. Cước taxi $12000+15000d\\le150000$ cho $d\\le9,2$ km, không đạt 10 km."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 2x − 1 < 5 là x < 3.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. Cộng 2027 giữ chiều, nhân với $-3$ đổi chiều. $2x-1<5\\Leftrightarrow x<3$. Cước taxi $12000+15000d\\le150000$ cho $d\\le9,2$ km, không đạt 10 km."
      },
      {
        "id": "d",
        "statement": "Cước taxi được tính bằng 12 000 đồng phí cố định cộng 15 000 đồng cho mỗi kilômét. Với 150 000 đồng, khách có thể đi tối đa 10 km.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Cộng 2027 giữ chiều, nhân với $-3$ đổi chiều. $2x-1<5\\Leftrightarrow x<3$. Cước taxi $12000+15000d\\le150000$ cho $d\\le9,2$ km, không đạt 10 km."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. Cộng 2027 giữ chiều, nhân với $-3$ đổi chiều. $2x-1<5\\Leftrightarrow x<3$. Cước taxi $12000+15000d\\le150000$ cho $d\\le9,2$ km, không đạt 10 km.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de06-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 8 cm) và điểm P nằm ngoài (O) với OP = 10 cm. Kẻ tiếp tuyến PQ tại Q. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Đường thẳng PQ cắt bán kính OQ tạo thành góc 90°.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OQ\\perp PQ$; $PQ=\\sqrt{10^2-8^2}=6$ cm. Khoảng cách từ tâm đến tiếp tuyến là 8 cm. Với hai tiếp tuyến, $QR=2\\cdot8\\cdot6/10=9,6$ cm; chu vi $PQR=21,6$ cm."
      },
      {
        "id": "b",
        "statement": "Độ dài đoạn tiếp tuyến PQ bằng 6 cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OQ\\perp PQ$; $PQ=\\sqrt{10^2-8^2}=6$ cm. Khoảng cách từ tâm đến tiếp tuyến là 8 cm. Với hai tiếp tuyến, $QR=2\\cdot8\\cdot6/10=9,6$ cm; chu vi $PQR=21,6$ cm."
      },
      {
        "id": "c",
        "statement": "Khoảng cách từ tâm O đến đường thẳng PQ bằng 10 cm.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $OQ\\perp PQ$; $PQ=\\sqrt{10^2-8^2}=6$ cm. Khoảng cách từ tâm đến tiếp tuyến là 8 cm. Với hai tiếp tuyến, $QR=2\\cdot8\\cdot6/10=9,6$ cm; chu vi $PQR=21,6$ cm."
      },
      {
        "id": "d",
        "statement": "Kẻ thêm tiếp tuyến PR tới (O), khi đó chu vi tam giác PQR bằng 20 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $OQ\\perp PQ$; $PQ=\\sqrt{10^2-8^2}=6$ cm. Khoảng cách từ tâm đến tiếp tuyến là 8 cm. Với hai tiếp tuyến, $QR=2\\cdot8\\cdot6/10=9,6$ cm; chu vi $PQR=21,6$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Đúng; c) Sai; d) Sai. $OQ\\perp PQ$; $PQ=\\sqrt{10^2-8^2}=6$ cm. Khoảng cách từ tâm đến tiếp tuyến là 8 cm. Với hai tiếp tuyến, $QR=2\\cdot8\\cdot6/10=9,6$ cm; chu vi $PQR=21,6$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de06-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{121} - \\sqrt[3]{- 27}$.",
    "shortAnswerKey": "14",
    "explanation": "A = 11 − (−3) = 14.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de06-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{50} - \\sqrt{32} - \\sqrt{2}$.",
    "shortAnswerKey": "0",
    "explanation": "B = 5√2 − 4√2 − √2 = 0.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de06-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag6-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/43833bf26bb2eb6379.png",
        "alt": "Hình minh họa Câu 17, đề 6"
      }
    ],
    "type": "short_answer",
    "prompt": "Một cây cao bị gió bão làm gãy ngang thân, ngọn cây chạm đất tạo với mặt đất một góc 35° và cách gốc cây 4 m (hình vẽ). Tính chiều cao ban đầu của cây theo mét (làm tròn đến hàng phần mười).",
    "shortAnswerKey": "7,7",
    "explanation": "Đoạn đứng: 4·tan 35° ≈ 2,80 m; đoạn gãy: 4/cos 35° ≈ 4,88 m ⇒ H ≈ 7,68 ≈ 7,7 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de06-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag6-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/5e39495f6691ee95e9.png",
        "alt": "Hình minh họa Câu 18, đề 6"
      }
    ],
    "type": "short_answer",
    "prompt": "Một cổng chào có phần vòm là nửa đường tròn đường kính 4 m (hình vẽ). Người ta trang trí một dây đèn LED chạy dọc theo đúng mép vòm cong đó. Tính chiều dài dây đèn LED theo mét (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "6,3",
    "explanation": "l = (π · d)/2 = 2π ≈ 2 · 3,14 = 6,28 ≈ 6,3 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de06-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(4x - 8)(5x + 15) = 0$.",
    "essaySolution": "• 4x − 8 = 0 ⇔ x = 2 (0,2đ).\n• 5x + 15 = 0 ⇔ x = −3 (0,2đ).\n• Kết luận: x = 2 hoặc x = −3 (0,1đ).",
    "explanation": "• 4x − 8 = 0 ⇔ x = 2 (0,2đ).\n• 5x + 15 = 0 ⇔ x = −3 (0,2đ).\n• Kết luận: x = 2 hoặc x = −3 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de06-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{x + 2\\sqrt{x} + 1}{\\sqrt{x} + 1} - 1$ (với x ≥ 0), rồi tính giá trị của P khi x = 16.",
    "essaySolution": "$P=\\frac{(\\sqrt x+1)^2}{\\sqrt x+1}-1=\\sqrt x$. Tại $x=16$, $P=4$.",
    "explanation": "$P=\\frac{(\\sqrt x+1)^2}{\\sqrt x+1}-1=\\sqrt x$. Tại $x=16$, $P=4$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de06-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Tìm một số tự nhiên có hai chữ số, biết rằng tổng hai chữ số của nó bằng 11, và nếu đổi chỗ hai chữ số cho nhau thì ta được một số mới lớn hơn số ban đầu 27 đơn vị.",
    "essaySolution": "• Gọi số cần tìm là 10a + b (a, b ∈ ℕ, 1 ≤ a ≤ 9, 0 ≤ b ≤ 9) (0,2đ).\n• Lập hệ: a + b = 11 và (10b + a) − (10a + b) = 27 ⇔ −a + b = 3 (0,3đ).\n• Giải hệ: a = 4; b = 7 (TMĐK) (0,35đ).\n• Kết luận: Số tự nhiên cần tìm là 47 (0,15đ).",
    "explanation": "• Gọi số cần tìm là 10a + b (a, b ∈ ℕ, 1 ≤ a ≤ 9, 0 ≤ b ≤ 9) (0,2đ).\n• Lập hệ: a + b = 11 và (10b + a) − (10a + b) = 27 ⇔ −a + b = 3 (0,3đ).\n• Giải hệ: a = 4; b = 7 (TMĐK) (0,35đ).\n• Kết luận: Số tự nhiên cần tìm là 47 (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de06-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 6 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag6-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/ecdbc2b15ef0f792d0.png",
        "alt": "Hình minh họa Bài 4, đề 6"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 6 cm) và điểm M nằm ngoài đường tròn sao cho OM = 12 cm. Kẻ hai tiếp tuyến MA, MB với (O) (A, B là các tiếp điểm).\na) (0,5 điểm) Chứng minh tam giác MAB là tam giác đều.\nb) (0,5 điểm) Dựng nửa đường tròn đường kính AB nằm về phía ngoài cung nhỏ AB (hình vẽ). Tính diện tích phần hình trăng khuyết (phần tô đậm) giới hạn bởi nửa đường tròn đường kính AB và cung nhỏ AB của (O) (kết quả viết theo π và căn thức).",
    "essaySolution": "a) ΔOAM vuông tại A có cos(∠AOM) = 6/12 = 1/2 ⇒ ∠AOM = 60° ⇒ ∠AOB = 120° ⇒ ∠AMB = 60°. Lại có MA = MB (tính chất 2 tiếp tuyến cắt nhau) nên ΔMAB đều (0,5đ).\nb) Ta có AB = 2 · R · sin 60° = 6√3 cm ⇒ bán kính nửa đường tròn đường kính AB là r = 3√3 cm ⇒ S_nửa tròn = 1/2 · π · (3√3)² = 27π/2 (cm²) (0,2đ). Diện tích hình viên phân cung nhỏ AB của (O): S_vp = S_quạt OAB − S_ΔOAB = (π·36·120)/360 − 1/2·6√3·3 = 12π − 9√3 (cm²) (0,15đ). Diện tích hình trăng khuyết: S = 27π/2 − (12π − 9√3) = 3π/2 + 9√3 (cm²) (0,15đ).",
    "explanation": "a) ΔOAM vuông tại A có cos(∠AOM) = 6/12 = 1/2 ⇒ ∠AOM = 60° ⇒ ∠AOB = 120° ⇒ ∠AMB = 60°. Lại có MA = MB (tính chất 2 tiếp tuyến cắt nhau) nên ΔMAB đều (0,5đ).\nb) Ta có AB = 2 · R · sin 60° = 6√3 cm ⇒ bán kính nửa đường tròn đường kính AB là r = 3√3 cm ⇒ S_nửa tròn = 1/2 · π · (3√3)² = 27π/2 (cm²) (0,2đ). Diện tích hình viên phân cung nhỏ AB của (O): S_vp = S_quạt OAB − S_ΔOAB = (π·36·120)/360 − 1/2·6√3·3 = 12π − 9√3 (cm²) (0,15đ). Diện tích hình trăng khuyết: S = 27π/2 − (12π − 9√3) = 3π/2 + 9√3 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de07-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Nghiệm của phương trình $\\frac{x - 5}{x + 1} = 0$ là:",
    "options": [
      "A. $x = -1$",
      "B. $x = 5$",
      "C. $x = -5$",
      "D. $x = 1$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Điều kiện $x\\ne-1$; tử số bằng 0 cho $x=5$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Phương trình nào sau đây có vô số nghiệm và tập nghiệm được biểu diễn bởi đường thẳng y = 2x − 1?",
    "options": [
      "A. $2x + y = 1$",
      "B. $x - 2y = 1$",
      "C. $2x - y = 1$",
      "D. $2x - y = -1$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$y=2x-1\\Leftrightarrow2x-y=1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Cho hệ phương trình $\\left\\{ \\begin{matrix} 2x - y = 3 \\\\ x + 2y = 4 \\end{matrix} \\right.$. Nghiệm của hệ là:",
    "options": [
      "A. $(2; 1)$",
      "B. $(1; 2)$",
      "C. $(2; -1)$",
      "D. $(0; 2)$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Giải hệ được $x=2,y=1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de07-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Với mọi số thực m, n, nếu m − 3 ≥ n − 3 thì:",
    "options": [
      "A. $m < n$",
      "B. $-m \\ge  -n$",
      "C. $2m < 2n$",
      "D. $m \\ge  n$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Cộng 3 vào hai vế được $m\\ge n$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Bất phương trình nào sau đây có nghiệm là x < −2?",
    "options": [
      "A. $x + 2 > 0$",
      "B. $2x - 4 < 0$",
      "C. $-3x > 6$",
      "D. $3x > -6$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$-3x>6\\Leftrightarrow x<-2$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de07-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của $\\sqrt{0,25} + \\sqrt[3]{0,008}$ bằng:",
    "options": [
      "A. $0,27$",
      "B. $0,52$",
      "C. $0,07$",
      "D. $0,7$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$0,5+0,2=0,7$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Điều kiện xác định của biểu thức $\\frac{1}{\\sqrt{x - 2}}$ là:",
    "options": [
      "A. $x \\ge  2$",
      "B. $x > 2$",
      "C. $x \\ne  2$",
      "D. $x < 2$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Mẫu căn phải dương: $x-2>0\\Rightarrow x>2$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A. Khẳng định nào sau đây đúng?",
    "options": [
      "A. $\\sin B = \\cos C$",
      "B. $\\sin B = \\tan C$",
      "C. $\\cos B = \\cot C$",
      "D. $\\tan B = \\sin C$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$B+C=90^\\circ\\Rightarrow\\sin B=\\cos C$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có BC = 12 cm, cos B = 3/4. Độ dài cạnh AB bằng:",
    "options": [
      "A. $16$ cm",
      "B. $8$ cm",
      "C. $9$ cm",
      "D. $3\\sqrt{7}$ cm"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$AB=BC\\cos B=12\\cdot3/4=9$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de07-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Hai đường tròn phân biệt có thể có tối đa bao nhiêu điểm chung?",
    "options": [
      "A. $0$",
      "B. $1$",
      "C. Vô số.",
      "D. $2$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Hai đường tròn phân biệt có tối đa hai điểm chung.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 7 cm) và (O'; 2 cm) với OO' = 5 cm. Vị trí tương đối của hai đường tròn là:",
    "options": [
      "A. Tiếp xúc trong.",
      "B. Tiếp xúc ngoài.",
      "C. Cắt nhau.",
      "D. Ngoài nhau."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$OO\\prime=7-2=5$ cm nên tiếp xúc trong.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de07-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Góc ở tâm có số đo bằng 150° chắn cung nhỏ có số đo bằng:",
    "options": [
      "A. $75^\\circ$",
      "B. $150^\\circ$",
      "C. $210^\\circ$",
      "D. $300^\\circ$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Góc ở tâm và cung bị chắn cùng số đo $150^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de07-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho x < y và xét bất phương trình 3(x − 2) ≥ 2x − 1. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "x − 4 < y − 4.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $x<y\\Rightarrow x-4<y-4$, $5x<5y$. $3(x-2)\\ge2x-1\\Leftrightarrow x\\ge5$; $x=6$ thỏa mãn."
      },
      {
        "id": "b",
        "statement": "5x > 5y.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $x<y\\Rightarrow x-4<y-4$, $5x<5y$. $3(x-2)\\ge2x-1\\Leftrightarrow x\\ge5$; $x=6$ thỏa mãn."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 3(x − 2) ≥ 2x − 1 là x ≤ 5.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $x<y\\Rightarrow x-4<y-4$, $5x<5y$. $3(x-2)\\ge2x-1\\Leftrightarrow x\\ge5$; $x=6$ thỏa mãn."
      },
      {
        "id": "d",
        "statement": "Với x = 6 thì x là một nghiệm của bất phương trình đã cho.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. $x<y\\Rightarrow x-4<y-4$, $5x<5y$. $3(x-2)\\ge2x-1\\Leftrightarrow x\\ge5$; $x=6$ thỏa mãn."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Sai; d) Đúng. $x<y\\Rightarrow x-4<y-4$, $5x<5y$. $3(x-2)\\ge2x-1\\Leftrightarrow x\\ge5$; $x=6$ thỏa mãn.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de07-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 10 cm) và dây AB = 16 cm. Gọi H là trung điểm của AB. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "OH ⊥ AB tại H.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OH\\perp AB$ và $OH=\\sqrt{10^2-8^2}=6$ cm. Tiếp tuyến tại $A$ vuông góc $OA$. $OM=OA^2/OH=50/3$ cm; $AM=40/3$ cm, không bằng 12 cm."
      },
      {
        "id": "b",
        "statement": "Khoảng cách từ tâm O đến dây AB bằng 8 cm.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $OH\\perp AB$ và $OH=\\sqrt{10^2-8^2}=6$ cm. Tiếp tuyến tại $A$ vuông góc $OA$. $OM=OA^2/OH=50/3$ cm; $AM=40/3$ cm, không bằng 12 cm."
      },
      {
        "id": "c",
        "statement": "Tiếp tuyến tại A của (O) vuông góc với bán kính OA.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $OH\\perp AB$ và $OH=\\sqrt{10^2-8^2}=6$ cm. Tiếp tuyến tại $A$ vuông góc $OA$. $OM=OA^2/OH=50/3$ cm; $AM=40/3$ cm, không bằng 12 cm."
      },
      {
        "id": "d",
        "statement": "Tiếp tuyến tại A cắt tia OH tại M, khi đó độ dài đoạn AM = 12 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $OH\\perp AB$ và $OH=\\sqrt{10^2-8^2}=6$ cm. Tiếp tuyến tại $A$ vuông góc $OA$. $OM=OA^2/OH=50/3$ cm; $AM=40/3$ cm, không bằng 12 cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $OH\\perp AB$ và $OH=\\sqrt{10^2-8^2}=6$ cm. Tiếp tuyến tại $A$ vuông góc $OA$. $OM=OA^2/OH=50/3$ cm; $AM=40/3$ cm, không bằng 12 cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de07-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{169} - \\sqrt[3]{1000}$.",
    "shortAnswerKey": "3",
    "explanation": "A = 13 − 10 = 3.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de07-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(\\sqrt{7} - 2)}^{2}} - \\sqrt{7}$.",
    "shortAnswerKey": "-2",
    "explanation": "Vì √7 > 2 nên B = √7 − 2 − √7 = −2.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de07-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag7-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/ffb3659a104f1250a9.png",
        "alt": "Hình minh họa Câu 17, đề 7"
      }
    ],
    "type": "short_answer",
    "prompt": "Một đoạn đường dốc dài 250 m nghiêng một góc 8° so với phương nằm ngang (hình vẽ). Tính độ cao chênh lệch h từ chân dốc lên đỉnh dốc theo mét (làm tròn đến hàng phần mười).",
    "shortAnswerKey": "34,8",
    "explanation": "h = 250 · sin 8° ≈ 250 · 0,13917 ≈ 34,79 ≈ 34,8 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de07-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag7-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/63504dc59af23f7d5b.png",
        "alt": "Hình minh họa Câu 18, đề 7"
      }
    ],
    "type": "short_answer",
    "prompt": "Từ một tấm bìa hình tròn bán kính 10 cm, người ta cắt bỏ đi một hình quạt tròn có góc ở tâm 90° (hình vẽ). Tính diện tích phần bìa còn lại theo cm² (lấy π ≈ 3,14).",
    "shortAnswerKey": "235,5",
    "explanation": "S = 3/4 · π · 10² = 75π ≈ 75 · 3,14 = 235,5 (cm²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de07-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(x + 3)(3x - 12) = 0$.",
    "essaySolution": "• x + 3 = 0 ⇔ x = −3 (0,2đ).\n• 3x − 12 = 0 ⇔ x = 4 (0,2đ).\n• Kết luận: x = −3 hoặc x = 4 (0,1đ).",
    "explanation": "• x + 3 = 0 ⇔ x = −3 (0,2đ).\n• 3x − 12 = 0 ⇔ x = 4 (0,2đ).\n• Kết luận: x = −3 hoặc x = 4 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de07-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{2\\sqrt{x}}{\\sqrt{x} + 3} + \\frac{6}{\\sqrt{x} + 3}$ (với x ≥ 0), rồi tính giá trị của P khi x = 100.",
    "essaySolution": "$P=\\frac{2\\sqrt x+6}{\\sqrt x+3}=2$. Tại $x=100$, $P=2$.",
    "explanation": "$P=\\frac{2\\sqrt x+6}{\\sqrt x+3}=2$. Tại $x=100$, $P=2$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de07-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Hai vòi nước cùng chảy vào một bể không có nước thì sau 6 giờ đầy bể. Nếu mở vòi thứ nhất chảy trong 2 giờ rồi khóa lại, sau đó mở vòi thứ hai chảy tiếp trong 3 giờ thì cả hai vòi chảy được 2/5 bể. Hỏi nếu chảy một mình thì mỗi vòi mất bao lâu để đầy bể?",
    "essaySolution": "• Gọi x, y (giờ) là thời gian vòi I, II chảy riêng đầy bể (x, y > 6) (0,2đ).\n• Lập hệ: 1/x + 1/y = 1/6 và 2/x + 3/y = 2/5 (0,3đ).\n• Đặt u = 1/x, v = 1/y ⇒ u = 1/10, v = 1/15 ⇒ x = 10, y = 15 (TMĐK) (0,35đ).\n• Kết luận: Vòi I mất 10 giờ, vòi II mất 15 giờ (0,15đ).",
    "explanation": "• Gọi x, y (giờ) là thời gian vòi I, II chảy riêng đầy bể (x, y > 6) (0,2đ).\n• Lập hệ: 1/x + 1/y = 1/6 và 2/x + 3/y = 2/5 (0,3đ).\n• Đặt u = 1/x, v = 1/y ⇒ u = 1/10, v = 1/15 ⇒ x = 10, y = 15 (TMĐK) (0,35đ).\n• Kết luận: Vòi I mất 10 giờ, vòi II mất 15 giờ (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de07-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 7 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag7-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/771742ea915d536ba1.png",
        "alt": "Hình minh họa Bài 4, đề 7"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 8 cm), vẽ dây BC vuông góc với bán kính OA tại trung điểm H của OA. Tiếp tuyến tại B của (O) cắt tia OA tại M (hình vẽ).\na) (0,5 điểm) Chứng minh MC là tiếp tuyến của đường tròn (O) và tính số đo góc ∠BOC.\nb) (0,5 điểm) Tính diện tích phần tam giác MBC nằm ngoài đường tròn (O) (phần tô đậm trên hình vẽ, kết quả viết theo π và căn thức).",
    "essaySolution": "a) OA là trung trực của BC ⇒ MB = MC, OB = OC ⇒ ΔOBM = ΔOCM (c.c.c) ⇒ ∠OCM = ∠OBM = 90° ⇒ MC là tiếp tuyến của (O) (0,25đ). Vì H là trung điểm OA nên OH = R/2 ⇒ cos(∠BOH) = OH/OB = 1/2 ⇒ ∠BOH = 60° ⇒ ∠BOC = 120° (0,25đ).\nb) Trong ΔOBM vuông tại B có ∠BOM = 60° ⇒ BM = OB · tan 60° = 8√3 cm ⇒ S_OBMC = 2 · 1/2 · 8 · 8√3 = 64√3 (cm²) (0,25đ). S_quạt OBC = (π · 8² · 120)/360 = 64π/3 (cm²). Vậy diện tích phần tô đậm là S = S_OBMC − S_quạt OBC = 64√3 − 64π/3 (cm²) (0,25đ).",
    "explanation": "a) OA là trung trực của BC ⇒ MB = MC, OB = OC ⇒ ΔOBM = ΔOCM (c.c.c) ⇒ ∠OCM = ∠OBM = 90° ⇒ MC là tiếp tuyến của (O) (0,25đ). Vì H là trung điểm OA nên OH = R/2 ⇒ cos(∠BOH) = OH/OB = 1/2 ⇒ ∠BOH = 60° ⇒ ∠BOC = 120° (0,25đ).\nb) Trong ΔOBM vuông tại B có ∠BOM = 60° ⇒ BM = OB · tan 60° = 8√3 cm ⇒ S_OBMC = 2 · 1/2 · 8 · 8√3 = 64√3 (cm²) (0,25đ). S_quạt OBC = (π · 8² · 120)/360 = 64π/3 (cm²). Vậy diện tích phần tô đậm là S = S_OBMC − S_quạt OBC = 64√3 − 64π/3 (cm²) (0,25đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de08-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Nghiệm của phương trình $\\frac{x + 4}{x - 2} = 3$ là:",
    "options": [
      "A. $x = 2$",
      "B. $x = -5$",
      "C. $x = 1$",
      "D. $x = 5$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$x\\ne2$; $x+4=3x-6\\Rightarrow x=5$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Phương trình nào sau đây không có nghiệm (1; 1)?",
    "options": [
      "A. $x + y = 2$",
      "B. $2x - y = 1$",
      "C. $3x + 2y = 6$",
      "D. $5x - 5y = 0$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$3\\cdot1+2\\cdot1=5\\ne6$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Tìm a để hệ $\\left\\{ \\begin{matrix} ax + y = 5 \\\\ 2x - y = 1 \\end{matrix} \\right.$ có nghiệm là (2; 3):",
    "options": [
      "A. $a = 2$",
      "B. $a = 1$",
      "C. $a = -1$",
      "D. $a = 3$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Thay $(2;3)$ vào phương trình đầu: $2a+3=5\\Rightarrow a=1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de08-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Cho a < b < 0. Khẳng định nào sau đây đúng?",
    "options": [
      "A. $-a > -b > 0$",
      "B. $2a > 2b$",
      "C. $a + 1 > b + 1$",
      "D. $a - b > 0$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Nhân chuỗi $a<b<0$ với $-1$ được $-a>-b>0$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình 4x − 1 ≥ 3x + 5 là:",
    "options": [
      "A. $x \\le  6$",
      "B. $x > 6$",
      "C. $x < 6$",
      "D. $x \\ge  6$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$4x-1\\ge3x+5\\Rightarrow x\\ge6$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de08-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt{2} \\cdot \\sqrt{18}$ bằng:",
    "options": [
      "A. $36$",
      "B. $9$",
      "C. $6$",
      "D. $12$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$\\sqrt{2\\cdot18}=6$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Với x ≥ 0, rút gọn biểu thức $\\sqrt{9x^{2}} + 2x$ được:",
    "options": [
      "A. $5x$",
      "B. $11x$",
      "C. $-x$",
      "D. $3x$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$\\sqrt{9x^2}=3x$ khi $x\\ge0$; tổng bằng $5x$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại C. Tỉ số lượng giác cot A bằng:",
    "options": [
      "A. $\\frac{BC}{AC}$",
      "B. $\\frac{AC}{BC}$",
      "C. $\\frac{AC}{AB}$",
      "D. $\\frac{BC}{AB}$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$\\cot A=AC/BC$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác MNP vuông tại M có MN = 6 cm, MP = 8 cm. Độ dài đường cao MH ứng với cạnh huyền NP là:",
    "options": [
      "A. $10$ cm",
      "B. $2,4$ cm",
      "C. $5$ cm",
      "D. $4,8$ cm"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$NP=10$ cm; từ diện tích $MH=MN\\cdot MP/NP=4,8$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de08-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Số trục đối xứng của một đường tròn là:",
    "options": [
      "A. Vô số.",
      "B. $1$",
      "C. $2$",
      "D. $4$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Mọi đường kính nằm trên một trục đối xứng, nên có vô số trục.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Hai đường tròn (O; 6 cm) và (O'; 2 cm) có OO' = 8 cm. Tiếp tuyến chung trong của hai đường tròn đi qua điểm tiếp xúc có tính chất:",
    "options": [
      "A. Cắt OO' tại trung điểm.",
      "B. $Song song$ với OO'.",
      "C. Vuông góc với OO'.",
      "D. Trùng với OO'."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Tiếp tuyến chung tại tiếp điểm vuông góc với đường nối hai tâm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de08-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Một đồng hồ chỉ đúng 4 giờ. Khi đó góc ở tâm tạo bởi kim giờ và kim phút có số đo bằng:",
    "options": [
      "A. $90^\\circ$",
      "B. $120^\\circ$",
      "C. $150^\\circ$",
      "D. $60^\\circ$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Mỗi vạch giờ ứng với $30^\\circ$, nên góc là $4\\cdot30^\\circ=120^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de08-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho hai số thực m < n và xét bất phương trình 2x + 3 < 9. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "2m < 2n.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $m<n\\Rightarrow2m<2n$ và $m-n<0$. $2x+3<9\\Leftrightarrow x<3$, có đúng hai nghiệm nguyên dương 1 và 2."
      },
      {
        "id": "b",
        "statement": "m − n > 0.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $m<n\\Rightarrow2m<2n$ và $m-n<0$. $2x+3<9\\Leftrightarrow x<3$, có đúng hai nghiệm nguyên dương 1 và 2."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 2x + 3 < 9 là x > 3.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $m<n\\Rightarrow2m<2n$ và $m-n<0$. $2x+3<9\\Leftrightarrow x<3$, có đúng hai nghiệm nguyên dương 1 và 2."
      },
      {
        "id": "d",
        "statement": "Có đúng 2 số nguyên dương thỏa mãn bất phương trình 2x + 3 < 9.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. $m<n\\Rightarrow2m<2n$ và $m-n<0$. $2x+3<9\\Leftrightarrow x<3$, có đúng hai nghiệm nguyên dương 1 và 2."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Sai; d) Đúng. $m<n\\Rightarrow2m<2n$ và $m-n<0$. $2x+3<9\\Leftrightarrow x<3$, có đúng hai nghiệm nguyên dương 1 và 2.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de08-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; R = 6 cm) và điểm A nằm ngoài (O) với OA = 12 cm. Kẻ tiếp tuyến AB với (O) (B là tiếp điểm). Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "OB ⊥ AB tại B.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OB\\perp AB$; $AB=\\sqrt{12^2-6^2}=6\\sqrt3$ cm. $\\widehat{OAB}=30^\\circ$. Hai đường tròn bán kính 6, khoảng cách tâm 12, tiếp xúc ngoài, không cắt nhau."
      },
      {
        "id": "b",
        "statement": "Độ dài đoạn thẳng AB bằng 6√3 cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $OB\\perp AB$; $AB=\\sqrt{12^2-6^2}=6\\sqrt3$ cm. $\\widehat{OAB}=30^\\circ$. Hai đường tròn bán kính 6, khoảng cách tâm 12, tiếp xúc ngoài, không cắt nhau."
      },
      {
        "id": "c",
        "statement": "Số đo góc ∠OAB bằng 60°.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. $OB\\perp AB$; $AB=\\sqrt{12^2-6^2}=6\\sqrt3$ cm. $\\widehat{OAB}=30^\\circ$. Hai đường tròn bán kính 6, khoảng cách tâm 12, tiếp xúc ngoài, không cắt nhau."
      },
      {
        "id": "d",
        "statement": "Đường tròn tâm A bán kính 6 cm cắt đường tròn (O) tại hai điểm phân biệt.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $OB\\perp AB$; $AB=\\sqrt{12^2-6^2}=6\\sqrt3$ cm. $\\widehat{OAB}=30^\\circ$. Hai đường tròn bán kính 6, khoảng cách tâm 12, tiếp xúc ngoài, không cắt nhau."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Đúng; c) Sai; d) Sai. $OB\\perp AB$; $AB=\\sqrt{12^2-6^2}=6\\sqrt3$ cm. $\\widehat{OAB}=30^\\circ$. Hai đường tròn bán kính 6, khoảng cách tâm 12, tiếp xúc ngoài, không cắt nhau.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de08-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{225} - \\sqrt[3]{125}$.",
    "shortAnswerKey": "10",
    "explanation": "A = 15 − 5 = 10.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de08-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(2 - \\sqrt{6})}^{2}} + 2 - \\sqrt{6}$.",
    "shortAnswerKey": "0",
    "explanation": "Vì √6 > 2 nên B = (√6 − 2) + 2 − √6 = 0.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de08-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag8-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/f472c8a9b3135c71bc.png",
        "alt": "Hình minh họa Câu 17, đề 8"
      }
    ],
    "type": "short_answer",
    "prompt": "Từ hai điểm A và B trên mặt đất thẳng hàng và cùng phía với chân tháp H (B nằm giữa A và H), cách nhau 120 m, người ta nhìn lên đỉnh tháp P theo góc nâng lần lượt là 30° và 60° (hình vẽ). Tính chiều cao h của tháp theo mét (làm tròn đến hàng phần mười).",
    "shortAnswerKey": "103,9",
    "explanation": "Ta có ΔPAB cân tại B (∠PBA = 120°, ∠BAP = 30° ⇒ ∠APB = 30°) nên PB = AB = 120 m. Suy ra h = PB · sin 60° = 60√3 ≈ 103,9 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de08-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag8-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/fe3ed3db9348fe9dc7.png",
        "alt": "Hình minh họa Câu 18, đề 8"
      }
    ],
    "type": "short_answer",
    "prompt": "Cần gạt nước kính chắn gió ô tô quay quanh tâm O một góc 120° (hình vẽ). Phần cao su gạt nước nằm từ khoảng cách r = 10 cm đến R = 50 cm tính từ tâm O. Tính diện tích phần mặt kính được gạt sạch theo cm² (lấy π ≈ 3,14 và làm tròn đến hàng đơn vị).",
    "shortAnswerKey": "2512",
    "explanation": "S = (120/360) · π(50² − 10²) = 1/3 · π · 2400 = 800π ≈ 800 · 3,14 = 2512 (cm²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de08-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $\\frac{x - 2}{x + 3} = \\frac{1}{2}$.",
    "essaySolution": "• ĐKXĐ: x ≠ −3 (0,15đ).\n• Quy đồng khử mẫu: 2(x − 2) = x + 3 ⇔ x = 7 (TMĐK) (0,25đ).\n• Kết luận: x = 7 (0,1đ).",
    "explanation": "• ĐKXĐ: x ≠ −3 (0,15đ).\n• Quy đồng khử mẫu: 2(x − 2) = x + 3 ⇔ x = 7 (TMĐK) (0,25đ).\n• Kết luận: x = 7 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de08-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = \\frac{\\sqrt{x}}{\\sqrt{x} + 2} + \\frac{2}{\\sqrt{x} + 2}$ (với x ≥ 0), rồi tính giá trị của P khi x = 9.",
    "essaySolution": "$P=\\frac{\\sqrt x+2}{\\sqrt x+2}=1$. Tại $x=9$, $P=1$.",
    "explanation": "$P=\\frac{\\sqrt x+2}{\\sqrt x+2}=1$. Tại $x=9$, $P=1$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de08-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một đoàn khách du lịch gồm 45 người đi tham quan bằng thuyền. Tổng số tiền mua vé cho cả đoàn là 3 750 000 đồng. Biết giá vé mỗi người lớn là 90 000 đồng, mỗi trẻ em là 60 000 đồng. Hỏi trong đoàn có bao nhiêu người lớn và bao nhiêu trẻ em?",
    "essaySolution": "• Gọi x, y là số người lớn và số trẻ em (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: x + y = 45 và 90 000x + 60 000y = 3 750 000 ⇔ 3x + 2y = 125 (0,3đ).\n• Giải hệ: x = 35; y = 10 (TMĐK) (0,35đ).\n• Kết luận: Đoàn có 35 người lớn và 10 trẻ em (0,15đ).",
    "explanation": "• Gọi x, y là số người lớn và số trẻ em (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: x + y = 45 và 90 000x + 60 000y = 3 750 000 ⇔ 3x + 2y = 125 (0,3đ).\n• Giải hệ: x = 35; y = 10 (TMĐK) (0,35đ).\n• Kết luận: Đoàn có 35 người lớn và 10 trẻ em (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de08-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 8 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag8-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/3cb2d43105ef4df51f.png",
        "alt": "Hình minh họa Bài 4, đề 8"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; R = 6 cm) và điểm M nằm ngoài đường tròn sao cho hai tiếp tuyến MA, MB vuông góc với nhau tại M (A, B là các tiếp điểm).\na) (0,5 điểm) Chứng minh tứ giác OAMB là hình vuông.\nb) (0,5 điểm) Vẽ cung tròn tâm M bán kính R = 6 cm nằm bên trong hình vuông OAMB (hình vẽ). Tính diện tích phần hình \"chiếc lá\" (phần tô đậm) giới hạn bởi cung nhỏ AB của (O) và cung tròn tâm M (kết quả viết theo π).",
    "essaySolution": "a) Tứ giác OAMB có ∠OAM = ∠OBM = ∠AMB = 90° nên là hình chữ nhật, lại có OA = OB = R = 6 cm nên OAMB là hình vuông cạnh 6 cm (0,5đ).\nb) Dây AB chia \"chiếc lá\" thành hai hình viên phân bằng nhau, mỗi hình viên phân ứng với cung 90° của đường tròn bán kính R = 6 cm (0,15đ). Diện tích một hình viên phân là S_vp = (π·6²·90)/360 − 1/2·6·6 = 9π − 18 (cm²) (0,2đ). Vậy diện tích phần tô đậm là S = 2(9π − 18) = 18π − 36 (cm²) (0,15đ).",
    "explanation": "a) Tứ giác OAMB có ∠OAM = ∠OBM = ∠AMB = 90° nên là hình chữ nhật, lại có OA = OB = R = 6 cm nên OAMB là hình vuông cạnh 6 cm (0,5đ).\nb) Dây AB chia \"chiếc lá\" thành hai hình viên phân bằng nhau, mỗi hình viên phân ứng với cung 90° của đường tròn bán kính R = 6 cm (0,15đ). Diện tích một hình viên phân là S_vp = (π·6²·90)/360 − 1/2·6·6 = 9π − 18 (cm²) (0,2đ). Vậy diện tích phần tô đậm là S = 2(9π − 18) = 18π − 36 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de09-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Điều kiện xác định của phương trình $\\frac{2}{x - 3} = \\frac{1}{x + 1}$ là:",
    "options": [
      "A. $x \\ne  3$",
      "B. $x \\ne  3$ và $x \\ne  -1$",
      "C. $x \\ne  -1$",
      "D. $x = 3$ và $x = -1$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$x-3\\ne0,x+1\\ne0\\Rightarrow x\\ne3,-1$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Cặp số (2; –1) là nghiệm của phương trình bậc nhất hai ẩn nào sau đây?",
    "options": [
      "A. $x + y = 3$",
      "B. $2x + y = 5$",
      "C. $3x - 2y = 8$",
      "D. $x - 3y = 1$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$3\\cdot2-2(-1)=8$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} 3x + y = 7 \\\\ x - y = 1 \\end{matrix} \\right.$ có nghiệm (x₀; y₀). Giá trị của biểu thức ${x_0}^{2} + {y_0}^{2}$ là:",
    "options": [
      "A. $10$",
      "B. $8$",
      "C. $4$",
      "D. $5$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Giải hệ được $x=2,y=1$, tổng bình phương bằng 5.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de09-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Bất đẳng thức nào sau đây diễn tả đúng khẳng định “số a nhỏ hơn hoặc bằng 7”?",
    "options": [
      "A. $a \\le  7$",
      "B. $a < 7$",
      "C. $a \\ge  7$",
      "D. $a > 7$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "“Nhỏ hơn hoặc bằng” được viết $a\\le7$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Nghiệm của bất phương trình $5x - 3 > 2x + 9$ là:",
    "options": [
      "A. $x > 2$",
      "B. $x > 4$",
      "C. $x < 4$",
      "D. $x \\ge  4$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$3x>12\\Rightarrow x>4$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de09-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt[3]{27} + \\sqrt{64}$ bằng:",
    "options": [
      "A. $11$",
      "B. $9$",
      "C. $13$",
      "D. $7$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$3+8=11$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Với $a < 0$, biểu thức $\\sqrt{9a^{2}}$ bằng:",
    "options": [
      "A. $3a$",
      "B. $9a$",
      "C. $-9a$",
      "D. $-3a$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$\\sqrt{9a^2}=3|a|=-3a$ vì $a<0$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Trong tam giác MNP vuông tại M, tỉ số lượng giác cos N bằng:",
    "options": [
      "A. $\\frac{MP}{NP}$",
      "B. $\\frac{MN}{MP}$",
      "C. $\\frac{MN}{NP}$",
      "D. $\\frac{NP}{MN}$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$\\cos N=MN/NP$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có AB = 6 cm, ∠B = 60°. Độ dài cạnh AC là:",
    "options": [
      "A. $6$ cm",
      "B. $3\\sqrt{3}$ cm.",
      "C. $2\\sqrt{3}$ cm.",
      "D. $6\\sqrt{3}$ cm."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$AC=AB\\tan B=6\\sqrt3$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de09-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Cho đường tròn (O; 7 cm) và điểm M thỏa mãn OM = 5 cm. Vị trí của điểm M đối với đường tròn (O) là:",
    "options": [
      "A. Nằm trên đường tròn.",
      "B. Nằm trong đường tròn.",
      "C. Nằm ngoài đường tròn.",
      "D. Trùng tâm O."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$OM=5<7$ nên $M$ nằm trong đường tròn.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 9 cm) và (O'; 4 cm). Nếu OO' = 5 cm thì vị trí tương đối của hai đường tròn là:",
    "options": [
      "A. Cắt nhau.",
      "B. Tiếp xúc ngoài.",
      "C. Tiếp xúc trong.",
      "D. Ngoài nhau."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$OO\\prime=9-4=5$ cm nên tiếp xúc trong.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de09-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O) lấy ba điểm A, B, C sao cho góc ở tâm ∠AOB = 80° và ∠BOC = 50° (tia OB nằm giữa hai tia OA, OC). Số đo cung nhỏ AC bằng:",
    "options": [
      "A. $130^\\circ$",
      "B. $30^\\circ$",
      "C. $40^\\circ$",
      "D. $100^\\circ$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Tia $OB$ nằm giữa nên $\\widehat{AOC}=80^\\circ+50^\\circ=130^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de09-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho hai số thực x, y thỏa mãn x < y và bất phương trình $3x - 6 \\leq 0$. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "x + 5 < y + 5.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng 5 giữ chiều, nhân với $-2$ đổi chiều. $3x-6\\le0\\Leftrightarrow x\\le2$. Kết hợp $x<2$ thì số nguyên lớn nhất là 1."
      },
      {
        "id": "b",
        "statement": "–2x < –2y.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Cộng 5 giữ chiều, nhân với $-2$ đổi chiều. $3x-6\\le0\\Leftrightarrow x\\le2$. Kết hợp $x<2$ thì số nguyên lớn nhất là 1."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 3x – 6 ≤ 0 là x ≤ 2.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. Cộng 5 giữ chiều, nhân với $-2$ đổi chiều. $3x-6\\le0\\Leftrightarrow x\\le2$. Kết hợp $x<2$ thì số nguyên lớn nhất là 1."
      },
      {
        "id": "d",
        "statement": "Số nguyên lớn nhất thỏa mãn đồng thời 3x – 6 ≤ 0 và x < 2 là x = 2.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Cộng 5 giữ chiều, nhân với $-2$ đổi chiều. $3x-6\\le0\\Leftrightarrow x\\le2$. Kết hợp $x<2$ thì số nguyên lớn nhất là 1."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. Cộng 5 giữ chiều, nhân với $-2$ đổi chiều. $3x-6\\le0\\Leftrightarrow x\\le2$. Kết hợp $x<2$ thì số nguyên lớn nhất là 1.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de09-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; 4 cm) và đường thẳng a. Gọi d là khoảng cách từ O đến a. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu d = 4 cm thì đường thẳng a tiếp xúc với (O).",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Khoảng cách bằng 4 thì tiếp xúc, bằng 6 thì không giao. Khi $d=2$, dây dài $2\\sqrt{4^2-2^2}=4\\sqrt3$ cm. Với $OP=8$, góc $AOB=120^\\circ$, không phải $60^\\circ$."
      },
      {
        "id": "b",
        "statement": "Nếu d = 6 cm thì đường thẳng a cắt (O) tại hai điểm phân biệt.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. Khoảng cách bằng 4 thì tiếp xúc, bằng 6 thì không giao. Khi $d=2$, dây dài $2\\sqrt{4^2-2^2}=4\\sqrt3$ cm. Với $OP=8$, góc $AOB=120^\\circ$, không phải $60^\\circ$."
      },
      {
        "id": "c",
        "statement": "Nếu d = 2 cm thì độ dài dây cung cắt bởi a trên (O) bằng 4√3 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. Khoảng cách bằng 4 thì tiếp xúc, bằng 6 thì không giao. Khi $d=2$, dây dài $2\\sqrt{4^2-2^2}=4\\sqrt3$ cm. Với $OP=8$, góc $AOB=120^\\circ$, không phải $60^\\circ$."
      },
      {
        "id": "d",
        "statement": "Từ một điểm P cách O một đoạn 8 cm kẻ hai tiếp tuyến PA, PB với (O), khi đó góc AOB bằng 60°.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. Khoảng cách bằng 4 thì tiếp xúc, bằng 6 thì không giao. Khi $d=2$, dây dài $2\\sqrt{4^2-2^2}=4\\sqrt3$ cm. Với $OP=8$, góc $AOB=120^\\circ$, không phải $60^\\circ$."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. Khoảng cách bằng 4 thì tiếp xúc, bằng 6 thì không giao. Khi $d=2$, dây dài $2\\sqrt{4^2-2^2}=4\\sqrt3$ cm. Với $OP=8$, góc $AOB=120^\\circ$, không phải $60^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de09-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{49} - \\sqrt[3]{125} + \\sqrt{9}$.",
    "shortAnswerKey": "5",
    "explanation": "A = 7 – 5 + 3 = 5.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de09-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Rút gọn và tính giá trị biểu thức $B = \\frac{1}{\\sqrt{5} - 2} - \\frac{1}{\\sqrt{5} + 2}$.",
    "shortAnswerKey": "4",
    "explanation": "B = (√5 + 2) – (√5 – 2) = 4.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de09-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag9-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/0ac29cd8f1b508d2ea.png",
        "alt": "Hình minh họa Câu 17, đề 9"
      }
    ],
    "type": "short_answer",
    "prompt": "Một chiếc thang dài 5 m tựa vào một bức tường thẳng đứng, chân thang đặt cách chân tường 2,2 m (hình vẽ). Tính góc tạo bởi chiếc thang và mặt đất (làm tròn kết quả đến độ).",
    "shortAnswerKey": "64",
    "explanation": "cos α = 2,2 / 5 = 0,44 ⇒ α ≈ 63,9° ≈ 64°.",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de09-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag9-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/8f9f4a7833c4ad71fb.png",
        "alt": "Hình minh họa Câu 18, đề 9"
      }
    ],
    "type": "short_answer",
    "prompt": "Một chiếc quạt giấy khi xòe hết ra tạo thành hình quạt tròn bán kính 24 cm, góc ở tâm bằng 150° (hình vẽ). Tính diện tích phần giấy hình quạt tròn đó theo đơn vị cm² (lấy π ≈ 3,14 và làm tròn đến hàng đơn vị).",
    "shortAnswerKey": "754",
    "explanation": "S = (π · 24² · 150) / 360 = 240π ≈ 240 · 3,14 = 753,6 ≈ 754 (cm²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de09-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $x^{2} - 9 + (x - 3)(2x + 1) = 0$.",
    "essaySolution": "• Phân tích nhân tử: (x – 3)(x + 3) + (x – 3)(2x + 1) = 0 ⇔ (x – 3)(3x + 4) = 0 (0,25đ).\n• Giải từng nhân tử: x = 3 hoặc x = –4/3 (0,25đ).",
    "explanation": "• Phân tích nhân tử: (x – 3)(x + 3) + (x – 3)(2x + 1) = 0 ⇔ (x – 3)(3x + 4) = 0 (0,25đ).\n• Giải từng nhân tử: x = 3 hoặc x = –4/3 (0,25đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de09-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $P = (\\frac{1}{\\sqrt{x} - 1} + \\frac{1}{\\sqrt{x} + 1}) \\cdot \\frac{x - 1}{2}$ (với $x \\geq 0, x \\neq 1$), rồi tính giá trị của P khi $x = 16$.",
    "essaySolution": "$P=\\frac{2\\sqrt x}{x-1}\\cdot\\frac{x-1}{2}=\\sqrt x$. Tại $x=16$, $P=4$.",
    "explanation": "$P=\\frac{2\\sqrt x}{x-1}\\cdot\\frac{x-1}{2}=\\sqrt x$. Tại $x=16$, $P=4$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de09-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Hai đội công nhân cùng làm chung một đoạn đường thì hoàn thành trong 12 ngày. Nếu đội thứ nhất làm một mình trong 4 ngày rồi nghỉ và đội thứ hai làm tiếp trong 6 ngày thì cả hai đội làm được $\\frac{2}{5}$ công việc. Hỏi nếu làm riêng thì mỗi đội hoàn thành công việc đó trong bao nhiêu ngày?",
    "essaySolution": "• Gọi x, y (ngày) là thời gian làm riêng hoàn thành của đội 1, đội 2 (x, y > 12) (0,2đ).\n• Lập hệ: 1/x + 1/y = 1/12 và 4/x + 6/y = 2/5 (0,3đ).\n• Giải hệ (đặt u = 1/x, v = 1/y): u = 1/20, v = 1/30 ⇒ x = 20, y = 30 (TMĐK) (0,35đ).\n• Kết luận: Đội 1 làm riêng hết 20 ngày, đội 2 làm riêng hết 30 ngày (0,15đ).",
    "explanation": "• Gọi x, y (ngày) là thời gian làm riêng hoàn thành của đội 1, đội 2 (x, y > 12) (0,2đ).\n• Lập hệ: 1/x + 1/y = 1/12 và 4/x + 6/y = 2/5 (0,3đ).\n• Giải hệ (đặt u = 1/x, v = 1/y): u = 1/20, v = 1/30 ⇒ x = 20, y = 30 (TMĐK) (0,35đ).\n• Kết luận: Đội 1 làm riêng hết 20 ngày, đội 2 làm riêng hết 30 ngày (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de09-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 9 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag9-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/4ad72b2b6c4bfef711.png",
        "alt": "Hình minh họa Bài 4, đề 9"
      }
    ],
    "type": "essay",
    "prompt": "Cho hai đường tròn đồng tâm (O; 4 cm) và (O; 8 cm). Lấy điểm M thuộc đường tròn (O; 8 cm), kẻ tiếp tuyến MA với đường tròn (O; 4 cm) (A là tiếp điểm). Tia MA cắt đường tròn (O; 8 cm) tại B (B khác M).\na) (0,5 điểm) Chứng minh A là trung điểm của MB và tính độ dài đoạn thẳng MB.\nb) (0,5 điểm) Tính diện tích phần hình phẳng nằm trong tam giác OMB và nằm bên ngoài đường tròn (O; 4 cm) (phần tô đậm trên hình vẽ, kết quả viết theo $\\pi$ và căn thức).",
    "essaySolution": "a) MA là tiếp tuyến của (O; 4 cm) ⇒ OA ⊥ MB. Trong (O; 8 cm) có OA ⊥ MB nên A là trung điểm MB (0,25đ). ΔOAM vuông tại A có MA = √(8² – 4²) = 4√3 cm ⇒ MB = 2MA = 8√3 cm (0,25đ).\nb) cos(MOA) = OA/OM = 4/8 = 1/2 ⇒ ∠MOA = 60° ⇒ ∠MOB = 120° (0,2đ). S_ΔOMB = 1/2 · OA · MB = 1/2 · 4 · 8√3 = 16√3 (cm²). Phần (O; 4 cm) nằm trong ΔOMB là hình quạt góc 120°: S_quạt = (π · 4² · 120)/360 = 16π/3 (cm²). Vậy S_tô đậm = 16√3 – 16π/3 (cm²) (0,3đ).",
    "explanation": "a) MA là tiếp tuyến của (O; 4 cm) ⇒ OA ⊥ MB. Trong (O; 8 cm) có OA ⊥ MB nên A là trung điểm MB (0,25đ). ΔOAM vuông tại A có MA = √(8² – 4²) = 4√3 cm ⇒ MB = 2MA = 8√3 cm (0,25đ).\nb) cos(MOA) = OA/OM = 4/8 = 1/2 ⇒ ∠MOA = 60° ⇒ ∠MOB = 120° (0,2đ). S_ΔOMB = 1/2 · OA · MB = 1/2 · 4 · 8√3 = 16√3 (cm²). Phần (O; 4 cm) nằm trong ΔOMB là hình quạt góc 120°: S_quạt = (π · 4² · 120)/360 = 16π/3 (cm²). Vậy S_tô đậm = 16√3 – 16π/3 (cm²) (0,3đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de10-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Nghiệm của phương trình $(4x + 8)(x - 5) = 0$ là:",
    "options": [
      "A. $x = -2$ hoặc $x = 5$",
      "B. $x = 2$ hoặc $x = -5$",
      "C. $x = -2$ hoặc $x = -5$",
      "D. $x = 2$ hoặc $x = 5$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$4x+8=0$ hoặc $x-5=0$, nên $x=-2$ hoặc $x=5$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Phương trình nào sau đây là phương trình bậc nhất hai ẩn?",
    "options": [
      "A. $x^2 + y = 1$",
      "B. $2x - 5y = 7$",
      "C. $xy + 3 = 0$",
      "D. $0x + 0y = 4$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Chỉ $2x-5y=7$ có dạng bậc nhất hai ẩn.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} 2x + 3y = 12 \\\\ 2x - y = 4 \\end{matrix} \\right.$ có nghiệm duy nhất là:",
    "options": [
      "A. $(2; 3)$",
      "B. $(4; 2)$",
      "C. $(3; 2)$",
      "D. $(1; 3)$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Trừ hai phương trình được $4y=8$; $y=2,x=3$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de10-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Nếu $a > b$ thì bất đẳng thức nào sau đây đúng?",
    "options": [
      "A. $-3a > -3b$",
      "B. $3a > 3b$",
      "C. $a - 4 < b - 4$",
      "D. $2a + 1 < 2b + 1$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Nhân với số dương 3 giữ nguyên chiều.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Số nguyên nhỏ nhất thỏa mãn bất phương trình $4x - 5 > 7$ là:",
    "options": [
      "A. $x = 2$",
      "B. $x = 3$",
      "C. $x = 5$",
      "D. $x = 4$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$4x>12\\Rightarrow x>3$; số nguyên nhỏ nhất là 4.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de10-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Căn bậc ba của –64 bằng:",
    "options": [
      "A. $4$",
      "B. $-8$",
      "C. $-4$",
      "D. $8$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$(-4)^3=-64$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Điều kiện xác định của biểu thức $\\sqrt{2x - 6}$ là:",
    "options": [
      "A. $x \\ge  3$",
      "B. $x > 3$",
      "C. $x \\le  3$",
      "D. $x \\ge  -3$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$2x-6\\ge0\\Rightarrow x\\ge3$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sin 35{^\\circ} - \\cos 55{^\\circ}$ bằng:",
    "options": [
      "A. $1$",
      "B. $2 \\sin 35^\\circ$",
      "C. $0,5$",
      "D. $0$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$\\sin35^\\circ=\\cos55^\\circ$ nên hiệu bằng 0.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác DEF vuông tại D có DE = 8 cm, DF = 6 cm. Giá trị của tan E bằng:",
    "options": [
      "A. $\\frac{4}{3}$",
      "B. $\\frac{3}{5}$",
      "C. $\\frac{3}{4}$",
      "D. $\\frac{4}{5}$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$\\tan E=DF/DE=6/8=3/4$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de10-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Đường tròn có tất cả bao nhiêu trục đối xứng?",
    "options": [
      "A. Vô số.",
      "B. $1$",
      "C. $2$",
      "D. $4$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Đường tròn có vô số trục đối xứng.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 6 cm) và (O'; 5 cm). Nếu OO' = 13 cm thì số điểm chung của hai đường tròn là:",
    "options": [
      "A. $2$",
      "B. $1$",
      "C. Vô số.",
      "D. $0$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$13>6+5=11$ nên không có điểm chung.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de10-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Cho hai điểm M, N nằm trên đường tròn (O) sao cho số đo cung nhỏ MN bằng 110°. Số đo góc ở tâm ∠MON là:",
    "options": [
      "A. $55^\\circ$",
      "B. $110^\\circ$",
      "C. $220^\\circ$",
      "D. $70^\\circ$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Góc ở tâm bằng số đo cung nhỏ tương ứng, tức $110^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de10-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho hai số thực m, n thỏa mãn m ≥ n và bất phương trình $2 - 5x < 12$. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "m – 3 ≥ n – 3.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng cùng số hoặc nhân với 4 giữ chiều. $2-5x<12\\Leftrightarrow x>-2$, nên số nguyên âm duy nhất là $-1$. Do đó ý d đúng."
      },
      {
        "id": "b",
        "statement": "4m + 1 ≥ 4n + 1.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. Cộng cùng số hoặc nhân với 4 giữ chiều. $2-5x<12\\Leftrightarrow x>-2$, nên số nguyên âm duy nhất là $-1$. Do đó ý d đúng."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 2 – 5x < 12 là x < –2.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Sai. Cộng cùng số hoặc nhân với 4 giữ chiều. $2-5x<12\\Leftrightarrow x>-2$, nên số nguyên âm duy nhất là $-1$. Do đó ý d đúng."
      },
      {
        "id": "d",
        "statement": "Không có số nguyên âm nào nhỏ hơn –1 thỏa mãn bất phương trình 2 – 5x < 12.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Đúng. Cộng cùng số hoặc nhân với 4 giữ chiều. $2-5x<12\\Leftrightarrow x>-2$, nên số nguyên âm duy nhất là $-1$. Do đó ý d đúng."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Đúng; c) Sai; d) Đúng. Cộng cùng số hoặc nhân với 4 giữ chiều. $2-5x<12\\Leftrightarrow x>-2$, nên số nguyên âm duy nhất là $-1$. Do đó ý d đúng.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de10-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; 5 cm) và đường thẳng d có khoảng cách từ O đến d là h. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu h < 5 cm thì đường thẳng d cắt (O) tại hai điểm phân biệt.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $h<5$ thì có hai điểm chung. Tiếp xúc đòi hỏi $h=5$, không phải 10. Khi $h=4$, dây dài $2\\sqrt{25-16}=6$ cm. $KT=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "b",
        "statement": "Nếu d tiếp xúc với (O) thì h = 10 cm.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $h<5$ thì có hai điểm chung. Tiếp xúc đòi hỏi $h=5$, không phải 10. Khi $h=4$, dây dài $2\\sqrt{25-16}=6$ cm. $KT=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "c",
        "statement": "Nếu h = 4 cm thì dây cung của (O) nằm trên d có độ dài bằng 6 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $h<5$ thì có hai điểm chung. Tiếp xúc đòi hỏi $h=5$, không phải 10. Khi $h=4$, dây dài $2\\sqrt{25-16}=6$ cm. $KT=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "d",
        "statement": "Qua điểm K cách O một đoạn 10 cm kẻ tiếp tuyến KT với (O), khi đó KT = 5√2 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $h<5$ thì có hai điểm chung. Tiếp xúc đòi hỏi $h=5$, không phải 10. Khi $h=4$, dây dài $2\\sqrt{25-16}=6$ cm. $KT=\\sqrt{100-25}=5\\sqrt3$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $h<5$ thì có hai điểm chung. Tiếp xúc đòi hỏi $h=5$, không phải 10. Khi $h=4$, dây dài $2\\sqrt{25-16}=6$ cm. $KT=\\sqrt{100-25}=5\\sqrt3$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de10-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{12} \\cdot \\sqrt{3} - \\sqrt[3]{216}$.",
    "shortAnswerKey": "0",
    "explanation": "A = √36 – 6 = 6 – 6 = 0.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de10-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $B = \\sqrt{{(3 - \\sqrt{7})}^{2}} + \\sqrt{7}$.",
    "shortAnswerKey": "3",
    "explanation": "Vì 3 > √7 nên B = |3 – √7| + √7 = 3 – √7 + √7 = 3.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de10-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag10-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/03ea71702e4bf3c812.png",
        "alt": "Hình minh họa Câu 17, đề 10"
      }
    ],
    "type": "short_answer",
    "prompt": "Một cột cờ cao 8 m đổ bóng xuống mặt đất dài 11,5 m (hình vẽ). Tính góc tạo bởi tia nắng mặt trời và mặt đất (làm tròn kết quả đến độ).",
    "shortAnswerKey": "35",
    "explanation": "tan α = 8 / 11,5 ≈ 0,6957 ⇒ α ≈ 34,8° ≈ 35°.",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de10-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag10-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/39313976ff2ac180e4.png",
        "alt": "Hình minh họa Câu 18, đề 10"
      }
    ],
    "type": "short_answer",
    "prompt": "Một đĩa CD hình vành khuyên có bán kính ngoài R = 6 cm và bán kính lỗ tròn ở tâm r = 0,8 cm (hình vẽ). Tính diện tích bề mặt đĩa CD đó theo đơn vị cm² (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "111,0",
    "explanation": "S = π(6² – 0,8²) = 35,36π ≈ 35,36 · 3,14 = 111,03 ≈ 111,0 (cm²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de10-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $\\frac{x + 2}{x - 1} = \\frac{5}{2}$.",
    "essaySolution": "• ĐKXĐ: x ≠ 1 (0,15đ).\n• Quy đồng khử mẫu: 2(x + 2) = 5(x – 1) ⇔ 3x = 9 ⇔ x = 3 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 3 (0,1đ).",
    "explanation": "• ĐKXĐ: x ≠ 1 (0,15đ).\n• Quy đồng khử mẫu: 2(x + 2) = 5(x – 1) ⇔ 3x = 9 ⇔ x = 3 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 3 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de10-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $Q = \\frac{x - 9}{\\sqrt{x} + 3} + 2\\sqrt{x}$ (với $x \\geq 0$), rồi tính giá trị của Q khi $x = 25$.",
    "essaySolution": "$Q=\\frac{(\\sqrt x-3)(\\sqrt x+3)}{\\sqrt x+3}+2\\sqrt x=3\\sqrt x-3$. Tại $x=25$, $Q=12$.",
    "explanation": "$Q=\\frac{(\\sqrt x-3)(\\sqrt x+3)}{\\sqrt x+3}+2\\sqrt x=3\\sqrt x-3$. Tại $x=25$, $Q=12$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de10-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một ca nô chạy xuôi dòng một khúc sông dài 60 km rồi chạy ngược dòng 48 km hết tổng cộng 5 giờ 30 phút. Nếu ca nô đó chạy xuôi dòng 48 km rồi chạy ngược dòng 64 km thì hết tổng cộng 6 giờ. Tính vận tốc riêng của ca nô và vận tốc dòng nước.",
    "essaySolution": "• Gọi x, y (km/h) là vận tốc riêng của ca nô và vận tốc dòng nước (x > y > 0) (0,2đ).\n• Lập hệ: 60/(x+y) + 48/(x–y) = 5,5 và 48/(x+y) + 64/(x–y) = 6 (0,3đ).\n• Giải hệ: x + y = 24 và x – y = 16 ⇒ x = 20, y = 4 (TMĐK) (0,35đ).\n• Kết luận: Vận tốc riêng của ca nô là 20 km/h, vận tốc dòng nước là 4 km/h (0,15đ).",
    "explanation": "• Gọi x, y (km/h) là vận tốc riêng của ca nô và vận tốc dòng nước (x > y > 0) (0,2đ).\n• Lập hệ: 60/(x+y) + 48/(x–y) = 5,5 và 48/(x+y) + 64/(x–y) = 6 (0,3đ).\n• Giải hệ: x + y = 24 và x – y = 16 ⇒ x = 20, y = 4 (TMĐK) (0,35đ).\n• Kết luận: Vận tốc riêng của ca nô là 20 km/h, vận tốc dòng nước là 4 km/h (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de10-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 10 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag10-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/2e1bdcf8aecef7ff73.png",
        "alt": "Hình minh họa Bài 4, đề 10"
      }
    ],
    "type": "essay",
    "prompt": "Cho nửa đường tròn (O; 5 cm) đường kính AB = 10 cm. Lấy điểm C trên nửa đường tròn sao cho AC = 6 cm. Tiếp tuyến tại A và tiếp tuyến tại C của nửa đường tròn cắt nhau tại D.\na) (0,5 điểm) Chứng minh OD ⊥ AC và tính độ dài BC, OD.\nb) (0,5 điểm) Vẽ hai nửa đường tròn đường kính AC và BC nằm về phía ngoài của tam giác ABC (hình vẽ). Chứng minh tổng diện tích hai hình trăng khuyết (phần tô đậm) đúng bằng diện tích tam giác ABC và tính giá trị đó.",
    "essaySolution": "a) ΔABC nội tiếp nửa đường tròn (O) đường kính AB ⇒ ∠ACB = 90° ⇒ BC = √(10² – 6²) = 8 cm (0,2đ). DA, DC là hai tiếp tuyến cắt nhau ⇒ DA = DC và OD là phân giác ∠AOC ⇒ OD ⊥ AC tại trung điểm H của AC. OH là đường trung bình ΔABC ⇒ OH = BC/2 = 4 cm. Xét ΔOCD vuông tại C có CH ⊥ OD: OD = OC²/OH = 25/4 = 6,25 cm (0,3đ).\nb) Ta có S_tô đậm = S_nửa(AC) + S_nửa(BC) + S_ΔABC – S_nửa(AB) (0,2đ). Vì AC² + BC² = AB² nên (π/8)AC² + (π/8)BC² = (π/8)AB², suy ra S_nửa(AC) + S_nửa(BC) = S_nửa(AB) (0,15đ). Do đó S_tô đậm = S_ΔABC = 1/2 · 6 · 8 = 24 (cm²) (0,15đ).",
    "explanation": "a) ΔABC nội tiếp nửa đường tròn (O) đường kính AB ⇒ ∠ACB = 90° ⇒ BC = √(10² – 6²) = 8 cm (0,2đ). DA, DC là hai tiếp tuyến cắt nhau ⇒ DA = DC và OD là phân giác ∠AOC ⇒ OD ⊥ AC tại trung điểm H của AC. OH là đường trung bình ΔABC ⇒ OH = BC/2 = 4 cm. Xét ΔOCD vuông tại C có CH ⊥ OD: OD = OC²/OH = 25/4 = 6,25 cm (0,3đ).\nb) Ta có S_tô đậm = S_nửa(AC) + S_nửa(BC) + S_ΔABC – S_nửa(AB) (0,2đ). Vì AC² + BC² = AB² nên (π/8)AC² + (π/8)BC² = (π/8)AB², suy ra S_nửa(AC) + S_nửa(BC) = S_nửa(AB) (0,15đ). Do đó S_tô đậm = S_ΔABC = 1/2 · 6 · 8 = 24 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de11-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Tổng các nghiệm của phương trình $(x - 4)(2x + 6) = 0$ là:",
    "options": [
      "A. $7$",
      "B. $-1$",
      "C. $1$",
      "D. $-7$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Nghiệm $4,-3$ có tổng 1.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Nghiệm tổng quát của phương trình $3x - y = 2$ là:",
    "options": [
      "A. $(x; 3x - 2)$ với $x \\in  \\mathbb R$",
      "B. $(x; 3x + 2)$ với $x \\in  \\mathbb R$",
      "C. $(x; 2 - 3x)$ với $x \\in  \\mathbb R$",
      "D. $(3y - 2; y)$ với $y \\in  \\mathbb R$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$3x-y=2\\Leftrightarrow y=3x-2$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Cho hệ phương trình $\\left\\{ \\begin{matrix} x + 2y = 5 \\\\ 3x - y = 1 \\end{matrix} \\right.$ có nghiệm (x₀; y₀). Giá trị của $x_0 - y_0$ là:",
    "options": [
      "A. $1$",
      "B. $-1$",
      "C. $3$",
      "D. $-3$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Giải hệ được $x=1,y=2$, nên hiệu bằng $-1$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de11-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Bất phương trình nào sau đây là bất phương trình bậc nhất một ẩn?",
    "options": [
      "A. $x^2 - 1 > 0$",
      "B. $0x + 5 \\le  0$",
      "C. $1/x + 2 > 0$",
      "D. $-4x + 7 \\ge  0$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Chỉ $-4x+7\\ge0$ có dạng bậc nhất một ẩn.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Giá trị nguyên lớn nhất của x thỏa mãn bất phương trình $7 - 2x > 1$ là:",
    "options": [
      "A. $x = 2$",
      "B. $x = 3$",
      "C. $x = 4$",
      "D. $x = 1$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$-2x>-6\\Rightarrow x<3$; số nguyên lớn nhất là 2.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de11-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt{81} : \\sqrt[3]{27}$ bằng:",
    "options": [
      "A. $27$",
      "B. $6$",
      "C. $9$",
      "D. $3$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$9/3=3$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Với $x \\geq 1$, biểu thức $\\sqrt{4{(x - 1)}^{2}}$ bằng:",
    "options": [
      "A. $2(1 - x)$",
      "B. $4(x - 1)$",
      "C. $2(x - 1)$",
      "D. $x - 1$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$2|x-1|=2(x-1)$ vì $x\\ge1$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Cho góc nhọn α có $\\tan \\alpha = \\frac{5}{12}$. Giá trị của cot α bằng:",
    "options": [
      "A. $\\frac{12}{5}$",
      "B. $\\frac{5}{13}$",
      "C. $\\frac{12}{13}$",
      "D. $\\frac{7}{12}$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$\\cot\\alpha=1/\\tan\\alpha=12/5$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác ABC vuông tại A có BC = 10 cm, ∠C = 30°. Độ dài cạnh AB bằng:",
    "options": [
      "A. $5\\sqrt{3}$ cm",
      "B. $5$ cm",
      "C. $10\\sqrt{3}$ cm",
      "D. $20$ cm"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$AB=BC\\sin C=10\\sin30^\\circ=5$ cm.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de11-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Cho đường tròn (O; 8 cm) và dây AB có độ dài bằng 16 cm. Phát biểu nào sau đây đúng?",
    "options": [
      "A. AB là tiếp tuyến của (O).",
      "B. AB không đi qua tâm O.",
      "C. Khoảng cách từ O đến AB bằng 8 cm.",
      "D. AB là đường kính của (O)."
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "Dây dài $2R=16$ cm là đường kính.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 7 cm) và (O'; 3 cm). Nếu OO' = 8 cm thì hai đường tròn:",
    "options": [
      "A. Tiếp xúc trong.",
      "B. Cắt nhau.",
      "C. Đựng nhau.",
      "D. Ngoài nhau."
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$7-3<8<7+3$ nên hai đường tròn cắt nhau.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de11-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Một đồng hồ đang chỉ đúng 4 giờ. Góc ở tâm tạo bởi kim giờ và kim phút lúc này có số đo bằng:",
    "options": [
      "A. $90^\\circ$",
      "B. $150^\\circ$",
      "C. $120^\\circ$",
      "D. $60^\\circ$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$4\\cdot30^\\circ=120^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de11-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho bất phương trình $3x + 4 \\geq x - 2$ và hai số a, b thỏa mãn a > b. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "a – 7 > b – 7.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $a>b\\Rightarrow a-7>b-7$ và $-5a<-5b$. $3x+4\\ge x-2\\Leftrightarrow x\\ge-3$; số nguyên nhỏ hơn $-3$ không thỏa mãn."
      },
      {
        "id": "b",
        "statement": "–5a > –5b.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $a>b\\Rightarrow a-7>b-7$ và $-5a<-5b$. $3x+4\\ge x-2\\Leftrightarrow x\\ge-3$; số nguyên nhỏ hơn $-3$ không thỏa mãn."
      },
      {
        "id": "c",
        "statement": "Nghiệm của bất phương trình 3x + 4 ≥ x – 2 là x ≥ –3.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $a>b\\Rightarrow a-7>b-7$ và $-5a<-5b$. $3x+4\\ge x-2\\Leftrightarrow x\\ge-3$; số nguyên nhỏ hơn $-3$ không thỏa mãn."
      },
      {
        "id": "d",
        "statement": "Mọi giá trị nguyên âm nhỏ hơn –3 đều là nghiệm của bất phương trình trên.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $a>b\\Rightarrow a-7>b-7$ và $-5a<-5b$. $3x+4\\ge x-2\\Leftrightarrow x\\ge-3$; số nguyên nhỏ hơn $-3$ không thỏa mãn."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $a>b\\Rightarrow a-7>b-7$ và $-5a<-5b$. $3x+4\\ge x-2\\Leftrightarrow x\\ge-3$; số nguyên nhỏ hơn $-3$ không thỏa mãn.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de11-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; 9 cm) và đường thẳng d. Gọi h là khoảng cách từ O đến d. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu h > 9 cm thì đường thẳng d và (O) không có điểm chung.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $h>9$ không giao; $h=9$ tiếp xúc. $MA=\\sqrt{15^2-9^2}=12$ cm. Dây dài 18 cm là đường kính, nên khoảng cách đến tâm bằng 0."
      },
      {
        "id": "b",
        "statement": "Nếu h = 9 cm thì đường thẳng d cắt (O) tại hai điểm phân biệt.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $h>9$ không giao; $h=9$ tiếp xúc. $MA=\\sqrt{15^2-9^2}=12$ cm. Dây dài 18 cm là đường kính, nên khoảng cách đến tâm bằng 0."
      },
      {
        "id": "c",
        "statement": "Từ điểm M cách O một đoạn 15 cm kẻ tiếp tuyến MA với (O), khi đó MA = 12 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $h>9$ không giao; $h=9$ tiếp xúc. $MA=\\sqrt{15^2-9^2}=12$ cm. Dây dài 18 cm là đường kính, nên khoảng cách đến tâm bằng 0."
      },
      {
        "id": "d",
        "statement": "Nếu d cắt (O) theo một dây cung dài 18 cm thì h = 9 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $h>9$ không giao; $h=9$ tiếp xúc. $MA=\\sqrt{15^2-9^2}=12$ cm. Dây dài 18 cm là đường kính, nên khoảng cách đến tâm bằng 0."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $h>9$ không giao; $h=9$ tiếp xúc. $MA=\\sqrt{15^2-9^2}=12$ cm. Dây dài 18 cm là đường kính, nên khoảng cách đến tâm bằng 0.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de11-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{2} \\cdot \\sqrt{18} + \\sqrt[3]{8}$.",
    "shortAnswerKey": "8",
    "explanation": "A = √36 + 2 = 6 + 2 = 8.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de11-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Rút gọn và tính giá trị biểu thức $B = \\frac{\\sqrt{12} - \\sqrt{3}}{\\sqrt{3}} + \\sqrt[3]{27}$.",
    "shortAnswerKey": "4",
    "explanation": "B = (2√3 – √3)/√3 + 3 = 1 + 3 = 4.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de11-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag11-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/2673085cb572aed846.png",
        "alt": "Hình minh họa Câu 17, đề 11"
      }
    ],
    "type": "short_answer",
    "prompt": "Từ đỉnh một ngọn hải đăng cao 40 m so với mực nước biển, người ta nhìn thấy một con tàu với góc hạ 18° so với phương ngang (hình vẽ). Hỏi con tàu cách chân hải đăng bao nhiêu mét (làm tròn đến hàng đơn vị)?",
    "shortAnswerKey": "123",
    "explanation": "d = 40 / tan 18° ≈ 40 / 0,3249 ≈ 123,1 ≈ 123 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de11-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag11-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/7088b5f477e7728cd2.png",
        "alt": "Hình minh họa Câu 18, đề 11"
      }
    ],
    "type": "short_answer",
    "prompt": "Một bồn hoa hình tròn có đường kính 6 m, người ta làm một hàng rào uốn cong theo một cung tròn có góc ở tâm 240° (hình vẽ). Tính chiều dài hàng rào cong đó theo đơn vị mét (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "12,6",
    "explanation": "R = 3 m; l = (π · 3 · 240)/180 = 4π ≈ 12,56 ≈ 12,6 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de11-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $\\frac{3}{x + 1} - \\frac{1}{x - 2} = 0$.",
    "essaySolution": "• ĐKXĐ: x ≠ –1 và x ≠ 2 (0,15đ).\n• Quy đồng khử mẫu: 3(x – 2) – (x + 1) = 0 ⇔ 2x = 7 ⇔ x = 3,5 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 3,5 (0,1đ).",
    "explanation": "• ĐKXĐ: x ≠ –1 và x ≠ 2 (0,15đ).\n• Quy đồng khử mẫu: 3(x – 2) – (x + 1) = 0 ⇔ 2x = 7 ⇔ x = 3,5 (TMĐK) (0,25đ).\n• Kết luận: Nghiệm của phương trình là x = 3,5 (0,1đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de11-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $M = \\frac{\\sqrt{x} + 1}{\\sqrt{x} - 1} - \\frac{4\\sqrt{x}}{x - 1}$ (với $x \\geq 0, x \\neq 1$), rồi tính giá trị của M khi $x = 9$.",
    "essaySolution": "$M=\\frac{(\\sqrt x+1)^2-4\\sqrt x}{x-1}=\\frac{(\\sqrt x-1)^2}{(\\sqrt x-1)(\\sqrt x+1)}=\\frac{\\sqrt x-1}{\\sqrt x+1}$. Tại $x=9$, $M=1/2$.",
    "explanation": "$M=\\frac{(\\sqrt x+1)^2-4\\sqrt x}{x-1}=\\frac{(\\sqrt x-1)^2}{(\\sqrt x-1)(\\sqrt x+1)}=\\frac{\\sqrt x-1}{\\sqrt x+1}$. Tại $x=9$, $M=1/2$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de11-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một mảnh vườn hình chữ nhật có chu vi bằng 80 m. Nếu tăng chiều dài thêm 5 m và giảm chiều rộng đi 3 m thì diện tích mảnh vườn giảm đi 15 m². Tính chiều dài và chiều rộng ban đầu của mảnh vườn.",
    "essaySolution": "• Gọi x, y (m) là chiều dài, chiều rộng ban đầu (x > y > 3) (0,2đ).\n• Lập hệ: 2(x + y) = 80 ⇒ x + y = 40; (x + 5)(y – 3) = xy – 15 ⇒ –3x + 5y = 0 (0,3đ).\n• Giải hệ: x = 25, y = 15 (TMĐK) (0,35đ).\n• Kết luận: Chiều dài 25 m, chiều rộng 15 m (0,15đ).",
    "explanation": "• Gọi x, y (m) là chiều dài, chiều rộng ban đầu (x > y > 3) (0,2đ).\n• Lập hệ: 2(x + y) = 80 ⇒ x + y = 40; (x + 5)(y – 3) = xy – 15 ⇒ –3x + 5y = 0 (0,3đ).\n• Giải hệ: x = 25, y = 15 (TMĐK) (0,35đ).\n• Kết luận: Chiều dài 25 m, chiều rộng 15 m (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de11-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 11 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag11-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/d8dd7785a8d1d48653.png",
        "alt": "Hình minh họa Bài 4, đề 11"
      }
    ],
    "type": "essay",
    "prompt": "Cho hai đường tròn (O; 9 cm) và (O'; 3 cm) tiếp xúc ngoài tại A. Kẻ tiếp tuyến chung ngoài BC của hai đường tròn (B ∈ (O), C ∈ (O')).\na) (0,5 điểm) Tính độ dài đoạn tiếp tuyến chung ngoài BC và số đo góc ∠BOO'.\nb) (0,5 điểm) Tính diện tích phần hình phẳng giới hạn bởi tiếp tuyến BC và hai cung nhỏ AB, AC của hai đường tròn (phần tô đậm trên hình vẽ, kết quả viết theo $\\pi$ và căn thức).",
    "essaySolution": "a) Kẻ O'H ⊥ OB tại H ⇒ O'HBC là hình chữ nhật ⇒ BC = O'H, BH = O'C = 3 cm ⇒ OH = 9 – 3 = 6 cm. Có OO' = 9 + 3 = 12 cm ⇒ BC = O'H = √(12² – 6²) = 6√3 (cm) (0,3đ). cos(BOO') = OH/OO' = 6/12 = 1/2 ⇒ ∠BOO' = 60° (0,2đ).\nb) Hình thang vuông OBCO' có S_OBCO' = (9 + 3)·6√3 / 2 = 36√3 (cm²). Ta có ∠CO'O = 180° – 60° = 120° (0,15đ). S_quạt OAB = (π·9²·60)/360 = 27π/2 (cm²); S_quạt O'AC = (π·3²·120)/360 = 3π (cm²) (0,2đ). Vậy S_tô đậm = 36√3 – 27π/2 – 3π = 36√3 – 33π/2 (cm²) (0,15đ).",
    "explanation": "a) Kẻ O'H ⊥ OB tại H ⇒ O'HBC là hình chữ nhật ⇒ BC = O'H, BH = O'C = 3 cm ⇒ OH = 9 – 3 = 6 cm. Có OO' = 9 + 3 = 12 cm ⇒ BC = O'H = √(12² – 6²) = 6√3 (cm) (0,3đ). cos(BOO') = OH/OO' = 6/12 = 1/2 ⇒ ∠BOO' = 60° (0,2đ).\nb) Hình thang vuông OBCO' có S_OBCO' = (9 + 3)·6√3 / 2 = 36√3 (cm²). Ta có ∠CO'O = 180° – 60° = 120° (0,15đ). S_quạt OAB = (π·9²·60)/360 = 27π/2 (cm²); S_quạt O'AC = (π·3²·120)/360 = 3π (cm²) (0,2đ). Vậy S_tô đậm = 36√3 – 27π/2 – 3π = 36√3 – 33π/2 (cm²) (0,15đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-de12-cau01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 1",
    "type": "mcq",
    "prompt": "Phương trình $x(x + 3) = 0$ có tập nghiệm là:",
    "options": [
      "A. $S = {0; 3}$",
      "B. $S = {3}$",
      "C. $S = {-3}$",
      "D. $S = {0; -3}$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$x=0$ hoặc $x=-3$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 2",
    "type": "mcq",
    "prompt": "Đường thẳng biểu diễn tất cả các nghiệm của phương trình $0x + 2y = 6$ là:",
    "options": [
      "A. Đường thẳng x = 3.",
      "B. Đường thẳng y = –3.",
      "C. Đường thẳng y = 3.",
      "D. Đường thẳng y = 2x."
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$2y=6\\Rightarrow y=3$.",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 3",
    "type": "mcq",
    "prompt": "Hệ phương trình $\\left\\{ \\begin{matrix} 4x - y = 5 \\\\ 2x + y = 7 \\end{matrix} \\right.$ có nghiệm (x₀; y₀). Giá trị của $x_0 + y_0$ là:",
    "options": [
      "A. $5$",
      "B. $4$",
      "C. $6$",
      "D. $3$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "Cộng hai phương trình được $6x=12$, nên $x=2,y=3$, tổng bằng 5.",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de12-cau04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 4",
    "type": "mcq",
    "prompt": "Cho $x \\leq y$, bất đẳng thức nào sau đây luôn đúng?",
    "options": [
      "A. $x + 2 > y + 2$",
      "B. $-x \\le  -y$",
      "C. $5x - 1 \\le  5y - 1$",
      "D. $2x > 2y$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "Nhân với 5 rồi trừ 1 giữ nguyên chiều.",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau05",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 5",
    "type": "mcq",
    "prompt": "Tập nghiệm của bất phương trình $6 - 3x \\geq 0$ là:",
    "options": [
      "A. $x \\ge  2$",
      "B. $x \\le  2$",
      "C. $x \\le  -2$",
      "D. $x \\ge  -2$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$-3x\\ge-6\\Rightarrow x\\le2$.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de12-cau06",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 6",
    "type": "mcq",
    "prompt": "Giá trị của biểu thức $\\sqrt{169} - \\sqrt[3]{64}$ bằng:",
    "options": [
      "A. $17$",
      "B. $5$",
      "C. $9$",
      "D. $7$"
    ],
    "correctOptionIndex": 2,
    "defaultPoints": 0.25,
    "explanation": "$13-4=9$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau07",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 7",
    "type": "mcq",
    "prompt": "Với $a \\geq 0$, rút gọn biểu thức $\\sqrt{25a} - \\sqrt{4a}$ ta được:",
    "options": [
      "A. $21\\sqrt{a}$",
      "B. $7\\sqrt{a}$",
      "C. $5\\sqrt{a}$",
      "D. $3\\sqrt{a}$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$5\\sqrt a-2\\sqrt a=3\\sqrt a$.",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau08",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 8",
    "type": "mcq",
    "prompt": "Trong tam giác ABC vuông tại A, đẳng thức nào sau đây đúng?",
    "options": [
      "A. $AB = BC \\cdot  \\tan C$",
      "B. $AB = BC \\cdot  \\sin C$",
      "C. $AB = AC \\cdot  \\cos B$",
      "D. $AC = BC \\cdot  \\sin C$"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "$\\sin C=AB/BC\\Rightarrow AB=BC\\sin C$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau09",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 9",
    "type": "mcq",
    "prompt": "Cho tam giác PQR vuông tại P có PQ = 7 cm, QR = 25 cm. Giá trị của cos Q bằng:",
    "options": [
      "A. $\\frac{7}{25}$",
      "B. $\\frac{24}{25}$",
      "C. $\\frac{7}{24}$",
      "D. $\\frac{24}{7}$"
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$\\cos Q=PQ/QR=7/25$.",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de12-cau10",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 10",
    "type": "mcq",
    "prompt": "Cho đường tròn (O; 10 cm) và dây CD không đi qua tâm. Độ dài dây CD có thể bằng:",
    "options": [
      "A. $22$ cm",
      "B. $16$ cm",
      "C. $20$ cm",
      "D. $24$ cm"
    ],
    "correctOptionIndex": 1,
    "defaultPoints": 0.25,
    "explanation": "Dây không qua tâm có độ dài nhỏ hơn đường kính 20 cm; chỉ 16 cm phù hợp.",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau11",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 11",
    "type": "mcq",
    "prompt": "Cho hai đường tròn (O; 10 cm) và (O'; 4 cm). Nếu OO' = 6 cm thì vị trí tương đối của hai đường tròn là:",
    "options": [
      "A. Tiếp xúc trong.",
      "B. Tiếp xúc ngoài.",
      "C. Cắt nhau.",
      "D. Đựng nhau."
    ],
    "correctOptionIndex": 0,
    "defaultPoints": 0.25,
    "explanation": "$OO\\prime=10-4=6$ cm nên tiếp xúc trong.",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "difficulty": "TH"
  },
  {
    "id": "ag2627-de12-cau12",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 12",
    "type": "mcq",
    "prompt": "Trên đường tròn (O) lấy hai điểm A, B sao cho góc ở tâm ∠AOB = 75°. Số đo cung lớn AB bằng:",
    "options": [
      "A. $75^\\circ$",
      "B. $105^\\circ$",
      "C. $295^\\circ$",
      "D. $285^\\circ$"
    ],
    "correctOptionIndex": 3,
    "defaultPoints": 0.25,
    "explanation": "$360^\\circ-75^\\circ=285^\\circ$.",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "NB"
  },
  {
    "id": "ag2627-de12-cau13",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 13",
    "type": "true_false",
    "prompt": "Cho bất phương trình $4x - 8 < 2x + 2$. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Chuyển vế ta được 4x – 2x < 2 + 8.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $4x-8<2x+2\\Leftrightarrow2x<10\\Leftrightarrow x<5$. Số nguyên lớn nhất là 4; có bốn nghiệm nguyên dương 1,2,3,4."
      },
      {
        "id": "b",
        "statement": "Bất phương trình tương đương với 2x > 10.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $4x-8<2x+2\\Leftrightarrow2x<10\\Leftrightarrow x<5$. Số nguyên lớn nhất là 4; có bốn nghiệm nguyên dương 1,2,3,4."
      },
      {
        "id": "c",
        "statement": "Số nguyên lớn nhất thỏa mãn bất phương trình là x = 4.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $4x-8<2x+2\\Leftrightarrow2x<10\\Leftrightarrow x<5$. Số nguyên lớn nhất là 4; có bốn nghiệm nguyên dương 1,2,3,4."
      },
      {
        "id": "d",
        "statement": "Có đúng 5 số nguyên dương thỏa mãn bất phương trình trên.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $4x-8<2x+2\\Leftrightarrow2x<10\\Leftrightarrow x<5$. Số nguyên lớn nhất là 4; có bốn nghiệm nguyên dương 1,2,3,4."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $4x-8<2x+2\\Leftrightarrow2x<10\\Leftrightarrow x<5$. Số nguyên lớn nhất là 4; có bốn nghiệm nguyên dương 1,2,3,4.",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de12-cau14",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 14",
    "type": "true_false",
    "prompt": "Cho đường tròn (O; 10 cm) và đường thẳng Δ. Gọi d là khoảng cách từ O đến Δ. Xét tính đúng sai của các khẳng định sau:",
    "tfStatements": [
      {
        "id": "a",
        "statement": "Nếu d = 10 cm thì Δ là tiếp tuyến của đường tròn (O).",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Đúng. $d=10$ tiếp xúc, $d=8<10$ cắt đường tròn. Khi $d=6$, dây dài $2\\sqrt{100-36}=16$ cm. $MT=10\\sqrt3$ cm, chu vi $OMT=30+10\\sqrt3$ cm."
      },
      {
        "id": "b",
        "statement": "Nếu d = 8 cm thì Δ không cắt đường tròn (O).",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Sai. $d=10$ tiếp xúc, $d=8<10$ cắt đường tròn. Khi $d=6$, dây dài $2\\sqrt{100-36}=16$ cm. $MT=10\\sqrt3$ cm, chu vi $OMT=30+10\\sqrt3$ cm."
      },
      {
        "id": "c",
        "statement": "Nếu d = 6 cm thì Δ cắt (O) theo một dây cung dài 16 cm.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Đúng. $d=10$ tiếp xúc, $d=8<10$ cắt đường tròn. Khi $d=6$, dây dài $2\\sqrt{100-36}=16$ cm. $MT=10\\sqrt3$ cm, chu vi $OMT=30+10\\sqrt3$ cm."
      },
      {
        "id": "d",
        "statement": "Từ điểm M cách O một đoạn 20 cm kẻ tiếp tuyến MT với (O), khi đó chu vi ΔOMT bằng 30 + 10√2 cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Sai. $d=10$ tiếp xúc, $d=8<10$ cắt đường tròn. Khi $d=6$, dây dài $2\\sqrt{100-36}=16$ cm. $MT=10\\sqrt3$ cm, chu vi $OMT=30+10\\sqrt3$ cm."
      }
    ],
    "defaultPoints": 1,
    "explanation": "a) Đúng; b) Sai; c) Đúng; d) Sai. $d=10$ tiếp xúc, $d=8<10$ cắt đường tròn. Khi $d=6$, dây dài $2\\sqrt{100-36}=16$ cm. $MT=10\\sqrt3$ cm, chu vi $OMT=30+10\\sqrt3$ cm.",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-de12-cau15",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 15",
    "type": "short_answer",
    "prompt": "Tính giá trị biểu thức $A = \\sqrt{100} - \\sqrt{25} + \\sqrt[3]{1000}$.",
    "shortAnswerKey": "15",
    "explanation": "A = 10 – 5 + 10 = 15.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "difficulty": "NB",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de12-cau16",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 16",
    "type": "short_answer",
    "prompt": "Rút gọn và tính giá trị biểu thức $B = \\sqrt{2}(\\sqrt{8} + \\sqrt{18})$.",
    "shortAnswerKey": "10",
    "explanation": "B = √2 · (2√2 + 3√2) = √2 · 5√2 = 10.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "shortAnswerTolerance": 0
  },
  {
    "id": "ag2627-de12-cau17",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 17",
    "images": [
      {
        "id": "ag12-17-0",
        "dataUrl": "/assets/ck1-an-giang-2627/bd4aaa2f9dffc7396d.png",
        "alt": "Hình minh họa Câu 17, đề 12"
      }
    ],
    "type": "short_answer",
    "prompt": "Một người thả diều với sợi dây căng thẳng dài 65 m, dây diều hợp với phương ngang một góc 52°. Biết tay cầm diều cách mặt đất 1,2 m (hình vẽ). Tính độ cao của con diều so với mặt đất (làm tròn đến hàng phần mười).",
    "shortAnswerKey": "52,4",
    "explanation": "h = 1,2 + 65 · sin 52° ≈ 1,2 + 51,22 = 52,42 ≈ 52,4 (m).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de12-cau18",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Câu 18",
    "images": [
      {
        "id": "ag12-18-0",
        "dataUrl": "/assets/ck1-an-giang-2627/48474cea19c062ada0.png",
        "alt": "Hình minh họa Câu 18, đề 12"
      }
    ],
    "type": "short_answer",
    "prompt": "Một vòi phun nước tự động quay được một góc 135° với tầm phun xa 8 m (hình vẽ). Tính diện tích thảm cỏ được tưới nước theo đơn vị m² (lấy π ≈ 3,14 và làm tròn đến hàng phần mười).",
    "shortAnswerKey": "75,4",
    "explanation": "S = (π · 8² · 135)/360 = 24π ≈ 24 · 3,14 = 75,36 ≈ 75,4 (m²).",
    "defaultPoints": 0.5,
    "shortAnswerTolerance": 0,
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "difficulty": "VD",
    "isRealLife": true
  },
  {
    "id": "ag2627-de12-bai01",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 1",
    "type": "essay",
    "prompt": "Giải phương trình: $(3x - 6)(5x + 10) = 0$.",
    "essaySolution": "• Tách hai phương trình: 3x – 6 = 0 hoặc 5x + 10 = 0 (0,25đ).\n• Giải ra: x = 2 hoặc x = –2. Kết luận tập nghiệm S = {2; –2} (0,25đ).",
    "explanation": "• Tách hai phương trình: 3x – 6 = 0 hoặc 5x + 10 = 0 (0,25đ).\n• Giải ra: x = 2 hoặc x = –2. Kết luận tập nghiệm S = {2; –2} (0,25đ).",
    "defaultPoints": 0.5,
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "difficulty": "NB",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "NB",
        "points": 0.5
      }
    ]
  },
  {
    "id": "ag2627-de12-bai02",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 2",
    "type": "essay",
    "prompt": "Rút gọn biểu thức $N = \\frac{x - 4}{\\sqrt{x} - 2} - \\sqrt{4x}$ (với $x \\geq 0, x \\neq 4$), rồi tính giá trị của N khi $x = 25$.",
    "essaySolution": "$N=\\frac{(\\sqrt x-2)(\\sqrt x+2)}{\\sqrt x-2}-2\\sqrt x=2-\\sqrt x$. Tại $x=25$, $N=-3$.",
    "explanation": "$N=\\frac{(\\sqrt x-2)(\\sqrt x+2)}{\\sqrt x-2}-2\\sqrt x=2-\\sqrt x$. Tại $x=25$, $N=-3$.",
    "defaultPoints": 0.5,
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "difficulty": "TH",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "TH",
        "points": 0.5
      }
    ],
    "essayRubric": [
      {
        "step": "Rút gọn đúng, nêu được phép biến đổi hợp lệ trên điều kiện xác định.",
        "points": 0.35
      },
      {
        "step": "Thay giá trị thỏa điều kiện và tính đúng kết quả.",
        "points": 0.15
      }
    ]
  },
  {
    "id": "ag2627-de12-bai03",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 3",
    "type": "essay",
    "prompt": "Một công ty dùng 12 chiếc xe gồm hai loại: xe tải lớn chở được 5 tấn/chuyến và xe tải nhỏ chở được 3 tấn/chuyến để vận chuyển hết 46 tấn hàng (mỗi xe chỉ chở đúng 1 chuyến và chở đủ tải). Hỏi công ty đã sử dụng bao nhiêu xe mỗi loại?",
    "essaySolution": "• Gọi x, y (xe) lần lượt là số xe tải lớn và xe tải nhỏ (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: x + y = 12 và 5x + 3y = 46 (0,3đ).\n• Giải hệ: x = 5, y = 7 (TMĐK) (0,35đ).\n• Kết luận: Có 5 xe tải lớn và 7 xe tải nhỏ (0,15đ).",
    "explanation": "• Gọi x, y (xe) lần lượt là số xe tải lớn và xe tải nhỏ (x, y ∈ ℕ*) (0,2đ).\n• Lập hệ: x + y = 12 và 5x + 3y = 46 (0,3đ).\n• Giải hệ: x = 5, y = 7 (TMĐK) (0,35đ).\n• Kết luận: Có 5 xe tải lớn và 7 xe tải nhỏ (0,15đ).",
    "defaultPoints": 1,
    "isRealLife": true,
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "difficulty": "VD",
    "assessmentParts": [
      {
        "label": "toan-bai",
        "difficulty": "VD",
        "points": 1
      }
    ]
  },
  {
    "id": "ag2627-de12-bai04",
    "examType": "cuoi-hk1",
    "sourceTitle": "Đề ôn tập số 12 – Cuối HKI Toán 9 – An Giang 2026–2027",
    "sourceQuestionNumber": "Bài 4",
    "images": [
      {
        "id": "ag12-4-0",
        "dataUrl": "/assets/ck1-an-giang-2627/e50384a05b2eec437f.png",
        "alt": "Hình minh họa Bài 4, đề 12"
      }
    ],
    "type": "essay",
    "prompt": "Cho đường tròn (O; 10 cm) có hai đường kính AB và CD vuông góc với nhau. Tiếp tuyến tại D của (O) cắt các tia CA, CB lần lượt tại E và F.\na) (0,5 điểm) Chứng minh ΔCEF vuông cân tại C và tính độ dài đoạn thẳng EF.\nb) (0,5 điểm) Vẽ cung tròn AB tâm C, bán kính CA nằm bên trong đường tròn (O) (hình vẽ). Tính diện tích phần hình phẳng giới hạn bởi cung tròn AB vừa vẽ và nửa đường tròn ADB của (O) (phần tô đậm trên hình vẽ).",
    "essaySolution": "a) OA = OB = OC = 10 cm và CD ⊥ AB ⇒ ΔCAB vuông cân tại C ⇒ ∠ACB = 90° và ∠ACD = ∠BCD = 45°. Vì EF là tiếp tuyến tại D nên CD ⊥ EF. Trong ΔCEF có CD vừa là đường cao vừa là phân giác ⇒ ΔCEF cân tại C, lại có ∠ECF = 90° nên ΔCEF vuông cân tại C (0,3đ). CD là trung tuyến ứng với cạnh huyền EF ⇒ EF = 2CD = 2 · 20 = 40 (cm) (0,2đ).\nb) S_nửa(O) = 1/2 · π · 10² = 50π (cm²). Ta có CA = √(OC² + OA²) = 10√2 (cm), ∠ACB = 90° ⇒ S_quạt CAB = (π·(10√2)²·90)/360 = 50π (cm²); S_ΔCAB = 1/2 · (10√2)² = 100 (cm²) (0,3đ). Diện tích phần hình viên phân AB của (C) là S_vp = 50π – 100 (cm²). Vậy S_tô đậm = S_nửa(O) – S_vp = 50π – (50π – 100) = 100 (cm²) (0,2đ).",
    "explanation": "a) OA = OB = OC = 10 cm và CD ⊥ AB ⇒ ΔCAB vuông cân tại C ⇒ ∠ACB = 90° và ∠ACD = ∠BCD = 45°. Vì EF là tiếp tuyến tại D nên CD ⊥ EF. Trong ΔCEF có CD vừa là đường cao vừa là phân giác ⇒ ΔCEF cân tại C, lại có ∠ECF = 90° nên ΔCEF vuông cân tại C (0,3đ). CD là trung tuyến ứng với cạnh huyền EF ⇒ EF = 2CD = 2 · 20 = 40 (cm) (0,2đ).\nb) S_nửa(O) = 1/2 · π · 10² = 50π (cm²). Ta có CA = √(OC² + OA²) = 10√2 (cm), ∠ACB = 90° ⇒ S_quạt CAB = (π·(10√2)²·90)/360 = 50π (cm²); S_ΔCAB = 1/2 · (10√2)² = 100 (cm²) (0,3đ). Diện tích phần hình viên phân AB của (C) là S_vp = 50π – 100 (cm²). Vậy S_tô đậm = S_nửa(O) – S_vp = 50π – (50π – 100) = 100 (cm²) (0,2đ).",
    "defaultPoints": 1,
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "TH",
        "points": 0.5
      },
      {
        "label": "b",
        "difficulty": "VD",
        "points": 0.5
      }
    ],
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "difficulty": "VD"
  },
  {
    "id": "ag2627-dc-mcq-01",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Tất cả các nghiệm của phương trình $(x-5)(3x+6)=0$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 1",
    "defaultPoints": 0.25,
    "options": [
      "A. $x=5$",
      "B. $x=-2$",
      "C. $x=5$ hoặc $x=-2$",
      "D. $x=-5$ hoặc $x=2$"
    ],
    "correctOptionIndex": 2,
    "explanation": "Phương trình tích tương đương $x-5=0$ hoặc $3x+6=0$."
  },
  {
    "id": "ag2627-dc-mcq-02",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Điều kiện xác định của phương trình $\\frac{x+1}{x-7}-3=\\frac{2}{x+4}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 2",
    "defaultPoints": 0.25,
    "options": [
      "A. $x\\ne7$",
      "B. $x\\ne-4$",
      "C. $x\\ne7$ và $x\\ne-4$",
      "D. $x\\ne-7$ và $x\\ne4$"
    ],
    "correctOptionIndex": 2,
    "explanation": "Các mẫu thức phải khác 0."
  },
  {
    "id": "ag2627-dc-mcq-03",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Phương trình $\\frac{3}{x-2}+1=\\frac{x+4}{x-2}$ có:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 3",
    "defaultPoints": 0.25,
    "options": [
      "A. Nghiệm $x=3$",
      "B. Nghiệm $x=2$",
      "C. Nghiệm $x=-3$",
      "D. Vô nghiệm"
    ],
    "correctOptionIndex": 3,
    "explanation": "Với $x\\ne2$, khử mẫu được $3+x-2=x+4$, tức $1=4$ vô lí."
  },
  {
    "id": "ag2627-dc-mcq-04",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Phương trình nào sau đây là phương trình bậc nhất hai ẩn?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 4",
    "defaultPoints": 0.25,
    "options": [
      "A. $2x^2-y=5$",
      "B. $0x+0y=4$",
      "C. $3x-5y=11$",
      "D. $xy+2y=7$"
    ],
    "correctOptionIndex": 2,
    "explanation": "Chỉ $3x-5y=11$ có dạng $ax+by=c$, trong đó $a,b$ không đồng thời bằng 0."
  },
  {
    "id": "ag2627-dc-mcq-05",
    "chapterId": "chuong-1",
    "lessonId": "bai-1",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Cặp số $(3;-1)$ là nghiệm của phương trình nào?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 5",
    "defaultPoints": 0.25,
    "options": [
      "A. $2x+y=7$",
      "B. $x-3y=6$",
      "C. $4x+5y=17$",
      "D. $3x+2y=5$"
    ],
    "correctOptionIndex": 1,
    "explanation": "Thay vào được $3-3(-1)=6$."
  },
  {
    "id": "ag2627-dc-mcq-06",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Nghiệm của hệ $\\begin{cases}2x+y=7\\\\x-y=2\\end{cases}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 6",
    "defaultPoints": 0.25,
    "options": [
      "A. $(3;1)$",
      "B. $(1;3)$",
      "C. $(4;-1)$",
      "D. $(2;3)$"
    ],
    "correctOptionIndex": 0,
    "explanation": "Cộng hai phương trình được $3x=9$, suy ra $x=3,y=1$."
  },
  {
    "id": "ag2627-dc-mcq-07",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Cho $a<b$. Khẳng định nào luôn đúng?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 7",
    "defaultPoints": 0.25,
    "options": [
      "A. $a+5>b+5$",
      "B. $-3a<-3b$",
      "C. $4a-1<4b-1$",
      "D. $2-a<2-b$"
    ],
    "correctOptionIndex": 2,
    "explanation": "Nhân hai vế với 4 rồi cộng −1 giữ nguyên chiều bất đẳng thức."
  },
  {
    "id": "ag2627-dc-mcq-08",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Bất phương trình nào là bất phương trình bậc nhất một ẩn?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 8",
    "defaultPoints": 0.25,
    "options": [
      "A. $0x-7>0$",
      "B. $5x-8\\le0$",
      "C. $x^2+3x<2$",
      "D. $2x+y\\ge5$"
    ],
    "correctOptionIndex": 1,
    "explanation": "Hệ số của $x$ là $5\\ne0$."
  },
  {
    "id": "ag2627-dc-mcq-09",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Nghiệm của bất phương trình $-4x+12\\ge0$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 9",
    "defaultPoints": 0.25,
    "options": [
      "A. $x\\ge3$",
      "B. $x\\le3$",
      "C. $x\\ge-3$",
      "D. $x\\le-3$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$-4x\\ge-12\\Leftrightarrow x\\le3$."
  },
  {
    "id": "ag2627-dc-mcq-10",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Giá trị $x=-2$ là nghiệm của bất phương trình nào?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 10",
    "defaultPoints": 0.25,
    "options": [
      "A. $3x+1>0$",
      "B. $2x-5\\ge0$",
      "C. $-5x-4>2$",
      "D. $x+2>0$"
    ],
    "correctOptionIndex": 2,
    "explanation": "Thay $x=-2$ được $6>2$."
  },
  {
    "id": "ag2627-dc-mcq-11",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Căn bậc hai số học của 81 là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 11",
    "defaultPoints": 0.25,
    "options": [
      "A. $9$",
      "B. $-9$",
      "C. $9$ và $-9$",
      "D. $81$"
    ],
    "correctOptionIndex": 0,
    "explanation": "$9\\ge0$ và $9^2=81$."
  },
  {
    "id": "ag2627-dc-mcq-12",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Các căn bậc hai của 49 là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 12",
    "defaultPoints": 0.25,
    "options": [
      "A. $7$",
      "B. $-7$",
      "C. $7$ và $-7$",
      "D. $2401$"
    ],
    "correctOptionIndex": 2,
    "explanation": "$7^2=(-7)^2=49$."
  },
  {
    "id": "ag2627-dc-mcq-13",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Giá trị của $\\sqrt[3]{-64}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 13",
    "defaultPoints": 0.25,
    "options": [
      "A. $4$",
      "B. $-4$",
      "C. $-8$",
      "D. $8$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$(-4)^3=-64$."
  },
  {
    "id": "ag2627-dc-mcq-14",
    "chapterId": "chuong-3",
    "lessonId": "bai-8",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Giá trị của $\\sqrt{16\\cdot25}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 14",
    "defaultPoints": 0.25,
    "options": [
      "A. $9$",
      "B. $20$",
      "C. $40$",
      "D. $400$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$\\sqrt{16\\cdot25}=4\\cdot5=20$."
  },
  {
    "id": "ag2627-dc-mcq-15",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Rút gọn $\\sqrt{(3-\\sqrt{10})^2}$ được:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 15",
    "defaultPoints": 0.25,
    "options": [
      "A. $3-\\sqrt{10}$",
      "B. $\\sqrt{10}-3$",
      "C. $3+\\sqrt{10}$",
      "D. $-3-\\sqrt{10}$"
    ],
    "correctOptionIndex": 1,
    "explanation": "Vì $\\sqrt{10}>3$ nên $|3-\\sqrt{10}|=\\sqrt{10}-3$."
  },
  {
    "id": "ag2627-dc-mcq-16",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Điều kiện xác định của $\\sqrt{2x-10}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 16",
    "defaultPoints": 0.25,
    "options": [
      "A. $x\\ge5$",
      "B. $x>5$",
      "C. $x\\le5$",
      "D. $x\\ge-5$"
    ],
    "correctOptionIndex": 0,
    "explanation": "$2x-10\\ge0\\Leftrightarrow x\\ge5$."
  },
  {
    "id": "ag2627-dc-mcq-17",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Căn thức $\\sqrt[3]{x-7}$ xác định khi:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 17",
    "defaultPoints": 0.25,
    "options": [
      "A. $x\\ge7$",
      "B. $x\\ne7$",
      "C. $x>7$",
      "D. Mọi số thực x"
    ],
    "correctOptionIndex": 3,
    "explanation": "Căn bậc ba xác định với mọi số thực."
  },
  {
    "id": "ag2627-dc-mcq-18",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Với $x<0$, biểu thức $\\sqrt{9x^2}-2x$ bằng:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 18",
    "defaultPoints": 0.25,
    "options": [
      "A. $x$",
      "B. $5x$",
      "C. $-5x$",
      "D. $-x$"
    ],
    "correctOptionIndex": 2,
    "explanation": "$3|x|-2x=-3x-2x=-5x$."
  },
  {
    "id": "ag2627-dc-mcq-19",
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Trục căn thức ở mẫu của $\\frac{6}{\\sqrt3}$ được:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 19",
    "defaultPoints": 0.25,
    "options": [
      "A. $3\\sqrt3$",
      "B. $2\\sqrt3$",
      "C. $6\\sqrt3$",
      "D. $\\frac{\\sqrt3}{2}$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$\\frac6{\\sqrt3}=\\frac{6\\sqrt3}{3}=2\\sqrt3$."
  },
  {
    "id": "ag2627-dc-mcq-20",
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Giá trị của $\\sqrt{50}-3\\sqrt8+\\sqrt{18}$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 20",
    "defaultPoints": 0.25,
    "options": [
      "A. $2\\sqrt2$",
      "B. $4\\sqrt2$",
      "C. $8\\sqrt2$",
      "D. $14\\sqrt2$"
    ],
    "correctOptionIndex": 0,
    "explanation": "$(5-6+3)\\sqrt2=2\\sqrt2$."
  },
  {
    "id": "ag2627-dc-mcq-21",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Tam giác $ABC$ vuông tại $A$, $AB=6$ cm, $AC=8$ cm, $BC=10$ cm. Giá trị $\\sin B$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 21",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-1",
        "dataUrl": "/assets/ck1-an-giang-2627/3e2da42951ee400e32.png",
        "alt": "Hình 1 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $\\frac35$",
      "B. $\\frac45$",
      "C. $\\frac34$",
      "D. $\\frac43$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$\\sin B=AC/BC=8/10=4/5$."
  },
  {
    "id": "ag2627-dc-mcq-22",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Tam giác $DEF$ vuông tại $D$, $EF=12$ cm, $\\widehat E=35^\\circ$. Độ dài $DF$, làm tròn đến hàng phần mười, là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 22",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-2",
        "dataUrl": "/assets/ck1-an-giang-2627/e28bcf60a601ff7873.png",
        "alt": "Hình 2 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $6,9$ cm",
      "B. $9,8$ cm",
      "C. $8,4$ cm",
      "D. $7,2$ cm"
    ],
    "correctOptionIndex": 0,
    "explanation": "$DF=12\\sin35^\\circ\\approx6,9$ cm."
  },
  {
    "id": "ag2627-dc-mcq-23",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Một chiếc thang dài 5 m tựa vào tường thẳng đứng, tạo với mặt đất góc $60^\\circ$. Khoảng cách từ chân thang đến chân tường là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 23",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-3",
        "dataUrl": "/assets/ck1-an-giang-2627/c750252a4bdbbf5875.png",
        "alt": "Hình 3 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $2,5$ m",
      "B. $4,3$ m",
      "C. $5\\sqrt3$ m",
      "D. $3,5$ m"
    ],
    "correctOptionIndex": 0,
    "explanation": "$d=5\\cos60^\\circ=2,5$ m."
  },
  {
    "id": "ag2627-dc-mcq-24",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Hai đường tròn $(O;5\\text{ cm})$, $(O\\prime;3\\text{ cm})$ có $OO\\prime=8$ cm. Vị trí tương đối là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 24",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-4",
        "dataUrl": "/assets/ck1-an-giang-2627/c7f0bb04652f406a0f.jpeg",
        "alt": "Hình 4 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. Cắt nhau",
      "B. Ở ngoài nhau",
      "C. Tiếp xúc ngoài",
      "D. Tiếp xúc trong"
    ],
    "correctOptionIndex": 2,
    "explanation": "$OO\\prime=5+3$ nên tiếp xúc ngoài."
  },
  {
    "id": "ag2627-dc-mcq-25",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Đường tròn $(O)$ có $\\widehat{AOB}=110^\\circ$. Số đo cung lớn $AB$ là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 25",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-5",
        "dataUrl": "/assets/ck1-an-giang-2627/3315db14a8e6ae42b0.png",
        "alt": "Hình 5 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $110^\\circ$",
      "B. $250^\\circ$",
      "C. $70^\\circ$",
      "D. $220^\\circ$"
    ],
    "correctOptionIndex": 1,
    "explanation": "$360^\\circ-110^\\circ=250^\\circ$."
  },
  {
    "id": "ag2627-dc-mcq-26",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "type": "mcq",
    "difficulty": "NB",
    "prompt": "Đường thẳng $d$ tiếp xúc với $(O;R)$ tại $H$. Khẳng định đúng là:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 26",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-6",
        "dataUrl": "/assets/ck1-an-giang-2627/ba2414eee2ad40771c.png",
        "alt": "Hình 6 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $OH>R$",
      "B. $OH<R$",
      "C. $OH\\perp d$ và $OH=R$",
      "D. $d$ cắt đường tròn tại hai điểm"
    ],
    "correctOptionIndex": 2,
    "explanation": "Bán kính tới tiếp điểm vuông góc với tiếp tuyến."
  },
  {
    "id": "ag2627-dc-mcq-27",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Từ điểm $M$ ngoài $(O;4\\text{ cm})$, kẻ hai tiếp tuyến $MA,MB$, có $\\widehat{AMB}=60^\\circ$. Độ dài $OM$ bằng:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 27",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-7",
        "dataUrl": "/assets/ck1-an-giang-2627/9c6baf6d61ed390768.png",
        "alt": "Hình 7 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $4$ cm",
      "B. $6$ cm",
      "C. $8$ cm",
      "D. $4\\sqrt3$ cm"
    ],
    "correctOptionIndex": 2,
    "explanation": "$\\widehat{AMO}=30^\\circ$, $OM=OA/\\sin30^\\circ=8$ cm."
  },
  {
    "id": "ag2627-dc-mcq-28",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Diện tích hình quạt bán kính 6 cm, góc ở tâm $120^\\circ$ bằng:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 28",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-8",
        "dataUrl": "/assets/ck1-an-giang-2627/b71a84b2c2a943c1a6.png",
        "alt": "Hình 8 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $6\\pi$ cm²",
      "B. $12\\pi$ cm²",
      "C. $18\\pi$ cm²",
      "D. $24\\pi$ cm²"
    ],
    "correctOptionIndex": 1,
    "explanation": "$S=\\pi\\cdot6^2\\cdot120/360=12\\pi$ cm²."
  },
  {
    "id": "ag2627-dc-mcq-29",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Hình vành khuyên có bán kính ngoài 7 cm, bán kính trong 4 cm. Diện tích bằng:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 29",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-9",
        "dataUrl": "/assets/ck1-an-giang-2627/0df83b65a0e44f0179.png",
        "alt": "Hình 9 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $9\\pi$ cm²",
      "B. $11\\pi$ cm²",
      "C. $33\\pi$ cm²",
      "D. $65\\pi$ cm²"
    ],
    "correctOptionIndex": 2,
    "explanation": "$S=\\pi(49-16)=33\\pi$ cm²."
  },
  {
    "id": "ag2627-dc-mcq-30",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "mcq",
    "difficulty": "TH",
    "prompt": "Độ dài cung $80^\\circ$ của đường tròn bán kính 9 cm bằng:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "mcq – Câu 30",
    "defaultPoints": 0.25,
    "images": [
      {
        "id": "dc-hinh-10",
        "dataUrl": "/assets/ck1-an-giang-2627/b565e26fe5cab45ba8.png",
        "alt": "Hình 10 trong tài liệu ôn tập"
      }
    ],
    "options": [
      "A. $4\\pi$ cm",
      "B. $8\\pi$ cm",
      "C. $2\\pi$ cm",
      "D. $6\\pi$ cm"
    ],
    "correctOptionIndex": 0,
    "explanation": "$l=\\pi\\cdot9\\cdot80/180=4\\pi$ cm."
  },
  {
    "id": "ag2627-dc-true_false-01",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho phương trình $(2x-6)(x+4)=0$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 1",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Phương trình có dạng $A(x)B(x)=0$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Nghiệm là $3,-4$; tổng −1, tích −12."
      },
      {
        "id": "b",
        "statement": "$x=3$ là một nghiệm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Nghiệm là $3,-4$; tổng −1, tích −12."
      },
      {
        "id": "c",
        "statement": "Tổng các nghiệm bằng 1.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Nghiệm là $3,-4$; tổng −1, tích −12."
      },
      {
        "id": "d",
        "statement": "Tích các nghiệm bằng −12.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Nghiệm là $3,-4$; tổng −1, tích −12."
      }
    ],
    "explanation": "Nghiệm là $3,-4$; tổng −1, tích −12.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-02",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho phương trình $\\frac2{x-3}+\\frac1{x+1}=\\frac{3x-1}{(x-3)(x+1)}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 2",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Điều kiện xác định: $x\\ne3,-1$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Vế trái sau khử mẫu: $2(x+1)+(x-3)=3x-1$."
      },
      {
        "id": "b",
        "statement": "Mẫu chung là $(x-3)(x+1)$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Vế trái sau khử mẫu: $2(x+1)+(x-3)=3x-1$."
      },
      {
        "id": "c",
        "statement": "Khử mẫu thu được $3x-1=3x-1$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Vế trái sau khử mẫu: $2(x+1)+(x-3)=3x-1$."
      },
      {
        "id": "d",
        "statement": "Phương trình có vô số nghiệm thỏa $x\\ne3,-1$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Vế trái sau khử mẫu: $2(x+1)+(x-3)=3x-1$."
      }
    ],
    "explanation": "Vế trái sau khử mẫu: $2(x+1)+(x-3)=3x-1$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-03",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho hệ $\\begin{cases}3x+2y=12\\\\x-2y=4\\end{cases}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 3",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Đây là hệ hai phương trình bậc nhất hai ẩn.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$x=4,y=0$, nên $x_0^2-2y_0=16$."
      },
      {
        "id": "b",
        "statement": "Cộng từng vế được $4x=16$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$x=4,y=0$, nên $x_0^2-2y_0=16$."
      },
      {
        "id": "c",
        "statement": "Nghiệm duy nhất là $(4;0)$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$x=4,y=0$, nên $x_0^2-2y_0=16$."
      },
      {
        "id": "d",
        "statement": "Nghiệm $(x_0;y_0)$ thỏa $x_0^2-2y_0=12$.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$x=4,y=0$, nên $x_0^2-2y_0=16$."
      }
    ],
    "explanation": "$x=4,y=0$, nên $x_0^2-2y_0=16$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-04",
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "An mua 5 quyển vở A và 3 quyển vở B hết 69 nghìn đồng. Bình mua 3 quyển A và 4 quyển B hết 59 nghìn đồng. Gọi $x,y>0$ là giá mỗi quyển A,B (nghìn đồng).",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 4",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$5x+3y=69$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Giải hệ được $x=9,y=8$; mua 10 quyển mỗi loại hết 170 nghìn đồng."
      },
      {
        "id": "b",
        "statement": "$3x+4y=59$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Giải hệ được $x=9,y=8$; mua 10 quyển mỗi loại hết 170 nghìn đồng."
      },
      {
        "id": "c",
        "statement": "Vở A có giá 9 nghìn đồng.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Giải hệ được $x=9,y=8$; mua 10 quyển mỗi loại hết 170 nghìn đồng."
      },
      {
        "id": "d",
        "statement": "Mua 10 quyển mỗi loại hết 180 nghìn đồng.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Giải hệ được $x=9,y=8$; mua 10 quyển mỗi loại hết 170 nghìn đồng."
      }
    ],
    "explanation": "Giải hệ được $x=9,y=8$; mua 10 quyển mỗi loại hết 170 nghìn đồng.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-05",
    "chapterId": "chuong-2",
    "lessonId": "bai-5",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $a>b$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 5",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$a+10>b+10$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Nhân với số âm phải đổi chiều bất đẳng thức."
      },
      {
        "id": "b",
        "statement": "$-2a>-2b$.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Nhân với số âm phải đổi chiều bất đẳng thức."
      },
      {
        "id": "c",
        "statement": "$5a-3>5b-3$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Nhân với số âm phải đổi chiều bất đẳng thức."
      },
      {
        "id": "d",
        "statement": "$7-4a<7-4b$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Nhân với số âm phải đổi chiều bất đẳng thức."
      }
    ],
    "explanation": "Nhân với số âm phải đổi chiều bất đẳng thức.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-06",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho bất phương trình $3x-9<6$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 6",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Đây là bất phương trình bậc nhất một ẩn.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$x<5$, số nguyên dương lớn nhất là 4."
      },
      {
        "id": "b",
        "statement": "$x=4$ là một nghiệm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$x<5$, số nguyên dương lớn nhất là 4."
      },
      {
        "id": "c",
        "statement": "Tập nghiệm là $x<5$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$x<5$, số nguyên dương lớn nhất là 4."
      },
      {
        "id": "d",
        "statement": "Số nguyên dương lớn nhất thỏa mãn là 5.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$x<5$, số nguyên dương lớn nhất là 4."
      }
    ],
    "explanation": "$x<5$, số nguyên dương lớn nhất là 4.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-07",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho bất phương trình $5-2x\\le11$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 7",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Chuyển vế được $-2x\\le6$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Chia cho số âm phải đổi chiều."
      },
      {
        "id": "b",
        "statement": "Chia cho $-2$ được $x\\le-3$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Chia cho số âm phải đổi chiều."
      },
      {
        "id": "c",
        "statement": "Tập nghiệm là $x\\ge-3$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Chia cho số âm phải đổi chiều."
      },
      {
        "id": "d",
        "statement": "Mọi số tự nhiên đều là nghiệm.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Chia cho số âm phải đổi chiều."
      }
    ],
    "explanation": "Chia cho số âm phải đổi chiều.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-08",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Một chuyến xe được phép chở tổng khối lượng tài xế và hàng tối đa 3500 kg. Tài xế nặng 70 kg, mỗi thùng hàng nặng 45 kg; gọi $x$ là số thùng.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 8",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Tổng khối lượng là $45x+70$ kg.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Giới hạn nguyên là 76 thùng. Đã làm rõ giả thiết tổng khối lượng để tránh nhầm với tải trọng hàng."
      },
      {
        "id": "b",
        "statement": "Điều kiện là $45x+70\\le3500$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Giới hạn nguyên là 76 thùng. Đã làm rõ giả thiết tổng khối lượng để tránh nhầm với tải trọng hàng."
      },
      {
        "id": "c",
        "statement": "Giới hạn thực của $x$ là $\\frac{3430}{45}\\approx76,22$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Giới hạn nguyên là 76 thùng. Đã làm rõ giả thiết tổng khối lượng để tránh nhầm với tải trọng hàng."
      },
      {
        "id": "d",
        "statement": "Chở nhiều nhất 77 thùng.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Giới hạn nguyên là 76 thùng. Đã làm rõ giả thiết tổng khối lượng để tránh nhầm với tải trọng hàng."
      }
    ],
    "explanation": "Giới hạn nguyên là 76 thùng. Đã làm rõ giả thiết tổng khối lượng để tránh nhầm với tải trọng hàng.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-09",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Xét các khẳng định về căn bậc hai:",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 9",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "0 có duy nhất một căn bậc hai là 0.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Căn số học của 144 là 12; $(3\\sqrt5)^2=45>44=(2\\sqrt{11})^2$."
      },
      {
        "id": "b",
        "statement": "Căn bậc hai số học của 144 là −12.",
        "isCorrect": false,
        "difficulty": "NB",
        "explanation": "Căn số học của 144 là 12; $(3\\sqrt5)^2=45>44=(2\\sqrt{11})^2$."
      },
      {
        "id": "c",
        "statement": "Với $0\\le a<b$ thì $\\sqrt a<\\sqrt b$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Căn số học của 144 là 12; $(3\\sqrt5)^2=45>44=(2\\sqrt{11})^2$."
      },
      {
        "id": "d",
        "statement": "$3\\sqrt5<2\\sqrt{11}$.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Căn số học của 144 là 12; $(3\\sqrt5)^2=45>44=(2\\sqrt{11})^2$."
      }
    ],
    "explanation": "Căn số học của 144 là 12; $(3\\sqrt5)^2=45>44=(2\\sqrt{11})^2$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-10",
    "chapterId": "chuong-3",
    "lessonId": "bai-10",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $A=\\sqrt[3]{125}$ và $B=\\sqrt[3]{-27}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 10",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$A=5$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$A+B=2$, $A^2-B^2=25-9=16$."
      },
      {
        "id": "b",
        "statement": "$B=-3$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$A+B=2$, $A^2-B^2=25-9=16$."
      },
      {
        "id": "c",
        "statement": "$A+B=8$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "$A+B=2$, $A^2-B^2=25-9=16$."
      },
      {
        "id": "d",
        "statement": "$A^2-B^2=16$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "$A+B=2$, $A^2-B^2=25-9=16$."
      }
    ],
    "explanation": "$A+B=2$, $A^2-B^2=25-9=16$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-11",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $P=\\sqrt{6-3x}+\\sqrt[3]{x+2}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 11",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$\\sqrt[3]{x+2}$ xác định với mọi $x\\in\\mathbb R$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Điều kiện $x\\le2$; tại $x=-1$ được $3+1=4$."
      },
      {
        "id": "b",
        "statement": "$\\sqrt{6-3x}$ xác định khi $6-3x\\ge0$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Điều kiện $x\\le2$; tại $x=-1$ được $3+1=4$."
      },
      {
        "id": "c",
        "statement": "Điều kiện xác định của $P$ là $x\\ge2$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Điều kiện $x\\le2$; tại $x=-1$ được $3+1=4$."
      },
      {
        "id": "d",
        "statement": "Tại $x=-1$, $P=4$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Điều kiện $x\\le2$; tại $x=-1$ được $3+1=4$."
      }
    ],
    "explanation": "Điều kiện $x\\le2$; tại $x=-1$ được $3+1=4$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-12",
    "chapterId": "chuong-3",
    "lessonId": "bai-8",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $M=\\sqrt{18}\\sqrt8-\\frac{\\sqrt{75}}{\\sqrt3}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 12",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$\\sqrt{18}\\sqrt8=\\sqrt{144}$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$M=12-5=7$ là số lẻ."
      },
      {
        "id": "b",
        "statement": "$\\frac{\\sqrt{75}}{\\sqrt3}=\\sqrt{25}$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$M=12-5=7$ là số lẻ."
      },
      {
        "id": "c",
        "statement": "$M=7$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$M=12-5=7$ là số lẻ."
      },
      {
        "id": "d",
        "statement": "$M$ là một số chẵn.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$M=12-5=7$ là số lẻ."
      }
    ],
    "explanation": "$M=12-5=7$ là số lẻ.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-13",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $K=\\sqrt{(x-4)^2}+2x$ với $x<4$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 13",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "$\\sqrt{(x-4)^2}=|x-4|$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$K=4-x+2x=4+x$."
      },
      {
        "id": "b",
        "statement": "$|x-4|=4-x$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$K=4-x+2x=4+x$."
      },
      {
        "id": "c",
        "statement": "$K=3x-4$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "$K=4-x+2x=4+x$."
      },
      {
        "id": "d",
        "statement": "Khi $x=1$, $K=5$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "$K=4-x+2x=4+x$."
      }
    ],
    "explanation": "$K=4-x+2x=4+x$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-14",
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $Q=\\frac{\\sqrt x}{\\sqrt x-2}-\\frac2{\\sqrt x-2}$, $x\\ge0,x\\ne4$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 14",
    "defaultPoints": 1,
    "tfStatements": [
      {
        "id": "a",
        "statement": "Hai phân thức cùng mẫu $\\sqrt x-2$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$Q=(\\sqrt x-2)/(\\sqrt x-2)=1$."
      },
      {
        "id": "b",
        "statement": "$Q=1$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$Q=(\\sqrt x-2)/(\\sqrt x-2)=1$."
      },
      {
        "id": "c",
        "statement": "Giá trị $Q$ phụ thuộc vào $x$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "$Q=(\\sqrt x-2)/(\\sqrt x-2)=1$."
      },
      {
        "id": "d",
        "statement": "Với $x=9$, $Q+\\sqrt x=4$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "$Q=(\\sqrt x-2)/(\\sqrt x-2)=1$."
      }
    ],
    "explanation": "$Q=(\\sqrt x-2)/(\\sqrt x-2)=1$.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-15",
    "chapterId": "chuong-4",
    "lessonId": "bai-11",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Tam giác $MNP$ vuông tại $M$, $MN=5$ cm, $MP=12$ cm.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 15",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-11",
        "dataUrl": "/assets/ck1-an-giang-2627/99cea54db80b12684b.png",
        "alt": "Hình 11 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "$NP=13$ cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$NP=13$; $\\tan N=12/5$; các khẳng định còn lại đúng."
      },
      {
        "id": "b",
        "statement": "$\\sin P=\\frac5{13}$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$NP=13$; $\\tan N=12/5$; các khẳng định còn lại đúng."
      },
      {
        "id": "c",
        "statement": "$\\tan N=\\frac5{12}$.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "$NP=13$; $\\tan N=12/5$; các khẳng định còn lại đúng."
      },
      {
        "id": "d",
        "statement": "$\\sin^2P+\\cos^2P=1$ và $\\cos N=\\frac5{13}$.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "$NP=13$; $\\tan N=12/5$; các khẳng định còn lại đúng."
      }
    ],
    "explanation": "$NP=13$; $\\tan N=12/5$; các khẳng định còn lại đúng.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-16",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cột cờ $AB$ vuông góc mặt đất, bóng $AC=10$ m; tia nắng $BC$ tạo với mặt đất góc $42^\\circ$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 16",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-12",
        "dataUrl": "/assets/ck1-an-giang-2627/ff7871974d74abbd37.png",
        "alt": "Hình 12 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "Tam giác $ABC$ vuông tại $A$, $\\widehat C=42^\\circ$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$AB\\approx9,004$ m; $BC=10/\\cos42^\\circ\\approx13,456<14$ m."
      },
      {
        "id": "b",
        "statement": "$AB=AC\\tan42^\\circ$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$AB\\approx9,004$ m; $BC=10/\\cos42^\\circ\\approx13,456<14$ m."
      },
      {
        "id": "c",
        "statement": "$AB\\approx9,0$ m (hàng phần mười).",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$AB\\approx9,004$ m; $BC=10/\\cos42^\\circ\\approx13,456<14$ m."
      },
      {
        "id": "d",
        "statement": "$BC>14$ m.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$AB\\approx9,004$ m; $BC=10/\\cos42^\\circ\\approx13,456<14$ m."
      }
    ],
    "explanation": "$AB\\approx9,004$ m; $BC=10/\\cos42^\\circ\\approx13,456<14$ m.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-17",
    "chapterId": "chuong-5",
    "lessonId": "bai-16",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho hai đường tròn $(O;6\\text{ cm})$ và $(I;4\\text{ cm})$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 17",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-13",
        "dataUrl": "/assets/ck1-an-giang-2627/49367e44bded1c21f5.jpeg",
        "alt": "Hình 13 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "Tổng hai bán kính là 10 cm, hiệu là 2 cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Khoảng cách bằng hiệu bán kính thì tiếp xúc trong."
      },
      {
        "id": "b",
        "statement": "Nếu $OI=8$ cm thì hai đường tròn cắt nhau.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Khoảng cách bằng hiệu bán kính thì tiếp xúc trong."
      },
      {
        "id": "c",
        "statement": "Nếu $OI=2$ cm thì tiếp xúc ngoài.",
        "isCorrect": false,
        "difficulty": "TH",
        "explanation": "Khoảng cách bằng hiệu bán kính thì tiếp xúc trong."
      },
      {
        "id": "d",
        "statement": "Nếu $OI=12$ cm thì ở ngoài nhau.",
        "isCorrect": true,
        "difficulty": "VD",
        "explanation": "Khoảng cách bằng hiệu bán kính thì tiếp xúc trong."
      }
    ],
    "explanation": "Khoảng cách bằng hiệu bán kính thì tiếp xúc trong.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-18",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Cho $(O;3\\text{ cm})$, $OA=5$ cm; $AB$ là tiếp tuyến tại $B$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 18",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-14",
        "dataUrl": "/assets/ck1-an-giang-2627/c52a259b97a5b28882.png",
        "alt": "Hình 14 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "Tam giác $OBA$ vuông tại $B$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$AB=\\sqrt{25-9}=4$; $S=3\\cdot4/2=6$ cm²."
      },
      {
        "id": "b",
        "statement": "$AB=4$ cm.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$AB=\\sqrt{25-9}=4$; $S=3\\cdot4/2=6$ cm²."
      },
      {
        "id": "c",
        "statement": "$\\cos\\widehat{AOB}=\\frac35$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$AB=\\sqrt{25-9}=4$; $S=3\\cdot4/2=6$ cm²."
      },
      {
        "id": "d",
        "statement": "$S_{OAB}=12$ cm².",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$AB=\\sqrt{25-9}=4$; $S=3\\cdot4/2=6$ cm²."
      }
    ],
    "explanation": "$AB=\\sqrt{25-9}=4$; $S=3\\cdot4/2=6$ cm².",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-19",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Từ $P$ ngoài $(O;5\\text{ cm})$, $OP=10$ cm, kẻ hai tiếp tuyến $PA,PB$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 19",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-15",
        "dataUrl": "/assets/ck1-an-giang-2627/815c7c68ba14ef5f4a.png",
        "alt": "Hình 15 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "$PA=PB$ và $PO$ là phân giác $\\widehat{APB}$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$\\sin\\widehat{APO}=5/10=1/2$; $PA=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "b",
        "statement": "$\\widehat{APO}=30^\\circ$.",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "$\\sin\\widehat{APO}=5/10=1/2$; $PA=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "c",
        "statement": "Cung nhỏ $AB$ có số đo $120^\\circ$.",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "$\\sin\\widehat{APO}=5/10=1/2$; $PA=\\sqrt{100-25}=5\\sqrt3$ cm."
      },
      {
        "id": "d",
        "statement": "$PA=5\\sqrt2$ cm.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "$\\sin\\widehat{APO}=5/10=1/2$; $PA=\\sqrt{100-25}=5\\sqrt3$ cm."
      }
    ],
    "explanation": "$\\sin\\widehat{APO}=5/10=1/2$; $PA=\\sqrt{100-25}=5\\sqrt3$ cm.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-true_false-20",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "true_false",
    "difficulty": "VD",
    "prompt": "Lối đi hình vành khuyên có $R=5$ m, $r=3$ m. Một phần lối đi ứng với góc ở tâm $90^\\circ$ được lát xanh.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "true_false – Câu 20",
    "defaultPoints": 1,
    "images": [
      {
        "id": "dc-hinh-16",
        "dataUrl": "/assets/ck1-an-giang-2627/df782a42c2deb3e08a.png",
        "alt": "Hình 16 trong tài liệu ôn tập"
      }
    ],
    "tfStatements": [
      {
        "id": "a",
        "statement": "Diện tích hình tròn lớn là $25\\pi$ m².",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Cung viền ngoài dài $\\pi\\cdot5\\cdot90/180=5\\pi/2$ m."
      },
      {
        "id": "b",
        "statement": "Diện tích toàn lối đi là $16\\pi$ m².",
        "isCorrect": true,
        "difficulty": "NB",
        "explanation": "Cung viền ngoài dài $\\pi\\cdot5\\cdot90/180=5\\pi/2$ m."
      },
      {
        "id": "c",
        "statement": "Phần lát xanh có diện tích $4\\pi$ m².",
        "isCorrect": true,
        "difficulty": "TH",
        "explanation": "Cung viền ngoài dài $\\pi\\cdot5\\cdot90/180=5\\pi/2$ m."
      },
      {
        "id": "d",
        "statement": "Cung viền ngoài phần lát xanh dài $5\\pi$ m.",
        "isCorrect": false,
        "difficulty": "VD",
        "explanation": "Cung viền ngoài dài $\\pi\\cdot5\\cdot90/180=5\\pi/2$ m."
      }
    ],
    "explanation": "Cung viền ngoài dài $\\pi\\cdot5\\cdot90/180=5\\pi/2$ m.",
    "assessmentParts": [
      {
        "label": "a",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "b",
        "difficulty": "NB",
        "points": 0.25
      },
      {
        "label": "c",
        "difficulty": "TH",
        "points": 0.25
      },
      {
        "label": "d",
        "difficulty": "VD",
        "points": 0.25
      }
    ]
  },
  {
    "id": "ag2627-dc-short_answer-01",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "short_answer",
    "difficulty": "NB",
    "prompt": "Tính tổng các nghiệm của $(x-7)(2x+5)=0$ (ghi dạng số thập phân).",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 1",
    "defaultPoints": 0.5,
    "shortAnswerKey": "4,5",
    "explanation": "Tổng $7-5/2=4,5$."
  },
  {
    "id": "ag2627-dc-short_answer-02",
    "chapterId": "chuong-2",
    "lessonId": "bai-4",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Giải phương trình $\\frac{2x-1}{x+2}=3$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 2",
    "defaultPoints": 0.5,
    "shortAnswerKey": "-7",
    "explanation": "Điều kiện $x\\ne-2$; $2x-1=3x+6$ nên $x=-7$."
  },
  {
    "id": "ag2627-dc-short_answer-03",
    "chapterId": "chuong-1",
    "lessonId": "bai-2",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Hệ $\\begin{cases}3x-y=5\\\\2x+3y=18\\end{cases}$ có nghiệm $(x_0;y_0)$. Tính $x_0+y_0$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 3",
    "defaultPoints": 0.5,
    "shortAnswerKey": "7",
    "explanation": "$x=3,y=4$ nên tổng bằng 7."
  },
  {
    "id": "ag2627-dc-short_answer-04",
    "chapterId": "chuong-1",
    "lessonId": "bai-3",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Hai số tự nhiên có tổng 58, hiệu giữa số lớn và số bé là 14. Tìm số lớn.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 4",
    "defaultPoints": 0.5,
    "shortAnswerKey": "36",
    "explanation": "Số lớn $(58+14)/2=36$."
  },
  {
    "id": "ag2627-dc-short_answer-05",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "short_answer",
    "difficulty": "NB",
    "prompt": "Tìm số nguyên nhỏ nhất thỏa $4x-11>5$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 5",
    "defaultPoints": 0.5,
    "shortAnswerKey": "5",
    "explanation": "$x>4$ nên số nguyên nhỏ nhất là 5."
  },
  {
    "id": "ag2627-dc-short_answer-06",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Có bao nhiêu số nguyên dương thỏa $3(x-2)+5\\le14$?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 6",
    "defaultPoints": 0.5,
    "shortAnswerKey": "5",
    "explanation": "$3x-1\\le14\\Rightarrow x\\le5$; có 5 số nguyên dương."
  },
  {
    "id": "ag2627-dc-short_answer-07",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Tìm số nguyên lớn nhất thỏa $\\frac{2x-1}{3}<3$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 7",
    "defaultPoints": 0.5,
    "shortAnswerKey": "4",
    "explanation": "$2x-1<9\\Rightarrow x<5$."
  },
  {
    "id": "ag2627-dc-short_answer-08",
    "chapterId": "chuong-2",
    "lessonId": "bai-6",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Bài kiểm tra 25 câu, đúng được 4 điểm, sai bị trừ 1 điểm, không bỏ trống. Muốn đạt ít nhất 75 điểm cần đúng tối thiểu bao nhiêu câu?",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 8",
    "defaultPoints": 0.5,
    "shortAnswerKey": "20",
    "explanation": "Gọi $x$ là số câu đúng: $4x-(25-x)\\ge75\\Rightarrow x\\ge20$."
  },
  {
    "id": "ag2627-dc-short_answer-09",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "short_answer",
    "difficulty": "NB",
    "prompt": "Tính $A=\\sqrt{121}-\\sqrt[3]{-27}+\\sqrt{16}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 9",
    "defaultPoints": 0.5,
    "shortAnswerKey": "18",
    "explanation": "$A=11+3+4=18$."
  },
  {
    "id": "ag2627-dc-short_answer-10",
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Tính $B=(\\sqrt{12}+\\sqrt{27}-\\sqrt{48})\\sqrt3$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 10",
    "defaultPoints": 0.5,
    "shortAnswerKey": "3",
    "explanation": "$B=(2+3-4)\\sqrt3\\sqrt3=3$."
  },
  {
    "id": "ag2627-dc-short_answer-11",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Tính $C=\\sqrt{(\\sqrt7-3)^2}+\\sqrt{(\\sqrt7+2)^2}$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 11",
    "defaultPoints": 0.5,
    "shortAnswerKey": "5",
    "explanation": "$C=3-\\sqrt7+\\sqrt7+2=5$."
  },
  {
    "id": "ag2627-dc-short_answer-12",
    "chapterId": "chuong-3",
    "lessonId": "bai-7",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Tìm $x$ thỏa $\\sqrt{3x+1}=4$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 12",
    "defaultPoints": 0.5,
    "shortAnswerKey": "5",
    "explanation": "$3x+1=16\\Rightarrow x=5$ (thỏa điều kiện)."
  },
  {
    "id": "ag2627-dc-short_answer-13",
    "chapterId": "chuong-3",
    "lessonId": "bai-9",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Tính $D=\\frac4{\\sqrt5-1}-\\sqrt5$.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 13",
    "defaultPoints": 0.5,
    "shortAnswerKey": "1",
    "explanation": "$\\frac4{\\sqrt5-1}=\\sqrt5+1$."
  },
  {
    "id": "ag2627-dc-short_answer-14",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Dây neo dài 10 m buộc từ đỉnh cột xuống mặt đất, tạo với mặt đất góc $55^\\circ$. Tính chiều cao cột (m), làm tròn đến hàng phần mười.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 14",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-17",
        "dataUrl": "/assets/ck1-an-giang-2627/17af09f753846a4b7d.png",
        "alt": "Hình 17 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "8,2",
    "explanation": "$h=10\\sin55^\\circ\\approx8,2$ m.",
    "shortAnswerTolerance": 0.05
  },
  {
    "id": "ag2627-dc-short_answer-15",
    "chapterId": "chuong-4",
    "lessonId": "bai-12",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Từ tàu trên mặt biển, nhìn đỉnh hải đăng cao 45 m với góc nâng $28^\\circ$. Tính khoảng cách ngang từ tàu tới chân hải đăng (m), làm tròn đến hàng đơn vị; bỏ qua chiều cao mắt.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 15",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-18",
        "dataUrl": "/assets/ck1-an-giang-2627/1598dd627d8a798deb.png",
        "alt": "Hình 18 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "85",
    "explanation": "$d=45/\\tan28^\\circ\\approx84,633\\approx85$ m.",
    "shortAnswerTolerance": 0.5
  },
  {
    "id": "ag2627-dc-short_answer-16",
    "chapterId": "chuong-5",
    "lessonId": "bai-13",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Đường tròn bán kính 10 cm có dây $AB$ cách tâm 6 cm. Tính độ dài $AB$ (cm).",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 16",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-19",
        "dataUrl": "/assets/ck1-an-giang-2627/676c246dc44d1b6420.png",
        "alt": "Hình 19 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "16",
    "explanation": "$AB=2\\sqrt{10^2-6^2}=16$ cm."
  },
  {
    "id": "ag2627-dc-short_answer-17",
    "chapterId": "chuong-5",
    "lessonId": "bai-15",
    "type": "short_answer",
    "difficulty": "TH",
    "prompt": "Từ $C$ ngoài đường tròn bán kính 6 cm, kẻ hai tiếp tuyến $CA,CB$ với $\\widehat{ACB}=60^\\circ$. Tính $CA$ (cm), làm tròn đến hàng phần mười.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 17",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-20",
        "dataUrl": "/assets/ck1-an-giang-2627/fd13e7873d372ef681.png",
        "alt": "Hình 20 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "10,4",
    "explanation": "$CA=6/\\tan30^\\circ=6\\sqrt3\\approx10,4$ cm.",
    "shortAnswerTolerance": 0.05
  },
  {
    "id": "ag2627-dc-short_answer-18",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Quạt giấy là hình quạt bán kính 20 cm, góc ở tâm $150^\\circ$. Tính độ dài viền cung ngoài (cm), lấy $\\pi=3,14$, làm tròn đến hàng phần mười.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 18",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-21",
        "dataUrl": "/assets/ck1-an-giang-2627/ce0e3ca13d42e988ff.jpeg",
        "alt": "Hình 21 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "52,3",
    "explanation": "$l=3,14\\cdot20\\cdot150/180\\approx52,3$ cm.",
    "shortAnswerTolerance": 0.05
  },
  {
    "id": "ag2627-dc-short_answer-19",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Đĩa CD là hình vành khuyên có bán kính ngoài 6 cm, trong 1,5 cm. Tính diện tích (cm²), lấy $\\pi=3,14$, làm tròn đến hàng phần mười.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 19",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-22",
        "dataUrl": "/assets/ck1-an-giang-2627/d08dc2c55dfd22ac87.png",
        "alt": "Hình 22 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "106,0",
    "explanation": "$S=3,14(36-2,25)=105,975\\approx106,0$ cm².",
    "shortAnswerTolerance": 0.05
  },
  {
    "id": "ag2627-dc-short_answer-20",
    "chapterId": "chuong-5",
    "lessonId": "bai-14",
    "type": "short_answer",
    "difficulty": "VD",
    "prompt": "Bánh pizza đường kính 30 cm chia đều thành 6 miếng. Tính diện tích một miếng (cm²), lấy $\\pi=3,14$, làm tròn đến hàng phần mười.",
    "examType": "cuoi-hk1",
    "sourceTitle": "Nội dung ôn tập học kỳ I Toán 9 – 2026–2027 (tài liệu thầy cung cấp)",
    "sourceQuestionNumber": "short_answer – Câu 20",
    "defaultPoints": 0.5,
    "images": [
      {
        "id": "dc-hinh-23",
        "dataUrl": "/assets/ck1-an-giang-2627/a52369da09ca9e4f52.png",
        "alt": "Hình 23 trong tài liệu ôn tập"
      }
    ],
    "shortAnswerKey": "117,8",
    "explanation": "$S=3,14\\cdot15^2/6=117,75\\approx117,8$ cm².",
    "shortAnswerTolerance": 0.05
  }
];
