'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  Share2,
  Cookie,
  UserCheck,
  GraduationCap,
  RefreshCw,
  Mail,
  ChevronRight,
  Sparkles,
  Server,
  KeyRound,
  FileCheck2,
  ExternalLink,
  Cpu,
} from 'lucide-react';

const SECTIONS = [
  { id: 'tong-quan', title: '1. Tổng quan & Cam kết bảo mật', icon: ShieldCheck },
  { id: 'thu-thap', title: '2. Thông tin chúng tôi thu thập', icon: Database },
  { id: 'google-data-policy', title: '3. Chính sách dữ liệu Google & Limited Use', icon: Sparkles },
  { id: 'muc-dich', title: '4. Mục đích sử dụng dữ liệu', icon: Eye },
  { id: 'chia-se', title: '5. Chia sẻ và tiết lộ thông tin', icon: Share2 },
  { id: 'bao-mat', title: '6. Lưu trữ và Bảo mật dữ liệu', icon: Lock },
  { id: 'cookies', title: '7. Cookie & Lưu trữ cục bộ', icon: Cookie },
  { id: 'quyen-nguoi-dung', title: '8. Quyền của người dùng', icon: UserCheck },
  { id: 'hoc-sinh', title: '9. Bảo vệ trẻ vị thành niên & Học sinh', icon: GraduationCap },
  { id: 'thay-doi-lien-he', title: '10. Thay đổi chính sách & Kênh liên hệ', icon: Mail },
];

