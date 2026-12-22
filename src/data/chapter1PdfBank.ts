import { Question } from '../types/math';

/**
 * Ngân hàng câu hỏi Chương I (Toán 9 – Tập 1, Kết nối tri thức với cuộc sống)
 * Chủ đề: Phương trình và hệ hai phương trình bậc nhất hai ẩn
 * Đủ 4 định dạng theo chuẩn Question[] trong src/types/math.ts:
 *   1. Trắc nghiệm 4 phương án (mcq)
 *   2. Trắc nghiệm Đúng/Sai (true_false)
 *   3. Trả lời ngắn (short_answer)
 *   4. Tự luận (essay)
 */
export const TOAN9_CHAPTER1_BANK: Question[] = [
  // =========================================================================
  // PHẦN 1: TRẮC NGHIỆM 4 PHƯƠNG ÁN (MCQ)
  // =========================================================================
  {
    id: 't9-c1-mcq-1',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt: 'Phương trình nào sau đây **không phải** là phương trình bậc nhất hai ẩn?',
    options: [
      'A. $5x - 8y = 0$.',
      'B. $4x + 0y = -2$.',
      'C. $0x + 0y = 1$.',
      'D. $0x - 3y = 9$.',
    ],
    correctOptionIndex: 2,
    explanation:
      'Phương trình bậc nhất hai ẩn có dạng $ax + by = c$ với $a \\neq 0$ hoặc $b \\neq 0$. Phương trình $0x + 0y = 1$ có $a = 0$ và $b = 0$ nên không phải là phương trình bậc nhất hai ẩn.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-2',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt: 'Cặp số nào sau đây là một nghiệm của phương trình $4x + 3y = 5$?',
    options: [
      'A. $(1; 0)$.',
      'B. $(2; -1)$.',
      'C. $(-1; 2)$.',
      'D. $(0; 2)$.',
    ],
    correctOptionIndex: 1,
    explanation:
      'Thay $x = 2, y = -1$ vào vế trái: $4 \\cdot 2 + 3 \\cdot (-1) = 8 - 3 = 5$ (đúng). Các cặp còn lại không thỏa mãn.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-3',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'TH',
    prompt:
      'Trên mặt phẳng tọa độ $Oxy$, tập nghiệm của phương trình $0x + 2y = -4$ được biểu diễn bởi đường thẳng nào?',
    options: [
      'A. Đường thẳng song song với trục $Ox$ và cắt trục $Oy$ tại $(0; -2)$.',
      'B. Đường thẳng song song với trục $Oy$ và cắt trục $Ox$ tại $(-2; 0)$.',
      'C. Đường thẳng song song với trục $Ox$ và cắt trục $Oy$ tại $(0; 2)$.',
      'D. Đường thẳng đi qua gốc tọa độ $O(0; 0)$.',
    ],
    correctOptionIndex: 0,
    diagramType: 'line_plane',
    explanation:
      'Phương trình $0x + 2y = -4$ viết gọn là $y = -2$, biểu diễn đường thẳng song song với trục hoành $Ox$ và cắt trục tung $Oy$ tại điểm $(0; -2)$.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-4',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt:
      'Trên mặt phẳng tọa độ $Oxy$, cho các điểm $A(1; 2)$, $B(5; 6)$, $C(2; 3)$, $D(-1; -1)$. Đường thẳng $4x - 3y = -1$ đi qua hai điểm nào trong các điểm đã cho? (Bài 1.20 SGK)',
    options: [
      'A. $A$ và $B$.',
      'B. $B$ và $C$.',
      'C. $C$ và $D$.',
      'D. $D$ và $A$.',
    ],
    correctOptionIndex: 2,
    diagramType: 'line_plane',
    explanation:
      'Thay tọa độ $C(2; 3)$: $4(2) - 3(3) = -1$ (đúng). Thay tọa độ $D(-1; -1)$: $4(-1) - 3(-1) = -1$ (đúng). Hai điểm $A$ và $B$ không thỏa mãn.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-5',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt:
      'Cặp số nào sau đây là nghiệm của hệ phương trình $\\begin{cases} 5x + 7y = -1 \\\\ 3x + 2y = -5 \\end{cases}$? (Bài 1.19 SGK)',
    options: [
      'A. $(-1; 1)$.',
      'B. $(-3; 2)$.',
      'C. $(2; -3)$.',
      'D. $(5; 5)$.',
    ],
    correctOptionIndex: 1,
    explanation:
      'Thay $x = -3, y = 2$ vào cả hai phương trình: $5(-3) + 7(2) = -1$ và $3(-3) + 2(2) = -5$. Vậy $(-3; 2)$ là nghiệm của hệ.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-6',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt:
      'Hệ phương trình $\\begin{cases} 1{,}5x - 0{,}6y = 0{,}3 \\\\ -2x + y = -2 \\end{cases}$:',
    options: [
      'A. Có nghiệm là $(0; -0{,}5)$.',
      'B. Có nghiệm là $(1; 0)$.',
      'C. Có nghiệm là $(-3; -8)$.',
      'D. Vô nghiệm.',
    ],
    correctOptionIndex: 2,
    explanation:
      'Từ phương trình thứ hai rút $y = 2x - 2$, thế vào phương trình thứ nhất: $1{,}5x - 0{,}6(2x - 2) = 0{,}3 \\Leftrightarrow 0{,}3x = -0{,}9 \\Leftrightarrow x = -3 \\Rightarrow y = -8$. (Bài 1.21 SGK).',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-7',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'NB',
    prompt:
      'Hệ phương trình $\\begin{cases} 0{,}6x + 0{,}3y = 1{,}8 \\\\ 2x + y = -6 \\end{cases}$:',
    options: [
      'A. Có một nghiệm.',
      'B. Vô nghiệm.',
      'C. Có vô số nghiệm.',
      'D. Có hai nghiệm.',
    ],
    correctOptionIndex: 1,
    explanation:
      'Chia hai vế phương trình thứ nhất cho $0{,}3$ được $2x + y = 6$. So sánh với phương trình thứ hai $2x + y = -6$, ta thấy hai đường thẳng song song nên hệ vô nghiệm. (Bài 1.22 SGK).',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-8',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'TH',
    prompt:
      'Hệ phương trình $\\begin{cases} -2x + 6y = 8 \\\\ 3x - 9y = -12 \\end{cases}$ có bao nhiêu nghiệm?',
    options: [
      'A. Có đúng một nghiệm.',
      'B. Vô nghiệm.',
      'C. Có vô số nghiệm.',
      'D. Có đúng hai nghiệm.',
    ],
    correctOptionIndex: 2,
    explanation:
      'Chia phương trình (1) cho $-2$ và phương trình (2) cho $3$, cả hai đều trở thành $x - 3y = -4$. Hai đường thẳng trùng nhau nên hệ có vô số nghiệm.',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-9',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'VD',
    prompt:
      'Cho hệ phương trình $\\begin{cases} ax + by = 1 \\\\ ax + (2 - b)y = 3 \\end{cases}$. Biết hệ có nghiệm là $(1; -2)$, giá trị của tổng $a + 2b$ bằng bao nhiêu?',
    options: [
      'A. $5$.',
      'B. $6$.',
      'C. $7$.',
      'D. $8$.',
    ],
    correctOptionIndex: 2,
    explanation:
      'Thay $x = 1, y = -2$ vào phương trình thứ hai: $a - 2(2 - b) = 3 \\Leftrightarrow a - 4 + 2b = 3 \\Leftrightarrow a + 2b = 7$. (Giải đầy đủ được $a = 4, b = 1{,}5$).',
    defaultPoints: 0.25,
  },
  {
    id: 't9-c1-mcq-10',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'mcq',
    difficulty: 'TH',
    isRealLife: true,
    prompt:
      'Tìm hai số tự nhiên có tổng bằng $1\\,006$, biết rằng nếu lấy số lớn chia cho số nhỏ thì được thương là $2$ và số dư là $124$. Số nhỏ hơn trong hai số đó là:',
    options: [
      'A. $294$.',
      'B. $312$.',
      'C. $712$.',
      'D. $284$.',
    ],
    correctOptionIndex: 0,
    explanation:
      'Gọi số nhỏ là $x$, số lớn là $y$. Ta có $x + y = 1006$ và $y = 2x + 124$. Thế vào: $3x + 124 = 1006 \\Rightarrow 3x = 882 \\Rightarrow x = 294$.',
    defaultPoints: 0.25,
  },

  // =========================================================================
  // PHẦN 2: TRẮC NGHIỆM ĐÚNG / SAI (TRUE_FALSE)
  // =========================================================================
  {
    id: 't9-c1-tf-1',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'true_false',
    difficulty: 'TH',
    prompt:
      'Cho hai phương trình $5x + 4y = 8 \\ (1)$ và $3x + 5y = -3 \\ (2)$ trên mặt phẳng tọa độ $Oxy$. Xét tính đúng sai của các khẳng định sau:',
    diagramType: 'line_plane',
    tfStatements: [
      {
        id: 's1',
        statement: 'Cả hai phương trình (1) và (2) đều là phương trình bậc nhất hai ẩn.',
        isCorrect: true,
        explanation: 'Đúng vì các hệ số $a, b$ của $x, y$ trong cả hai phương trình đều khác $0$.',
      },
      {
        id: 's2',
        statement: 'Cặp số $(0; 2)$ là nghiệm của cả hai phương trình (1) và (2).',
        isCorrect: false,
        explanation: 'Sai. $(0; 2)$ thỏa mãn (1) ($0 + 8 = 8$) nhưng không thỏa mãn (2) ($0 + 10 = 10 \\neq -3$).',
      },
      {
        id: 's3',
        statement: 'Hệ phương trình gồm (1) và (2) có nghiệm duy nhất là $(4; -3)$.',
        isCorrect: true,
        explanation: 'Đúng vì $5(4) + 4(-3) = 8$ và $3(4) + 5(-3) = -3$, đồng thời $\\frac{5}{3} \\neq \\frac{4}{5}$.',
      },
      {
        id: 's4',
        statement: 'Đồ thị biểu diễn tập nghiệm của (1) và (2) là hai đường thẳng song song.',
        isCorrect: false,
        explanation: 'Sai. Hai đường thẳng cắt nhau tại điểm $M(4; -3)$.',
      },
    ],
    explanation: 'Kiểm tra điều kiện phương trình bậc nhất hai ẩn, phép thử nghiệm và giao điểm hai đường thẳng.',
    defaultPoints: 1.0,
  },
  {
    id: 't9-c1-tf-2',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'true_false',
    difficulty: 'VD',
    prompt:
      'Cho hệ phương trình chứa tham số $m$: $\\begin{cases} 2x - y = -3 \\\\ -2m^2x + 9y = 3(m + 3). \\end{cases}$ (Bài 1.8 SGK). Xét tính đúng sai của các khẳng định sau:',
    tfStatements: [
      {
        id: 's1',
        statement: 'Khi $m = -2$, hệ phương trình có nghiệm duy nhất là $\\left(-\\frac{12}{5}; -\\frac{9}{5}\\right)$.',
        isCorrect: true,
        explanation: 'Đúng. Với $m = -2$, hệ là $2x - y = -3$ và $-8x + 9y = 3$, giải ra $x = -\\frac{12}{5}, y = -\\frac{9}{5}$.',
      },
      {
        id: 's2',
        statement: 'Khi $m = -3$, hệ phương trình có vô số nghiệm.',
        isCorrect: false,
        explanation: 'Sai. Với $m = -3$, PT(2) là $-18x + 9y = 0 \\Leftrightarrow 2x - y = 0$, song song với $2x - y = -3$ nên hệ vô nghiệm.',
      },
      {
        id: 's3',
        statement: 'Khi $m = 3$, hệ phương trình vô nghiệm.',
        isCorrect: true,
        explanation: 'Đúng. Với $m = 3$, PT(2) là $-18x + 9y = 18 \\Leftrightarrow 2x - y = -2$, song song với $2x - y = -3$ nên hệ vô nghiệm.',
      },
      {
        id: 's4',
        statement: 'Với $m = 0$, đường thẳng $-2m^2x + 9y = 3(m+3)$ song song với trục hoành $Ox$.',
        isCorrect: true,
        explanation: 'Đúng. Khi $m = 0$, phương trình thứ hai trở thành $9y = 9 \\Leftrightarrow y = 1$, song song với $Ox$.',
      },
    ],
    explanation: 'Thay từng giá trị $m$ vào hệ để biện luận số nghiệm.',
    defaultPoints: 1.0,
  },
  {
    id: 't9-c1-tf-3',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'true_false',
    difficulty: 'VD',
    isRealLife: true,
    prompt:
      'Một người mua hai loại hàng và phải trả tổng cộng $21{,}7$ triệu đồng, kể cả thuế VAT ($10\\%$ cho loại thứ nhất và $8\\%$ cho loại thứ hai). Nếu thuế VAT là $9\\%$ cho cả hai loại thì tổng tiền là $21{,}8$ triệu đồng (Bài 1.28 SGK). Gọi $x, y$ (triệu đồng) là giá chưa thuế VAT của loại hàng thứ nhất và thứ hai ($x, y > 0$). Xét các khẳng định sau:',
    tfStatements: [
      {
        id: 's1',
        statement: 'Nếu thuế VAT là $10\\%$ thì số tiền phải trả cho loại hàng thứ nhất là $1{,}1x$ (triệu đồng).',
        isCorrect: true,
        explanation: 'Đúng vì $x + 10\\%x = 1{,}1x$.',
      },
      {
        id: 's2',
        statement: 'Tổng số tiền chưa kể thuế VAT của cả hai loại hàng là $20$ triệu đồng.',
        isCorrect: true,
        explanation: 'Đúng vì $1{,}09(x + y) = 21{,}8 \\Rightarrow x + y = 20$.',
      },
      {
        id: 's3',
        statement: 'Giá chưa thuế VAT của loại hàng thứ nhất là $15$ triệu đồng.',
        isCorrect: false,
        explanation: 'Sai. Giải hệ được $x = 5$ triệu đồng và $y = 15$ triệu đồng.',
      },
      {
        id: 's4',
        statement: 'Giá chưa thuế VAT của loại hàng thứ hai đắt gấp $3$ lần loại hàng thứ nhất.',
        isCorrect: true,
        explanation: 'Đúng vì $y = 15 = 3 \\cdot 5 = 3x$.',
      },
    ],
    explanation: 'Lập hệ phương trình từ dữ kiện thuế VAT: $1{,}1x + 1{,}08y = 21{,}7$ và $1{,}09(x + y) = 21{,}8$.',
    defaultPoints: 1.0,
  },

  // =========================================================================
  // PHẦN 3: TRẢ LỜI NGẮN (SHORT_ANSWER)
  // =========================================================================
  {
    id: 't9-c1-sa-1',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'short_answer',
    difficulty: 'TH',
    prompt:
      'Cho hệ phương trình $\\begin{cases} 3x + 2y = 6 \\\\ 2x - 2y = 14 \\end{cases}$ có nghiệm $(x_0; y_0)$. Tính giá trị của $x_0 - y_0$.',
    shortAnswerKey: '7',
    shortAnswerTolerance: 0.01,
    explanation:
      'Cộng từng vế hai phương trình: $5x = 20 \\Rightarrow x_0 = 4$. Thay vào PT(1): $12 + 2y = 6 \\Rightarrow y_0 = -3$. Vậy $x_0 - y_0 = 4 - (-3) = 7$.',
    defaultPoints: 0.5,
  },
  {
    id: 't9-c1-sa-2',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'short_answer',
    difficulty: 'TH',
    prompt:
      'Cân bằng phương trình hóa học $4\\text{Al} + x\\text{O}_2 \\to y\\text{Al}_2\\text{O}_3$ (Bài 1.13 SGK). Tính tổng $x + y$.',
    shortAnswerKey: '5',
    shortAnswerTolerance: 0,
    explanation:
      'Cân bằng nguyên tử Al: $4 = 2y \\Rightarrow y = 2$. Cân bằng nguyên tử O: $2x = 3y = 6 \\Rightarrow x = 3$. Vậy $x + y = 3 + 2 = 5$.',
    defaultPoints: 0.5,
  },
  {
    id: 't9-c1-sa-3',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'short_answer',
    difficulty: 'TH',
    isRealLife: true,
    prompt:
      'Tìm số tự nhiên $n$ có hai chữ số, biết tổng hai chữ số bằng $12$, và nếu viết hai chữ số theo thứ tự ngược lại thì được số mới lớn hơn $n$ là $36$ đơn vị (Bài 1.15 SGK).',
    shortAnswerKey: '48',
    shortAnswerTolerance: 0,
    explanation:
      'Gọi $n = 10a + b$. Ta có $a + b = 12$ và $(10b + a) - (10a + b) = 36 \\Leftrightarrow b - a = 4$. Giải ra $a = 4, b = 8 \\Rightarrow n = 48$.',
    defaultPoints: 0.5,
  },
  {
    id: 't9-c1-sa-4',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'short_answer',
    difficulty: 'VD',
    isRealLife: true,
    prompt:
      'Trên cánh đồng $160\\text{ ha}$, người ta cấy $60\\text{ ha}$ giống lúa mới và $100\\text{ ha}$ giống lúa cũ. Biết $7\\text{ ha}$ lúa mới thu hoạch nhiều hơn $8\\text{ ha}$ lúa cũ là $2$ tấn thóc, và tổng sản lượng cả $160\\text{ ha}$ là $860$ tấn (Bài 1.26 SGK). Hỏi năng suất giống lúa mới là bao nhiêu tấn/ha?',
    shortAnswerKey: '6',
    shortAnswerTolerance: 0.01,
    explanation:
      'Gọi năng suất giống mới là $x$, giống cũ là $y$. Hệ $\\begin{cases} 7x - 8y = 2 \\\\ 60x + 100y = 860 \\end{cases}$ cho $x = 6\\ (\\text{tấn/ha}),\\ y = 5\\ (\\text{tấn/ha})$.',
    defaultPoints: 0.5,
  },

  // =========================================================================
  // PHẦN 4: TỰ LUẬN (ESSAY)
  // =========================================================================
  {
    id: 't9-c1-essay-1',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'essay',
    difficulty: 'TH',
    prompt:
      'Giải hệ phương trình sau bằng phương pháp thích hợp:\n$$\\begin{cases} 2(x - 2) + 3(1 + y) = -2 \\\\ 3(x - 2) - 2(1 + y) = -3 \\end{cases}$$',
    essaySolution:
      'Đặt $u = x - 2$ và $v = 1 + y$. Hệ phương trình trở thành:\n$\\begin{cases} 2u + 3v = -2 \\\\ 3u - 2v = -3 \\end{cases}$\nNhân phương trình thứ nhất với $2$ và phương trình thứ hai với $3$:\n$\\begin{cases} 4u + 6v = -4 \\\\ 9u - 6v = -9 \\end{cases}$\nCộng từng vế hai phương trình: $13u = -13 \\Leftrightarrow u = -1$.\nThay $u = -1$ vào $2u + 3v = -2$: $2(-1) + 3v = -2 \\Leftrightarrow 3v = 0 \\Leftrightarrow v = 0$.\nTừ đó:\n• $x - 2 = -1 \\Leftrightarrow x = 1$.\n• $1 + y = 0 \\Leftrightarrow y = -1$.\nVậy hệ phương trình có nghiệm duy nhất $(1; -1)$.',
    essayRubric: [
      { step: 'Đặt ẩn phụ $u = x - 2, v = 1 + y$ (hoặc khai triển đúng về hệ chuẩn $2x + 3y = -1, 3x - 2y = 5$)', points: 0.25 },
      { step: 'Khử một ẩn tìm đúng $u = -1, v = 0$ (hoặc $x = 1$)', points: 0.5 },
      { step: 'Tìm đúng $x = 1, y = -1$ và kết luận nghiệm $(1; -1)$', points: 0.25 },
    ],
    explanation: 'Đặt ẩn phụ $u = x - 2, v = 1 + y$ rồi giải bằng phương pháp cộng đại số.',
    defaultPoints: 1.0,
  },
  {
    id: 't9-c1-essay-2',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'essay',
    difficulty: 'VD',
    isRealLife: true,
    prompt:
      'Hai người thợ cùng làm một công việc trong $16$ giờ thì xong. Nếu người thứ nhất làm trong $3$ giờ và người thứ hai làm trong $6$ giờ thì chỉ hoàn thành được $25\\%$ công việc. Hỏi nếu làm riêng thì mỗi người hoàn thành công việc trong bao lâu? (Bài 1.18 SGK)',
    essaySolution:
      'Gọi thời gian người thứ nhất và người thứ hai làm riêng hoàn thành công việc lần lượt là $x$ và $y$ (giờ; điều kiện $x, y > 16$).\nTrong $1$ giờ, người thứ nhất làm được $\\frac{1}{x}$ công việc, người thứ hai làm được $\\frac{1}{y}$ công việc.\nTheo đề bài ta có hệ phương trình:\n$\\begin{cases} \\frac{1}{x} + \\frac{1}{y} = \\frac{1}{16} \\\\ \\frac{3}{x} + \\frac{6}{y} = \\frac{1}{4} \\end{cases}$\nĐặt $u = \\frac{1}{x}, v = \\frac{1}{y}$ ($u, v > 0$), ta có hệ $\\begin{cases} u + v = \\frac{1}{16} \\\\ 3u + 6v = \\frac{1}{4} \\end{cases}$.\nNhân phương trình (1) với $3$ được $3u + 3v = \\frac{3}{16}$. Trừ phương trình (2) cho phương trình này:\n$3v = \\frac{1}{4} - \\frac{3}{16} = \\frac{1}{16} \\Rightarrow v = \\frac{1}{48}$.\nSuy ra $u = \\frac{1}{16} - \\frac{1}{48} = \\frac{1}{24}$.\nTừ đó $x = 24$ và $y = 48$ (thỏa mãn điều kiện).\nVậy nếu làm riêng, người thứ nhất hoàn thành công việc trong $24$ giờ, người thứ hai trong $48$ giờ.',
    essayRubric: [
      { step: 'Chọn ẩn $x, y$, nêu đúng đơn vị (giờ) và điều kiện ($x, y > 16$)', points: 0.25 },
      { step: 'Lập đúng hệ phương trình $\\frac{1}{x} + \\frac{1}{y} = \\frac{1}{16}$ và $\\frac{3}{x} + \\frac{6}{y} = \\frac{1}{4}$', points: 0.5 },
      { step: 'Giải hệ tìm được $x = 24, y = 48$ và đối chiếu điều kiện', points: 0.5 },
      { step: 'Kết luận đầy đủ theo yêu cầu bài toán', points: 0.25 },
    ],
    explanation: 'Áp dụng quy trình 3 bước giải bài toán bằng cách lập hệ phương trình (dạng làm chung công việc).',
    defaultPoints: 1.5,
  },
  {
    id: 't9-c1-essay-3',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'essay',
    difficulty: 'VD',
    isRealLife: true,
    examType: 'cuoi-hk1',
    prompt:
      'Hai đội công nhân cùng làm một đoạn đường trong $12$ ngày thì xong. Nếu đội thứ nhất làm một mình trong $4$ ngày rồi nghỉ, đội thứ hai làm tiếp một mình trong $9$ ngày thì cả hai đội hoàn thành được $50\\%$ công việc. Hỏi nếu làm riêng thì mỗi đội hoàn thành đoạn đường đó trong bao nhiêu ngày?',
    essaySolution:
      'Gọi thời gian đội thứ nhất và đội thứ hai làm riêng hoàn thành đoạn đường lần lượt là $x$ và $y$ (ngày; điều kiện $x, y > 12$).\n' +
      'Trong $1$ ngày, đội thứ nhất làm được $\\dfrac{1}{x}$ công việc, đội thứ hai làm được $\\dfrac{1}{y}$ công việc.\n' +
      'Theo đề bài ta có hệ phương trình:\n' +
      '$$\\begin{cases} \\dfrac{1}{x} + \\dfrac{1}{y} = \\dfrac{1}{12} \\\\ \\dfrac{4}{x} + \\dfrac{9}{y} = \\dfrac{1}{2} \\end{cases}$$\n' +
      'Đặt $u = \\dfrac{1}{x}, v = \\dfrac{1}{y}$ ($u, v > 0$), ta được $\\begin{cases} u + v = \\dfrac{1}{12} \\\\ 4u + 9v = \\dfrac{1}{2} \\end{cases}$.\n' +
      'Nhân phương trình thứ nhất với $4$ rồi trừ vế theo vế: $5v = \\dfrac{1}{2} - \\dfrac{1}{3} = \\dfrac{1}{6} \\Rightarrow v = \\dfrac{1}{30}$, suy ra $u = \\dfrac{1}{12} - \\dfrac{1}{30} = \\dfrac{1}{20}$.\n' +
      'Do đó $x = 20$ (nhận) và $y = 30$ (nhận).\n' +
      'Vậy làm riêng thì đội thứ nhất hoàn thành trong $20$ ngày, đội thứ hai hoàn thành trong $30$ ngày.',
    essayRubric: [
      { step: 'Chọn ẩn $x, y$, đặt điều kiện $x, y > 12$ và biểu diễn năng suất mỗi ngày', points: 0.25 },
      { step: 'Lập đúng hệ phương trình $\\frac{1}{x} + \\frac{1}{y} = \\frac{1}{12}$ và $\\frac{4}{x} + \\frac{9}{y} = \\frac{1}{2}$', points: 0.25 },
      { step: 'Giải hệ tìm đúng $x = 20, y = 30$ và đối chiếu điều kiện', points: 0.25 },
      { step: 'Kết luận chính xác thời gian mỗi đội làm riêng', points: 0.25 },
    ],
    explanation: 'Đặt ẩn phụ $u = \\dfrac{1}{x}, v = \\dfrac{1}{y}$ giải hệ phương trình tìm được $x = 20$ ngày và $y = 30$ ngày.',
    defaultPoints: 1.0,
  },
  {
    id: 't9-c1-essay-4',
    chapterId: 'chuong-1',
    lessonId: 'bai-3',
    chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    type: 'essay',
    difficulty: 'VD',
    isRealLife: true,
    examType: 'cuoi-hk1',
    prompt:
      'Trong một kì thi, hai lớp 9A và 9B có tổng cộng $80$ học sinh dự thi và kết quả có $68$ học sinh đạt điểm giỏi. Tính số học sinh dự thi của mỗi lớp, biết rằng lớp 9A có $80\\%$ học sinh đạt điểm giỏi và lớp 9B có $90\\%$ học sinh đạt điểm giỏi.',
    essaySolution:
      'Gọi số học sinh dự thi của lớp 9A và lớp 9B lần lượt là $x$ và $y$ (học sinh; $x, y \\in \\mathbb{N}^*$).\n' +
      '- Tổng số học sinh dự thi của hai lớp là $80$ nên $x + y = 80$.\n' +
      '- Tổng số học sinh đạt điểm giỏi là $68$ nên $0{,}8x + 0{,}9y = 68$.\n' +
      'Ta có hệ phương trình:\n' +
      '$$\\begin{cases} x + y = 80 \\\\ 0{,}8x + 0{,}9y = 68 \\end{cases}$$\n' +
      'Từ phương trình thứ nhất suy ra $x = 80 - y$, thế vào phương trình thứ hai:\n' +
      '$0{,}8(80 - y) + 0{,}9y = 68 \\Leftrightarrow 64 + 0{,}1y = 68 \\Leftrightarrow y = 40$ (nhận).\n' +
      'Suy ra $x = 80 - 40 = 40$ (nhận).\n' +
      'Vậy lớp 9A có $40$ học sinh dự thi, lớp 9B có $40$ học sinh dự thi.',
    essayRubric: [
      { step: 'Chọn ẩn $x, y$ và đặt đúng điều kiện ($x, y \\in \\mathbb{N}^*$, $x, y < 80$)', points: 0.25 },
      { step: 'Lập đúng hệ phương trình $\\begin{cases} x + y = 80 \\\\ 0{,}8x + 0{,}9y = 68 \\end{cases}$', points: 0.25 },
      { step: 'Giải hệ phương trình tìm đúng $x = 40, y = 40$', points: 0.25 },
      { step: 'Đối chiếu điều kiện và kết luận chính xác', points: 0.25 },
    ],
    explanation: 'Lập hệ phương trình từ tổng số học sinh ($x + y = 80$) và số học sinh giỏi ($0{,}8x + 0{,}9y = 68$), giải được $x = 40, y = 40$.',
    defaultPoints: 1.0,
  },
];
