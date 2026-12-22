import { Chapter } from '../types/math';

export const TOAN_9_CHAPTERS_PART2: Chapter[] = [
  // ==========================================
  // HỌC KỲ II (TẬP HAI)
  // ==========================================
  {
    id: 'chuong-6',
    number: 6,
    title: 'Hàm số y = ax² (a ≠ 0). Phương trình bậc hai một ẩn',
    term: 2,
    termLabel: 'Học kỳ II',
    badgeColor: 'from-teal-600 to-emerald-600',
    description: 'Đồ thị hàm số bậc hai y = ax² (a ≠ 0), công thức nghiệm phương trình bậc hai, định lí Viète và giải bài toán bằng cách lập phương trình.',
    lessons: [
      {
        id: 'bai-18',
        number: 18,
        title: 'Hàm số y = ax² (a ≠ 0)',
        summary: 'Tính chất biến thiên và đồ thị Parabol của hàm số $y = ax^2$ ($a \\ne 0$): đi qua gốc $O(0; 0)$, nhận trục tung $Oy$ làm trục đối xứng.',
        diagramType: 'parabola',
        proTips: [
          'Dấu của hệ số $a$ quyết định bề lõm: $a > 0$ đồ thị nằm phía trên trục hoành (lõm quay lên); $a < 0$ đồ thị nằm phía dưới trục hoành (lõm quay xuống).',
          'Khi lập bảng giá trị vẽ Parabol, luôn lấy $x = 0$ ở giữa và các cặp giá trị đối nhau $x = \\pm 1, \\pm 2$ để hai nhánh đối xứng nhau qua $Oy$.',
        ],
        commonMistakes: [
          'Nhầm lẫn chiều biến thiên khi $a > 0$: hàm số nghịch biến khi $x < 0$ và đồng biến khi $x > 0$ (không phải đồng biến trên toàn $\\mathbb{R}$).',
          'Vẽ đỉnh Parabol tại $O(0; 0)$ bị nhọn như chữ V thay vì cong trơn đều.',
        ],
        keyFormulas: [
          {
            name: 'Hàm số bậc hai dạng chuẩn Lớp 9',
            formula: 'y = ax^2 \\quad (a \\ne 0)',
            note: 'Tập xác định $D = \\mathbb{R}$; đồ thị là Parabol đỉnh $O(0; 0)$, trục đối xứng $Oy$.',
          },
          {
            name: 'Tính chất đồng biến, nghịch biến',
            formula: '\\begin{cases} a > 0: \\text{nghịch biến } (x<0),\\; \\text{đồng biến } (x>0) \\\\ a < 0: \\text{đồng biến } (x<0),\\; \\text{nghịch biến } (x>0) \\end{cases}',
            note: 'Điểm $O(0; 0)$ là điểm thấp nhất nếu $a > 0$ và là điểm cao nhất nếu $a < 0$.',
          },
        ],
        calloutBlocks: [
          {
            variant: 'definition',
            badge: 'ĐỒ THỊ PARABOL',
            title: 'Đặc điểm đồ thị hàm số y = ax² (a ≠ 0)',
            content: 'Đồ thị của hàm số $y = ax^2$ ($a \\ne 0$) là một đường cong đi qua gốc tọa độ và nhận trục $Oy$ làm trục đối xứng. Đường cong đó gọi là một parabol với đỉnh $O$.',
            bulletPoints: [
              'Nếu $a > 0$ thì đồ thị nằm phía trên trục hoành, $O$ là điểm thấp nhất của đồ thị.',
              'Nếu $a < 0$ thì đồ thị nằm phía dưới trục hoành, $O$ là điểm cao nhất của đồ thị.',
            ],
          },
        ],
        theorySections: [
          {
            title: '1. Hàm số y = ax² (a ≠ 0) và đồ thị',
            content: 'Hàm số $y = ax^2$ ($a \\ne 0$) xác định với mọi $x \\in \\mathbb{R}$. Do $(-x)^2 = x^2$ nên đồ thị nhận trục tung $Oy$ làm trục đối xứng.',
            bulletPoints: [
              'Xác định hệ số $a$ khi biết đồ thị đi qua điểm $M(x_0; y_0)$ ($x_0 \\ne 0$): $a = \\dfrac{y_0}{x_0^2}$.',
              'Tọa độ giao điểm của parabol $y = ax^2$ và đường thẳng $y = mx + n$ là nghiệm của phương trình hoành độ giao điểm $ax^2 = mx + n$.',
            ],
            sampleExample: {
              problem: 'Tìm hệ số $a$ biết đồ thị hàm số $y = ax^2$ đi qua điểm $A(2; -8)$. Với $a$ vừa tìm được, điểm $B(-3; -18)$ có thuộc đồ thị không?',
              solution: 'Vì đồ thị đi qua $A(2; -8)$ nên $-8 = a \\cdot 2^2 \\Leftrightarrow 4a = -8 \\Leftrightarrow a = -2$.\nHàm số là $y = -2x^2$. Thay $x = -3$ vào ta có $y = -2(-3)^2 = -18$. Vậy điểm $B(-3; -18)$ thuộc đồ thị.',
            },
          },
        ],
        exerciseTypes: [
          {
            id: 'c6-b18-dang-1',
            title: 'Dạng 1. Xác định hệ số a, vẽ đồ thị và bài toán thực tế cổng Parabol',
            method: [
              'Thay tọa độ điểm $M(x_0; y_0)$ thuộc parabol vào $y = ax^2$ để tìm $a$.',
              'Trong bài toán cổng chào, cầu vòm parabol: chọn hệ trục $Oxy$ sao cho đỉnh cổng là $O(0; 0)$ (bề lõm quay xuống thì $a < 0$), khi đó hai chân cổng cách nhau $d$ có hoành độ $\\pm\\frac{d}{2}$.',
            ],
            examples: [
              {
                title: 'Ví dụ 1',
                problem: 'Một cổng chào hình parabol có chiều rộng chân cổng là $8\\text{ m}$ và chiều cao cổng là $4\\text{ m}$. Chọn hệ trục $Oxy$ với gốc $O$ là đỉnh cổng, trục $Oy$ hướng lên trên. Viết phương trình parabol biểu diễn cổng.',
                solution: 'Parabol có đỉnh $O(0; 0)$ và nằm phía dưới trục $Ox$ nên có dạng $y = ax^2$ ($a < 0$).\nHai chân cổng cách nhau $8\\text{ m}$ và thấp hơn đỉnh $4\\text{ m}$ nên đi qua điểm $(4; -4)$.\nThay $x = 4, y = -4$: $-4 = a \\cdot 4^2 \\Rightarrow a = -\\dfrac{1}{4}$.\nVậy phương trình parabol là $y = -\\dfrac{1}{4}x^2$.',
              },
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.1 SGK',
            question: 'Cho hàm số $y = \\dfrac{1}{2}x^2$. Lập bảng giá trị của hàm số khi $x \\in \\{-4; -2; 0; 2; 4\\}$ và vẽ đồ thị hàm số.',
            hint: 'Tính $y$ tương ứng từng giá trị $x$, lấy đối xứng qua $Oy$.',
            solution: 'Bảng giá trị:\n- $x = -4 \\Rightarrow y = 8$\n- $x = -2 \\Rightarrow y = 2$\n- $x = 0 \\Rightarrow y = 0$\n- $x = 2 \\Rightarrow y = 2$\n- $x = 4 \\Rightarrow y = 8$\nĐồ thị là parabol đi qua $O(0; 0)$, $(\\pm 2; 2)$, $(\\pm 4; 8)$, nằm phía trên trục hoành.',
            difficulty: 'NB',
            diagramType: 'parabola',
          },
          {
            number: 'Bài 6.3 SGK',
            question: 'Một chiếc ăng-ten chảo parabol có mặt cắt qua trục là một parabol dạng $y = ax^2$ đi qua điểm $(2; 1)$. Tính độ sâu của chảo khi bán kính miệng chảo là $3\\text{ dm}$ (với đơn vị trên trục là $\\text{dm}$).',
            solution: 'Vì parabol đi qua $(2; 1)$ nên $1 = a \\cdot 2^2 \\Rightarrow a = \\dfrac{1}{4}$.\nTại $x = 3$, ta có $y = \\dfrac{1}{4} \\cdot 3^2 = 2{,}25\\text{ dm}$. Vậy độ sâu của chảo là $2{,}25\\text{ dm}$.',
            difficulty: 'VD',
            diagramType: 'parabola',
          },
        ],
      },
      {
        id: 'bai-19',
        number: 19,
        title: 'Phương trình bậc hai một ẩn',
        summary: 'Định nghĩa phương trình bậc hai $ax^2 + bx + c = 0$ ($a \\ne 0$), công thức nghiệm tổng quát theo $\\Delta = b^2 - 4ac$ và công thức nghiệm thu gọn theo $\\Delta\' = b\'^2 - ac$.',
        proTips: [
          'Nếu hệ số $b$ chẵn ($b = 2b\'$), ưu tiên dùng công thức nghiệm thu gọn $\\Delta\' = b\'^2 - ac$ để giảm sai sót số học.',
          'Kiểm tra nhanh nhẩm nghiệm: nếu $a + b + c = 0$ thì có nghiệm $x_1 = 1, x_2 = \\frac{c}{a}$; nếu $a - b + c = 0$ thì có nghiệm $x_1 = -1, x_2 = -\\frac{c}{a}$.',
        ],
        commonMistakes: [
          'Quên điều kiện $a \\ne 0$ khi bài toán yêu cầu tìm tham số $m$ để phương trình là phương trình bậc hai.',
          'Tính sai dấu của $c$ trong $\\Delta = b^2 - 4ac$ (đặc biệt khi $c < 0$).',
        ],
        keyFormulas: [
          {
            name: 'Công thức nghiệm tổng quát (Δ)',
            formula: '\\Delta = b^2 - 4ac \\quad \\Rightarrow \\quad x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a} \\; (\\Delta \\ge 0)',
            note: '$\\Delta > 0$: 2 nghiệm phân biệt; $\\Delta = 0$: nghiệm kép $x = -\\frac{b}{2a}$; $\\Delta < 0$: vô nghiệm.',
          },
          {
            name: 'Công thức nghiệm thu gọn (Δ\')',
            formula: 'b\' = \\dfrac{b}{2}, \\; \\Delta\' = b\'^2 - ac \\quad \\Rightarrow \\quad x_{1,2} = \\dfrac{-b\' \\pm \\sqrt{\\Delta\'}}{a} \\; (\\Delta\' \\ge 0)',
            note: 'Rất tiện lợi khi $b$ là số chẵn.',
          },
        ],
        calloutBlocks: [
          {
            variant: 'casio',
            badge: 'CASIO FX-580VN X',
            title: 'Giải và kiểm tra nghiệm phương trình bậc hai bằng máy tính',
            content: 'Sử dụng chế độ giải phương trình đa thức bậc 2 trên Casio fx-580VN X để kiểm tra nghiệm và giá trị cực trị.',
            steps: [
              { keys: 'MENU → 9 → 2 → 2', description: 'Chọn chế độ giải phương trình bậc hai ax² + bx + c = 0.' },
              { keys: 'Nhập a =, b =, c =', description: 'Bấm = để xem nghiệm x₁, x₂ (hoặc nghiệm phức nếu chứa chữ i tức vô nghiệm thực) và tọa độ đỉnh parabol.' },
            ],
          },
        ],
        theorySections: [
          {
            title: '1. Công thức nghiệm của phương trình bậc hai',
            content: 'Phương trình bậc hai một ẩn có dạng $ax^2 + bx + c = 0$ với $a \\ne 0$. Biệt thức $\\Delta = b^2 - 4ac$ quyết định số nghiệm thực của phương trình.',
            bulletPoints: [
              'Nếu $\\Delta > 0$: phương trình có hai nghiệm phân biệt $x_1 = \\dfrac{-b + \\sqrt{\\Delta}}{2a}$, $x_2 = \\dfrac{-b - \\sqrt{\\Delta}}{2a}$.',
              'Nếu $\\Delta = 0$: phương trình có nghiệm kép $x_1 = x_2 = -\\dfrac{b}{2a}$.',
              'Nếu $\\Delta < 0$: phương trình vô nghiệm.',
            ],
            sampleExample: {
              problem: 'Giải phương trình $2x^2 - 5x + 2 = 0$.',
              solution: 'Ta có $a = 2, b = -5, c = 2$.\n$\\Delta = (-5)^2 - 4\\cdot 2\\cdot 2 = 25 - 16 = 9 > 0$, $\\sqrt{\\Delta} = 3$.\nPhương trình có hai nghiệm phân biệt: $x_1 = \\dfrac{5 + 3}{4} = 2$ và $x_2 = \\dfrac{5 - 3}{4} = \\dfrac{1}{2}$.',
            },
          },
        ],
        exerciseTypes: [
          {
            id: 'c6-b19-dang-1',
            title: 'Dạng 1. Giải phương trình bậc hai và biện luận số nghiệm theo tham số m',
            method: [
              'Nếu hệ số $a$ chứa tham số $m$, xét riêng trường hợp $a = 0$ (phương trình bậc nhất) và $a \\ne 0$ (dùng $\\Delta$ hoặc $\\Delta\'$).',
              'Phương trình có nghiệm $\\Leftrightarrow \\Delta \\ge 0$; có 2 nghiệm phân biệt $\\Leftrightarrow \\Delta > 0$ (với $a \\ne 0$).',
            ],
            examples: [
              {
                title: 'Ví dụ 1',
                problem: 'Tìm giá trị của tham số $m$ để phương trình $x^2 - 2(m - 1)x + m^2 - 3 = 0$ có hai nghiệm phân biệt.',
                solution: 'Ta có $a = 1 \\ne 0$, $b\' = -(m - 1)$, $c = m^2 - 3$.\n$\\Delta\' = [-(m - 1)]^2 - 1\\cdot(m^2 - 3) = m^2 - 2m + 1 - m^2 + 3 = -2m + 4$.\nPhương trình có hai nghiệm phân biệt $\\Leftrightarrow \\Delta\' > 0 \\Leftrightarrow -2m + 4 > 0 \\Leftrightarrow m < 2$.',
              },
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.8 SGK',
            question: 'Giải các phương trình bậc hai sau:\na) $3x^2 - 5x + 2 = 0$;\nb) $x^2 - 6x + 9 = 0$;\nc) $2x^2 + 3x + 5 = 0$.',
            solution: 'a) $\\Delta = 25 - 24 = 1 > 0 \\Rightarrow x_1 = 1, x_2 = \\frac{2}{3}$.\nb) $\\Delta\' = 9 - 9 = 0 \\Rightarrow$ nghiệm kép $x_1 = x_2 = 3$.\nc) $\\Delta = 9 - 40 = -31 < 0 \\Rightarrow$ phương trình vô nghiệm.',
            difficulty: 'NB',
          },
          {
            number: 'Bài 6.10 SGK',
            question: 'Tìm các giá trị của $m$ để phương trình $x^2 + 2mx + m^2 - m + 1 = 0$ có nghiệm.',
            solution: 'Ta có $\\Delta\' = m^2 - (m^2 - m + 1) = m - 1$.\nPhương trình có nghiệm $\\Leftrightarrow \\Delta\' \\ge 0 \\Leftrightarrow m - 1 \\ge 0 \\Leftrightarrow m \\ge 1$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-6-1',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 18 – Bài 19)',
        summary: 'Luyện tập vẽ đồ thị hàm số $y = ax^2$ ($a \\ne 0$), xác định hệ số $a$, giải phương trình bậc hai một ẩn bằng công thức nghiệm và tìm giao điểm parabol – đường thẳng.',
        diagramType: 'parabola',
        proTips: [
          'Để tìm tọa độ giao điểm của $(P): y = ax^2$ và $(d): y = mx + n$, lập phương trình hoành độ giao điểm $ax^2 - mx - n = 0$ rồi dùng $\\Delta$ xét số giao điểm.',
        ],
        keyFormulas: [
          {
            name: 'Phương trình hoành độ giao điểm Parabol & Đường thẳng',
            formula: 'ax^2 = mx + n \\iff ax^2 - mx - n = 0',
            note: '$\\Delta > 0$: cắt tại 2 điểm phân biệt; $\\Delta = 0$: tiếp xúc; $\\Delta < 0$: không giao nhau.',
          },
        ],
        theorySections: [
          {
            title: '1. Củng cố đồ thị y = ax² và Công thức nghiệm phương trình bậc hai',
            content: 'Phối hợp vẽ parabol qua 5 điểm đối xứng và giải phương trình bậc hai bằng $\\Delta$ hoặc $\\Delta\'$.',
            bulletPoints: [
              'Đồ thị $y = ax^2$ luôn nhận trục tung $Oy$ làm trục đối xứng.',
              'Dùng công thức thu gọn $\\Delta\' = b\'^2 - ac$ khi $b$ chẵn để rút gọn tính toán.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.13 SGK',
            question: 'Cho parabol $(P): y = x^2$ và đường thẳng $(d): y = 2x + 3$. Tìm tọa độ các giao điểm của $(P)$ và $(d)$.',
            solution: 'Phương trình hoành độ giao điểm: $x^2 = 2x + 3 \\Leftrightarrow x^2 - 2x - 3 = 0$.\nTa có $a - b + c = 1 - (-2) + (-3) = 0 \\Rightarrow x_1 = -1$ (với $y_1 = 1$), $x_2 = 3$ (với $y_2 = 9$).\nVậy hai giao điểm là $(-1; 1)$ và $(3; 9)$.',
            difficulty: 'TH',
            diagramType: 'parabola',
          },
        ],
      },
      {
        id: 'bai-20',
        number: 20,
        title: 'Định lí Viète và ứng dụng',
        summary: 'Hệ thức Viète $x_1 + x_2 = -\\frac{b}{a}$, $x_1x_2 = \\frac{c}{a}$, nhẩm nghiệm đặc biệt và tìm hai số khi biết tổng $S$ và tích $P$.',
        proTips: [
          'LUÔN kiểm tra điều kiện có nghiệm $\\Delta \\ge 0$ (hoặc $\\Delta > 0$ nếu đề yêu cầu hai nghiệm phân biệt) TRƯỚC khi áp dụng hệ thức Viète!',
          'Các biến đổi đối xứng hay dùng: $x_1^2 + x_2^2 = (x_1 + x_2)^2 - 2x_1x_2$; $(x_1 - x_2)^2 = (x_1 + x_2)^2 - 4x_1x_2$.',
        ],
        commonMistakes: [
          'Quên kiểm tra $\\Delta \\ge 0$ nên nhận nhầm giá trị $m$ làm phương trình vô nghiệm.',
          'Nhầm dấu tổng hai nghiệm: viết nhầm $x_1 + x_2 = \\frac{b}{a}$ thay vì $-\\frac{b}{a}$.',
        ],
        keyFormulas: [
          {
            name: 'Định lí Viète',
            formula: '\\begin{cases} S = x_1 + x_2 = -\\dfrac{b}{a} \\\\ P = x_1 x_2 = \\dfrac{c}{a} \\end{cases} \\quad (\\Delta \\ge 0)',
            note: 'Điều kiện cần và đủ để có nghiệm thực là $\\Delta \\ge 0$.',
          },
          {
            name: 'Tìm hai số biết tổng S và tích P',
            formula: 'X^2 - SX + P = 0 \\quad (\\text{điều kiện: } S^2 - 4P \\ge 0)',
            note: 'Hai số cần tìm là hai nghiệm của phương trình bậc hai này.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thức Viète và nhẩm nghiệm nhanh',
            content: 'Nếu phương trình $ax^2 + bx + c = 0$ ($a \\ne 0$) có hai nghiệm $x_1, x_2$ thì tổng và tích hai nghiệm liên hệ trực tiếp với các hệ số.',
            bulletPoints: [
              'Nếu $a + b + c = 0$ thì phương trình có nghiệm $x_1 = 1$ và $x_2 = \\dfrac{c}{a}$.',
              'Nếu $a - b + c = 0$ thì phương trình có nghiệm $x_1 = -1$ và $x_2 = -\\dfrac{c}{a}$.',
            ],
            sampleExample: {
              problem: 'Không giải phương trình, hãy tính $A = x_1^2 + x_2^2$ và $B = \\frac{1}{x_1} + \\frac{1}{x_2}$ biết $x_1, x_2$ là hai nghiệm của $x^2 - 5x + 3 = 0$.',
              solution: 'Ta có $\\Delta = (-5)^2 - 4\\cdot 1\\cdot 3 = 13 > 0$, nên phương trình có hai nghiệm phân biệt.\nTheo Viète: $x_1 + x_2 = 5$, $x_1x_2 = 3$.\n$A = (x_1 + x_2)^2 - 2x_1x_2 = 25 - 6 = 19$.\n$B = \\dfrac{x_1 + x_2}{x_1x_2} = \\dfrac{5}{3}$.',
            },
          },
        ],
        exerciseTypes: [
          {
            id: 'c6-b20-dang-1',
            title: 'Dạng 1. Tìm tham số m thỏa mãn biểu thức đối xứng giữa x₁ và x₂',
            method: [
              'Bước 1: Tìm điều kiện của $m$ để $\\Delta \\ge 0$ (hoặc $\\Delta > 0$).',
              'Bước 2: Viết tổng $S = x_1 + x_2$ và tích $P = x_1x_2$ theo $m$.',
              'Bước 3: Biểu diễn biểu thức đề cho qua $S$ và $P$, giải phương trình tìm $m$ rồi đối chiếu điều kiện ở Bước 1.',
            ],
            examples: [
              {
                title: 'Ví dụ 1',
                problem: 'Cho phương trình $x^2 - 2(m + 1)x + m^2 + 2 = 0$. Tìm $m$ để phương trình có hai nghiệm phân biệt $x_1, x_2$ thỏa $x_1^2 + x_2^2 = 10$.',
                solution: '$\\Delta\' = (m + 1)^2 - (m^2 + 2) = 2m - 1 > 0 \\Leftrightarrow m > \\dfrac{1}{2}$.\nTheo Viète: $x_1 + x_2 = 2(m + 1)$, $x_1x_2 = m^2 + 2$.\nTa có $x_1^2 + x_2^2 = (x_1 + x_2)^2 - 2x_1x_2 = 4(m+1)^2 - 2(m^2+2) = 2m^2 + 8m$.\nGiải $2m^2 + 8m = 10 \\Leftrightarrow m^2 + 4m - 5 = 0 \\Leftrightarrow m = 1$ hoặc $m = -5$.\nĐối chiếu điều kiện $m > \\frac{1}{2}$, nhận $m = 1$.',
              },
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.17 SGK',
            question: 'Tính nhẩm nghiệm của các phương trình:\na) $2x^2 - 9x + 7 = 0$;\nb) $3x^2 + 11x + 8 = 0$.',
            solution: 'a) Có $a + b + c = 2 - 9 + 7 = 0 \\Rightarrow x_1 = 1,\\; x_2 = \\frac{7}{2}$.\nb) Có $a - b + c = 3 - 11 + 8 = 0 \\Rightarrow x_1 = -1,\\; x_2 = -\\frac{8}{3}$.',
            difficulty: 'NB',
          },
          {
            number: 'Bài 6.19 SGK',
            question: 'Tìm hai số $u$ và $v$, biết $u + v = 15$ và $uv = 56$.',
            solution: '$u$ và $v$ là hai nghiệm của $X^2 - 15X + 56 = 0$.\n$\\Delta = 225 - 224 = 1 \\Rightarrow X_1 = 8, X_2 = 7$. Vậy hai số là $7$ và $8$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-21',
        number: 21,
        title: 'Giải bài toán bằng cách lập phương trình',
        summary: 'Quy trình 3 bước giải bài toán thực tế (chuyển động, năng suất, hình học, lãi suất) quy về phương trình bậc hai một ẩn.',
        proTips: [
          'Chú ý đối chiếu điều kiện thực tế của ẩn ($x > 0$, $x \\in \\mathbb{N}^*$, vận tốc $> 0$...) để loại nghiệm âm hoặc không hợp lí.',
          'Đổi đồng nhất đơn vị (phút sang giờ, $\\text{cm}$ sang $\\text{m}$) trước khi lập phương trình.',
        ],
        commonMistakes: [
          'Quên đổi phút sang giờ trong các bài toán chuyển động xuôi/ngược dòng.',
          'Nhận cả hai nghiệm của phương trình bậc hai mà không kiểm tra điều kiện thực tế.',
        ],
        keyFormulas: [
          {
            name: 'Các công thức toán thực tế thường gặp',
            formula: 'S = v \\cdot t; \\quad A = N \\cdot t; \\quad v_{\\text{xuôi}} = v_{\\text{thuyền}} + v_{\\text{nước}}',
            note: 'Với bài toán chuyển động trên sông: $v_{\\text{ngược}} = v_{\\text{thuyền}} - v_{\\text{nước}}$.',
          },
        ],
        theorySections: [
          {
            title: '1. Các bước giải bài toán bằng cách lập phương trình',
            content: 'Bước 1: Chọn ẩn, đặt đơn vị và điều kiện thích hợp cho ẩn; biểu diễn các đại lượng khác theo ẩn và lập phương trình. Bước 2: Giải phương trình. Bước 3: Kiểm tra điều kiện và kết luận.',
            bulletPoints: [
              'Dạng toán chuyển động: quãng đường $S$, vận tốc $v$, thời gian $t = \\frac{S}{v}$.',
              'Dạng toán làm chung – làm riêng / năng suất.',
              'Dạng toán hình học (chu vi, diện tích hình chữ nhật, tam giác vuông).',
            ],
            sampleExample: {
              problem: 'Một mảnh vườn hình chữ nhật có diện tích $192\\text{ m}^2$. Biết chiều dài hơn chiều rộng $4\\text{ m}$. Tính kích thước mảnh vườn.',
              solution: 'Gọi chiều rộng mảnh vườn là $x$ ($\\text{m}$, $x > 0$), thì chiều dài là $x + 4$ ($\\text{m}$).\nTa có phương trình: $x(x + 4) = 192 \\Leftrightarrow x^2 + 4x - 192 = 0$.\n$\\Delta\' = 4 + 192 = 196 \\Rightarrow \\sqrt{\\Delta\'} = 14$.\nSuy ra $x_1 = -2 + 14 = 12$ (nhận), $x_2 = -2 - 14 = -16$ (loại).\nVậy chiều rộng là $12\\text{ m}$, chiều dài là $16\\text{ m}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.23 SGK',
            question: 'Một ca nô xuôi dòng trên một khúc sông từ $A$ đến $B$ dài $30\\text{ km}$, rồi ngược dòng từ $B$ về $A$. Tổng thời gian đi và về là $4\\text{ giờ}$. Tính vận tốc thực của ca nô biết vận tốc dòng nước là $4\\text{ km/h}$.',
            solution: 'Gọi vận tốc thực của ca nô là $x$ ($\\text{km/h}$, $x > 4$).\nPhương trình: $\\dfrac{30}{x + 4} + \\dfrac{30}{x - 4} = 4 \\Rightarrow 30(x - 4) + 30(x + 4) = 4(x^2 - 16) \\Leftrightarrow 4x^2 - 60x - 64 = 0 \\Leftrightarrow x^2 - 15x - 16 = 0$.\nGiải được $x = 16$ (nhận) hoặc $x = -1$ (loại). Vậy vận tốc thực của ca nô là $16\\text{ km/h}$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-6-2',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 20 – Bài 21)',
        summary: 'Củng cố vận dụng định lí Viète tính biểu thức đối xứng giữa hai nghiệm, tìm tham số $m$ thỏa điều kiện nghiệm và giải bài toán thực tế bằng cách lập phương trình bậc hai.',
        proTips: [
          'Trước khi áp dụng Viète tìm $m$, luôn viết điều kiện $\\Delta \\ge 0$ (hoặc $\\Delta > 0$ nếu hai nghiệm phân biệt) và cuối bài phải đối chiếu điều kiện này.',
        ],
        keyFormulas: [
          {
            name: 'Các biểu thức đối xứng của nghiệm hay gặp',
            formula: 'x_1^2 + x_2^2 = S^2 - 2P; \\quad \\dfrac{1}{x_1} + \\dfrac{1}{x_2} = \\dfrac{S}{P}; \\quad |x_1 - x_2| = \\sqrt{S^2 - 4P}',
            note: 'Với $S = x_1 + x_2 = -\\frac{b}{a}$ và $P = x_1 x_2 = \\frac{c}{a}$.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thức Viète và Lập phương trình bậc hai',
            content: 'Phối hợp hai mảng toán phân loại trong đề thi học kì II và tuyển sinh vào lớp 10: bài toán chứa tham số với định lí Viète và bài toán thực tế năng suất, chuyển động.',
            bulletPoints: [
              'Kiểm tra nhanh nhẩm nghiệm khi $a + b + c = 0$ hoặc $a - b + c = 0$.',
              'Đặt điều kiện thực tế cho ẩn (thời gian, vận tốc, kích thước phải dương).',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.26 SGK',
            question: 'Cho phương trình $x^2 - 7x + 5 = 0$ có hai nghiệm $x_1, x_2$. Không giải phương trình, hãy tính $A = x_1^2 + x_2^2$ và $B = x_1^2 x_2 + x_1 x_2^2$.',
            solution: 'Ta có $\\Delta = 49 - 20 = 29 > 0$. Theo Viète: $x_1 + x_2 = 7,\\; x_1x_2 = 5$.\n$A = 7^2 - 2\\cdot 5 = 39$.\n$B = x_1 x_2 (x_1 + x_2) = 5 \\cdot 7 = 35$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'bai-cuoi-chuong-6',
        number: 'ÔT',
        title: 'Bài tập cuối chương VI',
        summary: 'Tổng ôn toàn diện Chương VI: hàm số $y = ax^2$ ($a \\ne 0$), phương trình bậc hai một ẩn, định lí Viète chứa tham số $m$ và giải bài toán thực tế bằng cách lập phương trình.',
        diagramType: 'parabola',
        proTips: [
          'Với câu hỏi tìm $m$ để hai nghiệm thỏa mãn điều kiện không đối xứng (như $x_1 = 2x_2$), hãy giải hệ giữa $x_1 + x_2 = -b/a$ và điều kiện đề cho để tìm $x_1, x_2$ theo $m$, rồi thay vào $x_1 x_2 = c/a$.',
        ],
        keyFormulas: [
          {
            name: 'Tổng hợp Chương VI: Parabol – Δ – Viète',
            formula: 'y = ax^2; \\quad \\Delta = b^2 - 4ac; \\quad x_1 + x_2 = -\\dfrac{b}{a},\\; x_1 x_2 = \\dfrac{c}{a}',
            note: 'Ba kiến thức trọng tâm xuất hiện đều đặn trong mọi đề thi vào lớp 10.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thống hóa kiến thức Chương VI',
            content: 'Kết nối giữa đồ thị parabol $y = ax^2$, công thức nghiệm phương trình bậc hai, định lí Viète và mô hình hóa bài toán thực tế.',
            bulletPoints: [
              'Đọc được bề lõm, sự biến thiên và vẽ chuẩn parabol $y = ax^2$.',
              'Thành thạo biến đổi biểu thức nghiệm đối xứng theo $S$ và $P$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 6.30 SGK',
            question: 'Tìm giá trị của $m$ để phương trình $x^2 - 2mx + m^2 - 1 = 0$ có hai nghiệm phân biệt $x_1, x_2$ thỏa mãn $x_1^2 + x_2^2 = 10$.',
            solution: '$\\Delta\' = m^2 - (m^2 - 1) = 1 > 0$ với mọi $m$.\nTheo Viète: $x_1 + x_2 = 2m$, $x_1 x_2 = m^2 - 1$.\nTa có $x_1^2 + x_2^2 = 4m^2 - 2(m^2 - 1) = 2m^2 + 2 = 10 \\Leftrightarrow m^2 = 4 \\Leftrightarrow m = \\pm 2$.',
            difficulty: 'VD',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-7',
    number: 7,
    title: 'Tần số và tần số tương đối',
    term: 2,
    termLabel: 'Học kỳ II',
    badgeColor: 'from-cyan-600 to-sky-600',
    description: 'Bảng tần số, biểu đồ tần số, bảng tần số tương đối, biểu đồ hình quạt tròn và mẫu số liệu ghép nhóm.',
    lessons: [
      {
        id: 'bai-22',
        number: 22,
        title: 'Bảng tần số và biểu đồ tần số',
        summary: 'Khái niệm mẫu dữ liệu thống kê, tần số $m_i$ của mỗi giá trị $x_i$, bảng tần số và cách vẽ biểu đồ cột hoặc biểu đồ đoạn thẳng.',
        proTips: [
          'Tổng tất cả các tần số luôn đúng bằng cỡ mẫu $N$: $m_1 + m_2 + \\dots + m_k = N$. Luôn cộng kiểm tra lại tổng tần số sau khi lập bảng!',
        ],
        commonMistakes: [
          'Đếm sót hoặc đếm lặp giá trị khi thu thập tần số từ dãy số liệu thô.',
        ],
        keyFormulas: [
          {
            name: 'Cỡ mẫu và Tần số',
            formula: 'N = m_1 + m_2 + \\dots + m_k',
            note: 'Tần số $m_i$ là số lần xuất hiện của giá trị $x_i$ trong mẫu dữ liệu.',
          },
        ],
        theorySections: [
          {
            title: '1. Bảng tần số và biểu đồ tần số',
            content: 'Số lần xuất hiện của một giá trị trong mẫu dữ liệu được gọi là tần số của giá trị đó. Bảng tần số biểu diễn danh sách các giá trị khác nhau kèm tần số tương ứng.',
            bulletPoints: [
              'Biểu đồ tần số dạng cột: trục ngang biểu diễn giá trị, trục đứng biểu diễn tần số.',
              'Biểu đồ tần số dạng đoạn thẳng: nối các điểm $(x_i; m_i)$ bằng các đoạn thẳng.',
            ],
            sampleExample: {
              problem: 'Điểm kiểm tra Toán của 10 học sinh là: $7; 8; 8; 9; 7; 10; 8; 6; 9; 8$. Lập bảng tần số.',
              solution: 'Các giá trị khác nhau: $6, 7, 8, 9, 10$ với tần số lần lượt là $1, 2, 4, 2, 1$. Kiểm tra: $1 + 2 + 4 + 2 + 1 = 10$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 7.1 SGK',
            question: 'Số anh chị em ruột trong gia đình của 20 học sinh lớp 9A được ghi lại: $1, 2, 1, 0, 2, 3, 1, 1, 2, 0, 1, 2, 1, 1, 3, 2, 1, 0, 1, 2$. Lập bảng tần số của mẫu số liệu.',
            solution: 'Giá trị $0$ (tần số $3$); giá trị $1$ (tần số $9$); giá trị $2$ (tần số $6$); giá trị $3$ (tần số $2$). Tổng $N = 20$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-23',
        number: 23,
        title: 'Bảng tần số tương đối và biểu đồ tần số tương đối',
        summary: 'Công thức tính tần số tương đối $f_i = \\frac{m_i}{N} \\cdot 100\\%$, bảng tần số tương đối, biểu đồ cột và biểu đồ hình quạt tròn.',
        proTips: [
          'Tổng các tần số tương đối luôn bằng $100\\%$ (hoặc $1$ nếu viết dưới dạng tỉ số thập phân).',
          'Khi vẽ biểu đồ hình quạt tròn, số đo góc ở tâm ứng với $f_i$ là $\\alpha_i = f_i \\cdot 360^\\circ$ (nếu $f_i$ là số thập phân) hoặc $\\frac{p_i}{100} \\cdot 360^\\circ$ (nếu $p_i\\%$).',
        ],
        commonMistakes: [
          'Quên nhân $100\\%$ hoặc nhầm mẫu số $N$ khi tính tần số tương đối.',
        ],
        keyFormulas: [
          {
            name: 'Công thức Tần số tương đối',
            formula: 'f_i = \\dfrac{m_i}{N} \\cdot 100\\%, \\quad \\sum_{i=1}^k f_i = 100\\%',
            note: 'Góc ở tâm hình quạt tròn tương ứng: $\\alpha_i = \\dfrac{m_i}{N} \\cdot 360^\\circ$.',
          },
        ],
        theorySections: [
          {
            title: '1. Tần số tương đối và biểu đồ hình quạt tròn',
            content: 'Tần số tương đối của giá trị $x$ là tỉ số giữa tần số của $x$ và cỡ mẫu $N$, thường biểu diễn dưới dạng phần trăm.',
            bulletPoints: [
              'Biểu đồ tần số tương đối thường ở dạng biểu đồ cột hoặc biểu đồ hình quạt tròn.',
              'Dễ dàng so sánh cơ cấu, tỉ lệ giữa các nhóm trong cùng một tổng thể.',
            ],
            sampleExample: {
              problem: 'Trong $40$ học sinh có $12$ học sinh đạt loại Giỏi. Tính tần số tương đối và góc ở tâm biểu diễn nhóm Giỏi trên biểu đồ quạt tròn.',
              solution: 'Tần số tương đối: $f = \\dfrac{12}{40} \\cdot 100\\% = 30\\%$.\nSố đo góc ở tâm: $\\alpha = 30\\% \\cdot 360^\\circ = 108^\\circ$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 7.6 SGK',
            question: 'Khảo sát môn thể thao yêu thích của $50$ học sinh: Bóng đá ($20$), Cầu lông ($15$), Bơi lội ($10$), Bóng bàn ($5$). Lập bảng tần số tương đối và tính góc ở tâm mỗi hình quạt.',
            solution: 'Bóng đá: $40\\%$ ($144^\\circ$); Cầu lông: $30\\%$ ($108^\\circ$); Bơi lội: $20\\%$ ($72^\\circ$); Bóng bàn: $10\\%$ ($36^\\circ$).',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-7-1',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 22 – Bài 23)',
        summary: 'Luyện tập lập bảng tần số, bảng tần số tương đối, đọc và vẽ biểu đồ cột, biểu đồ đoạn thẳng và biểu đồ hình quạt tròn.',
        proTips: [
          'Để tính nhanh số đo góc ở tâm trên biểu đồ hình quạt tròn từ tỉ lệ $p\\%$, lấy $p \\times 3{,}6^\\circ$.',
        ],
        keyFormulas: [
          {
            name: 'Tần số, Tần số tương đối & Góc ở tâm quạt tròn',
            formula: 'N = \\sum m_i; \\quad f_i = \\dfrac{m_i}{N} \\cdot 100\\%; \\quad \\alpha_i = \\dfrac{m_i}{N} \\cdot 360^\\circ',
            note: 'Kiểm tra tổng tần số đúng bằng $N$ và tổng tần số tương đối bằng $100\\%$.',
          },
        ],
        theorySections: [
          {
            title: '1. Tổng hợp bảng và biểu đồ tần số, tần số tương đối',
            content: 'Phân biệt vai trò của biểu đồ tần số (so sánh số lượng tuyệt đối) và biểu đồ tần số tương đối (so sánh cơ cấu, tỉ lệ phần trăm).',
            bulletPoints: [
              'Tính tần số $m_i = f_i \\cdot N$ khi biết tần số tương đối và cỡ mẫu $N$.',
              'Đọc đúng tỉ lệ phần trăm trên biểu đồ hình quạt tròn để suy ra số lượng cụ thể.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 7.9 SGK',
            question: 'Biểu đồ hình quạt tròn thống kê xếp loại học lực của $200$ học sinh khối 9 cho thấy: Tốt chiếm $25\\%$, Khá chiếm $45\\%$, Đạt chiếm $25\\%$, Chưa đạt chiếm $5\\%$. Tính số học sinh mỗi loại.',
            solution: 'Tốt: $200 \\cdot 25\\% = 50$ HS; Khá: $200 \\cdot 45\\% = 90$ HS; Đạt: $200 \\cdot 25\\% = 50$ HS; Chưa đạt: $200 \\cdot 5\\% = 10$ HS.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-24',
        number: 24,
        title: 'Bảng tần số, tần số tương đối ghép nhóm và biểu đồ',
        summary: 'Cách ghép nhóm dữ liệu liên tục theo các nửa khoảng $[a_i; a_{i+1})$, lập bảng tần số – tần số tương đối ghép nhóm và vẽ biểu đồ tần số tương đối ghép nhóm.',
        proTips: [
          'Quy ước chuẩn SGK KNTT: các nhóm thường viết dưới dạng nửa khoảng $[a; b)$ (nhận đầu mút trái $a$, không nhận đầu mút phải $b$), riêng nhóm cuối có thể lấy $[a_k; a_{k+1}]$.',
        ],
        commonMistakes: [
          'Xếp giá trị biên $b$ vào nhầm nhóm $[a; b)$ thay vì nhóm $[b; c)$.',
        ],
        keyFormulas: [
          {
            name: 'Độ dài nhóm và Tần số tương đối ghép nhóm',
            formula: 'L_i = a_{i+1} - a_i; \\quad f_i = \\dfrac{m_i}{N} \\cdot 100\\%',
            note: 'Biểu đồ tần số tương đối ghép nhóm gồm các hình chữ nhật liền kề nhau.',
          },
        ],
        theorySections: [
          {
            title: '1. Bảng và biểu đồ tần số tương đối ghép nhóm',
            content: 'Khi dữ liệu có nhiều giá trị khác nhau (như chiều cao, cân nặng, thời gian), ta chia thành các nhóm dạng $[a; b)$ có độ dài bằng nhau để thống kê và vẽ biểu đồ cột liền kề.',
            bulletPoints: [
              'Đếm số phần tử thuộc mỗi nửa khoảng $[a; b)$ chính là tần số nhóm.',
              'Chia tần số nhóm cho tổng cỡ mẫu $N$ và nhân $100\\%$ để được tần số tương đối nhóm.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 7.12 SGK',
            question: 'Thời gian chạy $100\\text{ m}$ (giây) của $20$ học sinh thuộc nhóm $[13; 14)$ có $6$ em, $[14; 15)$ có $10$ em, $[15; 16)$ có $4$ em. Tính tần số tương đối của từng nhóm.',
            solution: 'Nhóm $[13; 14)$: $\\frac{6}{20}=30\\%$; nhóm $[14; 15)$: $\\frac{10}{20}=50\\%$; nhóm $[15; 16)$: $\\frac{4}{20}=20\\%$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-cuoi-chuong-7',
        number: 'ÔT',
        title: 'Bài tập cuối chương VII',
        summary: 'Tổng kết Chương VII: bảng và biểu đồ tần số, tần số tương đối, mẫu số liệu ghép nhóm theo nửa khoảng $[a_i; a_{i+1})$ và biểu đồ tần số tương đối ghép nhóm.',
        proTips: [
          'Trong mẫu số liệu ghép nhóm, luôn kiểm tra cẩn thận giá trị bằng đúng đầu mút phải $b$: nó thuộc nhóm $[b; c)$ chứ không thuộc $[a; b)$.',
        ],
        keyFormulas: [
          {
            name: 'Tổng hợp Thống kê Chương VII',
            formula: 'f_i = \\dfrac{m_i}{N} \\cdot 100\\%; \\qquad \\text{Nhóm } [a_i; a_{i+1}) \\text{ gồm các giá trị } a_i \\le x < a_{i+1}',
            note: 'Biểu đồ tần số tương đối ghép nhóm có các cột hình chữ nhật đứng liền kề nhau.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thống hóa kiến thức Chương VII',
            content: 'Ôn tập cách tổ chức dữ liệu không ghép nhóm và ghép nhóm, chuyển đổi giữa bảng số liệu và các dạng biểu đồ (cột, đoạn thẳng, quạt tròn, cột liền kề).',
            bulletPoints: [
              'Đọc và kiểm chứng tính hợp lí của biểu đồ thống kê.',
              'Lập bảng tần số – tần số tương đối ghép nhóm từ dãy số liệu đo đạc.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 7.16 SGK',
            question: 'Khảo sát chiều cao (cm) của $25$ học sinh, có $5$ học sinh cao từ $155\\text{ cm}$ đến dưới $160\\text{ cm}$ và $12$ học sinh từ $160\\text{ cm}$ đến dưới $165\\text{ cm}$. Tính tỉ lệ phần trăm học sinh cao dưới $165\\text{ cm}$ biết còn lại $8$ bạn cao từ $165\\text{ cm}$ trở lên.',
            solution: 'Số học sinh cao dưới $165\\text{ cm}$ là $5 + 12 = 17$ em. Tỉ lệ phần trăm: $\\dfrac{17}{25} \\cdot 100\\% = 68\\%$.',
            difficulty: 'TH',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-8',
    number: 8,
    title: 'Xác suất của biến cố trong một số mô hình xác suất đơn giản',
    term: 2,
    termLabel: 'Học kỳ II',
    badgeColor: 'from-violet-600 to-purple-600',
    description: 'Phép thử ngẫu nhiên, không gian mẫu Ω, các kết quả đồng khả năng và công thức tính xác suất của biến cố.',
    lessons: [
      {
        id: 'bai-25',
        number: 25,
        title: 'Phép thử ngẫu nhiên và không gian mẫu',
        summary: 'Khái niệm phép thử ngẫu nhiên, kết quả của phép thử và không gian mẫu $\\Omega$ (tập hợp tất cả các kết quả có thể xảy ra).',
        diagramType: 'tree_diagram',
        proTips: [
          'Khi gieo 2 đồng xu hoặc 2 xúc xắc hay rút 2 thẻ, dùng bảng kẻ ô hoặc sơ đồ hình cây để liệt kê đủ các cặp có thứ tự $(a; b)$ hoặc tập con không thứ tự $\\{a; b\\}$ tùy theo cách lấy.',
        ],
        commonMistakes: [
          'Nhầm lẫn giữa rút lần lượt có thứ tự (hoàn lại/không hoàn lại) với lấy đồng thời hai vật.',
        ],
        keyFormulas: [
          {
            name: 'Không gian mẫu Ω',
            formula: '\\Omega = \\{\\text{tất cả các kết quả có thể của phép thử}\\}, \\quad n(\\Omega) = |\\Omega|',
            note: 'Ví dụ: gieo 2 đồng xu có $n(\\Omega) = 2 \\times 2 = 4$; gieo 2 xúc xắc có $n(\\Omega) = 6 \\times 6 = 36$.',
          },
        ],
        theorySections: [
          {
            title: '1. Phép thử ngẫu nhiên và Không gian mẫu',
            content: 'Phép thử ngẫu nhiên là phép thử mà ta không đoán trước được kết quả của nó nhưng biết tập hợp tất cả các kết quả có thể xảy ra.',
            bulletPoints: [
              'Tập hợp mọi kết quả có thể của phép thử gọi là không gian mẫu, kí hiệu $\\Omega$.',
              'Số phần tử của không gian mẫu kí hiệu là $n(\\Omega)$.',
            ],
            sampleExample: {
              problem: 'Mô tả không gian mẫu khi gieo đồng thời một đồng xu (mặt S, N) và một con xúc xắc cân đối $6$ mặt.',
              solution: '$\\Omega = \\{(S;1),(S;2),(S;3),(S;4),(S;5),(S;6),(N;1),(N;2),(N;3),(N;4),(N;5),(N;6)\\}$.\nSố phần tử $n(\\Omega) = 12$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 8.1 SGK',
            question: 'Một hộp có $3$ viên bi màu xanh, đỏ, vàng kích thước như nhau. Lấy ngẫu nhiên lần lượt $2$ viên bi (lấy viên thứ nhất ra rồi không bỏ lại, tiếp tục lấy viên thứ hai). Liệt kê các phần tử của không gian mẫu.',
            solution: '$\\Omega = \\{(X;Đ), (X;V), (Đ;X), (Đ;V), (V;X), (V;Đ)\\}$. Có $n(\\Omega) = 6$ kết quả.',
            difficulty: 'NB',
            diagramType: 'tree_diagram',
          },
        ],
      },
      {
        id: 'bai-26',
        number: 26,
        title: 'Xác suất của biến cố liên quan tới phép thử',
        summary: 'Biến cố liên quan tới phép thử, các kết quả thuận lợi cho biến cố $A$ và công thức tính xác suất cổ điển $P(A) = \\frac{n(A)}{n(\\Omega)}$.',
        diagramType: 'tree_diagram',
        proTips: [
          'Xác suất của mọi biến cố luôn thỏa mãn $0 \\le P(A) \\le 1$. Nếu tính ra $P(A) > 1$ hoặc $P(A) < 0$ là chắc chắn tính sai!',
          'Luôn kiểm tra điều kiện các kết quả trong $\\Omega$ là đồng khả năng trước khi dùng tỉ số $\\frac{n(A)}{n(\\Omega)}$.',
        ],
        commonMistakes: [
          'Coi các tổng điểm khi gieo 2 xúc xắc (từ 2 đến 12) là đồng khả năng: thực chất tổng 7 có 6 cách ra còn tổng 2 chỉ có 1 cách ra.',
        ],
        keyFormulas: [
          {
            name: 'Công thức xác suất của biến cố A',
            formula: 'P(A) = \\dfrac{n(A)}{n(\\Omega)}',
            note: '$n(A)$ là số kết quả thuận lợi cho biến cố $A$; $n(\\Omega)$ là số phần tử không gian mẫu.',
          },
        ],
        theorySections: [
          {
            title: '1. Tính xác suất khi các kết quả đồng khả năng',
            content: 'Nếu các kết quả có thể của một phép thử ngẫu nhiên có cùng khả năng xảy ra, xác suất của biến cố $A$ bằng tỉ số giữa số kết quả thuận lợi cho $A$ và tổng số kết quả có thể.',
            bulletPoints: [
              'Bước 1: Xác định không gian mẫu $\\Omega$ và đếm $n(\\Omega)$.',
              'Bước 2: Liệt kê các kết quả thuận lợi cho biến cố $A$ và đếm $n(A)$.',
              'Bước 3: Tính $P(A) = \\dfrac{n(A)}{n(\\Omega)}$ và rút gọn phân số.',
            ],
            sampleExample: {
              problem: 'Gieo ngẫu nhiên hai con xúc xắc cân đối đồng chất. Tính xác suất của biến cố $A$: "Tổng số chấm xuất hiện trên hai con xúc xắc bằng $7$".',
              solution: 'Số kết quả có thể: $n(\\Omega) = 6 \\cdot 6 = 36$.\nCác kết quả thuận lợi cho $A$: $(1;6), (2;5), (3;4), (4;3), (5;2), (6;1) \\Rightarrow n(A) = 6$.\nVậy $P(A) = \\dfrac{6}{36} = \\dfrac{1}{6}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 8.6 SGK',
            question: 'Viết ngẫu nhiên một số tự nhiên có hai chữ số. Tính xác suất của biến cố $B$: "Số viết được chia hết cho $15$".',
            solution: 'Các số có 2 chữ số từ $10$ đến $99$ gồm $90$ số ($n(\\Omega)=90$).\nCác số chia hết cho $15$: $15, 30, 45, 60, 75, 90$ ($6$ số).\n$P(B) = \\dfrac{6}{90} = \\dfrac{1}{15}$.',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-8-1',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 25 – Bài 26)',
        summary: 'Luyện tập mô tả không gian mẫu $\\Omega$ bằng liệt kê hoặc sơ đồ hình cây và tính xác suất $P(A) = \\frac{n(A)}{n(\\Omega)}$ cho các phép thử đồng khả năng.',
        diagramType: 'tree_diagram',
        proTips: [
          'Với phép thử chọn 2 phần tử không hoàn lại có thứ tự và không thứ tự, phải đọc kĩ cụm từ "lấy lần lượt" hay "lấy ngẫu nhiên đồng thời" để đếm đúng $n(\\Omega)$.',
        ],
        keyFormulas: [
          {
            name: 'Quy tắc tính xác suất cổ điển',
            formula: 'P(A) = \\dfrac{n(A)}{n(\\Omega)}; \\qquad 0 \\le P(A) \\le 1',
            note: 'Chỉ áp dụng khi mọi kết quả trong không gian mẫu $\\Omega$ có cùng khả năng xảy ra.',
          },
        ],
        theorySections: [
          {
            title: '1. Củng cố xác định không gian mẫu và tính xác suất',
            content: 'Thực hành bài toán gieo đồng xu, gieo xúc xắc, rút thẻ đánh số và chọn ngẫu nhiên học sinh.',
            bulletPoints: [
              'Kiểm tra tính đồng khả năng của các kết quả sơ cấp.',
              'Đếm đủ không sót, không trùng các phần tử thuận lợi cho biến cố $A$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 8.9 SGK',
            question: 'Một túi đựng $4$ tấm thẻ ghi các số $1, 2, 3, 4$. Rút ngẫu nhiên lần lượt hai tấm thẻ (rút thẻ đầu không bỏ lại, rồi rút thẻ thứ hai) để tạo thành số có hai chữ số. Tính xác suất để số tạo thành là số chẵn.',
            solution: 'Số kết quả có thể: $n(\\Omega) = 4 \\cdot 3 = 12$.\nCác số chẵn tạo thành: $12, 32, 42, 14, 24, 34 \\Rightarrow n(A) = 6$.\nVậy $P(A) = \\dfrac{6}{12} = \\dfrac{1}{2}$.',
            difficulty: 'TH',
            diagramType: 'tree_diagram',
          },
        ],
      },
      {
        id: 'bai-cuoi-chuong-8',
        number: 'ÔT',
        title: 'Bài tập cuối chương VIII',
        summary: 'Tổng kết Chương VIII: phép thử ngẫu nhiên, không gian mẫu $\\Omega$, nhận biết kết quả đồng khả năng và tính xác suất của các biến cố thường gặp.',
        diagramType: 'tree_diagram',
        proTips: [
          'Các số nguyên tố nhỏ hơn $20$: $2, 3, 5, 7, 11, 13, 17, 19$ (chú ý số $1$ KHÔNG phải số nguyên tố, và $2$ là số nguyên tố chẵn duy nhất!).',
        ],
        keyFormulas: [
          {
            name: 'Công thức Xác suất biến cố',
            formula: 'P(A) = \\dfrac{n(A)}{n(\\Omega)}',
            note: 'Rút gọn phân số kết quả hoặc viết dưới dạng số thập phân / phần trăm theo yêu cầu.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thống hóa kiến thức Chương VIII',
            content: 'Củng cố kĩ năng liệt kê không gian mẫu $\\Omega$ bằng bảng 2 chiều hoặc sơ đồ hình cây cho phép thử 2–3 bước và tính xác suất biến cố.',
            bulletPoints: [
              'Phép thử ngẫu nhiên, kết quả và không gian mẫu $\\Omega$.',
              'Xác suất của biến cố gắn với bài toán số học (chia hết, nguyên tố, chính phương) và thực tế.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 8.13 SGK',
            question: 'Viết ngẫu nhiên một số tự nhiên có một chữ số lớn hơn $0$. Tính xác suất của biến cố: "Số viết được là số nguyên tố".',
            solution: '$\\Omega = \\{1; 2; 3; 4; 5; 6; 7; 8; 9\\}$, $n(\\Omega) = 9$.\nCác số nguyên tố là $2, 3, 5, 7$ nên $n(A) = 4$. Vậy $P(A) = \\dfrac{4}{9}$.',
            difficulty: 'NB',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-9',
    number: 9,
    title: 'Đường tròn ngoại tiếp và đường tròn nội tiếp',
    term: 2,
    termLabel: 'Học kỳ II',
    badgeColor: 'from-rose-600 to-pink-600',
    description: 'Góc nội tiếp, đường tròn ngoại tiếp – nội tiếp tam giác, tứ giác nội tiếp và đa giác đều.',
    lessons: [
      {
        id: 'bai-27',
        number: 27,
        title: 'Góc nội tiếp',
        summary: 'Định nghĩa góc nội tiếp, định lí số đo góc nội tiếp bằng nửa số đo cung bị chắn, góc nội tiếp chắn nửa đường tròn bằng $90^\\circ$.',
        diagramType: 'circle_plane',
        proTips: [
          'Góc nội tiếp chắn nửa đường tròn luôn bằng $90^\\circ$ — đây là chìa khóa chứng minh hai đường thẳng vuông góc trong các bài hình học thi vào lớp 10!',
        ],
        commonMistakes: [
          'Nhầm góc ở tâm với góc nội tiếp: góc ở tâm bằng số đo cung bị chắn, còn góc nội tiếp chỉ bằng một nửa.',
        ],
        keyFormulas: [
          {
            name: 'Số đo góc nội tiếp',
            formula: '\\widehat{ABC} = \\dfrac{1}{2} \\text{sđ}\\wideparen{AC} = \\dfrac{1}{2} \\widehat{AOC}',
            note: 'Trong một đường tròn, các góc nội tiếp cùng chắn một cung (hoặc hai cung bằng nhau) thì bằng nhau.',
          },
        ],
        theorySections: [
          {
            title: '1. Định nghĩa và Tính chất góc nội tiếp',
            content: 'Góc nội tiếp là góc có đỉnh nằm trên đường tròn và hai cạnh chứa hai dây cung của đường tròn đó.',
            bulletPoints: [
              'Số đo của góc nội tiếp bằng nửa số đo của cung bị chắn.',
              'Các góc nội tiếp cùng chắn một cung thì bằng nhau.',
              'Góc nội tiếp chắn nửa đường tròn là góc vuông.',
            ],
            sampleExample: {
              problem: 'Cho đường tròn $(O)$ đường kính $AB$ và điểm $C$ nằm trên đường tròn ($C \\ne A, B$) sao cho $\\widehat{CAB} = 35^\\circ$. Tính $\\widehat{CBA}$ và số đo cung nhỏ $BC$.',
              solution: 'Vì $AB$ là đường kính nên $\\widehat{ACB} = 90^\\circ$ (góc nội tiếp chắn nửa đường tròn).\nSuy ra $\\widehat{CBA} = 90^\\circ - 35^\\circ = 55^\\circ$.\nSố đo cung nhỏ $BC$ bằng $2\\widehat{CAB} = 70^\\circ$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.1 SGK',
            question: 'Cho đường tròn $(O)$ và hai dây $AB, CD$ cắt nhau tại $M$ nằm bên trong đường tròn. Chứng minh $\\triangle MAC \\sim \\triangle MDB$.',
            solution: 'Xét $\\triangle MAC$ và $\\triangle MDB$ có $\\widehat{AMC} = \\widehat{DMB}$ (đối đỉnh) và $\\widehat{MCA} = \\widehat{MBD}$ (hai góc nội tiếp cùng chắn cung $AD$). Suy ra $\\triangle MAC \\sim \\triangle MDB$ (g.g).',
            difficulty: 'TH',
            diagramType: 'circle_plane',
          },
        ],
      },
      {
        id: 'bai-28',
        number: 28,
        title: 'Đường tròn ngoại tiếp và đường tròn nội tiếp của một tam giác',
        summary: 'Tâm và bán kính đường tròn ngoại tiếp, nội tiếp tam giác thường, tam giác vuông và tam giác đều.',
        diagramType: 'circle_plane',
        proTips: [
          'Nhớ nhanh 3 công thức đặc biệt: tam giác vuông cạnh huyền $c$ có $R = \\frac{c}{2}$; tam giác đều cạnh $a$ có $R = \\frac{a\\sqrt{3}}{3}$ và $r = \\frac{a\\sqrt{3}}{6}$.',
        ],
        commonMistakes: [
          'Nhầm lẫn giữa tâm đường tròn ngoại tiếp (giao 3 đường trung trực) và tâm đường tròn nội tiếp (giao 3 đường phân giác trong).',
        ],
        keyFormulas: [
          {
            name: 'Tam giác vuông & Tam giác đều',
            formula: 'R_{\\text{vuông}} = \\dfrac{\\text{cạnh huyền}}{2}; \\quad R_{\\text{đều}} = \\dfrac{a\\sqrt{3}}{3}; \\quad r_{\\text{đều}} = \\dfrac{a\\sqrt{3}}{6}',
            note: 'Tâm ngoại tiếp là giao 3 đường trung trực; tâm nội tiếp là giao 3 đường phân giác trong.',
          },
        ],
        theorySections: [
          {
            title: '1. Đường tròn ngoại tiếp và nội tiếp tam giác',
            content: 'Mọi tam giác đều có duy nhất một đường tròn ngoại tiếp (đi qua 3 đỉnh) và một đường tròn nội tiếp (tiếp xúc với 3 cạnh).',
            bulletPoints: [
              'Tâm đường tròn ngoại tiếp là giao điểm ba đường trung trực.',
              'Tâm đường tròn nội tiếp là giao điểm ba đường phân giác trong.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.8 SGK',
            question: 'Tính bán kính đường tròn ngoại tiếp và nội tiếp của tam giác đều cạnh $6\\text{ cm}$.',
            solution: '$R = \\dfrac{6\\sqrt{3}}{3} = 2\\sqrt{3}\\text{ cm}$; $r = \\dfrac{6\\sqrt{3}}{6} = \\sqrt{3}\\text{ cm}$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-9-1',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 27 – Bài 28)',
        summary: 'Luyện tập vận dụng tính chất góc nội tiếp (cùng chắn một cung, chắn nửa đường tròn) và xác định tâm, tính bán kính đường tròn ngoại tiếp – nội tiếp tam giác.',
        diagramType: 'circle_plane',
        proTips: [
          'Khi thấy đường kính $AB$ và điểm $C$ trên đường tròn, nối $CA, CB$ để dùng ngay $\\widehat{ACB} = 90^\\circ$.',
        ],
        keyFormulas: [
          {
            name: 'Góc nội tiếp & Đường tròn ngoại tiếp, nội tiếp tam giác',
            formula: '\\widehat{ABC} = \\dfrac{1}{2}\\text{sđ}\\wideparen{AC}; \\quad R_{\\text{vuông}} = \\dfrac{c}{2}; \\quad R_{\\text{đều}} = \\dfrac{a\\sqrt{3}}{3}; \\quad r_{\\text{đều}} = \\dfrac{a\\sqrt{3}}{6}',
            note: 'Bán kính nội tiếp $r$ của tam giác vuông có hai cạnh góc vuông $a, b$ và cạnh huyền $c$ là $r = \\dfrac{a + b - c}{2}$.',
          },
        ],
        theorySections: [
          {
            title: '1. Tổng hợp góc nội tiếp và đường tròn liên kết với tam giác',
            content: 'Phối hợp góc nội tiếp với tam giác đồng dạng để chứng minh đẳng thức tích $MA\\cdot MB = MC\\cdot MD$ và tính bán kính $R, r$.',
            bulletPoints: [
              'Hai góc nội tiếp cùng chắn một cung thì bằng nhau.',
              'Tâm đường tròn ngoại tiếp tam giác vuông là trung điểm cạnh huyền.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.11 SGK',
            question: 'Cho $\\triangle ABC$ vuông tại $A$ có $AB = 9\\text{ cm}, AC = 12\\text{ cm}$. Tính bán kính đường tròn ngoại tiếp tam giác $ABC$.',
            solution: 'Cạnh huyền $BC = \\sqrt{9^2 + 12^2} = 15\\text{ cm}$.\nBán kính đường tròn ngoại tiếp là $R = \\dfrac{BC}{2} = 7{,}5\\text{ cm}$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-29',
        number: 29,
        title: 'Tứ giác nội tiếp',
        summary: 'Khái niệm tứ giác nội tiếp đường tròn, tính chất tổng hai góc đối bằng $180^\\circ$ và điều kiện nhận biết tứ giác nội tiếp.',
        diagramType: 'circle_plane',
        proTips: [
          'Hai dấu hiệu phổ biến nhất trong đề thi vào 10: (1) Tổng hai góc đối bằng $180^\\circ$ (thường là hai góc vuông đối nhau); (2) Hai đỉnh kề nhau cùng nhìn cạnh chứa hai đỉnh còn lại dưới một góc bằng nhau (thường là $90^\\circ$).',
        ],
        commonMistakes: [
          'Nhầm tứ giác có tổng hai góc kề bằng $180^\\circ$ (đây chỉ là hình thang) với tổng hai góc đối bằng $180^\\circ$.',
        ],
        keyFormulas: [
          {
            name: 'Tính chất Tứ giác nội tiếp ABCD',
            formula: '\\widehat{A} + \\widehat{C} = \\widehat{B} + \\widehat{D} = 180^\\circ',
            note: 'Hình chữ nhật và hình vuông luôn là tứ giác nội tiếp với tâm là giao điểm hai đường chéo.',
          },
        ],
        theorySections: [
          {
            title: '1. Định nghĩa và Dấu hiệu tứ giác nội tiếp',
            content: 'Một tứ giác có bốn đỉnh nằm trên một đường tròn được gọi là tứ giác nội tiếp đường tròn.',
            bulletPoints: [
              'Trong một tứ giác nội tiếp, tổng số đo hai góc đối nhau bằng $180^\\circ$.',
              'Nếu một tứ giác có tổng số đo hai góc đối bằng $180^\\circ$ thì tứ giác đó nội tiếp được một đường tròn.',
            ],
            sampleExample: {
              problem: 'Cho $\\triangle ABC$ nhọn có các đường cao $BE$ và $CF$ cắt nhau tại $H$. Chứng minh tứ giác $AEHF$ và $BCEF$ nội tiếp.',
              solution: '1. Tứ giác $AEHF$ có $\\widehat{AEH} + \\widehat{AFH} = 90^\\circ + 90^\\circ = 180^\\circ$ nên $AEHF$ nội tiếp đường tròn đường kính $AH$.\n2. Hai điểm $E, F$ cùng nhìn đoạn $BC$ dưới một góc $90^\\circ$ ($\\widehat{BEC} = \\widehat{BFC} = 90^\\circ$) nên $B, C, E, F$ cùng nằm trên đường tròn đường kính $BC$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.14 SGK',
            question: 'Cho tứ giác $ABCD$ nội tiếp đường tròn $(O)$ biết $\\widehat{A} = 75^\\circ$, $\\widehat{B} = 105^\\circ$. Tính $\\widehat{C}$ và $\\widehat{D}$.',
            solution: '$\\widehat{C} = 180^\\circ - 75^\\circ = 105^\\circ$; $\\widehat{D} = 180^\\circ - 105^\\circ = 75^\\circ$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-30',
        number: 30,
        title: 'Đa giác đều',
        summary: 'Định nghĩa đa giác đều $n$ cạnh, phép quay giữ nguyên đa giác đều, công thức góc của đa giác đều và ứng dụng.',
        proTips: [
          'Tổng các góc trong của đa giác $n$ cạnh là $(n - 2)\\cdot 180^\\circ$, do đó mỗi góc của đa giác đều $n$ cạnh bằng $\\dfrac{(n-2)\\cdot 180^\\circ}{n}$.',
        ],
        commonMistakes: [
          'Nhầm góc ở tâm $\\frac{360^\\circ}{n}$ với góc trong của đa giác đều.',
        ],
        keyFormulas: [
          {
            name: 'Góc trong và Góc quay của đa giác đều n cạnh',
            formula: '\\alpha = \\dfrac{(n - 2)\\cdot 180^\\circ}{n}; \\quad \\varphi_k = k\\cdot \\dfrac{360^\\circ}{n}',
            note: 'Ví dụ: ngũ giác đều có mỗi góc $108^\\circ$; lục giác đều có mỗi góc $120^\\circ$.',
          },
        ],
        theorySections: [
          {
            title: '1. Đa giác đều và Phép quay',
            content: 'Đa giác đều là đa giác lồi có tất cả các cạnh bằng nhau và tất cả các góc bằng nhau. Mọi đa giác đều đều nội tiếp được một đường tròn.',
            bulletPoints: [
              'Phép quay tâm $O$ góc $\\frac{360^\\circ}{n}$ (hoặc bội số của nó) biến đa giác đều $n$ cạnh thành chính nó.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.21 SGK',
            question: 'Tính số đo mỗi góc trong của một lục giác đều và một bát giác đều.',
            solution: 'Lục giác đều ($n=6$): $\\frac{(6-2)\\cdot 180^\\circ}{6} = 120^\\circ$.\nBát giác đều ($n=8$): $\\frac{(8-2)\\cdot 180^\\circ}{8} = 135^\\circ$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-9-2',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 29 – Bài 30)',
        summary: 'Luyện tập chứng minh tứ giác nội tiếp, vận dụng tổng hai góc đối $180^\\circ$ để tính góc và giải quyết các bài toán về đa giác đều, phép quay giữ nguyên đa giác đều.',
        diagramType: 'circle_plane',
        proTips: [
          'Khi chứng minh tứ giác $ABCD$ nội tiếp trong đề thi, kiểm tra nhanh xem có hai góc đối bằng $90^\\circ$ ($\\widehat{A} + \\widehat{C} = 180^\\circ$) hay hai đỉnh kề cùng nhìn 1 cạnh dưới góc $90^\\circ$ hay không.',
        ],
        keyFormulas: [
          {
            name: 'Tứ giác nội tiếp & Đa giác đều n cạnh',
            formula: '\\widehat{A} + \\widehat{C} = 180^\\circ; \\qquad \\text{Góc trong } = \\dfrac{(n - 2)\\cdot 180^\\circ}{n}',
            note: 'Phép quay giữ nguyên đa giác đều $n$ cạnh có góc quay là bội của $\\frac{360^\\circ}{n}$.',
          },
        ],
        theorySections: [
          {
            title: '1. Tổng hợp Tứ giác nội tiếp và Đa giác đều',
            content: 'Kết hợp dấu hiệu nhận biết tứ giác nội tiếp với góc nội tiếp và tính chất đối xứng, phép quay của đa giác đều.',
            bulletPoints: [
              'Tứ giác nội tiếp giúp chuyển đổi góc bằng nhau nhờ các góc nội tiếp cùng chắn một cung.',
              'Mọi đa giác đều đều có đường tròn ngoại tiếp và nội tiếp đồng tâm.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.25 SGK',
            question: 'Cho hình vuông $ABCD$ nội tiếp đường tròn $(O; 4\\text{ cm})$. Tính độ dài cạnh hình vuông và góc quay nhỏ nhất theo chiều dương quanh tâm $O$ biến hình vuông thành chính nó.',
            solution: 'Đường chéo $AC = 2R = 8\\text{ cm} \\Rightarrow$ cạnh $AB = \\dfrac{8}{\\sqrt{2}} = 4\\sqrt{2}\\text{ cm}$.\nGóc quay nhỏ nhất theo chiều dương biến hình vuông thành chính nó là $\\dfrac{360^\\circ}{4} = 90^\\circ$.',
            difficulty: 'TH',
            diagramType: 'circle_plane',
          },
        ],
      },
      {
        id: 'bai-cuoi-chuong-9',
        number: 'ÔT',
        title: 'Bài tập cuối chương IX',
        summary: 'Tổng kết Chương IX: góc nội tiếp, đường tròn ngoại tiếp – nội tiếp tam giác, chứng minh tứ giác nội tiếp nhiều ý liên hoàn và tính chất đa giác đều.',
        diagramType: 'circle_plane',
        proTips: [
          'Trong bài hình học tổng hợp 3 ý, kết quả chứng minh tứ giác nội tiếp ở ý (a) thường được dùng ngay để suy ra các cặp góc bằng nhau ở ý (b) và (c)!',
        ],
        keyFormulas: [
          {
            name: 'Hệ thống công thức Chương IX',
            formula: '\\widehat{ABC} = \\dfrac{1}{2}\\text{sđ}\\wideparen{AC}; \\quad \\widehat{A} + \\widehat{C} = 180^\\circ; \\quad R_{\\text{đều}} = \\dfrac{a\\sqrt{3}}{3}',
            note: 'Tam giác cân có góc ở đỉnh bằng $60^\\circ$ là tam giác đều.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thống hóa kiến thức Chương IX',
            content: 'Tổng ôn toàn bộ hình học đường tròn học kì II: góc nội tiếp, đường tròn tam giác, tứ giác nội tiếp và đa giác đều.',
            bulletPoints: [
              'Thành thạo hai dấu hiệu chứng minh tứ giác nội tiếp trọng tâm.',
              'Tính chính xác góc, cạnh, bán kính trong tam giác đều, hình vuông, lục giác đều.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 9.29 SGK',
            question: 'Cho ngũ giác đều $ABCDE$ nội tiếp đường tròn tâm $O$. Tính số đo $\\widehat{AOB}$ và số đo mỗi góc trong của ngũ giác đều.',
            solution: 'Số đo góc ở tâm $\\widehat{AOB} = \\dfrac{360^\\circ}{5} = 72^\\circ$.\nMỗi góc trong của ngũ giác đều bằng $\\dfrac{(5 - 2)\\cdot 180^\\circ}{5} = 108^\\circ$.',
            difficulty: 'NB',
          },
        ],
      },
    ],
  },

  {
    id: 'chuong-10',
    number: 10,
    title: 'Một số hình khối trong thực tiễn',
    term: 2,
    termLabel: 'Học kỳ II',
    badgeColor: 'from-amber-600 to-orange-600',
    description: 'Hình trụ, hình nón, hình cầu: công thức tính diện tích xung quanh, diện tích toàn phần và thể tích ứng dụng thực tiễn.',
    lessons: [
      {
        id: 'bai-31',
        number: 31,
        title: 'Hình trụ và hình nón',
        summary: 'Cấu tạo, diện tích xung quanh, diện tích toàn phần và thể tích của hình trụ ($r, h$) và hình nón ($r, h, l$).',
        proTips: [
          'Nhớ tỉ lệ thể tích cực chuẩn: cùng bán kính đáy $r$ và chiều cao $h$, thể tích hình nón bằng $\\dfrac{1}{3}$ thể tích hình trụ.',
          'Với hình nón, luôn có hệ thức Pythagore liên hệ đường sinh $l$, chiều cao $h$ và bán kính đáy $r$: $l^2 = h^2 + r^2$.',
        ],
        commonMistakes: [
          'Nhầm đường sinh $l$ với chiều cao $h$ trong công thức thể tích hình nón ($V = \\frac{1}{3}\\pi r^2 h$) hoặc quên nhân $\\frac{1}{3}$.',
          'Quên đổi đường kính $d$ ra bán kính $r = \\frac{d}{2}$.',
        ],
        keyFormulas: [
          {
            name: 'Hình trụ (bán kính đáy r, chiều cao h)',
            formula: 'S_{xq} = 2\\pi r h; \\quad S_{tp} = 2\\pi r h + 2\\pi r^2; \\quad V = \\pi r^2 h',
            note: 'Diện tích đáy là $\\pi r^2$, chu vi đáy là $2\\pi r$.',
          },
          {
            name: 'Hình nón (bán kính r, chiều cao h, đường sinh l)',
            formula: 'l^2 = r^2 + h^2; \\quad S_{xq} = \\pi r l; \\quad S_{tp} = \\pi r l + \\pi r^2; \\quad V = \\dfrac{1}{3}\\pi r^2 h',
            note: 'Khi khai triển mặt xung quanh hình nón thành hình quạt tròn, bán kính quạt chính là $l$.',
          },
        ],
        calloutBlocks: [
          {
            variant: 'note',
            badge: 'GHI NHỚ NHANH',
            title: 'Phân biệt Hình trụ và Hình nón',
            content: 'Hình trụ có hai đáy là hai hình tròn bằng nhau nên $V = S_{\\text{đáy}} \\cdot h$. Hình nón chỉ có một đáy và một đỉnh nhọn nên $V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h$.',
          },
        ],
        theorySections: [
          {
            title: '1. Hình trụ và Hình nón',
            content: 'Khi quay hình chữ nhật quanh một cạnh cố định ta được hình trụ; khi quay tam giác vuông quanh một cạnh góc vuông ta được hình nón.',
            bulletPoints: [
              'Hình trụ: $S_{xq} = 2\\pi rh$, $V = \\pi r^2 h$.',
              'Hình nón: $S_{xq} = \\pi rl$, $V = \\frac{1}{3}\\pi r^2 h$, $l = \\sqrt{r^2 + h^2}$.',
            ],
            sampleExample: {
              problem: 'Một chiếc nón lá hình nón có đường kính đáy $40\\text{ cm}$ và chiều cao $15\\text{ cm}$. Tính độ dài đường sinh và diện tích lá cần dùng (tức $S_{xq}$, làm tròn đến hàng đơn vị theo $\\pi \\approx 3{,}14$).',
              solution: 'Bán kính đáy $r = \\frac{40}{2} = 20\\text{ cm}$.\nĐộ dài đường sinh $l = \\sqrt{r^2 + h^2} = \\sqrt{20^2 + 15^2} = 25\\text{ cm}$.\n$S_{xq} = \\pi r l = \\pi \\cdot 20 \\cdot 25 = 500\\pi \\approx 1570\\text{ cm}^2$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 10.2 SGK',
            question: 'Một hộp sữa hình trụ có bán kính đáy $4\\text{ cm}$ và chiều cao $10\\text{ cm}$. Tính diện tích toàn phần và thể tích của hộp sữa (lấy $\\pi \\approx 3{,}14$).',
            solution: '$S_{tp} = 2\\pi r(h + r) = 2\\pi\\cdot 4\\cdot (10 + 4) = 112\\pi \\approx 351{,}68\\text{ cm}^2$.\n$V = \\pi r^2 h = \\pi \\cdot 16 \\cdot 10 = 160\\pi \\approx 502{,}4\\text{ cm}^3$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'bai-32',
        number: 32,
        title: 'Hình cầu',
        summary: 'Mặt cầu tâm $O$ bán kính $R$, đường tròn lớn và công thức diện tích mặt cầu $S = 4\\pi R^2$, thể tích hình cầu $V = \\frac{4}{3}\\pi R^3$.',
        proTips: [
          'Mẹo nhớ: Diện tích mặt cầu bằng $4$ lần diện tích hình tròn lớn ($4\\pi R^2$); thể tích hình cầu chứa $R^3$ với hệ số $\\frac{4}{3}$ ($V = \\frac{4}{3}\\pi R^3$).',
        ],
        commonMistakes: [
          'Nhầm hệ số $\\frac{4}{3}$ thành $\\frac{1}{3}$ hoặc nhầm $R^3$ thành $R^2$ khi tính thể tích hình cầu.',
        ],
        keyFormulas: [
          {
            name: 'Diện tích mặt cầu & Thể tích hình cầu',
            formula: 'S = 4\\pi R^2 = \\pi d^2; \\quad V = \\dfrac{4}{3}\\pi R^3 = \\dfrac{1}{6}\\pi d^3',
            note: 'Với $R$ là bán kính và $d = 2R$ là đường kính hình cầu.',
          },
        ],
        theorySections: [
          {
            title: '1. Mặt cầu và Hình cầu',
            content: 'Khi quay nửa hình tròn tâm $O$ bán kính $R$ một vòng quanh đường kính cố định ta thu được một hình cầu.',
            bulletPoints: [
              'Diện tích mặt cầu: $S = 4\\pi R^2$.',
              'Thể tích hình cầu: $V = \\frac{4}{3}\\pi R^3$.',
            ],
            sampleExample: {
              problem: 'Một quả bóng đá có đường kính $22\\text{ cm}$. Tính diện tích bề mặt da và thể tích của quả bóng (lấy $\\pi \\approx 3{,}14$).',
              solution: 'Bán kính $R = 11\\text{ cm}$.\n$S = 4\\pi R^2 = 4\\pi\\cdot 11^2 = 484\\pi \\approx 1519{,}76\\text{ cm}^2$.\n$V = \\dfrac{4}{3}\\pi R^3 = \\dfrac{4}{3}\\pi\\cdot 1331 \\approx 5572{,}45\\text{ cm}^3$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 10.8 SGK',
            question: 'Một viên bi hình cầu bằng thép có bán kính $3\\text{ cm}$. Tính thể tích của viên bi đó (làm tròn đến hàng phần mười, $\\pi \\approx 3{,}14$).',
            solution: '$V = \\dfrac{4}{3}\\pi \\cdot 3^3 = 36\\pi \\approx 113{,}0\\text{ cm}^3$.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'luyen-tap-chung-10-1',
        number: 'LTC',
        title: 'Luyện tập chung (Bài 31 – Bài 32)',
        summary: 'Luyện tập tính diện tích xung quanh, diện tích toàn phần và thể tích của hình trụ, hình nón, hình cầu và các vật thể ghép khối trong thực tế.',
        proTips: [
          'Với vật thể ghép khối (như viên thuốc con nhộng gồm hình trụ + 2 nửa hình cầu, hoặc tháp gồm hình trụ + hình nón), hãy tách thành các khối cơ bản rồi cộng thể tích.',
          'Chú ý phần mặt tiếp giáp giữa hai khối KHÔNG được tính vào diện tích bề mặt ngoài!',
        ],
        keyFormulas: [
          {
            name: 'Diện tích & Thể tích Trụ – Nón – Cầu',
            formula: 'V_{\\text{trụ}} = \\pi r^2 h; \\quad V_{\\text{nón}} = \\dfrac{1}{3}\\pi r^2 h; \\quad V_{\\text{cầu}} = \\dfrac{4}{3}\\pi R^3; \\quad S_{\\text{cầu}} = 4\\pi R^2',
            note: 'Luôn kiểm tra đơn vị độ dài và quy đổi lít ($1\\text{ dm}^3 = 1\\text{ lít}$, $1\\text{ m}^3 = 1000\\text{ lít}$).',
          },
        ],
        theorySections: [
          {
            title: '1. Tính toán hình khối ghép và bài toán thực tiễn',
            content: 'Phối hợp công thức của hình trụ, hình nón và hình cầu để giải các bài toán sản xuất bao bì, bồn chứa, dụng cụ thể thao.',
            bulletPoints: [
              'Độ dài đường sinh hình nón: $l = \\sqrt{r^2 + h^2}$.',
              'Hai nửa hình cầu cùng bán kính $R$ ghép lại có thể tích đúng bằng $1$ hình cầu bán kính $R$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 10.12 SGK',
            question: 'Một chiếc xô hình nón cụt hoặc một bồn gồm phần thân hình trụ cao $2\\text{ m}$, bán kính đáy $0{,}5\\text{ m}$ và phần đáy dưới là nửa hình cầu bán kính $0{,}5\\text{ m}$. Tính thể tích của bồn (làm tròn đến hàng phần trăm, $\\pi \\approx 3{,}14$).',
            solution: '$V_{\\text{trụ}} = \\pi \\cdot 0{,}5^2 \\cdot 2 = 0{,}5\\pi\\text{ m}^3$.\n$V_{\\text{nửa cầu}} = \\dfrac{1}{2} \\cdot \\dfrac{4}{3}\\pi \\cdot 0{,}5^3 = \\dfrac{\\pi}{12}\\text{ m}^3$.\nTổng thể tích $V = \\left(0{,}5 + \\dfrac{1}{12}\\right)\\pi = \\dfrac{7\\pi}{12} \\approx 1{,}83\\text{ m}^3$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'bai-cuoi-chuong-10',
        number: 'ÔT',
        title: 'Bài tập cuối chương X',
        summary: 'Tổng kết Chương X: hình trụ, hình nón, hình cầu — các công thức tính diện tích xung quanh, diện tích toàn phần, thể tích và ứng dụng thực tiễn.',
        proTips: [
          'Nhớ kĩ: $S_{xq\\text{ trụ}} = 2\\pi r h$, $S_{xq\\text{ nón}} = \\pi r l$, $S_{\\text{mặt cầu}} = 4\\pi R^2$.',
        ],
        keyFormulas: [
          {
            name: 'Bảng tổng hợp Hình khối thực tiễn Chương X',
            formula: 'S_{xq\\text{ trụ}} = 2\\pi rh; \\quad S_{xq\\text{ nón}} = \\pi rl \\; (l^2 = r^2+h^2); \\quad S_{\\text{cầu}} = 4\\pi R^2',
            note: 'Chú ý trường hợp đồ vật không có nắp thì chỉ cộng 1 diện tích đáy $\\pi r^2$.',
          },
        ],
        theorySections: [
          {
            title: '1. Hệ thống hóa kiến thức Chương X',
            content: 'So sánh và ghi nhớ bộ công thức diện tích, thể tích của 3 khối tròn xoay cơ bản trong chương trình Toán 9.',
            bulletPoints: [
              'Hình trụ quay từ hình chữ nhật; hình nón quay từ tam giác vuông; hình cầu quay từ nửa hình tròn.',
              'Thả vật chìm hoàn toàn vào nước làm mực nước dâng lên phần thể tích đúng bằng thể tích vật.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Bài 10.16 SGK',
            question: 'Một hình trụ và một hình nón có cùng bán kính đáy $r = 3\\text{ cm}$ và cùng chiều cao $h = 4\\text{ cm}$. Tính tỉ số diện tích xung quanh của hình trụ và hình nón.',
            solution: 'Đường sinh hình nón $l = \\sqrt{3^2 + 4^2} = 5\\text{ cm}$.\n$S_{xq\\text{ trụ}} = 2\\pi \\cdot 3 \\cdot 4 = 24\\pi$; $S_{xq\\text{ nón}} = \\pi \\cdot 3 \\cdot 5 = 15\\pi$.\nTỉ số $\\dfrac{24\\pi}{15\\pi} = \\dfrac{8}{5} = 1{,}6$.',
            difficulty: 'TH',
          },
        ],
      },
    ],
  },

  {
    id: 'hoat-dong-thuc-hanh',
    number: 'TH',
    title: 'Hoạt động thực hành trải nghiệm',
    term: 'chuyende',
    termLabel: 'Hoạt động thực hành',
    badgeColor: 'from-amber-500 to-yellow-500',
    description: 'Pha chế dung dịch theo nồng độ, tính chiều cao và xác định khoảng cách, thực hành GeoGebra, Excel và tổng ôn cuối năm.',
    lessons: [
      {
        id: 'th-1a',
        number: 'HĐ1',
        title: 'Pha chế dung dịch theo nồng độ yêu cầu',
        summary: 'Hoạt động thực hành Tập 1: Ứng dụng hệ phương trình bậc nhất hai ẩn để tính toán khối lượng chất tan và dung môi khi pha chế dung dịch theo nồng độ phần trăm ($C\\%$).',
        keyFormulas: [
          {
            name: 'Công thức nồng độ phần trăm (C%)',
            formula: 'C\\% = \\dfrac{m_{\\text{chất tan}}}{m_{\\text{dung dịch}}} \\cdot 100\\%; \\qquad m_{\\text{chất tan}} = \\dfrac{C\\% \\cdot m_{\\text{dung dịch}}}{100\\%}',
            note: 'Tổng khối lượng dung dịch thu được bằng tổng khối lượng hai dung dịch đem trộn.',
          },
        ],
        theorySections: [
          {
            title: '1. Ứng dụng hệ phương trình trong pha chế dung dịch',
            content: 'Thiết lập hệ hai phương trình bậc nhất hai ẩn biểu diễn bảo toàn khối lượng dung dịch và bảo toàn khối lượng chất tan.',
            bulletPoints: [
              'Phương trình 1: $x + y = m_{\\text{mục tiêu}}$.',
              'Phương trình 2: $C_1\\%\\cdot x + C_2\\%\\cdot y = C_{\\text{mục tiêu}}\\%\\cdot m_{\\text{mục tiêu}}$.',
            ],
            sampleExample: {
              problem: 'Cần trộn bao nhiêu gam dung dịch muối ăn $10\\%$ với bao nhiêu gam dung dịch muối ăn $25\\%$ để thu được $300\\text{ g}$ dung dịch muối ăn $15\\%$?',
              solution: 'Gọi $x, y$ ($\\text{g}$, $x, y > 0$) là khối lượng hai dung dịch.\nHệ: $\\begin{cases} x + y = 300 \\\\ 0{,}1x + 0{,}25y = 0{,}15\\cdot 300 = 45 \\end{cases} \\Leftrightarrow \\begin{cases} x = 200 \\\\ y = 100 \\end{cases}$.',
            },
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành Tập 1.1',
            question: 'Để pha chế $500\\text{ g}$ dung dịch nước muối sinh lí $0{,}9\\%$ từ nước cất ($0\\%$) và dung dịch muối $3\\%$, cần lấy bao nhiêu gam mỗi loại?',
            solution: 'Gọi $x, y$ là khối lượng dung dịch $3\\%$ và nước cất ($x, y > 0$). Ta có $0{,}03x = 0{,}009\\cdot 500 = 4{,}5 \\Rightarrow x = 150\\text{ g}$, $y = 350\\text{ g}$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'th-1',
        number: 'HĐ2',
        title: 'Tính chiều cao và xác định khoảng cách',
        summary: 'Hoạt động thực hành Tập 1: Vận dụng tỉ số lượng giác góc nhọn và giác kế để đo gián tiếp chiều cao cột cờ, tòa nhà hoặc chiều rộng khúc sông.',
        diagramType: 'tower_height',
        keyFormulas: [
          {
            name: 'Đo gián tiếp chiều cao bằng giác kế',
            formula: 'H = d \\cdot \\tan\\alpha + h_{\\text{giác kế}}; \\qquad h = \\dfrac{d}{|\\cot\\alpha - \\cot\\beta|}',
            note: 'Đo góc nâng $\\alpha$ từ đỉnh giác kế và khoảng cách ngang $d$ tới chân vật thể.',
          },
        ],
        theorySections: [
          {
            title: '1. Đo đạc thực địa bằng tam giác vuông',
            content: 'Sử dụng thước dây và giác kế tự tạo đo góc nâng để tính chiều cao các công trình không thể đo trực tiếp.',
            bulletPoints: [
              'Luôn cộng thêm chiều cao của giác kế (hoặc tầm mắt người đo) nếu đo từ mặt đất.',
              'Với vật không tới được chân, ngắm từ hai vị trí thẳng hàng cách nhau khoảng $d$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành Tập 1.2',
            question: 'Một bạn đặt giác kế cao $1{,}5\\text{ m}$ cách chân cột cờ $20\\text{ m}$ và đo được góc nâng nhìn tới đỉnh cột cờ là $35^\\circ$. Tính chiều cao cột cờ (làm tròn đến hàng phần mười).',
            solution: '$H = 1{,}5 + 20\\cdot\\tan 35^\\circ \\approx 1{,}5 + 20\\cdot 0{,}7002 \\approx 15{,}5\\text{ m}$.',
            difficulty: 'TH',
            diagramType: 'tower_height',
          },
        ],
      },
      {
        id: 'th-2',
        number: 'HĐ3',
        title: 'Giải phương trình, hệ phương trình và vẽ đồ thị hàm số với phần mềm GeoGebra',
        summary: 'Hoạt động thực hành Tập 2: Dùng phần mềm GeoGebra biểu diễn tập nghiệm hệ phương trình, vẽ đồ thị parabol $y = ax^2$, đường thẳng và giải gần đúng phương trình.',
        diagramType: 'parabola',
        keyFormulas: [
          {
            name: 'Lệnh nhập hàm số & Giao điểm trong GeoGebra',
            formula: 'y = a * x\\text{\\textasciicircum}2; \\qquad \\text{Intersect}(f, g)',
            note: 'Hoành độ giao điểm của $y = ax^2$ và $y = mx + n$ là nghiệm phương trình $ax^2 - mx - n = 0$.',
          },
        ],
        theorySections: [
          {
            title: '1. Thực hành phần mềm GeoGebra',
            content: 'Quan sát trực quan nghiệm của hệ hai phương trình bậc nhất hai ẩn (giao điểm 2 đường thẳng) và sự biến đổi hình dạng parabol $y = ax^2$ khi thay đổi thanh trượt $a$.',
            bulletPoints: [
              'Tạo thanh trượt `a` từ $-5$ đến $5$ để quan sát bề lõm parabol đổi chiều khi $a$ đổi dấu.',
              'Dùng công cụ Giao điểm (Intersect) để tìm tọa độ giao điểm giữa parabol và đường thẳng.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành GeoGebra',
            question: 'Nêu các bước dùng GeoGebra để tìm nghiệm của hệ $\\begin{cases} 2x - y = 3 \\\\ x + y = 3 \\end{cases}$.',
            solution: 'Bước 1: Nhập `2x - y = 3` và `x + y = 3` vào thanh nhập lệnh.\nBước 2: Chọn công cụ Giao điểm (Intersect) và nhấp vào hai đường thẳng.\nBước 3: Đọc tọa độ giao điểm $A(2; 1)$ — đó là nghiệm của hệ.',
            difficulty: 'NB',
          },
        ],
      },
      {
        id: 'th-3',
        number: 'HĐ4',
        title: 'Xác định tần số, tần số tương đối, vẽ các biểu đồ bằng Excel',
        summary: 'Hoạt động thực hành Tập 2: Dùng bảng tính Excel lập bảng tần số, tính tần số tương đối, phân nhóm dữ liệu và vẽ biểu đồ cột, biểu đồ hình quạt tròn.',
        keyFormulas: [
          {
            name: 'Hàm đếm tần số và tần số ghép nhóm trong Excel',
            formula: '=\\text{COUNTIF}(\\text{vùng};\\; \\text{điều\\_kiện}); \\qquad =\\text{COUNTIFS}(...)',
            note: 'Dùng `Insert → Chart` để vẽ biểu đồ cột (Column) hoặc hình quạt tròn (Pie).',
          },
        ],
        theorySections: [
          {
            title: '1. Xử lí số liệu thống kê bằng Excel',
            content: 'Tự động hóa việc đếm tần số $m_i$, tính tỉ lệ phần trăm $f_i = m_i / N$ và tạo biểu đồ trực quan.',
            bulletPoints: [
              'Dùng `=COUNTIF($A$2:$A$41; C2)` để đếm số lần xuất hiện của giá trị ở ô `C2`.',
              'Dùng `=COUNTIFS($A$2:$A$41; ">=150"; $A$2:$A$41; "<155")` cho dữ liệu ghép nhóm $[150; 155)$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành Excel',
            question: 'Trong Excel, vùng dữ liệu điểm thi nằm từ ô `B2` đến `B31` ($N = 30$). Viết công thức đếm số học sinh đạt từ $8$ điểm trở lên và tính tần số tương đối tương ứng.',
            solution: 'Số học sinh đạt từ 8 điểm trở lên: `=COUNTIF(B2:B31; ">=8")`.\nTần số tương đối: `=COUNTIF(B2:B31; ">=8")/COUNTA(B2:B31)` (định dạng Percentage `%`).',
            difficulty: 'TH',
          },
        ],
      },
      {
        id: 'on-tap-cuoi-nam',
        number: 'ÔT',
        title: 'Bài tập ôn tập cuối năm',
        summary: 'Hệ thống toàn bộ kiến thức cốt lõi Toán 9 cả năm (Chương I – X): căn thức, hệ phương trình – bất phương trình, parabol & Viète, tam giác vuông – đường tròn – tứ giác nội tiếp, hình khối và thống kê – xác suất.',
        proTips: [
          'Cấu trúc đề thi vào lớp 10 thường gồm 5 mảng: (1) Rút gọn biểu thức chứa căn, (2) Lập PT/Hệ PT, (3) Hàm số $y = ax^2$ & Viète, (4) Hình học đường tròn – tứ giác nội tiếp, (5) Hình khối hoặc BĐT/Xác suất.',
        ],
        keyFormulas: [
          {
            name: '5 trụ cột ôn tập cuối năm Toán 9',
            formula: '\\sqrt{A^2}=|A|; \\quad \\Delta=b^2-4ac; \\quad \\widehat{A}+\\widehat{C}=180^\\circ; \\quad P(A)=\\dfrac{n(A)}{n(\\Omega)}',
            note: 'Rà soát đủ điều kiện xác định và đơn vị thực tế ở mọi bài toán.',
          },
        ],
        theorySections: [
          {
            title: '1. Tổng ôn kiến thức cả năm Toán 9 (Tập 1 & Tập 2)',
            content: 'Kết nối Đại số (Hệ PT, BPT, Căn thức, Parabol & Viète), Hình học & Đo lường (Hệ thức lượng, Đường tròn, Tứ giác nội tiếp, Trụ – Nón – Cầu) và Thống kê – Xác suất.',
            bulletPoints: [
              'Chú ý các bẫy điều kiện xác định $\\sqrt{A}$, mẫu thức $\\ne 0$ và $\\Delta \\ge 0$ trước khi dùng Viète.',
              'Ôn luyện trình bày sạch, rõ luận điểm trong bài hình học chứng minh tứ giác nội tiếp.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Ôn tập cuối năm (Câu 1)',
            question: 'Giải hệ phương trình $\\begin{cases} 2x + y = 5 \\\\ x - 3y = -1 \\end{cases}$ và phương trình $x^2 - 5x + 6 = 0$.',
            solution: 'Hệ PT: rút $y = 5 - 2x$ thế vào $x - 3(5 - 2x) = -1 \\Leftrightarrow 7x = 14 \\Leftrightarrow x = 2,\\; y = 1$.\nPhương trình $x^2 - 5x + 6 = 0$ có $\\Delta = 25 - 24 = 1 \\Rightarrow x_1 = 3, x_2 = 2$.',
            difficulty: 'NB',
          },
          {
            number: 'Ôn tập cuối năm (Câu 2)',
            question: 'Cho đường tròn $(O; R)$ đường kính $AB$, lấy $C$ thuộc $(O)$ ($C \\ne A, B$). Tiếp tuyến tại $A$ cắt $BC$ kéo dài tại $D$. Chứng minh $\\triangle ABC$ vuông và $AB^2 = BC \\cdot BD$.',
            solution: '$\\widehat{ACB} = 90^\\circ$ (góc nội tiếp chắn nửa đường tròn), suy ra $\\triangle ABC$ vuông tại $C$ và $AC \\perp BD$.\nVì $AD$ là tiếp tuyến tại $A$ nên $\\widehat{DAB} = 90^\\circ$. Trong $\\triangle ABD$ vuông tại $A$ có đường cao $AC$, ta có $\\triangle ABC \\sim \\triangle DBA$ (g.g) $\\Rightarrow \\dfrac{AB}{BD} = \\dfrac{BC}{AB} \\Rightarrow AB^2 = BC \\cdot BD$.',
            difficulty: 'VD',
            diagramType: 'circle_plane',
          },
        ],
      },
    ],
  },
];
