'use client';

import React from 'react';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { useScrollReveal } from '@/lib/useScrollReveal';
import {
  Sparkles,
  Compass,
  Lightbulb,
  HeartHandshake,
  Sigma,
  BookOpen,
  MessageSquare,
  Award,
  ArrowRight,
  Feather,
  Layers,
  CheckCircle2,
  Users,
  Code2,
  Palette,
  Terminal,
  Globe,
  Mail,
} from 'lucide-react';

const CORE_PILLARS = [
  {
    icon: <Compass className="w-6 h-6 text-[#E8B84B]" />,
    title: 'Trực quan hóa Toán học',
    description:
      'Chúng tôi tin rằng toán học không chỉ là những phép tính khô khan, mà là ngôn ngữ vẽ nên vũ trụ. LensMath biến khái niệm trừu tượng thành hình ảnh sinh động.',
  },
  {
    icon: <Lightbulb className="w-6 h-6 text-sky-400" />,
    title: 'Công nghệ Render KaTeX',
    description:
      'Tích hợp chuẩn KaTeX mượt mà giúp mọi công thức toán từ cơ bản đến phức tạp hiển thị sắc nét, tốc độ cực nhanh trên mọi thiết bị.',
  },
  {
    icon: <HeartHandshake className="w-6 h-6 text-emerald-400" />,
    title: 'Cộng đồng Sáng tạo & Cởi mở',
    description:
      'Nơi học sinh, sinh viên, giáo viên và những người yêu toán cùng tự do trao đổi, đặt câu hỏi, chia sẻ bài viết blog chuyên sâu.',
  },
];

const FEATURES_LIST = [
  {
    icon: <BookOpen className="w-5 h-5 text-[#E8B84B]" />,
    title: 'Blog Kiến thức & Nghệ thuật',
    desc: 'Viết và đọc bài chia sẻ góc nhìn độc đáo kết hợp toán học với nhiếp ảnh, hội họa, kiến trúc.',
  },
  {
    icon: <MessageSquare className="w-5 h-5 text-sky-400" />,
    title: 'Diễn đàn Hỏi-Đáp Trực quan',
    desc: 'Đặt câu hỏi và nhận lời giải từ cộng đồng với hỗ trợ thảo luận phân tầng và công thức LaTeX.',
  },
  {
    icon: <Feather className="w-5 h-5 text-purple-400" />,
    title: 'Trình soạn thảo Thông minh',
    desc: 'MathToolbar tích hợp sẵn giúp chèn nhanh các ký hiệu Hy Lạp, tích phân, ma trận chỉ với 1 click.',
  },
  {
    icon: <Award className="w-5 h-5 text-emerald-400" />,
    title: 'Hệ thống Điểm & Huy hiệu',
    desc: 'Ghi nhận đóng góp tích cực của thành viên qua Credit Points và các huy hiệu vinh danh độc đáo.',
  },
];

