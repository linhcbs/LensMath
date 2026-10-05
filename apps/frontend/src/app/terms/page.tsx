'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import {
  Scale,
  FileText,
  UserCheck,
  BookOpen,
  Ban,
  Calculator,
  Flag,
  AlertTriangle,
  UserX,
  Mail,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';

const SECTIONS = [
  { id: 'chap-thuan', title: '1. Chấp thuận & Phạm vi áp dụng', icon: Scale },
  { id: 'tai-khoan', title: '2. Đăng ký & Bảo mật tài khoản', icon: UserCheck },
  { id: 'ban-quyen', title: '3. Bản quyền nội dung & Giấy phép', icon: BookOpen },
  { id: 'hanh-vi-cam', title: '4. Chuẩn mực cộng đồng & Hành vi bị cấm', icon: Ban },
  { id: 'tinh-chinh-xac', title: '5. Công cụ soạn thảo & Tính chính xác', icon: Calculator },
  { id: 'kiem-duyet', title: '6. Kiểm duyệt & Báo cáo vi phạm', icon: Flag },
  { id: 'gioi-han', title: '7. Giới hạn trách nhiệm pháp lý', icon: AlertTriangle },
  { id: 'cham-dut', title: '8. Tạm ngừng & Chấm dứt dịch vụ', icon: UserX },
  { id: 'dieu-khoan-chung', title: '9. Điều khoản chung & Kênh liên hệ', icon: Mail },
];

