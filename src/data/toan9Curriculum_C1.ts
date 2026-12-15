import { Chapter } from '../types/math';

/**
 * Chương I – Toán 9 Tập 1 (Kết nối tri thức với cuộc sống)
 * Phương trình và hệ hai phương trình bậc nhất hai ẩn
 * Đồng bộ chuẩn kiểu dữ liệu Chapter / LessonTheory trong src/types/math.ts
 */
export const TOAN_9_CHUONG_1: Chapter = {
  id: 'chuong-1',
  number: 1,
  title: 'Phương trình và hệ hai phương trình bậc nhất hai ẩn',
  term: 1,
  termLabel: 'Học kỳ I',
  badgeColor: 'from-emerald-600 to-teal-600',
  description:
    'Khái niệm phương trình bậc nhất hai ẩn, hệ hai phương trình bậc nhất hai ẩn; giải hệ bằng phương pháp thế, cộng đại số, máy tính cầm tay và giải bài toán bằng cách lập hệ phương trình.',
  lessons: [
    // =========================================================================
    // BÀI 1: KHÁI NIỆM PHƯƠNG TRÌNH VÀ HỆ HAI PHƯƠNG TRÌNH BẬC NHẤT HAI ẨN
    // =========================================================================
    {
      id: 'bai-1',
      number: 1,
      title: 'Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn',
      summary:
        'Nhận biết phương trình bậc nhất hai ẩn $ax + by = c$ ($a \\neq 0$ hoặc $b \\neq 0$), nghiệm và biểu diễn hình học tập nghiệm; khái niệm hệ hai phương trình bậc nhất hai ẩn và nghiệm của hệ.',
      diagramType: 'line_plane',
      proTips: [
        'Điều kiện để $ax + by = c$ là phương trình bậc nhất hai ẩn là $a$ và $b$ không đồng thời bằng $0$ (tức $a^2 + b^2 \\neq 0$).',
        'Để kiểm tra cặp số $(x_0; y_0)$ có là nghiệm của hệ phương trình hay không, thay đồng thời $x = x_0, y = y_0$ vào CẢ HAI phương trình; chỉ cần một phương trình không thỏa mãn thì $(x_0; y_0)$ không phải nghiệm của hệ.',
        'Khi biểu diễn tập nghiệm của $ax + by = c$ trên mặt phẳng tọa độ $Oxy$, chỉ cần lấy hai điểm đặc biệt (thường cho $x = 0$ tìm $y$ và cho $y = 0$ tìm $x$).',
      ],
      commonMistakes: [
        'Nhầm lẫn phương trình $0x + 0y = c$ là phương trình bậc nhất hai ẩn (sai vì cả $a = 0$ và $b = 0$).',
        'Viết sai thứ tự cặp số $(x_0; y_0)$: luôn viết hoành độ $x_0$ trước, tung độ $y_0$ sau.',
        'Khi biểu diễn hình học nghiệm của $0x + by = c$ ($b \\neq 0$), nhầm đường thẳng song song với trục tung thay vì song song (hoặc trùng) với trục hoành $Ox$.',
      ],
      keyFormulas: [
        {
          name: 'Phương trình bậc nhất hai ẩn',
          formula: 'ax + by = c \\quad (a \\neq 0 \\text{ hoặc } b \\neq 0)',
          note: 'Mỗi cặp số $(x_0; y_0)$ thỏa mãn $ax_0 + by_0 = c$ gọi là một nghiệm. Phương trình luôn có vô số nghiệm.',
        },
        {
          name: 'Biểu diễn hình học tập nghiệm',
          formula: 'y = -\\frac{a}{b}x + \\frac{c}{b} \\quad (b \\neq 0)',
          note: 'Tập nghiệm là đường thẳng $ax + by = c$ trên mặt phẳng tọa độ $Oxy$. Nếu $a = 0, b \\neq 0$: đường thẳng $y = \\frac{c}{b}$ song song hoặc trùng $Ox$. Nếu $a \\neq 0, b = 0$: đường thẳng $x = \\frac{c}{a}$ song song hoặc trùng $Oy$.',
        },
        {
          name: 'Hệ hai phương trình bậc nhất hai ẩn',
          formula: '\\begin{cases} ax + by = c \\\\ a\'x + b\'y = c\' \\end{cases}',
          note: 'Cặp số $(x_0; y_0)$ là nghiệm của hệ nếu nó đồng thời là nghiệm của cả hai phương trình. Về mặt hình học, nghiệm của hệ là tọa độ giao điểm hai đường thẳng.',
        },
      ],
      theorySections: [
        {
          title: '1. Phương trình bậc nhất hai ẩn',
          content:
            'Phương trình bậc nhất hai ẩn $x$ và $y$ là hệ thức dạng $ax + by = c$, trong đó $a, b$ và $c$ là các số đã biết ($a \\neq 0$ hoặc $b \\neq 0$). Nếu tại $x = x_0$ và $y = y_0$, ta có $ax_0 + by_0 = c$ là một khẳng định đúng thì cặp số $(x_0; y_0)$ được gọi là một nghiệm của phương trình.',
          bulletPoints: [
            'Mỗi phương trình bậc nhất hai ẩn đều có vô số nghiệm.',
            'Trên mặt phẳng tọa độ $Oxy$, tập hợp các điểm có tọa độ $(x; y)$ thỏa mãn $ax + by = c$ là một đường thẳng, gọi là đường thẳng $ax + by = c$.',
            'Phương trình $0x + y = m$ viết gọn là $y = m$ có nghiệm $(x; m)$ với $x \\in \\mathbb{R}$ tùy ý (đường thẳng song song hoặc trùng $Ox$).',
            'Phương trình $x + 0y = n$ viết gọn là $x = n$ có nghiệm $(n; y)$ với $y \\in \\mathbb{R}$ tùy ý (đường thẳng song song hoặc trùng $Oy$).',
          ],
          sampleExample: {
            problem: 'Viết nghiệm và biểu diễn hình học tất cả các nghiệm của phương trình $x + 2y = 3$.',
            solution:
              'Từ $x + 2y = 3$, suy ra $y = -0{,}5x + 1{,}5$. Vậy phương trình có nghiệm tổng quát là $(x; -0{,}5x + 1{,}5)$ với $x \\in \\mathbb{R}$ tùy ý.\nTrên mặt phẳng tọa độ $Oxy$, tập nghiệm là đường thẳng đi qua hai điểm $A(0; 1{,}5)$ và $B(3; 0)$.',
          },
        },
        {
          title: '2. Hệ hai phương trình bậc nhất hai ẩn',
          content:
            'Một cặp gồm hai phương trình bậc nhất hai ẩn $ax + by = c$ và $a\'x + b\'y = c\'$ được gọi là một hệ hai phương trình bậc nhất hai ẩn.',
          bulletPoints: [
            'Mỗi cặp số $(x_0; y_0)$ được gọi là một nghiệm của hệ nếu nó đồng thời là nghiệm của cả hai phương trình trong hệ.',
            'Mỗi nghiệm của hệ chính là tọa độ giao điểm (điểm chung) của hai đường thẳng $d_1: ax + by = c$ và $d_2: a\'x + b\'y = c\'$.',
          ],
          sampleExample: {
            problem: 'Giải thích vì sao cặp số $(1; 2)$ là một nghiệm của hệ $\\begin{cases} 2x - y = 0 \\\\ x + y = 3 \\end{cases}$.',
            solution:
              'Thay $x = 1, y = 2$ vào phương trình thứ nhất: $2 \\cdot 1 - 2 = 0$ (đúng).\nThay $x = 1, y = 2$ vào phương trình thứ hai: $1 + 2 = 3$ (đúng).\nVậy $(1; 2)$ là nghiệm chung của hai phương trình, tức là một nghiệm của hệ đã cho.',
          },
        },
      ],
      exerciseTypes: [
        {
          id: 't9-c1-b1-dang-1',
          title: 'Dạng 1. Nhận biết phương trình, hệ phương trình bậc nhất hai ẩn và kiểm tra nghiệm',
          method: [
            'Kiểm tra hệ số $a, b$ trong $ax + by = c$: phải có ít nhất một trong hai hệ số $a, b$ khác $0$.',
            'Để kiểm tra cặp số $(x_0; y_0)$ có phải nghiệm không, thay $x = x_0, y = y_0$ vào vế trái rồi so sánh với vế phải.',
          ],
          examples: [
            {
              title: 'Ví dụ minh họa',
              problem: 'Trong các cặp số $(2; -1)$ và $(1; 0)$, cặp số nào là nghiệm của phương trình $4x + 3y = 5$?',
              solution:
                '• Với $(2; -1)$: $4 \\cdot 2 + 3 \\cdot (-1) = 8 - 3 = 5$ (thỏa mãn) $\\Rightarrow (2; -1)$ là nghiệm.\n• Với $(1; 0)$: $4 \\cdot 1 + 3 \\cdot 0 = 4 \\neq 5$ $\\Rightarrow (1; 0)$ không phải nghiệm.',
            },
          ],
        },
        {
          id: 't9-c1-b1-dang-2',
          title: 'Dạng 2. Viết nghiệm tổng quát và biểu diễn hình học tập nghiệm',
          method: [
            'Nếu $b \\neq 0$: rút $y = -\\frac{a}{b}x + \\frac{c}{b}$, nghiệm tổng quát là $\\left(x; -\\frac{a}{b}x + \\frac{c}{b}\\right)$ với $x \\in \\mathbb{R}$.',
            'Nếu $b = 0, a \\neq 0$: rút $x = \\frac{c}{a}$, nghiệm tổng quát là $\\left(\\frac{c}{a}; y\\right)$ với $y \\in \\mathbb{R}$.',
            'Chọn hai điểm thuộc đường thẳng (ví dụ giao điểm với $Ox, Oy$) rồi vẽ đường thẳng đi qua hai điểm đó trên mặt phẳng $Oxy$.',
          ],
          examples: [
            {
              title: 'Ví dụ minh họa',
              problem: 'Viết nghiệm và biểu diễn hình học tập nghiệm của phương trình $0x + y = -2$.',
              solution:
                'Phương trình viết gọn thành $y = -2$, có nghiệm tổng quát $(x; -2)$ với $x \\in \\mathbb{R}$. Tập nghiệm được biểu diễn bởi đường thẳng song song với trục $Ox$ và cắt trục $Oy$ tại điểm $(0; -2)$.',
              diagramType: 'line_plane',
            },
          ],
        },
      ],
      sgkExercises: [
        {
          number: 'Bài 1.1 SGK',
          question:
            'Phương trình nào sau đây là phương trình bậc nhất hai ẩn? Vì sao?\na) $5x - 8y = 0$;\nb) $4x + 0y = -2$;\nc) $0x + 0y = 1$;\nd) $0x - 3y = 9$.',
          hint: 'Kiểm tra điều kiện $a \\neq 0$ hoặc $b \\neq 0$ trong dạng $ax + by = c$.',
          solution:
            '• Các phương trình a) $5x - 8y = 0$ ($a = 5, b = -8$), b) $4x + 0y = -2$ ($a = 4 \\neq 0, b = 0$), d) $0x - 3y = 9$ ($a = 0, b = -3 \\neq 0$) **là phương trình bậc nhất hai ẩn** vì thỏa mãn điều kiện $a \\neq 0$ hoặc $b \\neq 0$.\n• Phương trình c) $0x + 0y = 1$ **không phải** là phương trình bậc nhất hai ẩn vì $a = 0$ và $b = 0$.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.2 SGK',
          question:
            'a) Tìm giá trị thích hợp thay cho dấu "?" trong bảng sau rồi cho biết $6$ nghiệm của phương trình $2x - y = 1$:\n$x \\in \\{-1; -0{,}5; 0; 0{,}5; 1; 2\\}$, tính $y = 2x - 1$.\nb) Viết nghiệm tổng quát của phương trình đã cho.',
          hint: 'Thay từng giá trị $x$ vào công thức $y = 2x - 1$.',
          solution:
            'a) Thay từng giá trị của $x$ vào $y = 2x - 1$, ta được:\n• $x = -1 \\Rightarrow y = -3$\n• $x = -0{,}5 \\Rightarrow y = -2$\n• $x = 0 \\Rightarrow y = -1$\n• $x = 0{,}5 \\Rightarrow y = 0$\n• $x = 1 \\Rightarrow y = 1$\n• $x = 2 \\Rightarrow y = 3$\nVậy $6$ nghiệm của phương trình là: $(-1; -3)$, $(-0{,}5; -2)$, $(0; -1)$, $(0{,}5; 0)$, $(1; 1)$, $(2; 3)$.\nb) Nghiệm tổng quát của phương trình là $(x; 2x - 1)$ với $x \\in \\mathbb{R}$ tùy ý.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.3 SGK',
          question:
            'Viết nghiệm và biểu diễn hình học tất cả các nghiệm của mỗi phương trình bậc nhất hai ẩn sau:\na) $2x - y = 3$;\nb) $0x + 2y = -4$;\nc) $3x + 0y = 5$.',
          hint: 'Biểu diễn $y$ theo $x$ (hoặc rút gọn nếu có hệ số bằng $0$) rồi vẽ đường thẳng trên mặt phẳng tọa độ $Oxy$.',
          solution:
            'a) $2x - y = 3 \\Leftrightarrow y = 2x - 3$. Nghiệm tổng quát: $(x; 2x - 3)$ với $x \\in \\mathbb{R}$. Tập nghiệm là đường thẳng đi qua $A(0; -3)$ và $B(1{,}5; 0)$.\nb) $0x + 2y = -4 \\Leftrightarrow y = -2$. Nghiệm tổng quát: $(x; -2)$ với $x \\in \\mathbb{R}$. Tập nghiệm là đường thẳng song song với trục $Ox$, cắt trục $Oy$ tại $(0; -2)$.\nc) $3x + 0y = 5 \\Leftrightarrow x = \\frac{5}{3}$. Nghiệm tổng quát: $\\left(\\frac{5}{3}; y\\right)$ với $y \\in \\mathbb{R}$. Tập nghiệm là đường thẳng song song với trục $Oy$, cắt trục $Ox$ tại $\\left(\\frac{5}{3}; 0\\right)$.',
          difficulty: 'TH',
          diagramType: 'line_plane',
        },
        {
          number: 'Bài 1.4 SGK',
          question:
            'Cho hệ phương trình $\\begin{cases} 2x = -6 \\\\ 5x + 4y = 1. \\end{cases}$\na) Hệ phương trình trên có là một hệ hai phương trình bậc nhất hai ẩn không? Vì sao?\nb) Cặp số $(-3; 4)$ có là một nghiệm của hệ phương trình đã cho hay không? Vì sao?',
          hint: 'Viết $2x = -6$ thành $2x + 0y = -6$, rồi thay $x = -3, y = 4$ vào cả hai phương trình.',
          solution:
            'a) **Có**, vì phương trình thứ nhất là $2x + 0y = -6$ ($a = 2 \\neq 0, b = 0$) và phương trình thứ hai là $5x + 4y = 1$ ($a\' = 5, b\' = 4$) đều là phương trình bậc nhất hai ẩn.\nb) Thay $x = -3, y = 4$ vào hệ:\n• Phương trình (1): $2 \\cdot (-3) = -6$ (đúng).\n• Phương trình (2): $5 \\cdot (-3) + 4 \\cdot 4 = -15 + 16 = 1$ (đúng).\nVậy $(-3; 4)$ **là một nghiệm** của hệ phương trình đã cho.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.5 SGK',
          question:
            'Cho các cặp số $(-2; 1)$, $(0; 2)$, $(1; 0)$, $(1{,}5; 3)$, $(4; -3)$ và hai phương trình:\n$5x + 4y = 8 \\quad (1)$\n$3x + 5y = -3 \\quad (2)$\nTrong các cặp số đã cho:\na) Những cặp số nào là nghiệm của phương trình (1)?\nb) Cặp số nào là nghiệm của hệ hai phương trình gồm (1) và (2)?\nc) Vẽ hai đường thẳng $5x + 4y = 8$ và $3x + 5y = -3$ trên cùng một mặt phẳng tọa độ để minh họa kết luận ở câu b.',
          hint: 'Thử từng cặp số vào phương trình (1) trước, sau đó kiểm tra tiếp với phương trình (2).',
          solution:
            'a) Thử vào (1) $5x + 4y = 8$:\n• $(-2; 1)$: $5(-2) + 4(1) = -6 \\neq 8$ (loại)\n• $(0; 2)$: $5(0) + 4(2) = 8$ (thỏa mãn)\n• $(1; 0)$: $5(1) + 4(0) = 5 \\neq 8$ (loại)\n• $(1{,}5; 3)$: $5(1{,}5) + 4(3) = 19{,}5 \\neq 8$ (loại)\n• $(4; -3)$: $5(4) + 4(-3) = 20 - 12 = 8$ (thỏa mãn)\nVậy nghiệm của (1) trong các cặp đã cho là $(0; 2)$ và $(4; -3)$.\nb) Kiểm tra thêm với (2) $3x + 5y = -3$:\n• $(0; 2)$: $3(0) + 5(2) = 10 \\neq -3$ (loại)\n• $(4; -3)$: $3(4) + 5(-3) = 12 - 15 = -3$ (thỏa mãn)\nVậy cặp số $(4; -3)$ là nghiệm của hệ phương trình gồm (1) và (2).\nc) Trên mặt phẳng tọa độ $Oxy$, đường thẳng $d_1: 5x + 4y = 8$ (qua $(0; 2)$ và $(1{,}6; 0)$) và đường thẳng $d_2: 3x + 5y = -3$ (qua $(-1; 0)$ và $(4; -3)$) cắt nhau tại đúng điểm $M(4; -3)$.',
          difficulty: 'TH',
          diagramType: 'line_plane',
        },
      ],
    },

    // =========================================================================
    // BÀI 2: GIẢI HỆ HAI PHƯƠNG TRÌNH BẬC NHẤT HAI ẨN
    // =========================================================================
    {
      id: 'bai-2',
      number: 2,
      title: 'Giải hệ hai phương trình bậc nhất hai ẩn',
      summary:
        'Thành thạo phương pháp thế, phương pháp cộng đại số, sử dụng máy tính cầm tay (MTCT) để tìm nghiệm của hệ phương trình bậc nhất hai ẩn; nhận biết hệ có nghiệm duy nhất, vô nghiệm, vô số nghiệm.',
      diagramType: 'line_plane',
      proTips: [
        'Chọn phương pháp thế khi có một ẩn có hệ số bằng $1$ hoặc $-1$ (ví dụ $x - y = 3 \\Rightarrow x = y + 3$).',
        'Chọn phương pháp cộng đại số khi hệ số của cùng một ẩn bằng nhau hoặc đối nhau; nếu chưa bằng nhau thì nhân hai phương trình với các số thích hợp để tạo hệ số đối/bằng nhau.',
        'Nếu quá trình giải dẫn đến $0x + 0y = c$ với $c \\neq 0$ thì hệ VÔ NGHIỆM; nếu dẫn đến $0x + 0y = 0$ thì hệ có VÔ SỐ NGHIỆM (biểu diễn nghiệm tổng quát theo một ẩn).',
      ],
      commonMistakes: [
        'Nhân hệ số vào một phương trình nhưng quên nhân cả vế phải.',
        'Khi trừ từng vế hai phương trình, sai dấu ở các hạng tử mang dấu âm.',
        'Gặp hệ số $0 = 0$ nhưng kết luận nhầm là hệ vô nghiệm hoặc chỉ tìm ra một nghiệm cụ thể thay vì viết nghiệm tổng quát.',
      ],
      keyFormulas: [
        {
          name: 'Phương pháp thế',
          formula: '\\text{Bước 1: Biểu diễn } x \\text{ theo } y \\text{ (hoặc } y \\text{ theo } x\\text{)} \\rightarrow \\text{Bước 2: Thế vào PT còn lại}',
          note: 'Đưa hệ về phương trình bậc nhất một ẩn để giải, rồi suy ra ẩn còn lại.',
        },
        {
          name: 'Phương pháp cộng đại số',
          formula: '\\text{Nhân hai vế (nếu cần)} \\rightarrow \\text{Cộng hoặc trừ từng vế để khử một ẩn}',
          note: 'Nếu hai hệ số của cùng một ẩn đối nhau thì cộng; nếu bằng nhau thì trừ từng vế.',
        },
        {
          name: 'Nhận biết số nghiệm theo vị trí hai đường thẳng',
          formula: '\\frac{a}{a\'} \\neq \\frac{b}{b\'} \\text{ (1 nghiệm)};\\quad \\frac{a}{a\'} = \\frac{b}{b\'} \\neq \\frac{c}{c\'} \\text{ (vô nghiệm)};\\quad \\frac{a}{a\'} = \\frac{b}{b\'} = \\frac{c}{c\'} \\text{ (vô số nghiệm)}',
          note: 'Áp dụng khi $a\', b\', c\' \\neq 0$; tương ứng với hai đường thẳng cắt nhau, song song, trùng nhau.',
        },
      ],
      theorySections: [
        {
          title: '1. Giải hệ phương trình bằng phương pháp thế',
          content:
            'Bước 1: Từ một phương trình của hệ, biểu diễn một ẩn theo ẩn kia rồi thế vào phương trình còn lại để được phương trình mới chỉ còn một ẩn.\nBước 2: Giải phương trình một ẩn vừa nhận được, từ đó suy ra nghiệm của hệ đã cho.',
          bulletPoints: [
            'Ưu tiên rút ẩn có hệ số $\\pm 1$ để tránh phân số.',
            'Khi gặp phương trình bậc nhất một ẩn dạng $0x = m$ ($m \\neq 0$), kết luận hệ vô nghiệm.',
            'Khi gặp dạng $0x = 0$, kết luận hệ có vô số nghiệm và viết nghiệm tổng quát từ phương trình biểu diễn ẩn.',
          ],
          sampleExample: {
            problem: 'Giải hệ $\\begin{cases} 2x - y = 3 \\\\ x + 2y = 4 \\end{cases}$ bằng phương pháp thế.',
            solution:
              'Từ phương trình thứ nhất ta có $y = 2x - 3$. Thế vào phương trình thứ hai:\n$x + 2(2x - 3) = 4 \\Leftrightarrow 5x - 6 = 4 \\Leftrightarrow x = 2$.\nSuy ra $y = 2 \\cdot 2 - 3 = 1$. Vậy hệ có nghiệm duy nhất $(2; 1)$.',
          },
        },
        {
          title: '2. Giải hệ phương trình bằng phương pháp cộng đại số',
          content:
            'Bước 1: Nhân hai vế của mỗi phương trình với một số thích hợp (nếu cần) sao cho các hệ số của cùng một ẩn nào đó trong hai phương trình bằng nhau hoặc đối nhau.\nBước 2: Cộng hoặc trừ từng vế hai phương trình để được phương trình chỉ chứa một ẩn.\nBước 3: Giải phương trình một ẩn vừa thu được, từ đó suy ra nghiệm của hệ.',
          bulletPoints: [
            'Hệ số cùng ẩn đối nhau $\\Rightarrow$ cộng từng vế.',
            'Hệ số cùng ẩn bằng nhau $\\Rightarrow$ trừ từng vế.',
          ],
          sampleExample: {
            problem: 'Giải hệ $\\begin{cases} 3x + 2y = 7 \\\\ 2x - 3y = -4 \\end{cases}$ bằng phương pháp cộng đại số.',
            solution:
              'Nhân hai vế phương trình (1) với $3$ và phương trình (2) với $2$:\n$\\begin{cases} 9x + 6y = 21 \\\\ 4x - 6y = -8 \\end{cases}$\nCộng từng vế: $13x = 13 \\Rightarrow x = 1$. Thế vào (1): $3(1) + 2y = 7 \\Rightarrow y = 2$.\nVậy hệ có nghiệm $(1; 2)$.',
          },
        },
        {
          title: '3. Tìm nghiệm bằng máy tính cầm tay (MTCT) & Phương pháp hình học',
          content:
            'Đưa hệ về dạng chuẩn $\\begin{cases} a_1x + b_1y = c_1 \\\\ a_2x + b_2y = c_2 \\end{cases}$, dùng chức năng giải hệ phương trình 2 ẩn trên MTCT (MODE 5 1 hoặc MENU 9 1 2) để nhập các hệ số và đọc kết quả. Nếu máy báo "Infinite Sol" thì hệ có vô số nghiệm; nếu báo "No-Solution" thì hệ vô nghiệm.',
          bulletPoints: [
            'Về mặt hình học, nghiệm của hệ là tọa độ điểm chung của hai đường thẳng $\\Delta: ax + by = c$ và $\\Delta\': a\'x + b\'y = c\'$.',
            '$\\Delta$ và $\\Delta\'$ cắt nhau $\\Leftrightarrow$ Hệ có nghiệm duy nhất.',
            '$\\Delta$ và $\\Delta\'$ song song $\\Leftrightarrow$ Hệ vô nghiệm.',
            '$\\Delta$ và $\\Delta\'$ trùng nhau $\\Leftrightarrow$ Hệ có vô số nghiệm.',
          ],
        },
      ],
      exerciseTypes: [
        {
          id: 't9-c1-b2-dang-1',
          title: 'Dạng 1. Giải hệ phương trình bằng phương pháp thế và cộng đại số',
          method: [
            'Quan sát hệ số để chọn thế hoặc cộng đại số cho gọn nhất.',
            'Với hệ có hệ số thập phân hoặc phân số, có thể nhân hai vế với $10$ hoặc mẫu số chung để quy về hệ số nguyên trước khi giải.',
          ],
          examples: [
            {
              title: 'Ví dụ (Đưa về hệ số nguyên)',
              problem: 'Giải hệ $\\begin{cases} 0{,}5x + 0{,}6y = 0{,}4 \\\\ 0{,}4x - 0{,}9y = 1{,}7 \\end{cases}$.',
              solution:
                'Nhân hai vế của cả hai phương trình với $10$, ta được $\\begin{cases} 5x + 6y = 4 \\\\ 4x - 9y = 17 \\end{cases}$.\nNhân PT(1) với $3$ và PT(2) với $2$: $\\begin{cases} 15x + 18y = 12 \\\\ 8x - 18y = 34 \\end{cases}$.\nCộng từng vế: $23x = 46 \\Rightarrow x = 2$. Thay vào PT(1): $10 + 6y = 4 \\Rightarrow y = -1$.\nVậy hệ có nghiệm $(2; -1)$.',
            },
          ],
        },
        {
          id: 't9-c1-b2-dang-2',
          title: 'Dạng 2. Giải hệ phương trình chứa tham số $m$ hoặc tìm điều kiện tham số',
          method: [
            'Nếu đề cho giá trị cụ thể của $m$, thay trực tiếp $m$ vào hệ rồi giải bình thường.',
            'Nếu đề cho trước nghiệm $(x_0; y_0)$ và yêu cầu tìm tham số $a, b$, thay $x = x_0, y = y_0$ vào cả hai phương trình để lập hệ mới theo $a, b$.',
          ],
          examples: [
            {
              title: 'Ví dụ minh họa',
              problem: 'Tìm $a, b$ để hệ $\\begin{cases} ax + by = 1 \\\\ ax + (2 - b)y = 3 \\end{cases}$ có nghiệm $(1; -2)$.',
              solution:
                'Thay $x = 1, y = -2$ vào hệ: $\\begin{cases} a - 2b = 1 \\\\ a - 2(2 - b) = 3 \\end{cases} \\Leftrightarrow \\begin{cases} a - 2b = 1 \\\\ a + 2b = 7 \\end{cases}$.\nCộng hai phương trình: $2a = 8 \\Rightarrow a = 4$, suy ra $b = \\frac{3}{2}$.',
            },
          ],
        },
      ],
      sgkExercises: [
        {
          number: 'Bài 1.6 SGK',
          question:
            'Giải các hệ phương trình sau bằng phương pháp thế:\na) $\\begin{cases} x - y = 3 \\\\ 3x - 4y = 2; \\end{cases}$\nb) $\\begin{cases} 7x - 3y = 13 \\\\ 4x + y = 2; \\end{cases}$\nc) $\\begin{cases} 0{,}5x - 1{,}5y = 1 \\\\ -x + 3y = 2. \\end{cases}$',
          hint: 'Câu a rút $x = y + 3$; câu b rút $y = 2 - 4x$; câu c rút $x = 3y - 2$.',
          solution:
            'a) Từ PT(1) có $x = y + 3$. Thế vào PT(2): $3(y + 3) - 4y = 2 \\Leftrightarrow -y + 9 = 2 \\Leftrightarrow y = 7 \\Rightarrow x = 10$. Vậy hệ có nghiệm $(10; 7)$.\nb) Từ PT(2) có $y = 2 - 4x$. Thế vào PT(1): $7x - 3(2 - 4x) = 13 \\Leftrightarrow 19x - 6 = 13 \\Leftrightarrow x = 1 \\Rightarrow y = -2$. Vậy hệ có nghiệm $(1; -2)$.\nc) Từ PT(2) có $x = 3y - 2$. Thế vào PT(1): $0{,}5(3y - 2) - 1{,}5y = 1 \\Leftrightarrow 1{,}5y - 1 - 1{,}5y = 1 \\Leftrightarrow 0y = 2$ (vô lí). Vậy hệ phương trình **vô nghiệm**.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.7 SGK',
          question:
            'Giải các hệ phương trình sau bằng phương pháp cộng đại số:\na) $\\begin{cases} 3x + 2y = 6 \\\\ 2x - 2y = 14; \\end{cases}$\nb) $\\begin{cases} 0{,}3x + 0{,}5y = 3 \\\\ 1{,}5x - 2y = 1{,}5; \\end{cases}$\nc) $\\begin{cases} -2x + 6y = 8 \\\\ 3x - 9y = -12. \\end{cases}$',
          hint: 'Câu a cộng trực tiếp hai phương trình; câu b nhân PT(1) với $4$; câu c chia PT(1) cho $2$ và PT(2) cho $3$.',
          solution:
            'a) Cộng từng vế hai PT: $5x = 20 \\Leftrightarrow x = 4$. Thế vào PT(1): $3(4) + 2y = 6 \\Leftrightarrow y = -3$. Nghiệm: $(4; -3)$.\nb) Nhân PT(1) với $4$: $\\begin{cases} 1{,}2x + 2y = 12 \\\\ 1{,}5x - 2y = 1{,}5 \\end{cases}$. Cộng từng vế: $2{,}7x = 13{,}5 \\Leftrightarrow x = 5$. Thế vào PT(1): $0{,}3(5) + 0{,}5y = 3 \\Leftrightarrow 0{,}5y = 1{,}5 \\Leftrightarrow y = 3$. Nghiệm: $(5; 3)$.\nc) Chia hai vế PT(1) cho $-2$ và PT(2) cho $3$: $\\begin{cases} x - 3y = -4 \\\\ x - 3y = -4 \\end{cases}$. Hai phương trình giống nhau nên hệ có **vô số nghiệm** dạng $(3y - 4; y)$ với $y \\in \\mathbb{R}$ (hoặc $\\left(x; \\frac{x + 4}{3}\\right)$ với $x \\in \\mathbb{R}$).',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.8 SGK',
          question:
            'Cho hệ phương trình $\\begin{cases} 2x - y = -3 \\\\ -2m^2x + 9y = 3(m + 3), \\end{cases}$ trong đó $m$ là số đã cho. Giải hệ phương trình trong mỗi trường hợp sau:\na) $m = -2$;\nb) $m = -3$;\nc) $m = 3$.',
          hint: 'Thay từng giá trị của $m$ vào hệ phương trình rồi giải.',
          solution:
            'a) Với $m = -2$, hệ trở thành $\\begin{cases} 2x - y = -3 \\\\ -8x + 9y = 3 \\end{cases}$. Nhân PT(1) với $4$: $\\begin{cases} 8x - 4y = -12 \\\\ -8x + 9y = 3 \\end{cases}$. Cộng từng vế: $5y = -9 \\Rightarrow y = -\\frac{9}{5}$, suy ra $x = \\frac{y - 3}{2} = -\\frac{12}{5}$. Nghiệm: $\\left(-\\frac{12}{5}; -\\frac{9}{5}\\right)$.\nb) Với $m = -3$, hệ trở thành $\\begin{cases} 2x - y = -3 \\\\ -18x + 9y = 0 \\end{cases} \\Leftrightarrow \\begin{cases} 2x - y = -3 \\\\ 2x - y = 0 \\end{cases}$. Trừ từng vế được $0 = -3$ (vô lí) $\\Rightarrow$ Hệ **vô nghiệm**.\nc) Với $m = 3$, hệ trở thành $\\begin{cases} 2x - y = -3 \\\\ -18x + 9y = 18 \\end{cases} \\Leftrightarrow \\begin{cases} 2x - y = -3 \\\\ -2x + y = 2 \\end{cases}$. Cộng từng vế được $0 = -1$ (vô lí) $\\Rightarrow$ Hệ **vô nghiệm**.',
          difficulty: 'VD',
        },
        {
          number: 'Bài 1.9 SGK',
          question:
            'Dùng MTCT thích hợp để tìm nghiệm của các hệ phương trình sau:\na) $\\begin{cases} 12x - 5y + 24 = 0 \\\\ -5x - 3y - 10 = 0; \\end{cases}$\nb) $\\begin{cases} \\frac{1}{3}x - y = \\frac{2}{3} \\\\ x - 3y = 2; \\end{cases}$\nc) $\\begin{cases} 3x - 2y = 1 \\\\ -x + \\frac{2}{3}y = 0; \\end{cases}$\nd) $\\begin{cases} \\frac{4}{9}x - \\frac{3}{5}y = 11 \\\\ \\frac{2}{9}x + \\frac{1}{5}y = -2. \\end{cases}$',
          hint: 'Chuyển hệ về dạng chuẩn $a_1x + b_1y = c_1, a_2x + b_2y = c_2$ trước khi nhập vào máy tính.',
          solution:
            'a) Đưa về dạng $\\begin{cases} 12x - 5y = -24 \\\\ -5x - 3y = 10 \\end{cases}$. Bấm MTCT được nghiệm $\\left(-2; 0\\right)$.\nb) Bấm MTCT báo "Infinite Sol": hệ có **vô số nghiệm** dạng $(3y + 2; y)$ với $y \\in \\mathbb{R}$.\nc) Bấm MTCT báo "No-Solution": hệ **vô nghiệm**.\nd) Bấm MTCT được nghiệm $\\left(\\frac{9}{4}; -\\frac{50}{3}\\right)$ (hay $(2{,}25; -16{,}666\\ldots)$).',
          difficulty: 'NB',
        },
        // Luyện tập chung trang 20
        {
          number: 'Bài 1.10 SGK (Luyện tập chung)',
          question:
            'Cho hai phương trình: $-2x + 5y = 7 \\ (1)$ và $4x - 3y = 7 \\ (2)$.\nTrong các cặp số $(2; 0)$, $(1; -1)$, $(-1; 1)$, $(-1; 6)$, $(4; 3)$ và $(-2; -5)$, cặp số nào là:\na) Nghiệm của phương trình (1)?\nb) Nghiệm của phương trình (2)?\nc) Nghiệm của hệ gồm phương trình (1) và phương trình (2)?',
          hint: 'Thay từng cặp số vào (1) và (2) để lập bảng kiểm tra.',
          solution:
            'a) Thay vào (1) $-2x + 5y = 7$: các cặp thỏa mãn là $(-1; 1)$ ($2 + 5 = 7$) và $(4; 3)$ ($-8 + 15 = 7$).\nb) Thay vào (2) $4x - 3y = 7$: các cặp thỏa mãn là $(1; -1)$ ($4 + 3 = 7$), $(4; 3)$ ($16 - 9 = 7$) và $(-2; -5)$ ($-8 + 15 = 7$).\nc) Cặp số thỏa mãn cả (1) và (2) là $(4; 3)$. Vậy $(4; 3)$ là nghiệm của hệ phương trình.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.11 SGK (Luyện tập chung)',
          question:
            'Giải các hệ phương trình sau bằng phương pháp thế:\na) $\\begin{cases} 2x - y = 1 \\\\ x - 2y = -1; \\end{cases}$\nb) $\\begin{cases} 0{,}5x - 0{,}5y = 0{,}5 \\\\ 1{,}2x - 1{,}2y = 1{,}2; \\end{cases}$\nc) $\\begin{cases} x + 3y = -2 \\\\ 5x - 4y = 28. \\end{cases}$',
          hint: 'Câu a rút $y = 2x - 1$; câu b rút $x = y + 1$; câu c rút $x = -3y - 2$.',
          solution:
            'a) Thế $y = 2x - 1$ vào PT(2): $x - 2(2x - 1) = -1 \\Leftrightarrow -3x + 2 = -1 \\Leftrightarrow x = 1 \\Rightarrow y = 1$. Nghiệm: $(1; 1)$.\nb) Từ PT(1) chia cho $0{,}5$ được $x - y = 1 \\Rightarrow x = y + 1$. Thế vào PT(2): $1{,}2(y + 1) - 1{,}2y = 1{,}2 \\Leftrightarrow 0y = 0$. Hệ có **vô số nghiệm** dạng $(y + 1; y)$ với $y \\in \\mathbb{R}$.\nc) Thế $x = -3y - 2$ vào PT(2): $5(-3y - 2) - 4y = 28 \\Leftrightarrow -19y - 10 = 28 \\Leftrightarrow y = -2 \\Rightarrow x = 4$. Nghiệm: $(4; -2)$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.12 SGK (Luyện tập chung)',
          question:
            'Giải các hệ phương trình sau bằng phương pháp cộng đại số:\na) $\\begin{cases} 5x + 7y = -1 \\\\ 3x + 2y = -5; \\end{cases}$\nb) $\\begin{cases} 2x - 3y = 11 \\\\ -0{,}8x + 1{,}2y = 1; \\end{cases}$\nc) $\\begin{cases} 4x - 3y = 6 \\\\ 0{,}4x + 0{,}2y = 0{,}8. \\end{cases}$',
          hint: 'Câu b nhân PT(2) với $2{,}5$; câu c nhân PT(2) với $15$.',
          solution:
            'a) Nhân PT(1) với $3$, PT(2) với $5$: $\\begin{cases} 15x + 21y = -3 \\\\ 15x + 10y = -25 \\end{cases}$. Trừ từng vế: $11y = 22 \\Leftrightarrow y = 2 \\Rightarrow x = -3$. Nghiệm: $(-3; 2)$.\nb) Nhân PT(2) với $2{,}5$: $\\begin{cases} 2x - 3y = 11 \\\\ -2x + 3y = 2{,}5 \\end{cases}$. Cộng từng vế được $0 = 13{,}5$ (vô lí). Hệ **vô nghiệm**.\nc) Nhân PT(2) với $10$ được $4x + 2y = 8$. Trừ PT(1) cho PT mới: $-5y = -2 \\Leftrightarrow y = 0{,}4$ (tức $\\frac{2}{5}$). Suy ra $4x = 6 + 1{,}2 = 7{,}2 \\Leftrightarrow x = 1{,}8$ (tức $\\frac{9}{5}$). Nghiệm: $(1{,}8; 0{,}4)$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.13 SGK (Luyện tập chung)',
          question:
            'Tìm các hệ số $x, y$ trong phản ứng hóa học đã được cân bằng sau:\n$4\\text{Al} + x\\text{O}_2 \\to y\\text{Al}_2\\text{O}_3$.',
          hint: 'Cân bằng số nguyên tử Al và số nguyên tử O ở hai vế của phương trình hóa học.',
          solution:
            'Cân bằng số nguyên tử Al và O ở hai vế, ta có hệ phương trình:\n$\\begin{cases} 4 = 2y \\\\ 2x = 3y \\end{cases} \\Leftrightarrow \\begin{cases} y = 2 \\\\ x = 3. \\end{cases}$\nVậy $x = 3, y = 2$ (phương trình: $4\\text{Al} + 3\\text{O}_2 \\to 2\\text{Al}_2\\text{O}_3$).',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.14 SGK (Luyện tập chung)',
          question:
            'Tìm $a$ và $b$ sao cho hệ phương trình $\\begin{cases} ax + by = 1 \\\\ ax + (2 - b)y = 3 \\end{cases}$ có nghiệm là $(1; -2)$.',
          hint: 'Thay $x = 1, y = -2$ vào cả hai phương trình để thu được hệ phương trình theo $a$ và $b$.',
          solution:
            'Vì $(1; -2)$ là nghiệm của hệ nên thay $x = 1, y = -2$ vào hệ ta được:\n$\\begin{cases} a - 2b = 1 \\\\ a - 2(2 - b) = 3 \\end{cases} \\Leftrightarrow \\begin{cases} a - 2b = 1 \\\\ a + 2b = 7. \\end{cases}$\nCộng từng vế hai phương trình: $2a = 8 \\Leftrightarrow a = 4$.\nThay $a = 4$ vào $a - 2b = 1$: $4 - 2b = 1 \\Leftrightarrow b = \\frac{3}{2}$.\nVậy $a = 4$ và $b = \\frac{3}{2}$.',
          difficulty: 'VD',
        },
      ],
    },

    // =========================================================================
    // BÀI 3: GIẢI BÀI TOÁN BẰNG CÁCH LẬP HỆ PHƯƠNG TRÌNH
    // =========================================================================
    {
      id: 'bai-3',
      number: 3,
      title: 'Giải bài toán bằng cách lập hệ phương trình',
      summary:
        'Quy trình 3 bước giải bài toán bằng cách lập hệ phương trình bậc nhất hai ẩn: lập hệ (chọn ẩn, đặt điều kiện, biểu diễn đại lượng), giải hệ và kiểm tra điều kiện kết luận.',
      proTips: [
        'Luôn đặt điều kiện chặt chẽ cho ẩn ngay ở bước 1: số lượng người/vật/chữ số là số tự nhiên ($x, y \\in \\mathbb{N}^*$ hoặc $0 \\le x \\le 9$); vận tốc, thời gian, năng suất là số dương ($x, y > 0$).',
        'Trong bài toán làm chung công việc: nếu làm một mình xong trong $x$ giờ thì mỗi giờ làm được $\\frac{1}{x}$ công việc. Có thể đặt ẩn phụ $u = \\frac{1}{x}, v = \\frac{1}{y}$ để đưa về hệ bậc nhất.',
        'Trong bài toán tăng/giảm phần trăm (vượt mức $15\\%$): giá trị mới bằng $(1 + 0{,}15)x = 1{,}15x$.',
      ],
      commonMistakes: [
        'Quên đổi đơn vị thời gian về cùng một đơn vị (ví dụ $1$ giờ $20$ phút $= \\frac{4}{3}$ giờ hoặc $80$ phút; $40$ phút $= \\frac{2}{3}$ giờ).',
        'Quên điều kiện của chữ số hàng chục ($a \\in \\mathbb{N}^*, 1 \\le a \\le 9$) và hàng đơn vị ($b \\in \\mathbb{N}, 0 \\le b \\le 9$).',
        'Trong bài toán chuyển động ngược chiều, lấy hiệu quãng đường thay vì tổng quãng đường bằng khoảng cách ban đầu.',
      ],
      keyFormulas: [
        {
          name: 'Cấu tạo số có hai chữ số',
          formula: '\\overline{ab} = 10a + b \\quad (a \\in \\{1; \\ldots; 9\\},\\ b \\in \\{0; \\ldots; 9\\})',
          note: 'Viết theo thứ tự ngược lại được $\\overline{ba} = 10b + a$.',
        },
        {
          name: 'Bài toán chuyển động',
          formula: 'S = v \\cdot t',
          note: 'Hai xe đi ngược chiều gặp nhau: $S_1 + S_2 = S_{\\text{ban đầu}}$. Hai xe đi cùng chiều đuổi kịp nhau: $S_1 - S_2 = S_{\\text{ban đầu}}$.',
        },
        {
          name: 'Bài toán làm chung công việc',
          formula: '\\frac{1}{x} + \\frac{1}{y} = \\frac{1}{T_{\\text{chung}}}',
          note: 'Với $x, y$ là thời gian mỗi người làm một mình xong toàn bộ công việc.',
        },
      ],
      theorySections: [
        {
          title: 'Các bước giải bài toán bằng cách lập hệ phương trình',
          content:
            'Để giải một bài toán thực tế bằng cách lập hệ phương trình bậc nhất hai ẩn, ta thực hiện theo 3 bước chuẩn mực sau:',
          bulletPoints: [
            '**Bước 1. Lập hệ phương trình**: Chọn hai ẩn và đặt điều kiện thích hợp (kèm đơn vị); biểu diễn các đại lượng chưa biết theo ẩn và dữ kiện đã biết; lập hai phương trình biểu thị mối quan hệ giữa các đại lượng.',
            '**Bước 2. Giải hệ phương trình**: Dùng phương pháp thế, cộng đại số hoặc đặt ẩn phụ để tìm nghiệm.',
            '**Bước 3. Trả lời**: Kiểm tra nghiệm tìm được có thỏa mãn điều kiện ban đầu của ẩn hay không, rồi kết luận đúng yêu cầu của đề bài.',
          ],
          sampleExample: {
            problem:
              'Tìm hai số tự nhiên có tổng bằng $1\\,006$, biết rằng nếu lấy số lớn chia cho số nhỏ thì được thương là $2$ và số dư là $124$.',
            solution:
              'Gọi số nhỏ là $x$ và số lớn là $y$ ($x, y \\in \\mathbb{N},\\ 124 < x < y$).\nTa có hệ $\\begin{cases} x + y = 1006 \\\\ y = 2x + 124 \\end{cases}$.\nThế $y = 2x + 124$ vào PT(1): $3x + 124 = 1006 \\Rightarrow 3x = 882 \\Rightarrow x = 294$ (thỏa mãn). Suy ra $y = 712$.\nVậy hai số cần tìm là $294$ và $712$.',
          },
        },
      ],
      exerciseTypes: [
        {
          id: 't9-c1-b3-dang-1',
          title: 'Dạng 1. Toán cấu tạo số và thống kê',
          method: [
            'Gọi chữ số hàng chục là $a$, hàng đơn vị là $b$ ($1 \\le a \\le 9,\\ 0 \\le b \\le 9$, $a, b \\in \\mathbb{N}$).',
            'Biểu diễn số ban đầu $10a + b$ và số đảo $10b + a$ (hoặc số xen chữ số $100a + 30 + b$).',
          ],
          examples: [
            {
              title: 'Ví dụ minh họa',
              problem: 'Tổng hai chữ số của một số có hai chữ số là $12$. Nếu đổi chỗ hai chữ số cho nhau thì được số mới lớn hơn số cũ $36$ đơn vị. Tìm số đó.',
              solution:
                'Gọi số đó là $\\overline{ab}$. Ta có $\\begin{cases} a + b = 12 \\\\ (10b + a) - (10a + b) = 36 \\end{cases} \\Leftrightarrow \\begin{cases} a + b = 12 \\\\ -a + b = 4 \\end{cases} \\Rightarrow a = 4, b = 8$. Số cần tìm là $48$.',
            },
          ],
        },
        {
          id: 't9-c1-b3-dang-2',
          title: 'Dạng 2. Toán năng suất, phần trăm và làm chung công việc',
          method: [
            'Với bài toán làm chung: gọi $x, y > 0$ là thời gian làm một mình xong việc, đặt $u = \\frac{1}{x}, v = \\frac{1}{y}$.',
            'Với bài toán phần trăm (thuế VAT, vượt mức sản lượng): biểu diễn trực tiếp lượng tăng/giảm theo tỉ lệ phần trăm.',
          ],
          examples: [
            {
              title: 'Ví dụ minh họa',
              problem: 'Hai đội công nhân cùng làm một đoạn đường trong $24$ ngày thì xong. Mỗi ngày đội I làm gấp rưỡi đội II. Hỏi mỗi đội làm riêng mất bao lâu?',
              solution:
                'Gọi $x, y > 0$ là số ngày đội I, II làm riêng xong việc. Ta có $\\begin{cases} \\frac{1}{x} = 1{,}5 \\cdot \\frac{1}{y} \\\\ \\frac{1}{x} + \\frac{1}{y} = \\frac{1}{24} \\end{cases}$. Đặt $u = \\frac{1}{x}, v = \\frac{1}{y}$ tìm được $v = \\frac{1}{60}, u = \\frac{1}{40}$, suy ra $x = 40$ ngày, $y = 60$ ngày.',
            },
          ],
        },
      ],
      sgkExercises: [
        {
          number: 'Bài 1.15 SGK',
          question:
            'Tìm số tự nhiên $n$ có hai chữ số, biết rằng tổng của hai chữ số đó bằng $12$, và nếu viết hai chữ số đó theo thứ tự ngược lại thì được một số lớn hơn $n$ là $36$ đơn vị.',
          hint: 'Đặt $n = \\overline{ab} = 10a + b$ với $1 \\le a \\le 9, 0 \\le b \\le 9$.',
          solution:
            'Gọi chữ số hàng chục là $a$ và chữ số hàng đơn vị là $b$ ($a, b \\in \\mathbb{N},\\ 1 \\le a \\le 9,\\ 0 \\le b \\le 9$).\nTheo đề bài ta có hệ:\n$\\begin{cases} a + b = 12 \\\\ (10b + a) - (10a + b) = 36 \\end{cases} \\Leftrightarrow \\begin{cases} a + b = 12 \\\\ -9a + 9b = 36 \\end{cases} \\Leftrightarrow \\begin{cases} a + b = 12 \\\\ -a + b = 4. \\end{cases}$\nCộng từng vế: $2b = 16 \\Rightarrow b = 8$, suy ra $a = 4$ (thỏa mãn điều kiện).\nVậy số tự nhiên cần tìm là $n = 48$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.16 SGK',
          question:
            'Điểm số trung bình của một vận động viên bắn súng sau $100$ lần bắn là $8{,}69$ điểm. Kết quả cụ thể ghi trong bảng sau (có hai ô bị mờ):\n• Điểm $10$: $25$ lần; Điểm $9$: $42$ lần; Điểm $8$: ? lần; Điểm $7$: $15$ lần; Điểm $6$: ? lần.\nEm hãy tìm lại các số bị mờ trong hai ô đó.',
          hint: 'Gọi $x, y$ lần lượt là số lần bắn được $8$ điểm và $6$ điểm ($x, y \\in \\mathbb{N}$). Tổng số lần bắn là $100$ và tổng điểm là $869$.',
          solution:
            'Gọi số lần bắn được $8$ điểm là $x$ và số lần bắn được $6$ điểm là $y$ ($x, y \\in \\mathbb{N}$).\n• Tổng số lần bắn là $100$: $25 + 42 + x + 15 + y = 100 \\Leftrightarrow x + y = 18$.\n• Tổng điểm của $100$ lần bắn là $100 \\cdot 8{,}69 = 869$: $10 \\cdot 25 + 9 \\cdot 42 + 8x + 7 \\cdot 15 + 6y = 869 \\Leftrightarrow 250 + 378 + 8x + 105 + 6y = 869 \\Leftrightarrow 8x + 6y = 136 \\Leftrightarrow 4x + 3y = 68$.\nGiải hệ $\\begin{cases} x + y = 18 \\\\ 4x + 3y = 68 \\end{cases}$: nhân PT(1) với $3$ được $3x + 3y = 54$, trừ cho PT(2) được $x = 14$, suy ra $y = 4$ (thỏa mãn).\nVậy số bị mờ ở cột điểm $8$ là $14$, ở cột điểm $6$ là $4$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.17 SGK',
          question:
            'Năm ngoái, hai đơn vị sản xuất nông nghiệp thu hoạch được $3\\,600$ tấn thóc. Năm nay, hai đơn vị thu hoạch được $4\\,095$ tấn thóc. Hỏi năm nay, mỗi đơn vị thu hoạch được bao nhiêu tấn thóc, biết rằng năm nay, đơn vị thứ nhất làm vượt mức $15\\%$, đơn vị thứ hai làm vượt mức $12\\%$ so với năm ngoái?\nHãy dùng máy tính cầm tay để kiểm tra lại kết quả thu được.',
          hint: 'Gọi $x, y$ (tấn) là số thóc thu hoạch NĂM NGOÁI của hai đơn vị ($x, y > 0$). Lưu ý đề hỏi sản lượng NĂM NAY.',
          solution:
            'Gọi số thóc thu hoạch năm ngoái của đơn vị thứ nhất và thứ hai lần lượt là $x$ và $y$ (tấn; $x, y > 0$).\nTa có hệ phương trình:\n$\\begin{cases} x + y = 3600 \\\\ 1{,}15x + 1{,}12y = 4095. \\end{cases}$\nNhân PT(1) với $1{,}12$: $1{,}12x + 1{,}12y = 4032$. Trừ PT(2) cho PT vừa nhận: $0{,}03x = 63 \\Rightarrow x = 2100$, suy ra $y = 1500$ (thỏa mãn).\nVậy năm nay:\n• Đơn vị thứ nhất thu hoạch được: $1{,}15 \\cdot 2100 = 2\\,415$ (tấn thóc).\n• Đơn vị thứ hai thu hoạch được: $1{,}12 \\cdot 1500 = 1\\,680$ (tấn thóc).',
          difficulty: 'VD',
        },
        {
          number: 'Bài 1.18 SGK',
          question:
            'Hai người thợ cùng làm một công việc trong $16$ giờ thì xong. Nếu người thứ nhất làm trong $3$ giờ và người thứ hai làm trong $6$ giờ thì chỉ hoàn thành được $25\\%$ công việc. Hỏi nếu làm riêng thì mỗi người hoàn thành công việc trong bao lâu?',
          hint: 'Gọi $x, y$ (giờ) là thời gian làm riêng xong công việc của mỗi người ($x, y > 16$). Đổi $25\\% = \\frac{1}{4}$.',
          solution:
            'Gọi thời gian người thứ nhất và người thứ hai làm riêng hoàn thành công việc lần lượt là $x$ và $y$ (giờ; $x, y > 16$).\nMỗi giờ người thứ nhất làm được $\\frac{1}{x}$ công việc, người thứ hai làm được $\\frac{1}{y}$ công việc.\nTheo đề bài ta có hệ:\n$\\begin{cases} \\frac{1}{x} + \\frac{1}{y} = \\frac{1}{16} \\\\ \\frac{3}{x} + \\frac{6}{y} = \\frac{1}{4}. \\end{cases}$\nĐặt $u = \\frac{1}{x}, v = \\frac{1}{y}$ ($u, v > 0$), hệ trở thành $\\begin{cases} u + v = \\frac{1}{16} \\\\ 3u + 6v = \\frac{1}{4}. \\end{cases}$\nNhân PT(1) với $3$ được $3u + 3v = \\frac{3}{16}$, trừ PT(2) cho PT này được $3v = \\frac{1}{16} \\Rightarrow v = \\frac{1}{48} \\Rightarrow u = \\frac{1}{16} - \\frac{1}{48} = \\frac{1}{24}$.\nSuy ra $x = 24$ (giờ) và $y = 48$ (giờ) (thỏa mãn).\nVậy làm riêng người thứ nhất mất $24$ giờ, người thứ hai mất $48$ giờ.',
          difficulty: 'VD',
        },
        // Bài tập cuối chương I (1.19 -> 1.28)
        {
          number: 'Bài 1.19 SGK (Cuối chương I)',
          question:
            'Cặp số nào sau đây là nghiệm của hệ phương trình $\\begin{cases} 5x + 7y = -1 \\\\ 3x + 2y = -5 \\end{cases}$?\nA. $(-1; 1)$.\tB. $(-3; 2)$.\tC. $(2; -3)$.\tD. $(5; 5)$.',
          hint: 'Thử từng cặp số hoặc giải nhanh hệ phương trình.',
          solution:
            'Thay $(-3; 2)$ vào hệ: $5(-3) + 7(2) = -15 + 14 = -1$ (đúng) và $3(-3) + 2(2) = -9 + 4 = -5$ (đúng).\nĐáp án đúng là **B. $(-3; 2)$**.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.20 SGK (Cuối chương I)',
          question:
            'Trên mặt phẳng tọa độ $Oxy$, cho các điểm $A(1; 2)$, $B(5; 6)$, $C(2; 3)$, $D(-1; -1)$. Đường thẳng $4x - 3y = -1$ đi qua hai điểm nào trong các điểm đã cho?\nA. $A$ và $B$.\tB. $B$ và $C$.\tC. $C$ và $D$.\tD. $D$ và $A$.',
          hint: 'Thay tọa độ từng điểm $A, B, C, D$ vào phương trình $4x - 3y = -1$.',
          solution:
            'Kiểm tra từng điểm:\n• $A(1; 2)$: $4(1) - 3(2) = -2 \\neq -1$.\n• $B(5; 6)$: $4(5) - 3(6) = 2 \\neq -1$.\n• $C(2; 3)$: $4(2) - 3(3) = 8 - 9 = -1$ (thuộc đường thẳng).\n• $D(-1; -1)$: $4(-1) - 3(-1) = -4 + 3 = -1$ (thuộc đường thẳng).\nĐáp án đúng là **C. $C$ và $D$**.',
          difficulty: 'NB',
          diagramType: 'line_plane',
        },
        {
          number: 'Bài 1.21 SGK (Cuối chương I)',
          question:
            'Hệ phương trình $\\begin{cases} 1{,}5x - 0{,}6y = 0{,}3 \\\\ -2x + y = -2 \\end{cases}$\nA. có nghiệm là $(0; -0{,}5)$.\tB. có nghiệm là $(1; 0)$.\nC. có nghiệm là $(-3; -8)$.\tD. vô nghiệm.',
          hint: 'Rút $y = 2x - 2$ từ phương trình thứ hai rồi thế vào phương trình thứ nhất.',
          solution:
            'Từ PT(2): $y = 2x - 2$. Thế vào PT(1): $1{,}5x - 0{,}6(2x - 2) = 0{,}3 \\Leftrightarrow 0{,}3x + 1{,}2 = 0{,}3 \\Leftrightarrow 0{,}3x = -0{,}9 \\Leftrightarrow x = -3$, suy ra $y = 2(-3) - 2 = -8$.\nĐáp án đúng là **C. có nghiệm là $(-3; -8)$**.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.22 SGK (Cuối chương I)',
          question:
            'Hệ phương trình $\\begin{cases} 0{,}6x + 0{,}3y = 1{,}8 \\\\ 2x + y = -6 \\end{cases}$\nA. có một nghiệm.\tB. vô nghiệm.\nC. có vô số nghiệm.\tD. có hai nghiệm.',
          hint: 'Chia phương trình thứ nhất cho $0{,}3$ để so sánh với phương trình thứ hai.',
          solution:
            'Chia hai vế PT(1) cho $0{,}3$, ta được $2x + y = 6$. Kết hợp với PT(2) $2x + y = -6$, suy ra $6 = -6$ (vô lí).\nVậy hệ phương trình vô nghiệm. Đáp án đúng là **B. vô nghiệm**.',
          difficulty: 'NB',
        },
        {
          number: 'Bài 1.23 SGK (Cuối chương I)',
          question:
            'Giải các hệ phương trình:\na) $\\begin{cases} 2x + 5y = 10 \\\\ \\frac{2}{5}x + y = 1; \\end{cases}$\nb) $\\begin{cases} 0{,}2x + 0{,}1y = 0{,}3 \\\\ 3x + y = 5; \\end{cases}$\nc) $\\begin{cases} \\frac{3}{2}x - y = \\frac{1}{2} \\\\ 6x - 4y = 2. \\end{cases}$',
          hint: 'Quy đồng hoặc nhân các hệ số về số nguyên để so sánh hai phương trình.',
          solution:
            'a) Nhân PT(2) với $5$ được $2x + 5y = 5$. Kết hợp PT(1) $2x + 5y = 10 \\Rightarrow 10 = 5$ (vô lí). Hệ **vô nghiệm**.\nb) Nhân PT(1) với $10$ được $2x + y = 3$. Trừ PT(2) $3x + y = 5$ cho $2x + y = 3$: $x = 2$, suy ra $y = 3 - 2(2) = -1$. Nghiệm: $(2; -1)$.\nc) Nhân PT(1) với $4$ được $6x - 4y = 2$, trùng với PT(2). Vậy hệ có **vô số nghiệm** dạng $\\left(x; \\frac{3}{2}x - \\frac{1}{2}\\right)$ với $x \\in \\mathbb{R}$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.24 SGK (Cuối chương I)',
          question:
            'Giải các hệ phương trình:\na) $\\begin{cases} 0{,}5x + 2y = -2{,}5 \\\\ 0{,}7x - 3y = 8{,}1; \\end{cases}$\nb) $\\begin{cases} 5x - 3y = -2 \\\\ 14x + 8y = 19; \\end{cases}$\nc) $\\begin{cases} 2(x - 2) + 3(1 + y) = -2 \\\\ 3(x - 2) - 2(1 + y) = -3. \\end{cases}$',
          hint: 'Câu a nhân $10$; câu c đặt $u = x - 2, v = 1 + y$ hoặc khai triển.',
          solution:
            'a) Nhân hai PT với $10$: $\\begin{cases} 5x + 20y = -25 \\\\ 7x - 30y = 81 \\end{cases} \\Leftrightarrow \\begin{cases} 15x + 60y = -75 \\\\ 14x - 60y = 162 \\end{cases}$. Cộng từng vế: $29x = 87 \\Rightarrow x = 3$, suy ra $y = -2$. Nghiệm: $(3; -2)$.\nb) Nhân PT(1) với $8$, PT(2) với $3$: $\\begin{cases} 40x - 24y = -16 \\\\ 42x + 24y = 57 \\end{cases}$. Cộng từng vế: $82x = 41 \\Rightarrow x = \\frac{1}{2}$, suy ra $3y = 5 \\cdot \\frac{1}{2} + 2 = \\frac{9}{2} \\Rightarrow y = \\frac{3}{2}$. Nghiệm: $\\left(\\frac{1}{2}; \\frac{3}{2}\\right)$.\nc) Đặt $u = x - 2, v = 1 + y$: $\\begin{cases} 2u + 3v = -2 \\\\ 3u - 2v = -3 \\end{cases}$. Giải được $u = -1, v = 0$. Suy ra $x = 1, y = -1$. Nghiệm: $(1; -1)$.',
          difficulty: 'TH',
        },
        {
          number: 'Bài 1.25 SGK (Cuối chương I)',
          question:
            'Tìm số tự nhiên $n$ có hai chữ số, biết rằng nếu viết thêm chữ số $3$ vào giữa hai chữ số của số $n$ thì được một số lớn hơn số $2n$ là $585$ đơn vị, và nếu viết hai chữ số của số $n$ theo thứ tự ngược lại thì được một số nhỏ hơn số $n$ là $18$ đơn vị.',
          hint: 'Nếu $n = \\overline{ab}$ thì số mới khi xen chữ số $3$ vào giữa là $\\overline{a3b} = 100a + 30 + b$.',
          solution:
            'Gọi $n = \\overline{ab} = 10a + b$ ($a, b \\in \\mathbb{N},\\ 1 \\le a \\le 9,\\ 0 \\le b \\le 9$).\n• Xen chữ số $3$ vào giữa được $\\overline{a3b} = 100a + 30 + b$, nên: $(100a + 30 + b) - 2(10a + b) = 585 \\Leftrightarrow 80a - b = 555$.\n• Đổi chỗ hai chữ số: $(10a + b) - (10b + a) = 18 \\Leftrightarrow 9a - 9b = 18 \\Leftrightarrow a - b = 2$.\nTrừ hai phương trình: $(80a - b) - (a - b) = 555 - 2 \\Leftrightarrow 79a = 553 \\Leftrightarrow a = 7$, suy ra $b = 5$ (thỏa mãn).\nVậy số tự nhiên cần tìm là $n = 75$.',
          difficulty: 'VD',
        },
        {
          number: 'Bài 1.26 SGK (Cuối chương I)',
          question:
            'Trên cánh đồng có diện tích $160\\text{ ha}$ của một đơn vị sản xuất, người ta dành $60\\text{ ha}$ để cấy thí điểm giống lúa mới, còn lại vẫn cấy giống lúa cũ. Khi thu hoạch, đầu tiên người ta gặt $8\\text{ ha}$ giống lúa cũ và $7\\text{ ha}$ giống lúa mới để đối chứng. Kết quả là $7\\text{ ha}$ giống lúa mới cho thu hoạch nhiều hơn $8\\text{ ha}$ giống lúa cũ là $2$ tấn thóc. Biết rằng tổng số thóc (cả hai giống) thu hoạch cả vụ trên $160\\text{ ha}$ là $860$ tấn. Hỏi năng suất của mỗi giống lúa trên $1\\text{ ha}$ là bao nhiêu tấn thóc?',
          hint: 'Diện tích cấy giống lúa cũ là $160 - 60 = 100\\text{ ha}$. Gọi $x, y$ (tấn/ha) là năng suất giống lúa mới và giống lúa cũ.',
          solution:
            'Gọi năng suất trên $1\\text{ ha}$ của giống lúa mới là $x$ và của giống lúa cũ là $y$ (tấn/ha; $x, y > 0$).\nDiện tích cấy giống lúa cũ là $160 - 60 = 100\\text{ ha}$.\nTa có hệ phương trình:\n$\\begin{cases} 7x - 8y = 2 \\\\ 60x + 100y = 860 \\end{cases} \\Leftrightarrow \\begin{cases} 7x - 8y = 2 \\\\ 3x + 5y = 43. \\end{cases}$\nNhân PT(1) với $5$, PT(2) với $8$: $\\begin{cases} 35x - 40y = 10 \\\\ 24x + 40y = 344 \\end{cases}$. Cộng từng vế: $59x = 354 \\Rightarrow x = 6$, suy ra $y = \\frac{43 - 18}{5} = 5$ (thỏa mãn).\nVậy năng suất giống lúa mới là $6\\text{ tấn/ha}$, giống lúa cũ là $5\\text{ tấn/ha}$.',
          difficulty: 'VD',
        },
        {
          number: 'Bài 1.27 SGK (Cuối chương I)',
          question:
            'Hai vật chuyển động đều trên một đường tròn đường kính $20\\text{ cm}$, xuất phát cùng một lúc, từ cùng một điểm. Nếu chuyển động ngược chiều thì cứ sau $4$ giây chúng lại gặp nhau. Nếu chuyển động cùng chiều thì cứ sau $20$ giây chúng lại gặp nhau. Tính vận tốc ($\\text{cm/s}$) của mỗi vật.',
          hint: 'Chu vi đường tròn là $C = \\pi d = 20\\pi\\ (\\text{cm})$. Khi chuyển động ngược chiều, tổng quãng đường bằng $C$; khi cùng chiều, hiệu quãng đường bằng $C$.',
          solution:
            'Chu vi đường tròn là $C = 20\\pi\\ (\\text{cm})$.\nGọi vận tốc của vật nhanh hơn là $x$ và vật chậm hơn là $y$ ($\\text{cm/s}$; $x > y > 0$).\n• Ngược chiều gặp nhau sau $4$ giây: $4x + 4y = 20\\pi \\Leftrightarrow x + y = 5\\pi$.\n• Cùng chiều gặp nhau sau $20$ giây (vật nhanh chạy hơn đúng $1$ vòng): $20x - 20y = 20\\pi \\Leftrightarrow x - y = \\pi$.\nGiải hệ $\\begin{cases} x + y = 5\\pi \\\\ x - y = \\pi \\end{cases}$: cộng từng vế được $2x = 6\\pi \\Rightarrow x = 3\\pi\\ (\\text{cm/s})$, suy ra $y = 2\\pi\\ (\\text{cm/s})$ (thỏa mãn).\nVậy vận tốc hai vật lần lượt là $3\\pi\\text{ cm/s}$ và $2\\pi\\text{ cm/s}$.',
          difficulty: 'VDC',
        },
        {
          number: 'Bài 1.28 SGK (Cuối chương I)',
          question:
            'Một người mua hai loại hàng và phải trả tổng cộng là $21{,}7$ triệu đồng, kể cả thuế giá trị gia tăng (VAT) với mức $10\\%$ đối với loại hàng thứ nhất và $8\\%$ đối với loại hàng thứ hai. Nếu thuế VAT là $9\\%$ đối với cả hai loại hàng thì người đó phải trả tổng cộng $21{,}8$ triệu đồng. Hỏi nếu không kể thuế VAT thì người đó phải trả bao nhiêu tiền cho mỗi loại hàng?',
          hint: 'Gọi $x, y$ (triệu đồng) là số tiền không kể thuế VAT của loại hàng thứ nhất và thứ hai ($x, y > 0$).',
          solution:
            'Gọi số tiền không kể thuế VAT của loại hàng thứ nhất là $x$ và loại hàng thứ hai là $y$ (triệu đồng; $x, y > 0$).\nTheo đề bài ta có hệ:\n$\\begin{cases} 1{,}1x + 1{,}08y = 21{,}7 \\\\ 1{,}09x + 1{,}09y = 21{,}8. \\end{cases}$\nTừ PT(2) chia hai vế cho $1{,}09$, ta được $x + y = 20 \\Rightarrow y = 20 - x$.\nThế vào PT(1): $1{,}1x + 1{,}08(20 - x) = 21{,}7 \\Leftrightarrow 0{,}02x + 21{,}6 = 21{,}7 \\Leftrightarrow 0{,}02x = 0{,}1 \\Leftrightarrow x = 5$.\nSuy ra $y = 20 - 5 = 15$ (thỏa mãn).\nVậy không kể thuế VAT, loại hàng thứ nhất giá $5$ triệu đồng và loại hàng thứ hai giá $15$ triệu đồng.',
          difficulty: 'VD',
        },
      ],
    },
  ],
};
