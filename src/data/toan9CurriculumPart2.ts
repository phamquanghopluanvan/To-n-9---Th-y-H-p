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
    ],
  },

  {
    id: 'hoat-dong-thuc-hanh',
    number: 'TH',
    title: 'Hoạt động thực hành trải nghiệm',
    term: 'chuyende',
    termLabel: 'Hoạt động thực hành',
    badgeColor: 'from-amber-500 to-yellow-500',
    description: 'Pha chế dung dịch theo nồng độ, đo chiều cao khoảng cách thực tế, vẽ đồ thị và hình học bằng GeoGebra, xử lí biểu đồ tần số bằng Excel.',
    lessons: [
      {
        id: 'th-1',
        number: 1,
        title: 'Pha chế dung dịch & Đo chiều cao, khoảng cách thực tế',
        summary: 'Ứng dụng hệ phương trình bậc nhất hai ẩn để tính khối lượng pha chế dung dịch và ứng dụng tỉ số lượng giác để đo gián tiếp chiều cao, khoảng cách.',
        diagramType: 'tower_height',
        keyFormulas: [
          {
            name: 'Công thức nồng độ phần trăm (C%)',
            formula: 'C\\% = \\dfrac{m_{\\text{chất tan}}}{m_{\\text{dung dịch}}} \\cdot 100\\%',
            note: 'Thiết lập hệ phương trình cân bằng khối lượng dung dịch và lượng chất tan.',
          },
          {
            name: 'Đo gián tiếp chiều cao bằng giác kế',
            formula: 'h = d \\cdot \\tan\\alpha + h_{\\text{giác kế}}',
            note: 'Đo góc nâng $\\alpha$ và khoảng cách ngang $d$ tới chân vật thể.',
          },
        ],
        theorySections: [
          {
            title: '1. Ứng dụng liên môn Hóa học & Đo đạc thực địa',
            content: 'Sử dụng hệ hai phương trình bậc nhất hai ẩn giải quyết bài toán trộn hai dung dịch có nồng độ khác nhau để thu được dung dịch nồng độ mong muốn; dùng tỉ số lượng giác $\\tan\\alpha$ đo chiều cao cột cờ, tòa nhà.',
            bulletPoints: [
              'Đo chiều cao vật thể không tới chân bằng 2 vị trí ngắm thẳng hàng: $h = \\dfrac{d}{\\cot\\alpha - \\cot\\beta}$.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành 1',
            question: 'Cần trộn bao nhiêu gam dung dịch muối ăn $10\\%$ với bao nhiêu gam dung dịch muối ăn $25\\%$ để thu được $300\\text{ g}$ dung dịch muối ăn $15\\%$?',
            solution: 'Gọi $x, y$ ($\\text{g}$) là khối lượng hai dung dịch. Ta có $\\begin{cases} x + y = 300 \\\\ 0{,}1x + 0{,}25y = 45 \\end{cases} \\Leftrightarrow \\begin{cases} x = 200 \\\\ y = 100 \\end{cases}$.',
            difficulty: 'VD',
          },
        ],
      },
      {
        id: 'th-2',
        number: 2,
        title: 'GeoGebra & Excel trong Học tập Toán 9',
        summary: 'Giải hệ phương trình, vẽ đồ thị $y = ax^2$, dựng đa giác đều trên GeoGebra và tính tần số, vẽ biểu đồ thống kê bằng Excel.',
        keyFormulas: [
          {
            name: 'Hàm đếm tần số trong Excel',
            formula: '=COUNTIF(\\text{vùng\\_dữ\\_liệu}; \\text{giá\\_trị})',
            note: 'Dùng để đếm tự động tần số các giá trị hoặc phân nhóm dữ liệu lớn.',
          },
        ],
        theorySections: [
          {
            title: '1. Thực hành phần mềm Toán học',
            content: 'Kết hợp GeoGebra quan sát nghiệm hệ phương trình qua giao điểm hai đường thẳng, nghiệm phương trình bậc hai qua giao điểm parabol và trục hoành; kết hợp Excel tính nhanh tần số, tần số tương đối và vẽ biểu đồ cột/tròn.',
            bulletPoints: [
              'Trên GeoGebra: nhập phương trình `y = a*x^2` kèm thanh trượt tham số `a`.',
              'Trên Excel: dùng `COUNTIF` tính tần số và `Insert → Chart` để vẽ biểu đồ quạt tròn, biểu đồ cột.',
            ],
          },
        ],
        sgkExercises: [
          {
            number: 'Thực hành 2',
            question: 'Nêu cách dùng phần mềm GeoGebra để tìm nghiệm gần đúng của hệ $\\begin{cases} 2x - y = 3 \\\\ x + y = 3 \\end{cases}$.',
            solution: 'Nhập hai đường thẳng $2x - y = 3$ và $x + y = 3$ vào ô nhập lệnh của GeoGebra, dùng công cụ Giao điểm (Intersect) chọn hai đường thẳng để đọc tọa độ giao điểm $A(2; 1)$.',
            difficulty: 'NB',
          },
        ],
      },
    ],
  },
];
