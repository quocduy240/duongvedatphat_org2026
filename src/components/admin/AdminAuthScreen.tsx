import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { LotusMark } from '../BuddhistMotifs';
import {
  completeFirstLoginOtp,
  getGoogleOAuthUrl,
  loginAdminPassword,
  resendFirstLoginOtp,
  setupInitialAdmin,
  type AdminAuthStatusResponse,
  type AdminSessionUser,
} from '../../lib/adminApi';
import { ApiClientError } from '../../lib/publicApi';

interface AdminAuthScreenProps {
  authStatus: AdminAuthStatusResponse | null;
  offlineMessage: string | null;
  onAuthenticated: (admin: AdminSessionUser) => void;
  onRetryConnection: () => void;
  onNavigatePublic: () => void;
}

export function AdminAuthScreen({
  authStatus,
  offlineMessage,
  onAuthenticated,
  onRetryConnection,
  onNavigatePublic,
}: AdminAuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupFullName, setSetupFullName] = useState('');

  // First-login 6-digit OTP + change password challenge state
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [emailMasked, setEmailMasked] = useState('');
  const [otpExpiresMinutes, setOtpExpiresMinutes] = useState(10);
  const [otpSkipped, setOtpSkipped] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Read OAuth redirect error (?oauth_error=...) when returning from /auth/callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    if (oauthErr) {
      setErrorMessage(oauthErr);
      params.delete('oauth_error');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  // Support postMessage callback if Google OAuth finishes in a secondary window
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (data?.type === 'OAUTH_AUTH_SUCCESS') {
        onRetryConnection();
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        setErrorMessage(data.error || 'Đăng nhập Google chưa thành công.');
        setGoogleLoading(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onRetryConnection]);

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setGoogleLoading(true);
    try {
      const { url } = await getGoogleOAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể khởi tạo phiên đăng nhập Google.'
      );
      setGoogleLoading(false);
    }
  };

  const handlePasswordLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const result = await loginAdminPassword({ email: email.trim(), password });
      if (result.requires_first_login_verification) {
        const skipped = result.otp_skipped === true;
        setChallengeToken(result.challenge_token);
        setEmailMasked(result.email_masked);
        setOtpExpiresMinutes(result.expires_in_minutes);
        setOtpSkipped(skipped);
        setInfoMessage(
          skipped
            ? 'Hệ thống chưa bật gửi email OTP. Vui lòng đặt mật khẩu mới để kích hoạt tài khoản quản trị.'
            : `Đã gửi mã xác thực 6 chữ số tới Gmail ${result.email_masked}. Vui lòng nhập mã và đặt mật khẩu mới.`
        );
      } else {
        onAuthenticated(result.admin);
      }
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteFirstLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!challengeToken) return;
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Mật khẩu mới nhập lại chưa khớp.');
      return;
    }
    setErrorMessage('');
    setSubmitting(true);
    try {
      const res = await completeFirstLoginOtp({
        challenge_token: challengeToken,
        otp_code: otpCode.trim(),
        new_password: newPassword,
      });
      onAuthenticated(res.admin);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Không thể xác thực mã OTP và đổi mật khẩu.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challengeToken) return;
    setErrorMessage('');
    setResendingOtp(true);
    try {
      const next = await resendFirstLoginOtp(challengeToken);
      setChallengeToken(next.challenge_token);
      setEmailMasked(next.email_masked);
      setInfoMessage(`Đã gửi lại mã xác thực 6 chữ số mới tới ${next.email_masked}.`);
    } catch (err) {
      setErrorMessage(err instanceof ApiClientError ? err.message : 'Không thể gửi lại mã OTP.');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleInitialSetup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      const res = await setupInitialAdmin({
        email: email.trim(),
        full_name: setupFullName.trim(),
        password,
      });
      onAuthenticated(res.admin);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Không thể khởi tạo tài khoản quản trị.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-[#6E2220] text-[#FAF7F2]">
            <LotusMark className="w-7 h-7 text-[#DFB262]" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-[#2A1E17]">
            Quản trị Đường Về Đất Phật
          </h1>
          <p className="mt-1.5 text-sm text-[#57473D]">
            Cổng điều hành nội bộ Ban Tổ Chức · duongvedatphat.org
          </p>
        </div>

        <div className="mt-7 bg-white rounded-lg border border-[#E4D9C8] p-6 sm:p-8">
          {offlineMessage ? (
            <div className="space-y-4">
              <div className="p-4 rounded-md bg-[#F2EBE0]/80 border border-[#E4D9C8] text-sm text-[#3F2F26] leading-relaxed">
                <p className="font-semibold text-[#6E2220]">Chưa kết nối máy chủ Cloudflare Worker</p>
                <p className="mt-1.5">{offlineMessage}</p>
                <p className="mt-2 text-xs text-[#57473D]">
                  Khi chạy qua <code>npx wrangler dev</code> hoặc sau khi deploy lên{' '}
                  <strong>duongvedatphat.org</strong>, màn hình này sẽ tự động kích hoạt đăng nhập
                  Google Gmail OAuth &amp; xác thực OTP 6 chữ số.
                </p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onNavigatePublic}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57473D] hover:text-[#2A1E17]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Về trang chủ</span>
                </button>
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917]"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Kiểm tra lại kết nối</span>
                </button>
              </div>
            </div>
          ) : authStatus && !authStatus.has_admin ? (
            <div className="space-y-5">
              {errorMessage && (
                <div role="alert" className="p-3 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]">
                  {errorMessage}
                </div>
              )}

              {authStatus.google_oauth_enabled && (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={handleGoogleSignIn}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-50 transition-colors"
                  >
                    {googleLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-[#DFB262]" />
                    )}
                    <span>
                      {googleLoading
                        ? 'Đang chuyển tới Google...'
                        : 'Đăng nhập bằng Google (Gmail Ban Tổ Chức)'}
                    </span>
                  </button>
                  <p className="text-[11px] text-[#7A6A5F] text-center leading-relaxed">
                    Hệ thống tự động kích hoạt quyền quản trị khi đăng nhập bằng các Gmail Ban Tổ Chức đã phê duyệt.
                  </p>
                  <div className="relative flex items-center py-1">
                    <span className="flex-1 h-px bg-[#E4D9C8]" />
                    <span className="px-3 text-xs text-[#7A6A5F]">hoặc thiết lập bằng mật khẩu</span>
                    <span className="flex-1 h-px bg-[#E4D9C8]" />
                  </div>
                </div>
              )}

              <form onSubmit={handleInitialSetup} className="space-y-4">
              <div className="p-3.5 rounded-md bg-[#F2EBE0]/75 border border-[#E4D9C8] text-xs text-[#3F2F26]">
                Hệ thống chưa có tài khoản quản trị trong D1. Đăng nhập bằng Gmail Ban Tổ Chức ở trên,
                hoặc thiết lập SuperAdmin đầu tiên bên dưới.
              </div>
              <div>
                <label htmlFor="setup-name" className="block text-sm font-medium text-[#2A1E17]">
                  Họ tên quản trị viên
                </label>
                <input
                  id="setup-name"
                  type="text"
                  required
                  value={setupFullName}
                  onChange={(e) => setSetupFullName(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="setup-email" className="block text-sm font-medium text-[#2A1E17]">
                  Địa chỉ Gmail SuperAdmin
                </label>
                <input
                  id="setup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="setup-pass" className="block text-sm font-medium text-[#2A1E17]">
                  Mật khẩu (tối thiểu 10 ký tự)
                </label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Khởi tạo SuperAdmin</span>
              </button>
            </form>
            </div>
          ) : challengeToken ? (
            <form onSubmit={handleCompleteFirstLogin} className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-md bg-[#F2EBE0]/80 border border-[#C9963B]/50">
                <MailCheck className="w-5 h-5 text-[#6E2220] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[#3F2F26]">
                  <p className="font-semibold text-[#2A1E17]">
                    {otpSkipped
                      ? 'Đổi mật khẩu kích hoạt lần đầu'
                      : 'Xác minh Gmail chính chủ lần đầu'}
                  </p>
                  <p className="mt-1">
                    {otpSkipped ? (
                      <>
                        Tạo mật khẩu mới cho tài khoản <strong>{emailMasked}</strong> (phiên kích
                        hoạt có hiệu lực {otpExpiresMinutes} phút).
                      </>
                    ) : (
                      <>
                        Nhập mã OTP 6 chữ số vừa gửi tới <strong>{emailMasked}</strong> (hiệu lực{' '}
                        {otpExpiresMinutes} phút) và tạo mật khẩu mới của riêng bạn.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {infoMessage && (
                <p className="text-xs text-[#2E5E3E] font-medium">{infoMessage}</p>
              )}
              {errorMessage && (
                <div role="alert" className="p-3 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]">
                  {errorMessage}
                </div>
              )}

              {!otpSkipped && (
                <div>
                  <label htmlFor="otp-code" className="block text-sm font-medium text-[#2A1E17]">
                    Mã xác thực 6 chữ số từ Gmail
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="mt-1 w-full min-h-[46px] px-3.5 py-2 rounded-md border border-[#D8CBB8] text-center text-lg font-mono tracking-[0.35em]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="new-pass" className="block text-sm font-medium text-[#2A1E17]">
                  Mật khẩu mới (≥ 10 ký tự, gồm cả chữ và số)
                </label>
                <input
                  id="new-pass"
                  type="password"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>

              <div>
                <label htmlFor="confirm-pass" className="block text-sm font-medium text-[#2A1E17]">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  id="confirm-pass"
                  type="password"
                  required
                  minLength={10}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 py-2 rounded-md border border-[#D8CBB8] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 min-h-[46px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {otpSkipped
                    ? 'Lưu mật khẩu mới & đăng nhập'
                    : 'Xác nhận OTP & lưu mật khẩu mới'}
                </span>
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setChallengeToken(null);
                    setOtpSkipped(false);
                    setOtpCode('');
                    setErrorMessage('');
                  }}
                  className="text-[#57473D] hover:text-[#2A1E17]"
                >
                  Quay lại đăng nhập
                </button>
                {!otpSkipped && (
                  <button
                    type="button"
                    disabled={resendingOtp}
                    onClick={handleResendOtp}
                    className="font-medium text-[#6E2220] hover:underline disabled:opacity-50"
                  >
                    {resendingOtp ? 'Đang gửi lại...' : 'Gửi lại mã OTP 6 số'}
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {errorMessage && (
                <div role="alert" className="p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]">
                  {errorMessage}
                </div>
              )}

              {/* Primary Google Gmail OAuth Sign-In */}
              <div>
                <button
                  type="button"
                  disabled={googleLoading || (authStatus !== null && !authStatus.google_oauth_enabled)}
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-50 transition-colors"
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#DFB262]" />
                  )}
                  <span>
                    {googleLoading
                      ? 'Đang chuyển tới Google...'
                      : 'Đăng nhập bằng Google (Gmail Ban Tổ Chức)'}
                  </span>
                </button>

                <p className="mt-2 text-[11px] text-[#7A6A5F] text-center leading-relaxed">
                  Chỉ cấp phép cho các Gmail quản trị đã phê duyệt (SuperAdmin &amp; Admin).
                  {authStatus && !authStatus.google_oauth_enabled && (
                    <span className="block text-[#965310] mt-1">
                      Lưu ý: Chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trên Cloudflare Secrets
                      {authStatus.google_redirect_uri
                        ? ` (Redirect URI: ${authStatus.google_redirect_uri}).`
                        : '.'}
                    </span>
                  )}
                </p>
              </div>

              <div className="relative flex items-center py-1">
                <span className="flex-1 h-px bg-[#E4D9C8]" />
                <span className="px-3 text-xs text-[#7A6A5F]">hoặc đăng nhập bằng mật khẩu</span>
                <span className="flex-1 h-px bg-[#E4D9C8]" />
              </div>

              {/* Secondary Password + First-Login 6-Digit OTP Flow */}
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="block text-sm font-medium text-[#2A1E17]">
                    Địa chỉ Gmail quản trị
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nguyenthanh770353@gmail.com"
                    className="mt-1 w-full min-h-[44px] px-3.5 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-pass" className="block text-sm font-medium text-[#2A1E17]">
                    Mật khẩu
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full min-h-[44px] px-3.5 py-2 rounded-md border border-[#D8CBB8] text-sm text-[#2A1E17] focus:outline-none focus:border-[#6E2220]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-md border border-[#6E2220] text-[#6E2220] text-sm font-medium hover:bg-[#6E2220]/5 disabled:opacity-60 transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập bằng mật khẩu'}</span>
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onNavigatePublic}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57473D] hover:text-[#6E2220]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay về trang công khai Đường Về Đất Phật</span>
          </button>
        </div>
      </div>
    </div>
  );
}
