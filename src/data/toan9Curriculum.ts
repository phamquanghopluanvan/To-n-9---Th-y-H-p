import { Chapter } from '../types/math';
import { TOAN_9_CHAPTERS_PART2 } from './toan9CurriculumPart2';

export const TOAN_9_CHAPTERS: Chapter[] = [
  // ==========================================
  // HỌC KỲ I (TẬP MỘT)
  // ==========================================
  {
    id: 'chuong-1',
    number: 1,
    title: 'Phương trình và hệ hai phương trình bậc nhất hai ẩn',
    term: 1,
    termLabel: 'Học kỳ I',
    badgeColor: 'from-blue-600 to-cyan-600',
    description: 'Khái niệm phương trình bậc nhất hai ẩn, giải hệ hai phương trình bằng phương pháp thế, cộng đại số và giải bài toán thực tế.',
    lessons: [
      {
        id: 'bai-1',
        number: 1,
        title: 'Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn',
        summary: 'Dạng tổng quát $ax + by = c$ ($a \\ne 0$ hoặc $b \\ne 0$), nghiệm của phương trình và hệ hai phương trình bậc nhất hai ẩn.',
        proTips: [
          'Cặp số $(x_0; y_0)$ là nghiệm của hệ phương trình khi và chỉ khi thay $x = x_0, y = y_0$ thỏa mãn ĐỒNG THỜI cả hai phương trình.',
          'Trên mặt phẳng tọa độ $Oxy$, tập nghiệm của $ax + by = c$ là một đường thẳng.',
        ],
        commonMistakes: [
          'Chỉ thử $(x_0; y_0)$ vào một phương trình thấy đúng rồi vội kết luận là nghiệm của cả hệ.',
          'Nhầm điều kiện $a \\ne 0$ và $b \\ne 0$ thay vì $a \\ne 0$ hoặc $b \\ne 0$ (ví dụ $0x + 2y = 4$ vẫn là phương trình bậc nhất hai ẩn).',
        ],
        keyFormulas: [
          {
            name: 'Phương trình bậc nhất hai ẩn',
            formula: 'ax + by = c \\quad (a \\ne 0 \\text{ hoặc } b \\ne 0)',
            note: 'Phương trình bậc nhất hai ẩn luôn có vô số nghiệm, biểu diễn hình học là đường thẳng $ax + by = c$.',
          },
          {
            name: 'Hệ hai phương trình bậc nhất hai ẩn',
            formula: '\\begin{cases} ax + by = c \\\\ a\'x + b\'y = c\' \\end{cases}',
            note: 'Nghiệm của hệ là giao điểm (nếu có) của hai đường thẳng biểu diễn hai phương trình.',
          },
        ],
        calloutBlocks: [
          {
            variant: 'definition',
            badge: 'TRỌNG TÂM',
            title: 'Nghiệm của hệ hai phương trình bậc nhất hai ẩn',
            content: 'Nếu hai phương trình của hệ có nghiệm chung $(x_0; y_0)$ thì $(x_0; y_0)$ gọi là một nghiệm của hệ phương trình đó. Nếu hai phương trình không có nghiệm chung thì hệ vô nghiệm.',
          },
        ],
        theorySections: [
          {
            title: '1. Phương trình bậc nhất hai ẩn',
            content: 'Phương trình bậc nhất hai ẩn $x$ và $y$ là hệ thức dạng $ax + by = c$, trong đó $a, b$ và $c$ là những số đã biết ($a \\ne 0$ hoặc $b \\ne 0$).',
            bulletPoints: [
              'Mỗi cặp số $(x_0; y_0)$ thỏa mãn $ax_0 + by_0 = c$ gọi là một nghiệm của phương trình.',
              'Công thức nghiệm tổng quát (khi $b \\ne 0$): $x \\in \\mathbb{R},\\; y = \\dfrac{c - ax}{b}$.',
            ],
            sampleExample: {
              problem: 'Kiểm tra xem cặp số $(2; -1)$ có phải là nghiệm của hệ $\\begin{cases} 2x + y = 3 \\\\ x - 3y = 5 \\end{cases}$ hay không.',
              solution: 'Thay $x = 2, y = -1$ vào phương trình (1): $2(2) + (-1) = 3$ (đúng).\nThay vào phương trình (2): $2 - 3(-1) = 5$ (đúng).\nVậy $(2; -1)$ là nghiệm của hệ phương trình đã cho.',
            },
          },
        ],
        exerciseTypes: [
          {
            id: 'c1-b1-dang-1',
            title: 'Dạng 1. Nhận biết và kiểm tra nghiệm của hệ phương trình bậc nhất hai ẩn',
            method: [
              'Thay lần lượt $x = x_0, y = y_0$ vào từng phương trình của hệ.',
              'Nếu cả hai phương trình đều cho đẳng thức đúng thì $(x_0; y_0)$ là nghiệm.',
            ],
            examples: [
              {
                title: 'Ví dụ 1',
                problem: 'Tìm giá trị của $m$ để cặp số $(1; 2)$ là nghiệm của phương trình $mx + (m - 1)y = 5$.',
                solution: 'Thay $x = 1, y = 2$ vào phương trình ta được: $m\\cdot 1 + (m - 1)\\cdot 2 = 5 \\Leftrightarrow 3m - 2 = 5 \\Leftrightarrow m = \\dfrac{7}{3}$.',
              },
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 1.1 SGK',
            question: 'Trong các hệ thức sau, hệ thức nào là phương trình bậc nhất hai ẩn?\na) $2x - y = 3$;\nb) $0x + 0y = 5$;\nc) $0x + 4y = -8$;\nd) $x^2 + y = 1$.',
            solution: 'Các hệ thức a) và c) là phương trình bậc nhất hai ẩn. Hệ thức b) có $a = b = 0$ (loại); hệ thức d) chứa $x^2$ (bậc hai, loại).',
            difficulty: 'NB',
          },
          {
            number: 'Bài 1.4 SGK',
            question: 'Viết nghiệm tổng quát và biểu diễn hình học tập nghiệm của phương trình $3x - y = 2$.',
            solution: 'Nghiệm tổng quát: $(x; 3x - 2)$ với $x \\in \\mathbb{R}$. Tập nghiệm là đường thẳng $y = 3x - 2$ đi qua $(0; -2)$ và $(1; 1)$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-2',
        number: 2,
        title: 'Giải hệ hai phương trình bậc nhất hai ẩn',
        summary: 'Hai phương pháp đại số cơ bản để giải hệ phương trình: Phương pháp thế và Phương pháp cộng đại số, nhận biết hệ có nghiệm duy nhất, vô nghiệm, vô số nghiệm.',
        proTips: [
          'Ưu tiên chọn ẩn có hệ số $\\pm 1$ để rút theo ẩn kia khi dùng phương pháp thế.',
          'Nếu hệ số của cùng một ẩn bằng nhau thì TRỪ từng vế; nếu đối nhau thì CỘNG từng vế.',
        ],
        commonMistakes: [
          'Quên đổi dấu các hạng tử phía sau khi trừ vế theo vế hai phương trình.',
          'Khi đặt ẩn phụ (như $u = \\frac{1}{x}, v = \\frac{1}{y}$), quên đặt điều kiện $x \\ne 0, y \\ne 0$ hoặc quên trả lại ẩn gốc $x, y$.',
        ],
        keyFormulas: [
          {
            name: 'Nhận biết số nghiệm của hệ (a\', b\', c\' ≠ 0)',
            formula: '\\dfrac{a}{a\'} \\ne \\dfrac{b}{b\'} \\Rightarrow \\text{1 nghiệm}; \\quad \\dfrac{a}{a\'} = \\dfrac{b}{b\'} \\ne \\dfrac{c}{c\'} \\Rightarrow \\text{vô nghiệm}; \\quad \\dfrac{a}{a\'} = \\dfrac{b}{b\'} = \\dfrac{c}{c\'} \\Rightarrow \\text{vô số nghiệm}',
            note: 'Tương ứng vị trí hai đường thẳng cắt nhau, song song và trùng nhau.',
          },
        ],
        calloutBlocks: [
          {
            variant: 'casio',
            badge: 'CASIO FX-580VN X',
            title: 'Giải hệ phương trình bậc nhất hai ẩn bằng máy tính',
            content: 'Kiểm tra nhanh nghiệm $(x; y)$ của hệ hai phương trình bậc nhất hai ẩn.',
            steps: [
              { keys: 'MENU → 9 → 1 → 2', description: 'Chọn giải hệ phương trình 2 ẩn.' },
              { keys: 'Nhập hệ số a, b, c rồi a\', b\', c\'', description: 'Bấm = để đọc nghiệm x và y (hoặc No Solution / Infinite Sol).' },
            ],
          },
        ],
        theorySections: [
          {
            title: '1. Phương pháp thế và Phương pháp cộng đại số',
            content: 'Cả hai phương pháp đều nhằm mục đích khử bớt một ẩn để đưa về giải phương trình bậc nhất một ẩn.',
            bulletPoints: [
              'Phương pháp thế: biểu diễn một ẩn theo ẩn kia từ một phương trình rồi thế vào phương trình còn lại.',
              'Phương pháp cộng đại số: nhân hai vế với số thích hợp (nếu cần) để làm hệ số một ẩn bằng nhau hoặc đối nhau rồi cộng/trừ vế theo vế.',
            ],
            sampleExample: {
              problem: 'Giải hệ phương trình $\\begin{cases} 3x + 2y = 7 \\\\ 2x - 2y = 3 \\end{cases}$.',
              solution: 'Cộng từng vế hai phương trình: $5x = 10 \\Leftrightarrow x = 2$.\nThay $x = 2$ vào phương trình đầu: $3(2) + 2y = 7 \\Leftrightarrow 2y = 1 \\Leftrightarrow y = \\dfrac{1}{2}$.\nVậy hệ có nghiệm duy nhất $\\left(2; \\dfrac{1}{2}\\right)$.',
            },
          },
        ],
        exerciseTypes: [
          {
            id: 'c1-b2-dang-1',
            title: 'Dạng 1. Giải hệ phương trình bằng phương pháp đặt ẩn phụ',
            method: [
              'Tìm điều kiện xác định của phân thức hoặc căn thức trong hệ.',
              'Đặt ẩn phụ thích hợp (ví dụ $u = \\frac{1}{x - 1}, v = \\frac{1}{y + 2}$) để đưa về hệ bậc nhất hai ẩn.',
            ],
            examples: [
              {
                title: 'Ví dụ 1',
                problem: 'Giải hệ $\\begin{cases} \\dfrac{2}{x} + \\dfrac{1}{y} = 4 \\\\ \\dfrac{1}{x} - \\dfrac{1}{y} = -1 \\end{cases}$ ($x, y \\ne 0$).',
                solution: 'Đặt $u = \\dfrac{1}{x}, v = \\dfrac{1}{y}$. Hệ trở thành $\\begin{cases} 2u + v = 4 \\\\ u - v = -1 \\end{cases} \\Leftrightarrow \\begin{cases} 3u = 3 \\\\ v = u + 1 \\end{cases} \\Leftrightarrow \\begin{cases} u = 1 \\\\ v = 2 \\end{cases}$.\nSuy ra $x = 1, y = \\dfrac{1}{2}$ (thỏa mãn).',
              },
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 1.6 SGK',
            question: 'Giải các hệ phương trình sau bằng phương pháp thế:\na) $\\begin{cases} x - y = 3 \\\\ 3x - 4y = 2 \\end{cases}$;\nb) $\\begin{cases} 7x - 3y = 13 \\\\ 4x + y = 2 \\end{cases}$.',
            solution: 'a) Rút $x = y + 3$ thế vào $3(y+3) - 4y = 2 \\Rightarrow y = 7, x = 10$.\nb) Rút $y = 2 - 4x$ thế vào $7x - 3(2-4x)=13 \\Rightarrow 19x=19 \\Rightarrow x = 1, y = -2$.',
            difficulty: 'NB',
          },
          {
            number: 'Bài 1.8 SGK',
            question: 'Tìm $a$ và $b$ để đường thẳng $y = ax + b$ đi qua hai điểm $A(1; 3)$ và $B(-2; -3)$.',
            solution: 'Ta có hệ $\\begin{cases} a + b = 3 \\\\ -2a + b = -3 \\end{cases} \\Leftrightarrow \\begin{cases} 3a = 6 \\\\ b = 3 - a \\end{cases} \\Leftrightarrow \\begin{cases} a = 2 \\\\ b = 1 \\end{cases}$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-3',
        number: 3,
        title: 'Giải bài toán bằng cách lập hệ phương trình',
        summary: 'Cách đặt hai ẩn số $x, y$, thiết lập hai mối quan hệ độc lập thành hệ phương trình bậc nhất hai ẩn để giải quyết các bài toán thực tế.',
        proTips: [
          'Đọc kỹ câu hỏi của đề để chọn trực tiếp hai đại lượng cần tìm làm ẩn $x, y$, chú ý đặt điều kiện nguyên dương (nếu đếm người/vật) hoặc $> 0$.',
          'Với bài toán làm chung công việc: toàn bộ công việc coi là $1$, năng suất $1$ ngày của người thứ nhất là $\\frac{1}{x}$.',
        ],
        commonMistakes: [
          'Quên điều kiện $x > 0, y > 0$ hoặc quên kiểm tra $x \\in \\mathbb{N}^*$ trước khi kết luận.',
          'Nhầm phần trăm tăng/giảm: tăng $15\\%$ nghĩa là nhân với $1{,}15$ (hoặc cộng thêm $0{,}15x$).',
        ],
        keyFormulas: [
          {
            name: 'Công thức toán cấu tạo số & năng suất',
            formula: '\\overline{xy} = 10x + y; \\quad \\dfrac{1}{x} + \\dfrac{1}{y} = \\dfrac{1}{T_{\\text{chung}}}',
            note: 'Trong đó $x \\in \\{1..9\\},\\; y \\in \\{0..9\\}$ cho số tự nhiên có hai chữ số.',
          },
        ],
        theorySections: [
          {
            title: '1. Các dạng toán lập hệ phương trình trọng tâm',
            content: 'Toán chuyển động, toán năng suất (làm chung – làm riêng), toán phần trăm (kế hoạch – thực hiện), toán hóa học nồng độ dung dịch và toán cấu tạo số.',
            bulletPoints: [
              'Bước 1: Chọn hai ẩn, ghi rõ đơn vị và điều kiện.',
              'Bước 2: Lập hệ 2 phương trình và giải hệ.',
              'Bước 3: Đối chiếu điều kiện và trả lời đúng yêu cầu đề bài.',
            ],
            sampleExample: {
              problem: 'Hai người thợ cùng làm một công việc trong $6$ ngày thì xong. Nếu người thứ nhất làm $3$ ngày và người thứ hai làm $2$ ngày thì xong $\\frac{2}{5}$ công việc. Hỏi mỗi người làm một mình thì bao lâu xong?',
              solution: 'Gọi thời gian làm một mình xong công việc của hai người lần lượt là $x, y$ (ngày, $x, y > 6$).\nHệ phương trình: $\\begin{cases} \\dfrac{1}{x} + \\dfrac{1}{y} = \\dfrac{1}{6} \\\\ \\dfrac{3}{x} + \\dfrac{2}{y} = \\dfrac{2}{5} \\end{cases}$.\nĐặt $u = \\frac{1}{x}, v = \\frac{1}{y}$ giải được $u = \\frac{1}{15}, v = \\frac{1}{10}$.\nVậy người thứ nhất làm $15$ ngày, người thứ hai làm $10$ ngày.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 1.15 SGK',
            question: 'Một mảnh đất hình chữ nhật có chu vi là $80\\text{ m}$. Nếu tăng chiều dài thêm $3\\text{ m}$ và tăng chiều rộng thêm $5\\text{ m}$ thì diện tích tăng thêm $195\\text{ m}^2$. Tính chiều dài và chiều rộng ban đầu.',
            solution: 'Gọi chiều dài $x$, chiều rộng $y$ ($x > y > 0$). Ta có hệ $\\begin{cases} x + y = 40 \\\\ (x + 3)(y + 5) = xy + 195 \\end{cases} \\Leftrightarrow \\begin{cases} x + y = 40 \\\\ 5x + 3y = 180 \\end{cases} \\Leftrightarrow \\begin{cases} x = 30 \\\\ y = 10 \\end{cases}$.',
            difficulty: 'VD',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-2',
    number: 2,
    title: 'Phương trình và bất phương trình bậc nhất một ẩn',
    term: 1,
    termLabel: 'Học kỳ I',
    badgeColor: 'from-indigo-600 to-blue-600',
    description: 'Phương trình tích, phương trình chứa ẩn ở mẫu quy về bậc nhất, bất đẳng thức, tính chất liên hệ thứ tự và bất phương trình bậc nhất một ẩn.',
    lessons: [
      {
        id: 'bai-4',
        number: 4,
        title: 'Phương trình quy về phương trình bậc nhất một ẩn',
        summary: 'Cách giải phương trình tích $(ax + b)(cx + d) = 0$ và phương trình chứa ẩn ở mẫu thức (tìm ĐKXĐ, quy đồng khử mẫu, đối chiếu ĐKXĐ).',
        proTips: [
          'Với phương trình chứa ẩn ở mẫu, BẮT BUỘC tìm Điều kiện xác định (mẫu $\\ne 0$) đầu tiên và dùng dấu suy ra ($\\Rightarrow$) khi khử mẫu, cuối cùng phải đối chiếu lại ĐKXĐ!',
        ],
        commonMistakes: [
          'Nhận cả nghiệm làm mẫu thức bằng $0$ do quên đối chiếu điều kiện xác định.',
          'Rút gọn hai vế cho một biểu thức chứa ẩn $x$ dẫn đến mất nghiệm của phương trình tích.',
        ],
        keyFormulas: [
          {
            name: 'Phương trình tích',
            formula: 'A(x) \\cdot B(x) = 0 \\Leftrightarrow A(x) = 0 \\text{ hoặc } B(x) = 0',
            note: 'Đưa vế phải về $0$ rồi phân tích vế trái thành nhân tử.',
          },
        ],
        theorySections: [
          {
            title: '1. Phương trình tích và Phương trình chứa ẩn ở mẫu',
            content: 'Chuyển toàn bộ các hạng tử sang một vế để phân tích nhân tử đối với phương trình tích; tìm ĐKXĐ, quy đồng và khử mẫu đối với phương trình chứa ẩn ở mẫu.',
            bulletPoints: [
              'Bước 1 (chứa ẩn ở mẫu): Tìm ĐKXĐ để mọi mẫu thức khác $0$.',
              'Bước 2: Quy đồng mẫu hai vế rồi khử mẫu.',
              'Bước 3: Giải phương trình nhận được và kiểm tra ĐKXĐ.',
            ],
            sampleExample: {
              problem: 'Giải phương trình $\\dfrac{x + 2}{x - 2} - \\dfrac{1}{x} = \\dfrac{2}{x(x - 2)}$.',
              solution: 'ĐKXĐ: $x \\ne 0$ và $x \\ne 2$.\nQuy đồng khử mẫu: $x(x + 2) - (x - 2) = 2 \\Leftrightarrow x^2 + x + 2 = 2 \\Leftrightarrow x^2 + x = 0 \\Leftrightarrow x(x + 1) = 0$.\nSuy ra $x = 0$ (loại) hoặc $x = -1$ (nhận). Vậy tập nghiệm $S = \\{-1\\}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 2.1 SGK',
            question: 'Giải các phương trình:\na) $(2x - 6)(x + 3) = 0$;\nb) $x^2 - 4x + (x - 4) = 0$.',
            solution: 'a) $x = 3$ hoặc $x = -3$.\nb) $(x - 4)(x + 1) = 0 \\Rightarrow x = 4$ hoặc $x = -1$.',
            difficulty: 'NB',
          },
          {
            number: 'Bài 2.3 SGK',
            question: 'Giải phương trình $\\dfrac{2}{x - 1} + \\dfrac{1}{x + 1} = \\dfrac{4}{x^2 - 1}$.',
            solution: 'ĐKXĐ: $x \\ne \\pm 1$. Khử mẫu: $2(x + 1) + (x - 1) = 4 \\Leftrightarrow 3x + 1 = 4 \\Leftrightarrow x = 1$ (loại). Vậy phương trình vô nghiệm.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-5',
        number: 5,
        title: 'Bất đẳng thức và tính chất',
        summary: 'Khái niệm bất đẳng thức $a < b$, $a \\le b$, tính chất bắc cầu, tính chất cộng hai vế và nhân hai vế với một số dương hoặc số âm.',
        proTips: [
          'Cẩn thận nhất khi nhân (hoặc chia) hai vế của bất đẳng thức với một số ÂM: dấu bất đẳng thức lập tức ĐỔI CHIỀU!',
        ],
        commonMistakes: [
          'Quên đổi chiều bất đẳng thức khi nhân hai vế với số âm.',
          'Trừ hai bất đẳng thức cùng chiều (điều này KHÔNG đúng nói chung).',
        ],
        keyFormulas: [
          {
            name: 'Tính chất cộng & nhân của bất đẳng thức',
            formula: '\\begin{cases} a < b \\Rightarrow a + c < b + c \\\\ a < b,\\; c > 0 \\Rightarrow ac < bc \\\\ a < b,\\; c < 0 \\Rightarrow ac > bc \\end{cases}',
            note: 'Tính chất bắc cầu: $a < b$ và $b < c \\Rightarrow a < c$.',
          },
        ],
        theorySections: [
          {
            title: '1. Tính chất cơ bản của bất đẳng thức',
            content: 'Để chứng minh $A \\ge B$, ta thường xét hiệu $A - B$ và chứng minh $A - B \\ge 0$ (chẳng hạn đưa về tổng các bình phương).',
            bulletPoints: [
              'Hằng đẳng thức hay dùng: $(a - b)^2 \\ge 0 \\Rightarrow a^2 + b^2 \\ge 2ab$.',
            ],
            sampleExample: {
              problem: 'Cho $a > b$. So sánh $2a - 5$ và $2b - 5$; so sánh $-3a + 1$ và $-3b + 1$.',
              solution: '1. Vì $a > b$ và $2 > 0$ nên $2a > 2b \\Rightarrow 2a - 5 > 2b - 5$.\n2. Vì $a > b$ và $-3 < 0$ nên $-3a < -3b \\Rightarrow -3a + 1 < -3b + 1$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 2.7 SGK',
            question: 'Chứng minh rằng với mọi số thực $a, b$, ta luôn có $a^2 + b^2 + 2 \\ge 2(a + b)$.',
            solution: 'Xét hiệu $a^2 + b^2 + 2 - 2a - 2b = (a - 1)^2 + (b - 1)^2 \\ge 0$ với mọi $a, b \\in \\mathbb{R}$. Đẳng thức xảy ra khi $a = b = 1$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'bai-6',
        number: 6,
        title: 'Bất phương trình bậc nhất một ẩn',
        summary: 'Định nghĩa bất phương trình bậc nhất một ẩn $ax + b > 0$ (hoặc $<, \\le, \\ge$, $a \\ne 0$), cách giải và biểu diễn nghiệm trên trục số.',
        diagramType: 'number_line',
        proTips: [
          'Khi chia hai vế cho hệ số $a < 0$, nhớ đổi chiều bất phương trình ngay lập tức!',
        ],
        commonMistakes: [
          'Chia cho hệ số âm mà quên đổi chiều bất đẳng thức.',
        ],
        keyFormulas: [
          {
            name: 'Giải BPT bậc nhất một ẩn ax + b > 0 (a ≠ 0)',
            formula: 'x > -\\dfrac{b}{a} \\; (\\text{nếu } a > 0); \\qquad x < -\\dfrac{b}{a} \\; (\\text{nếu } a < 0)',
            note: 'Biểu diễn nghiệm trên trục số dùng ngoặc tròn cho $<, >$ và ngoặc vuông cho $\\le, \\ge$.',
          },
        ],
        theorySections: [
          {
            title: '1. Giải bất phương trình bậc nhất một ẩn',
            content: 'Bất phương trình dạng $ax + b > 0$ (hoặc $ax + b < 0$, $ax + b \\ge 0$, $ax + b \\le 0$) với $a \\ne 0$ được gọi là bất phương trình bậc nhất một ẩn.',
            bulletPoints: [
              'Quy tắc chuyển vế: chuyển một hạng tử từ vế này sang vế kia thì phải đổi dấu hạng tử đó.',
              'Quy tắc nhân/chia: giữ nguyên chiều nếu số dương, đổi chiều nếu số âm.',
            ],
            sampleExample: {
              problem: 'Giải bất phương trình $3(x - 2) - 5x \\le 4$.',
              solution: '$3x - 6 - 5x \\le 4 \\Leftrightarrow -2x \\le 10 \\Leftrightarrow x \\ge -5$.\nVậy nghiệm của bất phương trình là $x \\ge -5$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 2.13 SGK',
            question: 'Giải các bất phương trình:\na) $5x - 10 > 0$;\nb) $-3x + 9 \\ge 0$;\nc) $\\dfrac{2x - 1}{3} < \\dfrac{x + 2}{2}$.',
            solution: 'a) $x > 2$.\nb) $-3x \\ge -9 \\Leftrightarrow x \\le 3$.\nc) Nhân hai vế với $6$: $2(2x - 1) < 3(x + 2) \\Leftrightarrow 4x - 2 < 3x + 6 \\Leftrightarrow x < 8$.',
            difficulty: 'NB',
            diagramType: 'number_line',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-3',
    number: 3,
    title: 'Căn bậc hai và căn bậc ba',
    term: 1,
    termLabel: 'Học kỳ I',
    badgeColor: 'from-emerald-600 to-teal-600',
    description: 'Căn bậc hai số học, căn thức bậc hai $\\sqrt{A}$, hằng đẳng thức $\\sqrt{A^2} = |A|$, các phép biến đổi đơn giản, rút gọn biểu thức chứa căn và căn bậc ba.',
    lessons: [
      {
        id: 'bai-7',
        number: 7,
        title: 'Căn bậc hai và căn thức bậc hai',
        summary: 'Căn bậc hai của số không âm $a$, điều kiện xác định của $\\sqrt{A}$ là $A \\ge 0$ và hằng đẳng thức $\\sqrt{A^2} = |A|$.',
        proTips: [
          'Mọi số dương $a$ có ĐÚNG HAI căn bậc hai đối nhau là $\\sqrt{a}$ và $-\\sqrt{a}$; còn $\\sqrt{a}$ là căn bậc hai SỐ HỌC (luôn không âm).',
          'Khi phá dấu giá trị tuyệt đối $|A|$, phải xét dấu biểu thức $A$: nếu $A \\ge 0$ thì $|A| = A$, nếu $A < 0$ thì $|A| = -A$.',
        ],
        commonMistakes: [
          'Viết sai $\\sqrt{A^2} = A$ mà quên dấu giá trị tuyệt đối $|A|$ (ví dụ $\\sqrt{(2 - \\sqrt{5})^2} = \\sqrt{5} - 2$ vì $2 < \\sqrt{5}$).',
          'Nhầm $\\sqrt{9} = \\pm 3$ (sai: $\\sqrt{9} = 3$, chỉ có "căn bậc hai của $9$" mới là $3$ và $-3$).',
        ],
        keyFormulas: [
          {
            name: 'Điều kiện xác định & Hằng đẳng thức căn bậc hai',
            formula: '\\sqrt{A} \\text{ xác định } \\Leftrightarrow A \\ge 0; \\qquad \\sqrt{A^2} = |A| = \\begin{cases} A & \\text{nếu } A \\ge 0 \\\\ -A & \\text{nếu } A < 0 \\end{cases}',
            note: 'Đặc biệt: $(\\sqrt{a})^2 = a$ với mọi $a \\ge 0$.',
          },
        ],
        theorySections: [
          {
            title: '1. Căn thức bậc hai và hằng đẳng thức √(A²) = |A|',
            content: 'Căn thức bậc hai $\\sqrt{A}$ xác định khi biểu thức lấy căn $A$ nhận giá trị không âm ($A \\ge 0$).',
            bulletPoints: [
              'Nếu $\\sqrt{A}$ nằm ở mẫu thức dạng $\\frac{1}{\\sqrt{A}}$ thì điều kiện là $A > 0$.',
            ],
            sampleExample: {
              problem: 'a) Tìm ĐKXĐ của $\\sqrt{2x - 6}$.\nb) Rút gọn $\\sqrt{(3 - \\sqrt{10})^2}$.',
              solution: 'a) $2x - 6 \\ge 0 \\Leftrightarrow x \\ge 3$.\nb) $\\sqrt{(3 - \\sqrt{10})^2} = |3 - \\sqrt{10}| = \\sqrt{10} - 3$ (vì $3 = \\sqrt{9} < \\sqrt{10}$).',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 3.1 SGK',
            question: 'Tìm các căn bậc hai của $25$, $\\dfrac{4}{9}$ và $0{,}16$.',
            solution: 'Căn bậc hai của $25$ là $5$ và $-5$; của $\\frac{4}{9}$ là $\\frac{2}{3}$ và $-\\frac{2}{3}$; của $0{,}16$ là $0{,}4$ và $-0{,}4$.',
            difficulty: 'NB',
          },
          {
            number: 'Bài 3.5 SGK',
            question: 'Rút gọn biểu thức $\\sqrt{x^2 - 4x + 4} + x$ với $x < 2$.',
            solution: '$\\sqrt{(x - 2)^2} + x = |x - 2| + x$. Vì $x < 2$ nên $x - 2 < 0 \\Rightarrow |x - 2| = 2 - x$. Vậy biểu thức bằng $(2 - x) + x = 2$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-8',
        number: 8,
        title: 'Khai căn bậc hai với phép nhân và phép chia',
        summary: 'Quy tắc khai căn bậc hai của một tích $\\sqrt{AB} = \\sqrt{A}\\cdot\\sqrt{B}$ ($A, B \\ge 0$) và một thương $\\sqrt{\\frac{A}{B}} = \\frac{\\sqrt{A}}{\\sqrt{B}}$ ($A \\ge 0, B > 0$).',
        proTips: [
          'Áp dụng linh hoạt theo cả hai chiều: tách căn khi mỗi thừa số là số chính phương, hoặc gộp căn khi tích/thương hai số tạo ra số chính phương.',
        ],
        commonMistakes: [
          'Tách sai $\\sqrt{a + b} = \\sqrt{a} + \\sqrt{b}$ (KHÔNG CÓ quy tắc khai căn của một tổng/hiệu!).',
        ],
        keyFormulas: [
          {
            name: 'Khai căn một tích và một thương',
            formula: '\\sqrt{A\\cdot B} = \\sqrt{A}\\cdot\\sqrt{B} \\; (A, B \\ge 0); \\qquad \\sqrt{\\dfrac{A}{B}} = \\dfrac{\\sqrt{A}}{\\sqrt{B}} \\; (A \\ge 0, B > 0)',
            note: 'Chú ý dấu của $A, B$ khi chứa biến số.',
          },
        ],
        theorySections: [
          {
            title: '1. Liên hệ giữa phép nhân, phép chia và phép khai căn',
            content: 'Với các biểu thức không âm, căn bậc hai của một tích bằng tích các căn bậc hai; căn bậc hai của một thương bằng thương các căn bậc hai.',
            bulletPoints: [
              'Quy tắc khai căn một tích: $\\sqrt{A\\cdot B} = \\sqrt{A}\\cdot\\sqrt{B}$ với $A \\ge 0, B \\ge 0$.',
              'Quy tắc khai căn một thương: $\\sqrt{\\dfrac{A}{B}} = \\dfrac{\\sqrt{A}}{\\sqrt{B}}$ với $A \\ge 0, B > 0$.',
            ],
            sampleExample: {
              problem: 'Tính $\\sqrt{12} \\cdot \\sqrt{3}$ và $\\dfrac{\\sqrt{50}}{\\sqrt{2}}$.',
              solution: '$\\sqrt{12} \\cdot \\sqrt{3} = \\sqrt{36} = 6$.\n$\\dfrac{\\sqrt{50}}{\\sqrt{2}} = \\sqrt{\\dfrac{50}{2}} = \\sqrt{25} = 5$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 3.8 SGK',
            question: 'Tính giá trị biểu thức $\\sqrt{1{,}6} \\cdot \\sqrt{2{,}5} + \\dfrac{\\sqrt{75}}{\\sqrt{3}}$.',
            solution: '$\\sqrt{1{,}6 \\cdot 2{,}5} + \\sqrt{25} = \\sqrt{4} + 5 = 2 + 5 = 7$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-9',
        number: 9,
        title: 'Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai',
        summary: 'Đưa thừa số ra ngoài/vào trong dấu căn, khử mẫu biểu thức lấy căn, trục căn thức ở mẫu bằng biểu thức liên hợp và rút gọn biểu thức tổng hợp.',
        proTips: [
          'Lượng liên hợp thường gặp: $(\\sqrt{A} + \\sqrt{B})(\\sqrt{A} - \\sqrt{B}) = A - B$; $(\\sqrt{A} + b)(\\sqrt{A} - b) = A - b^2$.',
          'Khi rút gọn phân thức chứa căn $\\sqrt{x}$, hãy phân tích mẫu thức thành nhân tử trước (ví dụ $x - 4 = (\\sqrt{x}-2)(\\sqrt{x}+2)$).',
        ],
        commonMistakes: [
          'Đưa thừa số âm vào trong dấu căn mà quên để dấu trừ ở ngoài: với $A < 0$, $A\\sqrt{B} = -\\sqrt{A^2 B}$.',
        ],
        keyFormulas: [
          {
            name: 'Đưa thừa số & Trục căn thức ở mẫu',
            formula: '\\sqrt{A^2 B} = |A|\\sqrt{B}; \\qquad \\dfrac{C}{\\sqrt{A} \\pm \\sqrt{B}} = \\dfrac{C(\\sqrt{A} \\mp \\sqrt{B})}{A - B}',
            note: 'Điều kiện mẫu khác $0$ và biểu thức dưới căn không âm.',
          },
        ],
        theorySections: [
          {
            title: '1. Các phép biến đổi căn thức cơ bản',
            content: 'Biến đổi căn thức về dạng đồng dạng để cộng trừ các căn bậc hai và trục căn thức ở mẫu.',
            bulletPoints: [
              'Đưa thừa số ra ngoài dấu căn: $\\sqrt{A^2 B} = |A|\\sqrt{B}$ ($B \\ge 0$).',
              'Trục căn thức ở mẫu bằng cách nhân cả tử và mẫu với $\\sqrt{A}$ hoặc biểu thức liên hợp.',
            ],
            sampleExample: {
              problem: 'Rút gọn $A = \\sqrt{20} - 2\\sqrt{45} + \\dfrac{4}{\\sqrt{5} - 1}$.',
              solution: '$\\sqrt{20} = 2\\sqrt{5}$, $2\\sqrt{45} = 6\\sqrt{5}$, $\\dfrac{4}{\\sqrt{5} - 1} = \\dfrac{4(\\sqrt{5} + 1)}{5 - 1} = \\sqrt{5} + 1$.\nSuy ra $A = 2\\sqrt{5} - 6\\sqrt{5} + \\sqrt{5} + 1 = 1 - 3\\sqrt{5}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 3.14 SGK',
            question: 'Rút gọn biểu thức $P = \\left(\\dfrac{1}{\\sqrt{x} - 1} - \\dfrac{1}{\\sqrt{x} + 1}\\right) \\cdot \\dfrac{x - 1}{2}$ với $x \\ge 0, x \\ne 1$.',
            solution: '$P = \\dfrac{(\\sqrt{x} + 1) - (\\sqrt{x} - 1)}{x - 1} \\cdot \\dfrac{x - 1}{2} = \\dfrac{2}{x - 1} \\cdot \\dfrac{x - 1}{2} = 1$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-10',
        number: 10,
        title: 'Căn bậc ba và căn thức bậc ba',
        summary: 'Khái niệm căn bậc ba $\\sqrt[3]{a}$ (xác định với MỌI số thực $a$), tính chất $\\sqrt[3]{a^3} = a$ và quy tắc tính toán với căn bậc ba.',
        proTips: [
          'Khác với căn bậc hai, căn bậc ba $\\sqrt[3]{A}$ xác định với MỌI $A$ (kể cả số âm), và $\\sqrt[3]{-a} = -\\sqrt[3]{a}$.',
        ],
        commonMistakes: [
          'Đặt điều kiện $A \\ge 0$ cho căn bậc ba $\\sqrt[3]{A}$ (không cần thiết, trừ khi nằm ở mẫu thì mẫu $\\ne 0$).',
        ],
        keyFormulas: [
          {
            name: 'Định nghĩa & Tính chất Căn bậc ba',
            formula: '\\sqrt[3]{a} = x \\Leftrightarrow x^3 = a; \\qquad (\\sqrt[3]{a})^3 = \\sqrt[3]{a^3} = a',
            note: '$\\sqrt[3]{ab} = \\sqrt[3]{a}\\cdot\\sqrt[3]{b}$ và $\\sqrt[3]{\\frac{a}{b}} = \\frac{\\sqrt[3]{a}}{\\sqrt[3]{b}}$ ($b \\ne 0$).',
          },
        ],
        theorySections: [
          {
            title: '1. Căn bậc ba và căn thức bậc ba',
            content: 'Mỗi số thực $a$ đều có duy nhất một căn bậc ba, kí hiệu $\\sqrt[3]{a}$. Nếu $a > 0$ thì $\\sqrt[3]{a} > 0$; nếu $a < 0$ thì $\\sqrt[3]{a} < 0$.',
            bulletPoints: [
              'Mọi số thực đều có duy nhất một căn bậc ba cùng dấu với nó.',
              'Tính chất bảo toàn dấu: $\\sqrt[3]{-a} = -\\sqrt[3]{a}$ và $a < b \\Leftrightarrow \\sqrt[3]{a} < \\sqrt[3]{b}$.',
            ],
            sampleExample: {
              problem: 'Tính $\\sqrt[3]{27} - \\sqrt[3]{-8} + \\sqrt[3]{125}$.',
              solution: '$\\sqrt[3]{27} - \\sqrt[3]{-8} + \\sqrt[3]{125} = 3 - (-2) + 5 = 10$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 3.21 SGK',
            question: 'Một bể nước hình lập phương có thể tích là $8\\text{ m}^3$. Tính độ dài cạnh của bể nước đó.',
            solution: 'Độ dài cạnh là $\\sqrt[3]{8} = 2\\text{ m}$.',
            difficulty: 'NB',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-4',
    number: 4,
    title: 'Hệ thức lượng trong tam giác vuông',
    term: 1,
    termLabel: 'Học kỳ I',
    badgeColor: 'from-sky-600 to-indigo-600',
    description: 'Tỉ số lượng giác của góc nhọn (sin, cos, tan, cot), hệ thức giữa cạnh và góc trong tam giác vuông và bài toán đo đạc thực tế.',
    lessons: [
      {
        id: 'bai-11',
        number: 11,
        title: 'Tỉ số lượng giác của góc nhọn',
        summary: 'Định nghĩa $\\sin\\alpha, \\cos\\alpha, \\tan\\alpha, \\cot\\alpha$ trong tam giác vuông, tỉ số lượng giác của hai góc phụ nhau và bảng giá trị các góc đặc biệt $30^\\circ, 45^\\circ, 60^\\circ$.',
        diagramType: 'triangle_trig',
        proTips: [
          'Câu thần chú nhớ mãi: "Sin đi học (đối/huyền) – Cos không hư (kề/huyền) – Tan đoàn kết (đối/kề) – Cot kết đoàn (kề/đối)".',
          'Hai góc phụ nhau ($\alpha + \beta = 90^\\circ$) thì chéo nhau: $\\sin\\alpha = \\cos\\beta$, $\\tan\\alpha = \\cot\\beta$.',
        ],
        commonMistakes: [
          'Xác định nhầm cạnh đối và cạnh kề khi xét từ các góc nhọn khác nhau trong tam giác vuông.',
        ],
        keyFormulas: [
          {
            name: 'Định nghĩa tỉ số lượng giác góc nhọn α',
            formula: '\\sin\\alpha = \\dfrac{\\text{đối}}{\\text{huyền}},\\; \\cos\\alpha = \\dfrac{\\text{kề}}{\\text{huyền}},\\; \\tan\\alpha = \\dfrac{\\text{đối}}{\\text{kề}},\\; \\cot\\alpha = \\dfrac{\\text{kề}}{\\text{đối}}',
            note: 'Hằng đẳng thức: $\\sin^2\\alpha + \\cos^2\\alpha = 1$; $\\tan\\alpha \\cdot \\cot\\alpha = 1$; $\\tan\\alpha = \\frac{\\sin\\alpha}{\\cos\\alpha}$.',
          },
        ],
        referenceTables: [
          {
            id: 'trig-special-9',
            title: 'Bảng tỉ số lượng giác các góc đặc biệt',
            headers: ['Góc α', '30°', '45°', '60°'],
            rows: [
              ['sin α', '$\\frac{1}{2}$', '$\\frac{\\sqrt{2}}{2}$', '$\\frac{\\sqrt{3}}{2}$'],
              ['cos α', '$\\frac{\\sqrt{3}}{2}$', '$\\frac{\\sqrt{2}}{2}$', '$\\frac{1}{2}$'],
              ['tan α', '$\\frac{\\sqrt{3}}{3}$', '$1$', '$\\sqrt{3}$'],
              ['cot α', '$\\sqrt{3}$', '$1$', '$\\frac{\\sqrt{3}}{3}$'],
            ],
          },
        ],
        theorySections: [
          {
            title: '1. Tỉ số lượng giác của góc nhọn',
            content: 'Với mọi góc nhọn $\\alpha$ ($0^\\circ < \\alpha < 90^\\circ$), ta luôn có $0 < \\sin\\alpha < 1$ và $0 < \\cos\\alpha < 1$.',
            bulletPoints: [
              'Ghi nhớ tỉ số lượng giác: $\\sin\\alpha = \\frac{\\text{đối}}{\\text{huyền}}$, $\\cos\\alpha = \\frac{\\text{kề}}{\\text{huyền}}$, $\\tan\\alpha = \\frac{\\text{đối}}{\\text{kề}}$, $\\cot\\alpha = \\frac{\\text{kề}}{\\text{đối}}$.',
              'Hai góc phụ nhau ($\alpha + \\beta = 90^\\circ$) có $\\sin\\alpha = \\cos\\beta$ và $\\tan\\alpha = \\cot\\beta$.',
            ],
            sampleExample: {
              problem: 'Cho $\\triangle ABC$ vuông tại $A$ có $AB = 3\\text{ cm}, AC = 4\\text{ cm}$. Tính các tỉ số lượng giác của góc $B$.',
              solution: 'Theo Pythagore: $BC = \\sqrt{3^2 + 4^2} = 5\\text{ cm}$.\nVới góc $B$: cạnh đối là $AC = 4$, cạnh kề là $AB = 3$, cạnh huyền là $BC = 5$.\nVậy $\\sin B = \\frac{4}{5},\\; \\cos B = \\frac{3}{5},\\; \\tan B = \\frac{4}{3},\\; \\cot B = \\frac{3}{4}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 4.1 SGK',
            question: 'Cho $\\triangle ABC$ vuông tại $A$, $AB = 6\\text{ cm}$, $BC = 10\\text{ cm}$. Tính $\\sin C, \\cos C, \\tan C$.',
            solution: '$AC = \\sqrt{10^2 - 6^2} = 8\\text{ cm}$.\n$\\sin C = \\frac{6}{10} = 0{,}6;\\; \\cos C = \\frac{8}{10} = 0{,}8;\\; \\tan C = \\frac{6}{8} = 0{,}75$.',
            difficulty: 'NB',
            diagramType: 'triangle_trig',
          },
        ],
      },
      {
        id: 'bai-12',
        number: 12,
        title: 'Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng',
        summary: 'Hệ thức liên hệ cạnh góc vuông với cạnh huyền và góc nhọn, giải tam giác vuông và bài toán đo chiều cao, khoảng cách thực tế.',
        diagramType: 'tower_height',
        proTips: [
          'Cạnh góc vuông = (Cạnh huyền) × (sin góc đối / cos góc kề).',
          'Cạnh góc vuông = (Cạnh góc vuông kia) × (tan góc đối / cot góc kề).',
        ],
        commonMistakes: [
          'Nhầm $\\sin$ và $\\cos$ khi tính cạnh góc vuông theo cạnh huyền.',
        ],
        keyFormulas: [
          {
            name: 'Hệ thức cạnh và góc trong ΔABC vuông tại A',
            formula: 'b = a\\sin B = a\\cos C; \\quad b = c\\tan B = c\\cot C',
            note: 'Giải tam giác vuông là tìm tất cả các cạnh và góc chưa biết của tam giác vuông.',
          },
        ],
        theorySections: [
          {
            title: '1. Giải tam giác vuông & Ứng dụng thực tế',
            content: 'Vận dụng hệ thức giữa cạnh và góc để giải tam giác vuông khi biết hai cạnh hoặc một cạnh và một góc nhọn.',
            bulletPoints: [
              'Mỗi cạnh góc vuông bằng cạnh huyền nhân sin góc đối hoặc nhân cos góc kề.',
              'Mỗi cạnh góc vuông bằng cạnh góc vuông kia nhân tan góc đối hoặc nhân cot góc kề.',
            ],
            sampleExample: {
              problem: 'Một chiếc thang dài $5\\text{ m}$ tựa vào tường tạo với mặt đất góc $60^\\circ$. Hỏi chân thang cách chân tường bao nhiêu mét?',
              solution: 'Khoảng cách từ chân thang đến chân tường là $d = 5 \\cdot \\cos 60^\\circ = 5 \\cdot 0{,}5 = 2{,}5\\text{ m}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 4.8 SGK',
            question: 'Tại một thời điểm tia nắng mặt trời tạo với mặt đất góc $40^\\circ$, bóng của một cái cây trên mặt đất dài $12\\text{ m}$. Tính chiều cao của cây (làm tròn đến hàng phần mười).',
            solution: 'Chiều cao cây $h = 12 \\cdot \\tan 40^\\circ \\approx 10{,}1\\text{ m}$.',
            difficulty: 'TH',
            diagramType: 'tower_height',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-5',
    number: 5,
    title: 'Đường tròn',
    term: 1,
    termLabel: 'Học kỳ I',
    badgeColor: 'from-purple-600 to-indigo-600',
    description: 'Mở đầu về đường tròn, cung và dây cung, độ dài cung tròn, diện tích hình quạt tròn – vành khuyên, vị trí tương đối của đường thẳng và đường tròn, của hai đường tròn.',
    lessons: [
      {
        id: 'bai-13',
        number: 13,
        title: 'Mở đầu về đường tròn',
        summary: 'Định nghĩa đường tròn tâm $O$ bán kính $R$, vị trí điểm đối với đường tròn và tính đối xứng tâm, đối xứng trục của đường tròn.',
        diagramType: 'circle_plane',
        proTips: [
          'Mọi đường kính đều là trục đối xứng của đường tròn; tâm $O$ là tâm đối xứng duy nhất.',
        ],
        keyFormulas: [
          {
            name: 'Vị trí điểm M đối với đường tròn (O; R)',
            formula: 'OM < R \\Rightarrow M \\text{ trong}; \\quad OM = R \\Rightarrow M \\text{ trên}; \\quad OM > R \\Rightarrow M \\text{ ngoài}',
            note: 'Đường tròn đi qua 3 điểm không thẳng hàng là duy nhất.',
          },
        ],
        theorySections: [
          {
            title: '1. Khái niệm và tính đối xứng của đường tròn',
            content: 'Đường tròn $(O; R)$ gồm tất cả các điểm cách $O$ một khoảng bằng $R$. Hình tròn có tâm đối xứng là $O$ và vô số trục đối xứng là các đường thẳng đi qua $O$.',
            bulletPoints: [
              'So sánh khoảng cách $OM$ với bán kính $R$ để xác định $M$ nằm trong, trên hay ngoài đường tròn.',
              'Qua ba điểm không thẳng hàng vẽ được duy nhất một đường tròn.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 5.1 SGK',
            question: 'Cho hình chữ nhật $ABCD$ có $AB = 6\\text{ cm}, BC = 8\\text{ cm}$. Chứng minh bốn điểm $A, B, C, D$ cùng thuộc một đường tròn và tính bán kính đường tròn đó.',
            solution: 'Gọi $O$ là giao điểm hai đường chéo $AC, BD$. Ta có $OA = OB = OC = OD = \\frac{AC}{2} = \\frac{\\sqrt{6^2+8^2}}{2} = 5\\text{ cm}$. Vậy $A, B, C, D$ cùng thuộc $(O; 5\\text{ cm})$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-14',
        number: 14,
        title: 'Cung và dây của một đường tròn',
        summary: 'Khái niệm dây cung, đường kính (dây lớn nhất), cung lớn – cung nhỏ, góc ở tâm và liên hệ giữa cung và dây.',
        diagramType: 'circle_plane',
        proTips: [
          'Trong một đường tròn, đường kính luôn là dây cung có độ dài lớn nhất.',
        ],
        keyFormulas: [
          {
            name: 'Số đo cung nhỏ & Cung lớn',
            formula: '\\text{sđ}\\wideparen{AB}_{\\text{nhỏ}} = \\widehat{AOB}; \\qquad \\text{sđ}\\wideparen{AB}_{\\text{lớn}} = 360^\\circ - \\text{sđ}\\wideparen{AB}_{\\text{nhỏ}}',
            note: 'Cung nửa đường tròn có số đo bằng $180^\\circ$.',
          },
        ],
        theorySections: [
          {
            title: '1. Dây cung, đường kính và góc ở tâm',
            content: 'Đoạn thẳng nối hai điểm trên đường tròn là một dây. Dây đi qua tâm là đường kính. Trong một đường tròn, hai dây bằng nhau khi và chỉ khi chúng căng hai cung nhỏ bằng nhau.',
            bulletPoints: [
              'Trong các dây của đường tròn, đường kính là dây có độ dài lớn nhất ($2R$).',
              'Số đo cung nhỏ bằng số đo góc ở tâm chắn cung đó; số đo cả đường tròn bằng $360^\\circ$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 5.5 SGK',
            question: 'Cho đường tròn $(O; 5\\text{ cm})$ và dây $AB = 8\\text{ cm}$. Tính khoảng cách từ tâm $O$ đến dây $AB$.',
            solution: 'Kẻ $OH \\perp AB$ ($H \\in AB$), thì $H$ là trung điểm $AB \\Rightarrow HA = 4\\text{ cm}$.\nTheo Pythagore: $OH = \\sqrt{OA^2 - HA^2} = \\sqrt{5^2 - 4^2} = 3\\text{ cm}$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-15',
        number: 15,
        title: 'Độ dài của cung tròn. Diện tích hình quạt tròn và hình vành khuyên',
        summary: 'Công thức tính chu vi đường tròn $C = 2\\pi R$, độ dài cung $n^\\circ$: $l = \\frac{\\pi R n}{180}$, diện tích hình quạt tròn và hình vành khuyên.',
        diagramType: 'circle_plane',
        proTips: [
          'Liên hệ cực gọn giữa độ dài cung $l$ và diện tích hình quạt $S_q$: $S_q = \\dfrac{l\\cdot R}{2}$ (giống công thức diện tích tam giác!).',
        ],
        commonMistakes: [
          'Nhầm mẫu số $180$ (trong độ dài cung $l$) với $360$ (trong diện tích hình quạt $S_q$).',
        ],
        keyFormulas: [
          {
            name: 'Độ dài cung & Diện tích hình quạt, hình vành khuyên',
            formula: 'l = \\dfrac{\\pi R n}{180}; \\quad S_q = \\dfrac{\\pi R^2 n}{360} = \\dfrac{l\\cdot R}{2}; \\quad S_{vk} = \\pi(R^2 - r^2)',
            note: 'Trong đó $n^\\circ$ là số đo cung bị chắn; $R > r$ là hai bán kính đường tròn đồng tâm.',
          },
        ],
        theorySections: [
          {
            title: '1. Các công thức đo độ dài cung và diện tích quạt tròn',
            content: 'Dựa vào tỉ lệ thuận với số đo góc ở tâm $n^\\circ$ trên tổng $360^\\circ$ của cả đường tròn.',
            bulletPoints: [
              'Độ dài cung tròn $n^\\circ$: $l = \\dfrac{\\pi R n}{180}$.',
              'Diện tích hình quạt tròn: $S_q = \\dfrac{\\pi R^2 n}{360} = \\dfrac{l\\cdot R}{2}$ và hình vành khuyên: $S_{vk} = \\pi(R^2 - r^2)$.',
            ],
            sampleExample: {
              problem: 'Tính độ dài cung $60^\\circ$ và diện tích hình quạt tròn tương ứng của đường tròn bán kính $R = 6\\text{ cm}$.',
              solution: '$l = \\dfrac{\\pi \\cdot 6 \\cdot 60}{180} = 2\\pi\\text{ cm}$.\n$S_q = \\dfrac{l\\cdot R}{2} = \\dfrac{2\\pi \\cdot 6}{2} = 6\\pi\\text{ cm}^2$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 5.10 SGK',
            question: 'Một hình vành khuyên giới hạn bởi hai đường tròn đồng tâm có bán kính $R = 5\\text{ cm}$ và $r = 3\\text{ cm}$. Tính diện tích hình vành khuyên đó.',
            solution: '$S_{vk} = \\pi(5^2 - 3^2) = 16\\pi \\approx 50{,}27\\text{ cm}^2$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-16',
        number: 16,
        title: 'Vị trí tương đối của đường thẳng và đường tròn',
        summary: 'Ba vị trí tương đối giữa đường thẳng $d$ và $(O; R)$ theo khoảng cách $d(O, d)$, dấu hiệu nhận biết tiếp tuyến và tính chất hai tiếp tuyến cắt nhau.',
        diagramType: 'circle_plane',
        proTips: [
          'Tính chất hai tiếp tuyến cắt nhau tại $M$ ($MA, MB$ là tiếp tuyến): $MA = MB$, $MO$ là phân giác $\\widehat{AMB}$, $OM$ là phân giác $\\widehat{AOB}$, và $OM \\perp AB$ tại trung điểm $AB$.',
        ],
        keyFormulas: [
          {
            name: 'Vị trí tương đối giữa đường thẳng a và (O; R) với d = d(O, a)',
            formula: 'd < R: \\text{cắt nhau (2 điểm)}; \\quad d = R: \\text{tiếp xúc (1 điểm)}; \\quad d > R: \\text{không giao nhau}',
            note: 'Tiếp tuyến vuông góc với bán kính đi qua tiếp điểm.',
          },
        ],
        theorySections: [
          {
            title: '1. Tiếp tuyến của đường tròn và Hai tiếp tuyến cắt nhau',
            content: 'Đường thẳng $a$ là tiếp tuyến của $(O; R)$ khi và chỉ khi $a$ đi qua một điểm $H$ thuộc $(O)$ và vuông góc với $OH$ tại $H$.',
            bulletPoints: [
              'Khoảng cách $d = d(O, a)$ quyết định số giao điểm: $d < R$ (2 điểm), $d = R$ (tiếp xúc), $d > R$ (không giao).',
              'Hai tiếp tuyến cắt nhau tại $M$: $MA = MB$, $MO$ là phân giác góc $\\widehat{AMB}$ và $OM$ là phân giác góc $\\widehat{AOB}$.',
            ],
            sampleExample: {
              problem: 'Từ điểm $M$ nằm ngoài $(O; 3\\text{ cm})$ sao cho $OM = 5\\text{ cm}$, kẻ tiếp tuyến $MA$ đến $(O)$ ($A$ là tiếp điểm). Tính độ dài $MA$.',
              solution: 'Vì $MA$ là tiếp tuyến nên $OA \\perp MA$. Theo Pythagore: $MA = \\sqrt{OM^2 - OA^2} = \\sqrt{5^2 - 3^2} = 4\\text{ cm}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 5.16 SGK',
            question: 'Cho $MA, MB$ là hai tiếp tuyến cắt nhau của $(O; 6\\text{ cm})$ biết $OM = 10\\text{ cm}$. Tính $MA$ và độ dài dây $AB$.',
            solution: '$MA = MB = \\sqrt{10^2 - 6^2} = 8\\text{ cm}$. Gọi $H$ là giao của $OM$ và $AB$: $AH = \\frac{OA\\cdot MA}{OM} = \\frac{6\\cdot 8}{10} = 4{,}8\\text{ cm} \\Rightarrow AB = 9{,}6\\text{ cm}$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'bai-17',
        number: 17,
        title: 'Vị trí tương đối của hai đường tròn',
        summary: 'Hệ thức so sánh khoảng cách hai tâm $d = OO\'$ với tổng $R + r$ và hiệu $|R - r|$ để phân biệt hai đường tròn cắt nhau, tiếp xúc nhau, ngoài nhau hay đựng nhau.',
        diagramType: 'circle_plane',
        proTips: [
          'Hai đường tròn $(O; R)$ và $(O\'; r)$ ($R \\ge r$) cắt nhau khi và chỉ khi $|R - r| < OO\' < R + r$ (nhớ giống bất đẳng thức tam giác!).',
        ],
        keyFormulas: [
          {
            name: '5 vị trí tương đối của (O; R) và (O\'; r) (R ≥ r, d = OO\')',
            formula: '\\begin{cases} d > R + r: \\text{ngoài nhau} \\\\ d = R + r: \\text{tiếp xúc ngoài} \\\\ R - r < d < R + r: \\text{cắt nhau} \\\\ d = R - r: \\text{tiếp xúc trong} \\\\ d < R - r: \\text{đựng nhau} \\end{cases}',
            note: 'Đường nối tâm $OO\'$ là trục đối xứng của hình gồm cả hai đường tròn.',
          },
        ],
        theorySections: [
          {
            title: '1. Bảng điều kiện vị trí tương đối của hai đường tròn',
            content: 'Căn cứ vào số điểm chung (2, 1 hoặc 0 điểm chung) và so sánh đoạn nối tâm $d = OO\'$ với $R + r$ và $R - r$.',
            bulletPoints: [
              'Cắt nhau (2 điểm chung): $R - r < OO\' < R + r$.',
              'Tiếp xúc nhau (1 điểm chung): $OO\' = R + r$ (tiếp xúc ngoài) hoặc $OO\' = R - r$ (tiếp xúc trong).',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 5.22 SGK',
            question: 'Xác định vị trí tương đối của $(O; 5\\text{ cm})$ và $(O\'; 3\\text{ cm})$ nếu:\na) $OO\' = 8\\text{ cm}$;\nb) $OO\' = 6\\text{ cm}$;\nc) $OO\' = 2\\text{ cm}$.',
            solution: 'Ta có $R + r = 8$, $R - r = 2$.\na) $d = 8 = R + r \\Rightarrow$ Tiếp xúc ngoài.\nb) $2 < 6 < 8 \\Rightarrow$ Cắt nhau.\nc) $d = 2 = R - r \\Rightarrow$ Tiếp xúc trong.',
            difficulty: 'NB',
          },
        ],
      },
    ],
  },

  ...TOAN_9_CHAPTERS_PART2,
];