const TEAM_MEMBERS = [
  {
    name: 'Linh CBS',
    role: 'Founder & Lead Architect',
    avatar: 'LC',
    bgGradient: 'from-amber-500/20 to-[#E8B84B]/10',
    borderColor: 'border-[#E8B84B]/40',
    icon: <Terminal className="w-4 h-4 text-[#E8B84B]" />,
    bio: 'Đam mê trực quan hóa các mô hình toán học phức tạp và thiết kế hệ thống phần mềm hiệu năng cao.',
    skills: ['NestJS', 'Next.js', 'LaTeX', 'System Architecture'],
    github: 'https://github.com',
  },
  {
    name: 'Minh Anh',
    role: 'Frontend & KaTeX Specialist',
    avatar: 'MA',
    bgGradient: 'from-sky-500/20 to-blue-400/10',
    borderColor: 'border-sky-400/40',
    icon: <Code2 className="w-4 h-4 text-sky-400" />,
    bio: 'Chuyên gia xây dựng giao diện người dùng hiện đại, tối ưu hóa KaTeX rendering và trải nghiệm tương tác.',
    skills: ['React 19', 'Tailwind CSS', 'TypeScript', 'KaTeX Engine'],
    github: 'https://github.com',
  },
  {
    name: 'Gia Bảo',
    role: 'UI/UX & Content Designer',
    avatar: 'GB',
    bgGradient: 'from-purple-500/20 to-pink-400/10',
    borderColor: 'border-purple-400/40',
    icon: <Palette className="w-4 h-4 text-purple-400" />,
    bio: 'Yêu thích nhiếp ảnh nghệ thuật và hình học fractal. Phụ trách thiết kế trải nghiệm người dùng Chalkboard Modern.',
    skills: ['UI/UX Design', 'Chalkboard Theme', 'Fractal Geometry', 'Visual Arts'],
    github: 'https://github.com',
  },
  {
    name: 'Hoàng Nam',
    role: 'Backend & Database Engineer',
    avatar: 'HN',
    bgGradient: 'from-emerald-500/20 to-teal-400/10',
    borderColor: 'border-emerald-400/40',
    icon: <Sigma className="w-4 h-4 text-emerald-400" />,
    bio: 'Phát triển backend RESTful API, quản lý PostgreSQL Prisma schema và hạ tầng xác thực JWT & Google OAuth2.',
    skills: ['NestJS', 'PostgreSQL', 'Prisma ORM', 'Redis Cache'],
    github: 'https://github.com',
  },
];

const BEAUTIFUL_FORMULA = `$$\\oint_C \\mathbf{E} \\cdot d\\mathbf{l} = -\\dfrac{\\partial}{\\partial t} \\iint_S \\mathbf{B} \\cdot d\\mathbf{S}$$`;