export default function PrivacyPolicyPage() {
  const [activeSection, setActiveSection] = useState('tong-quan');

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
        <div className="absolute top-10 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-mono text-slate-400 mb-6">
            <Link href="/" className="hover:text-[#E8B84B] transition-colors">
              Trang chủ
            </Link>
            <ChevronRight size={12} />
            <span className="text-[#E8B84B]">Chính sách bảo mật</span>
          </nav>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B] text-xs font-mono mb-4">
                <ShieldCheck size={14} />
                <span>BẢO MẬT &amp; QUYỀN RIÊNG TƯ / PRIVACY POLICY</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-3">
                Chính Sách Bảo Mật
              </h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
                LensMath cam kết tôn trọng, bảo vệ thông tin cá nhân và dữ liệu học thuật của bạn. 
                Văn bản này làm rõ cách chúng tôi thu thập, sử dụng, tuân thủ chính sách dữ liệu Google OAuth và bảo mật thông tin người dùng.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 p-4 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-sm text-xs text-slate-300 w-full md:w-auto min-w-[240px]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Phiên bản hiệu lực: <strong>v1.3</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <RefreshCw size={13} className="text-[#E8B84B]" />
                <span>Cập nhật: <strong>05/10/2026</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Lock size={13} className="text-sky-400" />
                <span>Google API Limited Use Compliant</span>
              </div>
            </div>
          </div>

          {/* Quick Highlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/10">
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <KeyRound className="w-5 h-5 text-[#E8B84B] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Mã hóa an toàn</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Mật khẩu và dữ liệu được mã hóa chuẩn HTTPS / TLS 1.3 và thuật toán bảo mật cao cấp.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <FileCheck2 className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Tuân thủ Google API</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Tuân thủ đầy đủ Google API Services User Data Policy bao gồm yêu cầu Limited Use.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
              <UserCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Toàn quyền dữ liệu</h4>
                <p className="text-xs text-slate-400 leading-relaxed">Bạn có thể ngắt kết nối Google hoặc yêu cầu xóa dữ liệu cá nhân bất kỳ lúc nào.</p>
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
                Mục lục chính sách
              </h3>
              <nav className="flex flex-col gap-1.5">
                {SECTIONS.map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => scrollTo(sec.id)}
                      className={`text-left text-xs py-2 px-3 rounded-lg transition-all flex items-center gap-2.5 ${
                        isActive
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
                <span>Cần hỗ trợ về quyền riêng tư &amp; dữ liệu?</span>
                <a
                  href="mailto:eyeflazh@gmail.com"
                  className="text-[#E8B84B] hover:underline flex items-center gap-1.5 font-medium"
                >
                  <Mail size={13} />
                  eyeflazh@gmail.com
                </a>
              </div>
            </div>
          </aside>

          {/* Policy Document Content */}
          <div className="lg:col-span-8 flex flex-col gap-10">
            
            {/* 1. Tổng quan */}
            <section id="tong-quan" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B]">
                  <ShieldCheck size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">1. Tổng quan &amp; Cam kết bảo mật</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Chào mừng bạn đến với <strong>LensMath</strong> (gọi tắt là &ldquo;chúng tôi&rdquo;, &ldquo;Nền tảng&rdquo; hoặc &ldquo;LensMath Project&rdquo;). Chúng tôi cung cấp không gian học tập, chia sẻ kiến thức toán học trực quan kết hợp nghệ thuật thị giác, hỗ trợ trình biên soạn KaTeX/LaTeX và diễn đàn thảo luận mở.
                </p>
                <p>
                  Chính sách bảo mật này giải thích cách LensMath thu thập, xử lý, lưu trữ và bảo vệ dữ liệu khi bạn truy cập website hoặc sử dụng bất kỳ dịch vụ nào của chúng tôi. Bằng việc truy cập hoặc đăng ký tài khoản tại LensMath, bạn xác nhận rằng mình đã đọc, hiểu và đồng ý với các nội dung được quy định trong chính sách này.
                </p>
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200/90 text-xs">
                  <strong>Cam kết cốt lõi:</strong> Chúng tôi chỉ thu thập các dữ liệu thực sự cần thiết nhằm phục vụ trải nghiệm học tập và tương tác của bạn. LensMath tuyệt đối <strong>không bán, không trao đổi thương mại dữ liệu cá nhân</strong> cho bất kỳ đối tác tiếp thị của bên thứ ba nào.
                </div>
              </div>
            </section>

            {/* 2. Thu thập */}
            <section id="thu-thap" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-sky-400/10 border border-sky-400/30 text-sky-400">
                  <Database size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">2. Thông tin chúng tôi thu thập</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>Chúng tôi phân loại các thông tin thu thập thành ba nhóm chính:</p>
                
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                    <h4 className="font-semibold text-white text-sm mb-1 text-[#E8B84B]">a. Dữ liệu tài khoản trực tiếp do bạn cung cấp</h4>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                      <li><strong>Tên tài khoản (Username):</strong> Để định danh bạn trong hệ thống và hiển thị trên các bài viết, bình luận.</li>
                      <li><strong>Địa chỉ Email:</strong> Dùng để xác thực tài khoản, nhận liên kết đặt lại mật khẩu và các thông báo hệ thống quan trọng.</li>
                      <li><strong>Mật khẩu đã được mã hóa:</strong> Chúng tôi chỉ lưu chuỗi băm (hash) bảo mật qua Bcrypt, không bao giờ lưu trữ mật khẩu ở dạng văn bản thô.</li>
                      <li><strong>Thông tin hồ sơ bổ sung (tùy chọn):</strong> Ảnh đại diện (avatar), tiểu sử (bio), liên kết mạng xã hội hoặc trường học/đơn vị công tác.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                    <h4 className="font-semibold text-white text-sm mb-1 text-sky-400">b. Dữ liệu tương tác và nội dung học thuật</h4>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                      <li>Các bài viết blog toán học, công thức LaTeX, bản thảo nháp trong trình soạn thảo KaTeX.</li>
                      <li>Câu hỏi thảo luận, câu trả lời, bình luận phân tầng, lượt thích (upvote/reaction) và báo cáo vi phạm nội dung.</li>
                      <li>Điểm tín nhiệm cộng đồng (Credit Points), huy hiệu danh dự và thứ hạng trên Leaderboard.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                    <h4 className="font-semibold text-white text-sm mb-1 text-emerald-400">c. Dữ liệu kỹ thuật &amp; An ninh hệ thống tự động</h4>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                      <li>Địa chỉ IP, loại trình duyệt, phiên bản hệ điều hành và thông tin thiết bị.</li>
                      <li>Nhật ký truy cập (Log files), thời gian tương tác và mã định danh phiên làm việc.</li>
                      <li>Dữ liệu đánh giá điểm tin cậy chống bot tự động thông qua <strong>Google reCAPTCHA v3</strong> để ngăn chặn tấn công DDoS, spam đăng ký và brute force.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Chính sách dữ liệu Google & Limited Use (MANDATORY FOR GOOGLE VERIFICATION) */}
            <section id="google-data-policy" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/60 border border-[#E8B84B]/40 shadow-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/20 border border-[#E8B84B]/50 text-[#E8B84B]">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">3. Chính sách Dữ liệu Người dùng Google API &amp; Limited Use</h2>
                  <span className="text-xs text-[#E8B84B] font-mono">Google API Services User Data Policy Compliance</span>
                </div>
              </div>
              
              <div className="space-y-4 text-sm text-slate-200 leading-relaxed">
                <p>
                  Khi bạn sử dụng tính năng <strong>&ldquo;Đăng nhập bằng Google&rdquo; (Google Sign-In / Google OAuth)</strong> trên LensMath, ứng dụng của chúng tôi sẽ yêu cầu quyền truy cập vào các phạm vi (scopes) cơ bản sau:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <code className="text-[#E8B84B] font-mono block mb-1">openid</code>
                    <p className="text-slate-300">Xác thực danh tính người dùng bảo mật qua OpenID Connect standard.</p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <code className="text-sky-400 font-mono block mb-1">.../auth/userinfo.email</code>
                    <p className="text-slate-300">Thu nhận địa chỉ email của bạn để tạo tài khoản và gửi thông báo.</p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/30 border border-white/10">
                    <code className="text-emerald-400 font-mono block mb-1">.../auth/userinfo.profile</code>
                    <p className="text-slate-300">Thu nhận tên hiển thị và ảnh đại diện (avatar) công khai từ hồ sơ Google.</p>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <h4 className="font-semibold text-white text-sm">Cách LensMath sử dụng, lưu trữ và bảo vệ dữ liệu Google của bạn:</h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                    <li><strong>Mục đích duy nhất:</strong> Dữ liệu từ Google chỉ được sử dụng để xác thực danh tính phiên đăng nhập, tạo tài khoản người dùng tương ứng trên LensMath và hiển thị ảnh đại diện/tên người dùng khi bạn đăng bài viết hoặc bình luận.</li>
                    <li><strong>Không bán hoặc chia sẻ thương mại:</strong> Chúng tôi <strong>không bao giờ bán, cho thuê hoặc chuyển nhượng</strong> dữ liệu thu nhận từ Google API cho bất kỳ bên thứ ba, mạng lưới quảng cáo, hoặc sàn giao dịch dữ liệu nào.</li>
                    <li><strong>Không sử dụng để huấn luyện AI/ML tổng quát:</strong> Dữ liệu nhận được từ Google API tuyệt đối <strong>không được sử dụng để phát triển, huấn luyện hoặc tinh chỉnh (fine-tune) bất kỳ mô hình trí tuệ nhân tạo (AI) hay học máy (Machine Learning) tổng quát nào</strong>.</li>
                    <li><strong>Không cho phép con người đọc dữ liệu:</strong> Không nhân viên hay cá nhân nào được phép đọc dữ liệu người dùng Google của bạn, trừ trường hợp có sự đồng ý rõ ràng của bạn, để phục vụ mục đích an ninh bảo mật điều tra gian lận, hoặc theo yêu cầu cưỡng chế hợp pháp của cơ quan pháp luật.</li>
                  </ul>
                </div>

                {/* REQUIRED GOOGLE LIMITED USE STATEMENT BOX */}
                <div className="p-4 rounded-xl bg-[#0E1524] border border-[#E8B84B]/40 text-xs text-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-[#E8B84B] font-bold">
                    <ShieldCheck size={16} />
                    <span>Cam kết tuân thủ chính sách Limited Use của Google (English &amp; Tiếng Việt):</span>
                  </div>
                  <p className="italic text-slate-300 border-l-2 border-[#E8B84B] pl-3 py-1 font-mono text-[11px] leading-relaxed">
                    &ldquo;LensMath&apos;s use and transfer to any other app of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-[#E8B84B] underline">Google API Services User Data Policy</a>, including the Limited Use requirements.&rdquo;
                  </p>
                  <p className="text-slate-400 text-xs">
                    (Việc LensMath sử dụng và chuyển giao thông tin nhận được từ Google API cho bất kỳ ứng dụng nào khác sẽ tuân thủ Chính sách dữ liệu người dùng của Dịch vụ Google API, bao gồm các yêu cầu về Sử dụng hạn chế - Limited Use).
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 text-xs text-slate-300">
                  <span>Bạn có thể thu hồi quyền truy cập Google của LensMath bất kỳ lúc nào tại:</span>
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8B84B] transition-colors whitespace-nowrap font-medium"
                  >
                    Google Account Permissions
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </section>

            {/* 4. Mục đích */}
            <section id="muc-dich" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-400">
                  <Eye size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">4. Mục đích sử dụng dữ liệu</h2>
              </div>
              <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                <p>LensMath sử dụng thông tin của bạn cho các mục đích chính sau đây:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <h5 className="font-semibold text-white text-xs mb-1">Cung cấp và duy trì dịch vụ</h5>
                    <p className="text-xs text-slate-400">Xác thực đăng nhập, lưu trữ bài toán, render chuẩn xác công thức KaTeX và quản lý kho nháp.</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <h5 className="font-semibold text-white text-xs mb-1">Tương tác cộng đồng</h5>
                    <p className="text-xs text-slate-400">Cho phép hỏi đáp, trả lời giải thuật, gửi thông báo khi có người phản hồi bài viết của bạn.</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <h5 className="font-semibold text-white text-xs mb-1">Đảm bảo an toàn và bảo mật</h5>
                    <p className="text-xs text-slate-400">Phát hiện và ngăn chặn hành vi xâm nhập, spam bình luận, gian lận điểm tín nhiệm và phá hoại hệ thống.</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <h5 className="font-semibold text-white text-xs mb-1">Giao tiếp và hỗ trợ kỹ thuật</h5>
                    <p className="text-xs text-slate-400">Gửi email xác thực tài khoản, khôi phục mật khẩu hoặc phản hồi yêu cầu trợ giúp từ người dùng.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Chia sẻ */}
            <section id="chia-se" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-400">
                  <Share2 size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">5. Chia sẻ và tiết lộ thông tin</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Chúng tôi chỉ chia sẻ dữ liệu trong phạm vi tối thiểu với các nhà cung cấp dịch vụ hạ tầng uy tín nhằm vận hành hệ thống:
                </p>
                <ul className="list-disc pl-5 space-y-2 text-xs text-slate-300">
                  <li><strong>Dịch vụ lưu trữ &amp; Đám mây:</strong> Cơ sở dữ liệu và máy chủ ứng dụng được đặt tại các trung tâm dữ liệu đạt chuẩn bảo mật quốc tế.</li>
                  <li><strong>Lưu trữ hình ảnh Cloudinary:</strong> Ảnh minh họa bài viết toán học hoặc avatar người dùng được lưu trữ và tối ưu hóa qua Cloudinary CDN.</li>
                  <li><strong>Google OAuth:</strong> Nếu bạn chọn đăng nhập bằng Google, Google sẽ chia sẻ tên, địa chỉ email và ảnh đại diện cơ bản theo sự đồng ý của bạn.</li>
                  <li><strong>Google reCAPTCHA v3:</strong> Được tích hợp để phòng chống gian lận và tự động hóa độc hại theo Chính sách bảo mật của Google.</li>
                  <li><strong>Yêu cầu pháp lý:</strong> LensMath có thể buộc phải cung cấp thông tin trong trường hợp có yêu cầu bằng văn bản hợp lệ từ cơ quan pháp luật có thẩm quyền.</li>
                </ul>
              </div>
            </section>

            {/* 6. Bảo mật */}
            <section id="bao-mat" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-emerald-400/10 border border-emerald-400/30 text-emerald-400">
                  <Lock size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">6. Lưu trữ và Bảo mật dữ liệu</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>Chúng tôi áp dụng các tiêu chuẩn an ninh thông tin nghiêm ngặt trong thiết kế phần mềm:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex gap-3">
                    <Server className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-semibold text-white text-xs mb-1">Mã hóa toàn diện (In-Transit &amp; Rest)</h5>
                      <p className="text-xs text-slate-400">100% kết nối được bảo vệ qua giao thức HTTPS / TLS 1.3 với chứng chỉ mã hóa nghiêm ngặt.</p>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex gap-3">
                    <KeyRound className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-semibold text-white text-xs mb-1">Băm mật khẩu an toàn</h5>
                      <p className="text-xs text-slate-400">Sử dụng thuật toán băm khóa đa vòng (Bcrypt) với muối ngẫu nhiên (salt).</p>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  Mặc dù chúng tôi nỗ lực tối đa để áp dụng các biện pháp bảo vệ tốt nhất, không có phương thức truyền dữ liệu qua Internet hay phương thức lưu trữ điện tử nào là an toàn tuyệt đối 100%. Bạn cũng có trách nhiệm tự bảo mật mật khẩu của chính mình.
                </p>
              </div>
            </section>

            {/* 7. Cookies */}
            <section id="cookies" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-400">
                  <Cookie size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">7. Cookie &amp; Lưu trữ cục bộ</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  LensMath sử dụng Cookies và LocalStorage trên trình duyệt của bạn với các mục đích cụ thể sau:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li><strong>Cookie xác thực phiên (Authentication Tokens):</strong> Duy trì trạng thái đăng nhập của bạn một cách an toàn giữa các trang.</li>
                  <li><strong>LocalStorage tùy chọn giao diện:</strong> Ghi nhớ sở thích cấu hình trình soạn thảo LaTeX, kích thước font hoặc trạng thái bảng điều khiển.</li>
                  <li><strong>Bản nháp tự động (Auto-save drafts):</strong> Giữ an toàn nội dung công thức bạn đang gõ dở trên máy cá nhân để tránh mất dữ liệu khi mất kết nối mạng.</li>
                </ul>
              </div>
            </section>

            {/* 8. Quyền người dùng */}
            <section id="quyen-nguoi-dung" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-sky-400/10 border border-sky-400/30 text-sky-400">
                  <UserCheck size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">8. Quyền của người dùng</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>Bạn giữ đầy đủ quyền kiểm soát đối với thông tin cá nhân của mình tại LensMath:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="font-semibold text-white block mb-1">1. Quyền truy cập &amp; Cập nhật</span>
                    <span className="text-slate-400">Bạn có thể chỉnh sửa thông tin hồ sơ, avatar, bio bất kỳ lúc nào tại trang Cài đặt tài khoản.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="font-semibold text-white block mb-1">2. Quyền xóa dữ liệu (Right to be Forgotten)</span>
                    <span className="text-slate-400">Bạn có quyền yêu cầu xóa vĩnh viễn tài khoản và ẩn danh toàn bộ các bài thảo luận đã đóng góp.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="font-semibold text-white block mb-1">3. Quyền quản lý nội dung bài viết</span>
                    <span className="text-slate-400">Bạn có thể chỉnh sửa, gỡ bài viết blog hoặc chuyển đổi trạng thái hiển thị công khai/riêng tư.</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-white/[0.02] border border-white/5">
                    <span className="font-semibold text-white block mb-1">4. Quyền từ chối nhận email</span>
                    <span className="text-slate-400">Dễ dàng tắt các email thông báo hoạt động hoặc bản tin tóm tắt hàng tuần trong phần thiết lập.</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 9. Học sinh */}
            <section id="hoc-sinh" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-purple-400/10 border border-purple-400/30 text-purple-400">
                  <GraduationCap size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">9. Bảo vệ trẻ vị thành niên &amp; Học sinh</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  LensMath là nền tảng học thuật lành mạnh hướng đến học sinh, sinh viên và người đam mê toán học. Chúng tôi đặc biệt chú trọng bảo vệ người học nhỏ tuổi:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  <li>Không chủ đích thu thập thông tin nhạy cảm của người dùng dưới độ tuổi quy định.</li>
                  <li>Áp dụng bộ lọc kiểm duyệt ngôn từ thù địch, độc hại và bảo vệ môi trường thảo luận học đường trong sáng.</li>
                  <li>Nếu phụ huynh hoặc người giám hộ phát hiện tài khoản con em mình có bất kỳ vấn đề nào cần can thiệp, hãy gửi email trực tiếp cho chúng tôi để được xử lý ngay lập tức.</li>
                </ul>
              </div>
            </section>

            {/* 10. Thay đổi & Liên hệ */}
            <section id="thay-doi-lien-he" className="scroll-mt-28 p-6 sm:p-8 rounded-2xl bg-[#141D30]/40 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B]">
                  <Mail size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">10. Thay đổi chính sách &amp; Kênh liên hệ</h2>
              </div>
              <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
                <p>
                  Chúng tôi có thể định kỳ cập nhật Chính sách bảo mật này để phù hợp với sự phát triển của tính năng ứng dụng hoặc thay đổi quy định pháp lý. Khi có cập nhật quan trọng, chúng tôi sẽ thông báo nổi bật trên website hoặc gửi email đến bạn.
                </p>
                <div className="p-5 rounded-xl bg-gradient-to-r from-amber-500/10 via-[#1E2A45] to-sky-500/10 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="font-bold text-white text-sm mb-1">Bạn có câu hỏi hoặc yêu cầu về dữ liệu cá nhân?</h4>
                    <p className="text-xs text-slate-300">Đội ngũ quản trị LensMath sẵn sàng tiếp nhận và giải đáp mọi băn khoăn của bạn qua email:</p>
                  </div>
                  <a
                    href="mailto:eyeflazh@gmail.com"
                    className="btn btn-primary px-5 py-2.5 text-xs whitespace-nowrap"
                  >
                    eyeflazh@gmail.com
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
