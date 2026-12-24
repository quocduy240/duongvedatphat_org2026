import type {
  BookingNotificationEmailPayload,
  EmailPort,
  EmailSendResult,
} from '../../domain/repositories';

export function escapeHtml(input: string | null | undefined): string {
  if (!input) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVnd(amount: number): string {
  return `${Math.floor(amount).toLocaleString('vi-VN')} VNĐ`;
}

export function parseEmailRecipients(to: string | string[]): string[] {
  const rawList = Array.isArray(to) ? to : to.split(/[,;]+/);
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const item of rawList) {
    const cleaned = item.trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      seen.add(cleaned);
      valid.push(cleaned);
    }
  }
  return valid;
}

export function renderBookingNotificationEmail(payload: BookingNotificationEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const roomLabel =
    payload.roomPreference === 'single' ? 'Phòng đơn riêng (phụ thu khách sạn)' : 'Ở ghép theo đoàn';
  const subject = `[Đường Về Đất Phật] Phiếu ghi danh mới ${payload.bookingCode} – ${payload.contactName} (${payload.pilgrimCount} người)`;

  const text = [
    'Kính gửi Ban Tổ Chức (Thanh Cư Sĩ & Ban Điều Hành),',
    '',
    'Hệ thống duongvedatphat.org vừa ghi nhận một Phiếu ghi danh hành hương mới:',
    `- Mã giữ chỗ: ${payload.bookingCode}`,
    `- Họ tên / Pháp danh: ${payload.contactName}`,
    `- Số điện thoại / Zalo: ${payload.contactPhone}`,
    payload.contactEmail ? `- Email khách: ${payload.contactEmail}` : null,
    `- Số lượng đồng đạo: ${payload.pilgrimCount} người`,
    `- Nhu cầu phòng nghỉ: ${roomLabel}`,
    `- Tổng chi phí trọn gói: ${formatVnd(payload.totalAmountVnd)}`,
    `- Đợt 1 (Đặt cọc xuất vé & Visa): ${formatVnd(payload.phase1RequiredVnd)}`,
    `- Đợt 2 (Hoàn tất trước ${payload.phase2DeadlineDate}): ${formatVnd(payload.phase2RequiredVnd)}`,
    payload.passportStatusNote ? `- Tình trạng hộ chiếu: ${payload.passportStatusNote}` : null,
    payload.specialNote ? `- Ghi chú riêng: ${payload.specialNote}` : null,
    `- Thời điểm gửi: ${payload.createdAtIso}`,
    '',
    'Quý Cư Sĩ có thể đăng nhập https://duongvedatphat.org/admin để xác nhận đơn và ghi nhận thanh toán.',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const html = `<!doctype html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2A1E17;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E4D9C8;border-radius:10px;overflow:hidden;">
    <div style="background:#6E2220;color:#FAF7F2;padding:20px 24px;">
      <p style="margin:0;font-size:12px;letter-spacing:0.06em;color:#DFB262;">DUONGVEDATPHAT.ORG · HÀNH HƯƠNG ẤN ĐỘ – NEPAL 2026</p>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;">Phiếu Ghi Danh Hành Hương Mới</h1>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Kính gửi <strong>Ban Tổ Chức (Thanh Cư Sĩ &amp; Ban Điều Hành)</strong>, hệ thống vừa ghi nhận hồ sơ đăng ký mới từ trang web:</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;width:40%;">Mã giữ chỗ</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;font-weight:700;color:#6E2220;">${escapeHtml(payload.bookingCode)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Họ tên / Pháp danh</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;font-weight:600;">${escapeHtml(payload.contactName)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Điện thoại / Zalo</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;font-weight:600;">${escapeHtml(payload.contactPhone)}</td></tr>
        ${payload.contactEmail ? `<tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Email</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${escapeHtml(payload.contactEmail)}</td></tr>` : ''}
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Số lượng đăng ký</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${payload.pilgrimCount} người</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Phòng nghỉ</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${escapeHtml(roomLabel)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Tổng chi phí</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;font-weight:700;">${escapeHtml(formatVnd(payload.totalAmountVnd))}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Đợt 1 / Đợt 2</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${escapeHtml(formatVnd(payload.phase1RequiredVnd))} / ${escapeHtml(formatVnd(payload.phase2RequiredVnd))} (trước ${escapeHtml(payload.phase2DeadlineDate)})</td></tr>
        ${payload.passportStatusNote ? `<tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Hộ chiếu</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${escapeHtml(payload.passportStatusNote)}</td></tr>` : ''}
        ${payload.specialNote ? `<tr><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;color:#7A6A5F;">Ghi chú riêng</td><td style="padding:8px 0;border-bottom:1px solid #E4D9C8;">${escapeHtml(payload.specialNote)}</td></tr>` : ''}
      </table>
      <p style="margin:20px 0 0;font-size:13px;color:#57473D;">Đăng nhập trang quản trị tại <a href="https://duongvedatphat.org/admin" style="color:#6E2220;font-weight:600;">duongvedatphat.org/admin</a> để theo dõi và cập nhật thanh toán.</p>
    </div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

export function renderAdminOtpEmail(params: {
  fullName: string;
  otpCode: string;
  expiresMinutes: number;
}): { subject: string; html: string; text: string } {
  const subject = `[Đường Về Đất Phật] Mã xác thực Gmail quản trị: ${params.otpCode}`;
  const text = [
    `Xin chào ${params.fullName},`,
    '',
    `Mã xác thực Gmail chính chủ (6 chữ số) cho lần đăng nhập quản trị đầu tiên tại duongvedatphat.org là: ${params.otpCode}`,
    '',
    `Mã có hiệu lực trong ${params.expiresMinutes} phút và chỉ dùng một lần. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2A1E17;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E4D9C8;border-radius:10px;overflow:hidden;">
    <div style="background:#6E2220;color:#FAF7F2;padding:18px 24px;">
      <p style="margin:0;font-size:12px;color:#DFB262;">XÁC THỰC QUẢN TRỊ · DUONGVEDATPHAT.ORG</p>
      <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;">Mã xác thực Gmail 6 chữ số</h1>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Xin chào <strong>${escapeHtml(params.fullName)}</strong>,</p>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#57473D;">Để hoàn tất kích hoạt tài khoản quản trị lần đầu và thiết lập mật khẩu mới, vui lòng nhập mã xác thực 6 chữ số dưới đây:</p>
      <div style="text-align:center;padding:18px;background:#F2EBE0;border:1px solid #E4D9C8;border-radius:8px;font-size:32px;font-weight:700;letter-spacing:0.25em;color:#6E2220;">
        ${escapeHtml(params.otpCode)}
      </div>
      <p style="margin:18px 0 0;font-size:13px;color:#7A6A5F;line-height:1.5;">Mã có hiệu lực trong <strong>${params.expiresMinutes} phút</strong> và chỉ sử dụng một lần. Nếu bạn không thực hiện đăng nhập, vui lòng bỏ qua email này.</p>
    </div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

export class WorkersEmailAdapter implements EmailPort {
  constructor(
    private readonly config: {
      resendApiKey?: string;
      brevoApiKey?: string;
      fromAddress: string;
    }
  ) {}

  isConfigured(): boolean {
    return Boolean(this.config.resendApiKey || this.config.brevoApiKey);
  }

  private async sendRawEmail(params: {
    to: string | string[];
    subject: string;
    html: string;
    text: string;
  }): Promise<EmailSendResult> {
    const recipients = parseEmailRecipients(params.to);
    if (recipients.length === 0) {
      return {
        sent: false,
        provider: 'none',
        error: 'Không có địa chỉ email người nhận hợp lệ.',
      };
    }

    if (this.config.resendApiKey) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.config.fromAddress,
          to: recipients,
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      if (!response.ok) {
        const errText = await response.text();
        return { sent: false, provider: 'resend', error: `Resend HTTP ${response.status}: ${errText}` };
      }
      return { sent: true, provider: 'resend' };
    }

    if (this.config.brevoApiKey) {
      const fromMatch = /^(.*?)<([^>]+)>$/.exec(this.config.fromAddress);
      const senderName = fromMatch ? fromMatch[1].trim() : 'Đường Về Đất Phật';
      const senderEmail = fromMatch ? fromMatch[2].trim() : this.config.fromAddress;

      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': this.config.brevoApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: recipients.map((email) => ({ email })),
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
        }),
      });
      if (!response.ok) {
        const errText = await response.text();
        return { sent: false, provider: 'brevo', error: `Brevo HTTP ${response.status}: ${errText}` };
      }
      return { sent: true, provider: 'brevo' };
    }

    return {
      sent: false,
      provider: 'none',
      error: 'Chưa cấu hình RESEND_API_KEY hoặc BREVO_API_KEY trong Cloudflare Secrets.',
    };
  }

  async sendBookingNotification(
    payload: BookingNotificationEmailPayload
  ): Promise<EmailSendResult> {
    const rendered = renderBookingNotificationEmail(payload);
    return this.sendRawEmail({
      to: payload.toEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
  }

  async sendAdminLoginOtp(params: {
    toEmail: string;
    fullName: string;
    otpCode: string;
    expiresMinutes: number;
  }): Promise<EmailSendResult> {
    const rendered = renderAdminOtpEmail({
      fullName: params.fullName,
      otpCode: params.otpCode,
      expiresMinutes: params.expiresMinutes,
    });
    return this.sendRawEmail({
      to: params.toEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
  }
}