export default function AboutPage() {
  useScrollReveal(0.12);

  return (
    <div className="min-h-screen flex flex-col page-fade-in" style={{ background: 'var(--surface)' }}>
      <AppHeader pageName="About Us" />

      <main className="flex-1">
        {/* ══════════════════════════════════════════════════
            HERO SECTION
        ══════════════════════════════════════════════════ */}
        <section className="relative py-20 px-6 overflow-hidden bg-gradient-to-b from-[#0E1520] via-[#141D30] to-[#1E2A45] text-white">
          {/* Radial background glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 60% 50% at 50% 30%, rgba(232,184,75,0.08) 0%, transparent 70%), radial-gradient(ellipse 40% 40% at 80% 70%, rgba(56,189,248,0.05) 0%, transparent 60%)',
            }}
          />

          {/* Grid pattern overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E8B84B]/30 bg-[#E8B84B]/10 text-[#E8B84B] text-xs font-semibold uppercase tracking-wider">
              <Sparkles size={13} />
              LensMath — About Us &amp; Sứ mệnh
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-lora), Lora, Georgia, serif' }}
            >
              Nơi công thức toán trở thành{' '}
              <span className="text-[#E8B84B] relative inline-block">
                nghệ thuật thị giác
              </span>
            </h1>

            <p className="text-base sm:text-lg text-white/65 max-w-2xl leading-relaxed">
              LensMath ra đời từ niềm đam mê kết hợp vẻ đẹp tự nhiên của <strong>Toán học</strong> cùng sự tinh tế của <strong>Nghệ thuật &amp; Nhiếp ảnh</strong>. Chúng tôi xây dựng không gian trao đổi tri thức toán học hiện đại, thân thiện và giàu tính trực quan.
            </p>

            {/* Render sample Maxwell formula */}
            <div className="w-full max-w-lg mt-4 p-5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md shadow-2xl overflow-x-auto [&_.katex]:!text-white [&_.katex-html]:!text-white">
              <div className="text-xs font-mono text-white/40 mb-2 uppercase tracking-widest text-center">
                Phương trình Maxwell — Faraday
              </div>
              <MarkdownRenderer content={BEAUTIFUL_FORMULA} className="!prose-invert text-center" />
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            WHY LENS-MATH (NAME & VISION)
        ══════════════════════════════════════════════════ */}
        <section className="py-16 px-6 bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col gap-5 scroll-reveal">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C99A2E] bg-[#E8B84B]/15 px-3 py-1 rounded-md w-fit">
                Ý nghĩa thương hiệu
              </div>
              <h2
                className="text-3xl font-bold text-[#1E2A45]"
                style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
              >
                Tại sao lại là <span className="text-[#C99A2E]">Lens</span>Math?
              </h2>
              <p className="text-slate-600 leading-relaxed">
                Từ <strong>"Lens"</strong> biểu thị ống kính nhiếp ảnh và thấu kính quan sát — đại diện cho cái nhìn sắc bén, thẩm mỹ và sự khám phá. 
                Khi kết hợp với <strong>"Math"</strong>, LensMath mang thông điệp: <em>Nhìn toán học qua lăng kính nghệ thuật và khoa học thị giác.</em>
              </p>
              <div className="flex flex-col gap-3 mt-2">
                {[
                  'Hỗ trợ toàn diện công thức LaTeX chuẩn quốc tế qua KaTeX',
                  'Môi trường viết blog chuyên nghiệp với trình soạn thảo Markdown kép',
                  'Không gian hỏi-đáp văn minh, gắn kết cộng đồng học thuật',
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-3 text-sm font-medium text-slate-700">
                    <CheckCircle2 size={18} className="text-[#C99A2E] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Decorative visual card */}
            <div className="relative p-8 rounded-2xl bg-gradient-to-br from-[#1E2A45] to-[#141D30] text-white shadow-xl overflow-hidden border border-slate-800 scroll-reveal">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Sigma size={180} className="text-[#E8B84B]" />
              </div>
              <div className="relative z-10 flex flex-col gap-6">
                <div className="w-12 h-12 rounded-xl bg-[#E8B84B]/20 border border-[#E8B84B]/30 flex items-center justify-center text-[#E8B84B]">
                  <Layers size={24} />
                </div>
                <h3 className="text-xl font-bold">Kiến trúc &amp; Định hướng</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  LensMath được xây dựng với công nghệ hiện đại (Next.js 16, NestJS 11, PostgreSQL &amp; Tailwind CSS v4) nhằm đảm bảo tốc độ phản hồi tức thì, bảo mật cao và trải nghiệm người dùng tối ưu trên mọi màn hình.
                </p>
                <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                  <span>Phiên bản: 1.0 (Phase 2 Complete)</span>
                  <span className="text-[#E8B84B] font-semibold">Chalkboard Modern Design</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            TEAM MEMBERS SECTION
        ══════════════════════════════════════════════════ */}
        <section className="py-20 px-6 bg-gradient-to-b from-[#1E2A45] to-[#141D30] text-white">
          <div className="max-w-5xl mx-auto flex flex-col gap-12">
            <div className="text-center flex flex-col gap-3 scroll-reveal">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-semibold font-mono text-[#E8B84B] mx-auto">
                <Users size={14} />
                Đội ngũ phát triển
              </div>
              <h2
                className="text-3xl sm:text-4xl font-bold text-white"
                style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
              >
                Gặp gỡ những người đứng sau LensMath
              </h2>
              <p className="text-white/60 max-w-xl mx-auto text-base">
                Những thành viên nhiệt huyết xây dựng nền tảng trao đổi kiến thức toán học và trải nghiệm nghệ thuật thị giác.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {TEAM_MEMBERS.map((member, index) => (
                <div
                  key={index}
                  className={`relative p-6 rounded-2xl border ${member.borderColor} bg-gradient-to-b ${member.bgGradient} backdrop-blur-sm flex flex-col gap-4 hover:-translate-y-1.5 transition-all duration-300 shadow-lg group scroll-reveal`}
                >
                  {/* Avatar & Icon */}
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center font-extrabold text-lg text-white shadow-inner font-mono">
                      {member.avatar}
                    </div>
                    <div className="p-2 rounded-xl bg-white/10 border border-white/10">
                      {member.icon}
                    </div>
                  </div>

                  {/* Name & Role */}
                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-[#E8B84B] transition-colors">
                      {member.name}
                    </h3>
                    <p className="text-xs text-[#E8B84B] font-mono font-semibold mt-0.5">
                      {member.role}
                    </p>
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-white/70 leading-relaxed flex-1">
                    {member.bio}
                  </p>

                  {/* Skill tags */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {member.skills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-200 border border-white/10 font-mono"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  {/* Links */}
                  <div className="flex items-center justify-end gap-2 pt-1 text-white/50 group-hover:text-white/80 transition-colors">
                    <a
                      href={member.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg hover:bg-white/10 hover:text-[#E8B84B] transition-colors"
                      title="GitHub Profile"
                    >
                      <Globe size={14} />
                    </a>
                    <a
                      href="mailto:contact@lensmath.com"
                      className="p-1.5 rounded-lg hover:bg-white/10 hover:text-[#E8B84B] transition-colors"
                      title="Email Contact"
                    >
                      <Mail size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            CORE PILLARS (VALUE CARDS)
        ══════════════════════════════════════════════════ */}
        <section className="py-20 px-6 bg-[#FAF9F6]">
          <div className="max-w-5xl mx-auto flex flex-col gap-12">
            <div className="text-center flex flex-col gap-3 scroll-reveal">
              <span className="text-[#C99A2E] text-xs uppercase tracking-widest font-semibold font-mono">
                Giá trị cốt lõi
              </span>
              <h2
                className="text-3xl sm:text-4xl font-bold text-[#1E2A45]"
                style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
              >
                Trụ cột phát triển của LensMath
              </h2>
              <p className="text-slate-600 max-w-xl mx-auto">
                Ba nền tảng chính định hình trải nghiệm và mục tiêu chung của cộng đồng.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {CORE_PILLARS.map((pillar, i) => (
                <div
                  key={i}
                  className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200 flex flex-col gap-4 scroll-reveal"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                    {pillar.icon}
                  </div>
                  <h3 className="text-lg font-bold text-[#1E2A45]">{pillar.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            PLATFORM FEATURES SUMMARY
        ══════════════════════════════════════════════════ */}
        <section className="py-20 px-6 bg-[#1E2A45] text-white">
          <div className="max-w-5xl mx-auto flex flex-col gap-12">
            <div className="text-center flex flex-col gap-3 scroll-reveal">
              <span className="text-[#E8B84B] text-xs uppercase tracking-widest font-semibold font-mono">
                Hệ sinh thái
              </span>
              <h2
                className="text-3xl sm:text-4xl font-bold"
                style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
              >
                Các tính năng dành riêng cho bạn
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {FEATURES_LIST.map((feat, i) => (
                <div
                  key={i}
                  className="p-6 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm flex items-start gap-4 scroll-reveal"
                >
                  <div className="p-3 rounded-lg bg-white/10 shrink-0">{feat.icon}</div>
                  <div>
                    <h4 className="text-base font-bold text-white mb-1">{feat.title}</h4>
                    <p className="text-sm text-slate-300 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            CALL TO ACTION
        ══════════════════════════════════════════════════ */}
        <section className="py-20 px-6 bg-gradient-to-b from-[#141D30] to-[#0E1520] text-white text-center relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto flex flex-col gap-6 items-center scroll-reveal">
            <h2
              className="text-3xl sm:text-4xl font-bold"
              style={{ fontFamily: 'var(--font-lora), Lora, serif' }}
            >
              Cùng xây dựng cộng đồng <span className="text-[#E8B84B]">LensMath</span>
            </h2>
            <p className="text-slate-300 text-base leading-relaxed">
              Dù bạn muốn chia sẻ một chứng minh toán đẹp hay tìm kiếm lời giải cho bài toán khó, LensMath luôn chào đón bạn.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
              <Link
                href="/blog"
                className="group flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-[#E8B84B] text-[#1A1E2C] hover:bg-[#F0CC70] shadow-lg transition-all"
              >
                <BookOpen size={16} />
                Khám phá Blog
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/editor"
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm border border-white/20 text-white hover:bg-white/10 transition-all"
              >
                <Feather size={16} />
                Viết bài đầu tiên
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* UNIFIED FOOTER */}
      <AppFooter variant="dark" />
    </div>
  );
}
