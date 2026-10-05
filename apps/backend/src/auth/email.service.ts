import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { google, gmail_v1 } from 'googleapis';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private gmail: gmail_v1.Gmail | null = null;
  private transporter: nodemailer.Transporter | null = null;
  private readonly fromAddress: string;
  private readonly frontendUrl: string;

  constructor(private configService: ConfigService) {
    const rawFrontend = this.configService.get<string>('FRONTEND_URL');
    this.frontendUrl = rawFrontend ? rawFrontend.split(',')[0].trim() : 'http://localhost:3000';

    // 1. Gmail REST API (OAuth2 qua HTTPS Port 443 - không bị chặn trên Render)
    const gmailClientId     = this.configService.get<string>('GMAIL_CLIENT_ID');
    const gmailClientSecret = this.configService.get<string>('GMAIL_CLIENT_SECRET');
    const gmailRefreshToken = this.configService.get<string>('GMAIL_REFRESH_TOKEN');
    const gmailUser         = this.configService.get<string>('GMAIL_USER') || this.configService.get<string>('SMTP_EMAIL');

    // 2. SMTP Legacy fallback (Cổng 587/465)
    const smtpEmail    = this.configService.get<string>('SMTP_EMAIL');
    const smtpPassword = this.configService.get<string>('SMTP_PASSWORD');
    const smtpPort     = parseInt(this.configService.get<string>('SMTP_PORT') || '587', 10);
    const smtpHost     = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';

    const senderEmail = gmailUser || smtpEmail;
    this.fromAddress = senderEmail
      ? `LensMath <${senderEmail}>`
      : 'LensMath <noreply@lensmath.com>';

    if (gmailClientId && gmailClientSecret && gmailRefreshToken && senderEmail) {
      try {
        const oauth2Client = new google.auth.OAuth2(
          gmailClientId,
          gmailClientSecret,
          'https://developers.google.com/oauthplayground',
        );
        oauth2Client.setCredentials({ refresh_token: gmailRefreshToken });
        this.gmail = google.gmail({ version: 'v1', auth: oauth2Client });
        this.logger.log(`[EmailService] ✅ Gmail REST API ready via HTTPS port 443 (${senderEmail})`);
      } catch (err: any) {
        this.logger.error('[EmailService] ❌ Failed to initialize Gmail REST API:', err.message);
      }
    } else if (smtpEmail && smtpPassword) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpEmail, pass: smtpPassword },
        family: 4, // Bắt buộc IPv4
        connectionTimeout: 15000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      } as nodemailer.TransportOptions);

      this.transporter.verify((err) => {
        if (err) {
          this.logger.error('[EmailService] ❌ Gmail SMTP connection failed:', err.message);
        } else {
          this.logger.log(`[EmailService] ✅ Gmail SMTP ready (${smtpEmail}:${smtpPort})`);
        }
      });
    } else {
      this.logger.warn('[EmailService] ⚠️  No Gmail OAuth2 or SMTP configured. Falling back to console logs.');
    }
  }

  // ─── Base HTML Template ───────────────────────────────────────────────────────
  private baseTemplate(content: string): string {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>LensMath</title>
</head>
<body style="margin:0;padding:0;background-color:#0f1623;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0f1623;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1E2A45 0%,#141D30 100%);border-radius:16px 16px 0 0;padding:32px 40px;text-align:center;">
              <div>
                <span style="font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">
                  Lens<span style="color:#f59e0b;">Math</span>
                </span>
              </div>
              <div style="margin-top:8px;">
                <span style="display:inline-block;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#fbbf24;font-size:11px;font-weight:600;letter-spacing:1px;padding:3px 12px;border-radius:20px;text-transform:uppercase;">
                  Nơi giao thoa giữa Toán học &amp; Nghệ thuật
                </span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:40px;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;border-radius:0 0 16px 16px;border:1px solid #e2e8f0;border-top:none;padding:24px 40px;text-align:center;">
              <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;">
                Email này được gửi tự động từ hệ thống LensMath. Vui lòng không trả lời email này.
              </p>
              <p style="margin:0;font-size:12px;color:#cbd5e1;">
                &copy; ${new Date().getFullYear()} LensMath. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // ─── CTA Button ───────────────────────────────────────────────────────────────
  private ctaButton(url: string, label: string, color = '#f59e0b'): string {
    const textColor = color === '#f59e0b' ? '#1e1e1e' : '#ffffff';
    return `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
        <tr>
          <td align="center">
            <a href="${url}" target="_blank"
               style="display:inline-block;background:${color};color:${textColor};font-weight:700;font-size:15px;text-decoration:none;padding:14px 36px;border-radius:10px;letter-spacing:0.3px;">
              ${label}
            </a>
          </td>
        </tr>
      </table>`;
  }

  // ─── URL Fallback Box ─────────────────────────────────────────────────────────
  private urlBox(url: string): string {
    return `
      <div style="background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;padding:14px 18px;margin-top:16px;word-break:break-all;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#94a3b8;letter-spacing:0.8px;text-transform:uppercase;">
          Hoặc copy đường link sau vào trình duyệt:
        </p>
        <a href="${url}" style="font-size:13px;color:#3b82f6;word-break:break-all;">${url}</a>
      </div>`;
  }

  // ─── Warning Box ─────────────────────────────────────────────────────────────
  private warningBox(text: string): string {
    return `
      <div style="background:#fffbeb;border-left:4px solid #f59e0b;border-radius:0 8px 8px 0;padding:12px 16px;margin-top:20px;">
        <p style="margin:0;font-size:13px;color:#92400e;">&#9888;&#65039; ${text}</p>
      </div>`;
  }

  // ─── Divider ─────────────────────────────────────────────────────────────────
  private divider(): string {
    return `<hr style="border:none;border-top:1px solid #e2e8f0;margin:28px 0;" />`;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  //  PUBLIC SEND METHODS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Gửi email xác thực tài khoản sau khi đăng ký thủ công
   */
  async sendVerificationEmail(to: string, username: string, verifyUrl: string): Promise<void> {
    const subject = '[LensMath] Xác thực địa chỉ email của bạn';

    const content = `
      <h2 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#1e293b;">Chào mừng đến với LensMath! &#127881;</h2>
      <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.7;">
        Xin chào <strong style="color:#1e293b;">${username}</strong>,<br/>
        Cảm ơn bạn đã đăng ký tài khoản LensMath. Để hoàn tất quá trình đăng ký và bắt đầu khám phá cộng đồng Toán học, vui lòng xác thực địa chỉ email của bạn.
      </p>

      ${this.ctaButton(verifyUrl, 'Xác thực tài khoản ngay')}

      ${this.urlBox(verifyUrl)}
      ${this.warningBox('Liên kết xác thực này chỉ có hiệu lực trong <strong>24 giờ</strong>. Nếu bạn không đăng ký tài khoản LensMath, vui lòng bỏ qua email này.')}

      ${this.divider()}
      <p style="margin:0;font-size:13px;color:#94a3b8;text-align:center;">
        Nếu nút không hoạt động, hãy copy đường link ở trên và dán vào thanh địa chỉ trình duyệt.
      </p>
    `;

    await this.send(to, subject, this.baseTemplate(content), verifyUrl);
  }

  /**
   * Gửi email yêu cầu đặt lại mật khẩu
   */
  async sendPasswordResetEmail(to: string, username: string, resetUrl: string): Promise<void> {
    const subject = '[LensMath] Yêu cầu đặt lại mật khẩu';

    const content = `
      <h2 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#1e293b;">Đặt lại mật khẩu</h2>
      <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.7;">
        Xin chào <strong style="color:#1e293b;">${username}</strong>,<br/>
        Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản LensMath liên kết với địa chỉ email này. Nhấn vào nút bên dưới để tạo mật khẩu mới.
      </p>

      ${this.ctaButton(resetUrl, 'Đặt lại mật khẩu', '#3b82f6')}

      ${this.urlBox(resetUrl)}
      ${this.warningBox('Liên kết đặt lại mật khẩu này chỉ có hiệu lực trong <strong>1 giờ</strong>. Nếu bạn không yêu cầu đặt lại mật khẩu, tài khoản của bạn vẫn an toàn — hãy bỏ qua email này.')}

      ${this.divider()}
      <div style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:0 8px 8px 0;padding:12px 16px;">
        <p style="margin:0;font-size:13px;color:#991b1b;">
          &#128737;&#65039; Vì lý do bảo mật, <strong>đừng chia sẻ liên kết này với bất kỳ ai</strong>, kể cả đội ngũ hỗ trợ LensMath.
        </p>
      </div>
    `;

    await this.send(to, subject, this.baseTemplate(content), resetUrl);
  }

  /**
   * Gửi email chào mừng sau khi xác thực email thành công hoặc đăng ký qua Google lần đầu
   */
  async sendWelcomeEmail(to: string, username: string): Promise<void> {
    const subject = '[LensMath] Chào mừng bạn đến với cộng đồng!';
    const dashboardUrl = `${this.frontendUrl}/`;

    const content = `
      <h2 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#1e293b;">Tài khoản đã sẵn sàng! &#128640;</h2>
      <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.7;">
        Xin chào <strong style="color:#1e293b;">${username}</strong>,<br/>
        Tài khoản LensMath của bạn đã được xác thực thành công. Bạn giờ có thể tham gia thảo luận, đặt câu hỏi và chia sẻ kiến thức Toán học với cộng đồng!
      </p>

      <!-- Feature highlights -->
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr>
          <td style="width:33%;padding:12px;text-align:center;vertical-align:top;">
            <div style="font-size:28px;margin-bottom:8px;">&#128208;</div>
            <div style="font-size:13px;font-weight:600;color:#1e293b;">Toán học trực quan</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Hỗ trợ LaTeX chuẩn xác</div>
          </td>
          <td style="width:33%;padding:12px;text-align:center;vertical-align:top;">
            <div style="font-size:28px;margin-bottom:8px;">&#128172;</div>
            <div style="font-size:13px;font-weight:600;color:#1e293b;">Cộng đồng sôi nổi</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Hỏi đáp &amp; thảo luận</div>
          </td>
          <td style="width:33%;padding:12px;text-align:center;vertical-align:top;">
            <div style="font-size:28px;margin-bottom:8px;">&#9999;&#65039;</div>
            <div style="font-size:13px;font-weight:600;color:#1e293b;">Viết blog</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Chia sẻ kiến thức</div>
          </td>
        </tr>
      </table>

      ${this.ctaButton(dashboardUrl, 'Vào trang chính ngay', '#10b981')}

      ${this.divider()}
      <p style="margin:0;font-size:13px;color:#94a3b8;text-align:center;">
        Cần hỗ trợ? Liên hệ với chúng tôi qua <a href="mailto:support@lensmath.com" style="color:#3b82f6;">support@lensmath.com</a>
      </p>
    `;

    await this.send(to, subject, this.baseTemplate(content), dashboardUrl);
  }

  /**
   * Gửi email thông báo mật khẩu đã được đặt lại thành công
   */
  async sendPasswordChangedEmail(to: string, username: string): Promise<void> {
    const subject = '[LensMath] Mật khẩu của bạn đã được thay đổi';
    const changedAt = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const content = `
      <h2 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#1e293b;">Mật khẩu đã được cập nhật</h2>
      <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.7;">
        Xin chào <strong style="color:#1e293b;">${username}</strong>,<br/>
        Mật khẩu tài khoản LensMath của bạn đã được thay đổi thành công vào lúc
        <strong>${changedAt} (GMT+7)</strong>.
      </p>

      <div style="background:#f0fdf4;border-left:4px solid #10b981;border-radius:0 8px 8px 0;padding:14px 18px;margin-bottom:24px;">
        <p style="margin:0;font-size:14px;color:#065f46;">
          &#9989; Nếu đây là bạn, bạn không cần thực hiện thêm bất kỳ hành động nào.
        </p>
      </div>

      <div style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:0 8px 8px 0;padding:14px 18px;">
        <p style="margin:0;font-size:14px;color:#991b1b;">
          &#9888;&#65039; <strong>Nếu đây không phải bạn</strong>, tài khoản của bạn có thể đã bị xâm phạm.
          Vui lòng liên hệ ngay với chúng tôi tại
          <a href="mailto:support@lensmath.com" style="color:#dc2626;">support@lensmath.com</a>.
        </p>
      </div>
    `;

    await this.send(to, subject, this.baseTemplate(content), '');
  }

  // ─── Core Send Method ─────────────────────────────────────────────────────────
  private async send(to: string, subject: string, html: string, fallbackUrl: string): Promise<void> {
    // 1. Ưu tiên Gmail REST API (Port 443 HTTPS)
    if (this.gmail) {
      try {
        const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
        const messageParts = [
          `From: ${this.fromAddress}`,
          `To: ${to}`,
          'Content-Type: text/html; charset=utf-8',
          'MIME-Version: 1.0',
          `Subject: ${utf8Subject}`,
          '',
          html,
        ];
        const raw = Buffer.from(messageParts.join('\r\n'))
          .toString('base64')
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');

        const res = await this.gmail.users.messages.send({
          userId: 'me',
          requestBody: { raw },
        });

        this.logger.log(`[EmailService] ✅ Email sent to ${to} via Gmail REST API (Port 443) | ID: ${res.data.id}`);
        return;
      } catch (err: any) {
        this.logger.error(`[EmailService] ❌ Failed to send to ${to} via Gmail REST API: ${err?.message}`);
        this.logFallback(to, subject, fallbackUrl);
        return;
      }
    }

    // 2. Fallback SMTP (nếu cấu hình SMTP)
    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: this.fromAddress,
          to,
          subject,
          html,
        });
        this.logger.log(`[EmailService] ✅ Email sent to ${to} via SMTP | MessageId: ${info.messageId}`);
      } catch (err: any) {
        this.logger.error(`[EmailService] ❌ Failed to send to ${to} via SMTP: ${err?.message}`);
        this.logFallback(to, subject, fallbackUrl);
      }
      return;
    }

    // 3. Fallback console log (nếu chưa cấu hình email service)
    this.logFallback(to, subject, fallbackUrl);
  }

  // ─── Dev Fallback ─────────────────────────────────────────────────────────────
  private logFallback(to: string, subject: string, url: string): void {
    this.logger.log(`\n${'='.repeat(60)}`);
    this.logger.log(`📧 [EMAIL — DEV FALLBACK]`);
    this.logger.log(`To      : ${to}`);
    this.logger.log(`Subject : ${subject}`);
    if (url) this.logger.log(`URL     : ${url}`);
    this.logger.log(`${'='.repeat(60)}\n`);
  }
}
