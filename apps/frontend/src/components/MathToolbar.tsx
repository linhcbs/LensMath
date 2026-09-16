'use client';

import React from 'react';

interface MathToolbarProps {
  onInsert: (latex: string) => void;
}

export const MathToolbar: React.FC<MathToolbarProps> = ({ onInsert }) => {
  const [activeTab, setActiveTab] = React.useState<'basic' | 'greek' | 'advanced'>('basic');

  const basicSymbols = [
    { label: '$x$',          latex: '$x$',           desc: 'Công thức nội dòng (Inline Math)' },
    { label: '$$…$$',        latex: '$$\nE = mc^2\n$$', desc: 'Khối công thức riêng biệt (Block Math - Tránh dính chùm)' },
    { label: 'disp',         latex: '\\displaystyle ', desc: 'Hiển thị kích thước đầy đủ (tránh dính chùm phân số/tích phân)' },
    { label: 'a/b',          latex: '\\dfrac{a}{b}',  desc: 'Phân số a/b' },
    { label: '√x',           latex: '\\sqrt{x}',     desc: 'Căn bậc hai của x' },
    { label: '∜x',           latex: '\\sqrt[n]{x}',  desc: 'Căn bậc n của x' },
    { label: 'xⁿ',           latex: 'x^{n}',         desc: 'Lũy thừa x mũ n' },
    { label: 'xᵢ',           latex: 'x_{i}',         desc: 'Chỉ số dưới x_i' },
    { label: 'x̄',            latex: '\\bar{x}',      desc: 'Trung bình x-bar' },
    { label: 'x⃗',            latex: '\\vec{x}',      desc: 'Véc tơ x' },
    { label: '|x|',          latex: '|x|',            desc: 'Giá trị tuyệt đối' },
    { label: '‖x‖',          latex: '\\|x\\|',        desc: 'Chuẩn (norm)' },
  ];

  const greekLetters = [
    { label: 'α',  latex: '\\alpha',   desc: 'alpha' },
    { label: 'β',  latex: '\\beta',    desc: 'beta' },
    { label: 'γ',  latex: '\\gamma',   desc: 'gamma' },
    { label: 'δ',  latex: '\\delta',   desc: 'delta (thường)' },
    { label: 'ε',  latex: '\\epsilon', desc: 'epsilon' },
    { label: 'ζ',  latex: '\\zeta',    desc: 'zeta' },
    { label: 'η',  latex: '\\eta',     desc: 'eta' },
    { label: 'θ',  latex: '\\theta',   desc: 'theta' },
    { label: 'λ',  latex: '\\lambda',  desc: 'lambda' },
    { label: 'μ',  latex: '\\mu',      desc: 'mu' },
    { label: 'ν',  latex: '\\nu',      desc: 'nu' },
    { label: 'π',  latex: '\\pi',      desc: 'pi' },
    { label: 'ρ',  latex: '\\rho',     desc: 'rho' },
    { label: 'σ',  latex: '\\sigma',   desc: 'sigma (thường)' },
    { label: 'τ',  latex: '\\tau',     desc: 'tau' },
    { label: 'φ',  latex: '\\phi',     desc: 'phi' },
    { label: 'χ',  latex: '\\chi',     desc: 'chi' },
    { label: 'ψ',  latex: '\\psi',     desc: 'psi' },
    { label: 'ω',  latex: '\\omega',   desc: 'omega (thường)' },
    { label: 'Γ',  latex: '\\Gamma',   desc: 'Gamma hoa' },
    { label: 'Δ',  latex: '\\Delta',   desc: 'Delta hoa' },
    { label: 'Θ',  latex: '\\Theta',   desc: 'Theta hoa' },
    { label: 'Λ',  latex: '\\Lambda',  desc: 'Lambda hoa' },
    { label: 'Σ',  latex: '\\Sigma',   desc: 'Sigma hoa' },
    { label: 'Φ',  latex: '\\Phi',     desc: 'Phi hoa' },
    { label: 'Ψ',  latex: '\\Psi',     desc: 'Psi hoa' },
    { label: 'Ω',  latex: '\\Omega',   desc: 'Omega hoa' },
  ];

  const advancedSymbols = [
    { label: '∫',        latex: '\\int_{a}^{b} f(x)\\,dx',                        desc: 'Tích phân xác định' },
    { label: '∮',        latex: '\\oint_{C} f(z)\\,dz',                            desc: 'Tích phân đường (vòng)' },
    { label: '∑',        latex: '\\sum_{i=1}^{n} a_i',                            desc: 'Tổng (Sigma)' },
    { label: '∏',        latex: '\\prod_{i=1}^{n} a_i',                           desc: 'Tích (Pi lớn)' },
    { label: 'lim',      latex: '\\lim_{x \\to \\infty}',                          desc: 'Giới hạn' },
    { label: 'd/dx',     latex: '\\dfrac{d}{dx}',                                   desc: 'Đạo hàm theo x' },
    { label: '∂/∂x',    latex: '\\dfrac{\\partial}{\\partial x}',                   desc: 'Đạo hàm riêng' },
    { label: '∇',        latex: '\\nabla',                                          desc: 'Nabla / Gradient' },
    { label: '→∞',       latex: '\\to \\infty',                                    desc: 'Tiến tới vô cùng' },
    { label: '∞',        latex: '\\infty',                                          desc: 'Vô cùng' },
    { label: '≈',        latex: '\\approx',                                         desc: 'Xấp xỉ' },
    { label: '≠',        latex: '\\neq',                                            desc: 'Khác' },
    { label: '≤',        latex: '\\leq',                                            desc: 'Nhỏ hơn hoặc bằng' },
    { label: '≥',        latex: '\\geq',                                            desc: 'Lớn hơn hoặc bằng' },
    { label: '∈',        latex: '\\in',                                             desc: 'Thuộc' },
    { label: '⊂',        latex: '\\subset',                                         desc: 'Tập con' },
    { label: '∪',        latex: '\\cup',                                            desc: 'Hợp tập hợp' },
    { label: '∩',        latex: '\\cap',                                            desc: 'Giao tập hợp' },
    { label: '[2×2]',    latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', desc: 'Ma trận 2×2' },
    { label: '[3×3]',    latex: '\\begin{pmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{pmatrix}', desc: 'Ma trận 3×3' },
    { label: '|A|',      latex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}', desc: 'Định thức' },
    { label: 'cases',    latex: 'f(x) = \\begin{cases} x & x \\geq 0 \\\\ -x & x < 0 \\end{cases}', desc: 'Hàm rẽ nhánh (cases)' },
  ];

  const tabs = [
    { key: 'basic',    label: 'Cơ bản',       icon: '𝑥' },
    { key: 'greek',    label: 'Hy Lạp',       icon: 'α' },
    { key: 'advanced', label: 'Nâng cao',     icon: '∫' },
  ] as const;

  const renderButtons = (symbols: typeof basicSymbols) => (
    <div className="flex flex-wrap gap-1.5 p-3 bg-white border-x border-b border-[#E2E4EA] rounded-b-lg">
      {symbols.map((sym, idx) => (
        <button
          key={idx}
          type="button"
          title={sym.desc}
          onClick={() => onInsert(sym.latex)}
          className="min-w-[2.5rem] px-2.5 py-1.5 text-sm font-mono bg-[#FAF9F6] border border-[#E2E4EA] text-[#1E2A45] rounded-md hover:border-[#E8B84B] hover:bg-[#E8B84B]/10 transition-colors select-none"
          style={{ fontFamily: "'KaTeX_Math', 'STIX Two Math', serif" }}
        >
          {sym.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="w-full flex flex-col">
      {/* Tabs */}
      <div className="flex border border-[#E2E4EA] bg-[#FAF9F6] rounded-t-lg overflow-hidden">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-r border-[#E2E4EA] last:border-r-0 transition-all ${
              activeTab === tab.key
                ? 'bg-white text-[#E8B84B] border-b-2 border-b-[#E8B84B]'
                : 'text-[#5A6178] hover:bg-gray-100'
            }`}
          >
            <span className="text-base leading-none" style={{ fontFamily: "'KaTeX_Math', 'STIX Two Math', serif" }}>
              {tab.icon}
            </span>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'basic'    && renderButtons(basicSymbols)}
      {activeTab === 'greek'    && renderButtons(greekLetters)}
      {activeTab === 'advanced' && renderButtons(advancedSymbols)}
    </div>
  );
};