export default function TermsOfServicePage() {
  const [activeSection, setActiveSection] = useState('chap-thuan');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-20% 0px -60% 0px' }
    );

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B101B] text-slate-100 font-sans selection:bg-[#E8B84B] selection:text-slate-900">
      <AppHeader />

      {/* Hero Banner */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#141D30] via-[#0E1524] to-[#0B101B]">
        {/* Subtle grid and glow effects */}
        <div className="absolute inset-0 bg-[radial-gradient(#E8B84B_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />
        <div className="absolute top-10 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-6">
            <Link href="/" className="hover:text-[#E8B84B] transition-colors">
              Trang chủ
            </Link>
            <ChevronRight size={12} />
            <span className="text-[#E8B84B]">Điều khoản sử dụng</span>
          </nav>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B] text-xs font-mono mb-4">
                <Scale size={14} />
                <span>QUY CHẾ HOẠT ĐỘNG &amp; PHÁP LÝ</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-3">
                Điều Khoản Sử Dụng
              </h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
                Các quy định và thỏa thuận ràng buộc quyền lợi, nghĩa vụ của bạn khi tham gia thảo luận, sáng tạo nội dung toán học và sử dụng dịch vụ tại LensMath.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 p-4 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-sm text-xs text-slate-300 w-full md:w-auto min-w-[240px]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Phiên bản hiệu lực: <strong>v1.2</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <RefreshCw size={13} className="text-[#E8B84B]" />
                <span>Cập nhật: <strong>05/10/2026</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <ShieldCheck size={13} className="text-emerald-400" />
                <span>Bảo vệ quyền lợi tác giả</span>
              </div>
            </div>
          </div>

          {/* Quick Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/10">
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <BookOpen className="w-5 h-5 text-[#E8B84B] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Tôn trọng bản quyền</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Bạn giữ quyền tác giả đối với các bài viết toán học độc đáo của mình.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Môi trường văn minh</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Cộng đồng học thuật tôn trọng, không độc hại và cùng nhau tiến bộ.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Minh bạch &amp; Công bằng</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Hệ thống điểm tín nhiệm Credit Points và xếp hạng hoàn toàn minh bạch.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <main className="max-w-5xl mx-auto px-6 py-12 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

          {/* Sticky Table of Contents (Desktop) */}
          <aside className="lg:col-span-4 sticky top-24 hidden lg:block">
            <div className="p-5 rounded-2xl bg-[#141D30]/80 border border-white/10 backdrop-blur-md">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E8B84B] font-mono mb-4 flex items-center gap-2">
                <Sparkles size={14} />
                Mục lục điều khoản
              </h3>
              <nav className="flex flex-col gap-1.5">
                {SECTIONS.map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => scrollTo(sec.id)}
                      className={`text-left text-xs py-2 px-3 rounded-lg transition-all flex items-center gap-2.5 ${isActive
                          ? 'bg-[#E8B84B]/15 text-[#E8B84B] font-semibold border border-[#E8B84B]/30'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                    >
                      <Icon size={14} className={isActive ? 'text-[#E8B84B]' : 'text-slate-400'} />
                      <span className="truncate">{sec.title}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 pt-5 border-t border-white/10 text-xs text-slate-400 flex flex-col gap-2">
                <span>Cần làm rõ các điều khoản?</span>
                <a
                  href="mailto:support@lensmath.com"
                  className="text-[#E8B84B] hover:underline flex items-center gap-1.5 font-medium"
                >
                  <Mail size={13} />
                  support@lensmath.com
                </a>
              </div>
            </div>
          </aside>

          {/* Terms Document Content */}
          <div className="lg:col-span-8 flex flex-col gap-10">

            {/* 1. Chấp thuận */}
            <section id="chap-thuan" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B]">
                  <Scale size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">1. Chấp thuận &amp; Phạm vi áp dụng</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Thỏa thuận Điều khoản Sử dụng này (&ldquo;Điều khoản&rdquo;) được thiết lập giữa bạn (người sử dụng) và <strong>LensMath Project</strong>. Khi bạn truy cập, đăng ký tài khoản hoặc sử dụng bất kỳ tính năng nào trên hệ thống (bao gồm đọc blog, soạn thảo KaTeX, bình luận, chia sẻ nội dung), bạn mặc nhiên đồng ý tuân thủ toàn bộ các quy định tại văn bản này.
                </p>
                <p>
                  Nếu bạn không đồng ý với bất kỳ điều khoản nào, vui lòng ngưng sử dụng trang web và các dịch vụ liên quan của LensMath.
                </p>
              </div>
            </section>

            {/* 2. Tài khoản */}
            <section id="tai-khoan" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-sky-400/10 border border-sky-400/30 text-sky-400">
                  <UserCheck size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">2. Đăng ký &amp; Bảo mật tài khoản</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <ul className="list-disc pl-5 space-y-2 text-xs text-slate-300">
                  <li><strong>Thông tin xác thực:</strong> Khi tạo tài khoản, bạn đồng ý cung cấp thông tin email và tên người dùng chính xác, không giả mạo cá nhân hay tổ chức khác.</li>
                  <li><strong>Bảo mật mật khẩu:</strong> Bạn có trách nhiệm tự bảo quản thông tin đăng nhập cá nhân. Không chia sẻ mật khẩu hoặc cho người khác mượn tài khoản.</li>
                  <li><strong>Trách nhiệm hành vi:</strong> Bạn chịu trách nhiệm hoàn toàn đối với mọi hoạt động diễn ra dưới tài khoản của mình. Nếu phát hiện tài khoản bị xâm nhập trái phép, bạn có nghĩa vụ thông báo ngay cho ban quản trị.</li>
                  <li><strong>Chính sách một danh tính:</strong> Nghiêm cấm tạo hàng loạt tài khoản ảo (clone/sockpuppet) nhằm mục đích thao túng điểm tín nhiệm (Credit Points), spam bình luận hoặc gian lận thứ hạng.</li>
                </ul>
              </div>
            </section>

            {/* 3. Bản quyền */}
            <section id="ban-quyen" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B]">
                  <BookOpen size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">3. Bản quyền nội dung &amp; Giấy phép</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                  <h4 className="font-semibold text-white text-xs text-[#E8B84B]">Quyền sở hữu của Tác giả:</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Bạn giữ toàn quyền tác giả và quyền sở hữu trí tuệ đối với các bài viết toán học, hình minh họa gốc và bài phân tích do chính bạn sáng tác và đăng tải trên LensMath.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                  <h4 className="font-semibold text-white text-xs text-sky-400">Giấy phép cấp cho LensMath:</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Bằng việc đăng tải nội dung ở chế độ công khai, bạn cấp cho LensMath giấy phép không độc quyền, miễn phí bản quyền trên phạm vi toàn cầu để lưu trữ, lập chỉ mục tìm kiếm, render chuẩn KaTeX và hiển thị nội dung đó trên hệ thống phục vụ mục đích học thuật và trao đổi kiến thức của cộng đồng.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-2">
                  <h4 className="font-semibold text-white text-xs text-emerald-400">Tôn trọng sở hữu trí tuệ của người khác:</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Nếu trích dẫn định lý, chứng minh, đề thi hoặc công trình nghiên cứu của tác giả khác, người dùng có nghĩa vụ ghi rõ nguồn gốc (Citations/References) theo đúng quy chuẩn học thuật trung thực.
                  </p>
                </div>
              </div>
            </section>

            {/* 4. Hành vi bị cấm */}
            <section id="hanh-vi-cam" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
                  <Ban size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">4. Chuẩn mực cộng đồng &amp; Hành vi bị cấm</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>Để duy trì một môi trường học tập thuần khiết, các hành vi sau đây bị <strong>nghiêm cấm tuyệt đối</strong>:</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-rose-500/5 border border-rose-500/15">
                    <span className="font-semibold text-rose-300 block mb-1">Xúc phạm &amp; Công kích cá nhân</span>
                    <span className="text-slate-400">Phỉ báng, quấy rối, phân biệt đối xử hoặc đe dọa thành viên khác dưới mọi hình thức.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-rose-500/5 border border-rose-500/15">
                    <span className="font-semibold text-rose-300 block mb-1">Nội dung phi học thuật / Độc hại</span>
                    <span className="text-slate-400">Đăng tải nội dung khiêu dâm, bạo lực, vi phạm pháp luật hoặc thông tin xuyên tạc sai sự thật.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-rose-500/5 border border-rose-500/15">
                    <span className="font-semibold text-rose-300 block mb-1">Tấn công kỹ thuật &amp; Phá hoại</span>
                    <span className="text-slate-400">Tấn công DDoS, chèn mã độc (XSS, SQL Injection), khai thác lỗ hổng hệ thống trái phép.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-rose-500/5 border border-rose-500/15">
                    <span className="font-semibold text-rose-300 block mb-1">Spam &amp; Thu thập dữ liệu trái phép</span>
                    <span className="text-slate-400">Dùng bot cào dữ liệu tự động (unauthorized scraping) làm nghẽn server hoặc quảng cáo rác.</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Tính chính xác */}
            <section id="tinh-chinh-xac" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-400">
                  <Calculator size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">5. Công cụ soạn thảo &amp; Tính chính xác</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  LensMath cung cấp trình biên soạn công thức KaTeX, thanh công cụ toán học và gợi ý hỗ trợ:
                </p>
                <ul className="list-disc pl-5 space-y-2 text-xs text-slate-300">
                  <li><strong>Tính chất tham khảo:</strong> Các bài giải, thuật toán, công thức toán học do người dùng hoặc hệ thống hỗ trợ chỉ mang tính chất tham khảo học thuật.</li>
                  <li><strong>Trách nhiệm kiểm chứng:</strong> Người dùng cần chủ động đối chiếu và tự chịu trách nhiệm khi áp dụng các bài giải vào các kỳ thi chính thức, nghiên cứu khoa học hoặc dự án thực tiễn.</li>
                </ul>
              </div>
            </section>

            {/* 6. Kiểm duyệt */}
            <section id="kiem-duyet" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-400">
                  <Flag size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">6. Kiểm duyệt &amp; Báo cáo vi phạm</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  LensMath tích hợp hệ thống <strong>Báo cáo vi phạm (Report System)</strong> cho phép người dùng báo cáo các bài viết hoặc bình luận có dấu hiệu sai phạm:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li>Đội ngũ Quản trị viên (Moderators) có quyền ẩn, gỡ bỏ nội dung vi phạm mà không cần thông báo trước.</li>
                  <li>Các tài khoản có hành vi lạm dụng nút báo cáo nhằm quấy rối thành viên khác sẽ bị xử lý kỷ luật.</li>
                </ul>
              </div>
            </section>

            {/* 7. Giới hạn trách nhiệm */}
            <section id="gioi-han" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <AlertTriangle size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">7. Giới hạn trách nhiệm pháp lý</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Dịch vụ được cung cấp trên nguyên tắc <strong>&ldquo;Nguyên trạng&rdquo; (As-Is)</strong> và <strong>&ldquo;Tùy theo tình trạng sẵn có&rdquo; (As-Available)</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li>Chúng tôi không cam kết hệ thống sẽ vận hành liên tục không có thời gian gián đoạn (chẳng hạn bảo trì định kỳ hoặc sự cố nhà cung cấp hạ tầng).</li>
                  <li>LensMath không chịu trách nhiệm đối với bất kỳ thiệt hại gián tiếp nào phát sinh từ việc không thể truy cập dịch vụ hoặc thất thoát dữ liệu do sự cố ngoài tầm kiểm soát hợp lý.</li>
                </ul>
              </div>
            </section>

            {/* 8. Chấm dứt */}
            <section id="cham-dut" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
                  <UserX size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">8. Tạm ngừng &amp; Chấm dứt dịch vụ</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Chúng tôi bảo lưu quyền tạm khóa, vô hiệu hóa hoặc xóa vĩnh viễn tài khoản người dùng vi phạm nghiêm trọng hoặc nhiều lần các Điều khoản này, bao gồm:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                  <li>Xâm phạm quyền sở hữu trí tuệ hoặc đạo văn bài giải có tổ chức.</li>
                  <li>Sử dụng thủ thuật hack điểm Credit / phá hoại Leaderboard.</li>
                  <li>Tấn công hạ tầng máy chủ hoặc phát tán mã độc.</li>
                </ul>
              </div>
            </section>

            {/* 9. Điều khoản chung */}
            <section id="dieu-khoan-chung" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B]">
                  <Mail size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">9. Điều khoản chung &amp; Kênh liên hệ</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  LensMath có quyền sửa đổi các Điều khoản này bất kỳ lúc nào. Các thay đổi sẽ có hiệu lực ngay khi được đăng tải công khai trên trang web.
                </p>
                <div className="p-5 rounded-xl bg-gradient-to-r from-amber-500/10 via-[#1E2A45] to-emerald-500/10 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="font-bold text-white text-sm mb-1">Mọi thắc mắc về quy chế và điều khoản?</h4>
                    <p className="text-xs text-slate-300">Liên hệ với ban quản trị LensMath để được giải đáp và hỗ trợ nhanh chóng.</p>
                  </div>
                  <a
                    href="mailto:eyeflazh@gmail.com"
                    className="btn btn-primary px-5 py-2.5 text-xs whitespace-nowrap"
                  >
                    Gửi email tới Ban Quản Trị
                  </a>
                </div>
              </div>
            </section>

          </div>
        </div>
      </main>

      <AppFooter variant="dark" />
    </div>
  );
}
