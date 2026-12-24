import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { LotusMark } from '../BuddhistMotifs';
import {
  getGoogleOAuthUrl,
  type AdminAuthStatusResponse,
} from '../../lib/adminApi';

interface AdminAuthScreenProps {
  authStatus: AdminAuthStatusResponse | null;
  offlineMessage: string | null;
  serverErrorMessage: string | null;
  onRetryConnection: () => void;
  onNavigatePublic: () => void;
}

const LAST_ADMIN_EMAIL_KEY = 'dvdp_last_admin_email';
const LOGGED_OUT_SESSION_KEY = 'dvdp_admin_logged_out';
const SILENT_ATTEMPT_SESSION_KEY = 'dvdp_google_silent_attempted';

function isEmbeddedInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function AdminAuthScreen({
  authStatus,
  offlineMessage,
  serverErrorMessage,
  onRetryConnection,
  onNavigatePublic,
}: AdminAuthScreenProps) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [autoSigningIn, setAutoSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastAdminEmail, setLastAdminEmail] = useState<string>('');

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPopupPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // Read OAuth redirect query params (?oauth_error=... or ?auto_login=manual) and saved email hint
  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem(LAST_ADMIN_EMAIL_KEY) ?? '';
      if (savedEmail) setLastAdminEmail(savedEmail);
    } catch {
      // Ignore storage restrictions
    }

    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    const autoLoginFlag = params.get('auto_login');

    if (oauthErr) {
      setErrorMessage(oauthErr);
      params.delete('oauth_error');
    }
    if (autoLoginFlag) {
      params.delete('auto_login');
    }
    if (oauthErr || autoLoginFlag) {
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  // Automatic silent Google Gmail sign-in when browser is already logged into an approved admin Gmail
  useEffect(() => {
    if (offlineMessage || serverErrorMessage) return;
    if (!authStatus?.google_oauth_enabled) return;
    if (isEmbeddedInIframe()) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('oauth_error') || params.get('auto_login')) return;

    let loggedOut = false;
    let silentAttempted = false;
    let emailHint: string | undefined;
    try {
      loggedOut = window.sessionStorage.getItem(LOGGED_OUT_SESSION_KEY) === '1';
      silentAttempted = window.sessionStorage.getItem(SILENT_ATTEMPT_SESSION_KEY) === '1';
      emailHint = window.localStorage.getItem(LAST_ADMIN_EMAIL_KEY) || undefined;
    } catch {
      return;
    }

    if (loggedOut || silentAttempted) return;

    let cancelled = false;
    setAutoSigningIn(true);
    try {
      window.sessionStorage.setItem(SILENT_ATTEMPT_SESSION_KEY, '1');
    } catch {
      // Continue safely
    }

    void getGoogleOAuthUrl({ mode: 'silent', loginHint: emailHint })
      .then(({ url }) => {
        if (!cancelled) {
          window.location.assign(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAutoSigningIn(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authStatus, offlineMessage, serverErrorMessage]);

  // Listen for OAuth completion messages when running inside popup/iframe preview
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPopupPolling();
        popupRef.current = null;
        setGoogleLoading(false);
        setErrorMessage('');
        onRetryConnection();
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        stopPopupPolling();
        popupRef.current = null;
        setErrorMessage(data.error || 'Đăng nhập Google chưa thành công.');
        setGoogleLoading(false);
      } else if (data?.type === 'OAUTH_SILENT_REQUIRED') {
        stopPopupPolling();
        popupRef.current = null;
        setGoogleLoading(false);
        setAutoSigningIn(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      stopPopupPolling();
    };
  }, [onRetryConnection]);

  const handleGoogleSignIn = async (mode: 'default' | 'select_account' = 'default') => {
    setErrorMessage('');
    setGoogleLoading(true);
    try {
      window.sessionStorage.removeItem(LOGGED_OUT_SESSION_KEY);
      if (mode === 'select_account') {
        window.localStorage.removeItem(LAST_ADMIN_EMAIL_KEY);
        setLastAdminEmail('');
      }
    } catch {
      // Ignore storage restrictions
    }

    try {
      const loginHint = mode === 'default' && lastAdminEmail ? lastAdminEmail : undefined;
      const { url } = await getGoogleOAuthUrl({ mode, loginHint });

      if (isEmbeddedInIframe()) {
        const popup = window.open(url, 'dvdp_google_oauth', 'width=560,height=680');
        if (!popup) {
          setErrorMessage('Trình duyệt đang chặn cửa sổ bật lên (popup). Vui lòng cho phép popup rồi thử lại.');
          setGoogleLoading(false);
          return;
        }
        popupRef.current = popup;
        stopPopupPolling();
        pollTimerRef.current = window.setInterval(() => {
          if (!popup.closed) return;
          stopPopupPolling();
          popupRef.current = null;
          setGoogleLoading(false);
          onRetryConnection();
        }, 500);
        return;
      }

      window.location.assign(url);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể khởi tạo phiên đăng nhập Google.'
      );
      setGoogleLoading(false);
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
                  Khi chạy qua <code>npx wrangler dev</code> hoặc truy cập trực tiếp{' '}
                  <strong>https://duongvedatphat.org/admin</strong>, màn hình này sẽ tự động kích
                  hoạt đăng nhập trực tiếp bằng Gmail Google của Ban Tổ Chức.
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
          ) : serverErrorMessage ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-4 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#3F2F26] leading-relaxed"
              >
                <p className="font-semibold text-[#6E2220] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Máy chủ quản trị gặp sự cố cấu hình hoặc dữ liệu</span>
                </p>
                <p className="mt-1.5 text-[#2A1E17]">{serverErrorMessage}</p>
                <p className="mt-2 text-xs text-[#57473D]">
                  Worker <strong>duongvedatphatorg2026</strong> đã phản hồi nhưng chưa sẵn sàng xử lý
                  phiên đăng nhập. Vui lòng kiểm tra Cloudflare Secrets (<code>JWT_SECRET</code>,{' '}
                  <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>) và D1 binding rồi
                  thử lại.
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
                  <span>Thử lại ngay</span>
                </button>
              </div>
            </div>
          ) : autoSigningIn ? (
            <div className="py-6 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#6E2220] mx-auto" />
              <p className="text-sm font-medium text-[#2A1E17]">
                Đang tự động đăng nhập bằng Gmail quản trị trên trình duyệt...
              </p>
              <p className="text-xs text-[#7A6A5F]">
                Không cần mật khẩu hay mã OTP. Đang xác thực phiên Google của bạn.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {errorMessage && (
                <div
                  role="alert"
                  className="p-3.5 rounded-md bg-[#6E2220]/8 border border-[#6E2220]/30 text-sm text-[#6E2220]"
                >
                  {errorMessage}
                </div>
              )}

              <div className="p-3.5 rounded-md bg-[#FAF7F2] border border-[#E4D9C8] flex items-start gap-2.5 text-xs text-[#3F2F26] leading-relaxed">
                <UserCheck className="w-4 h-4 text-[#6E2220] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#2A1E17]">
                    Đăng nhập 1 chạm bằng Gmail Google · Không cần OTP
                  </p>
                  <p className="mt-1 text-[#57473D]">
                    Nếu trình duyệt đang đăng nhập sẵn bằng Gmail Ban Tổ Chức đã phê duyệt, hệ thống
                    sẽ đưa bạn thẳng vào bảng điều khiển quản trị.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={googleLoading || (authStatus !== null && !authStatus.google_oauth_enabled)}
                  onClick={() => void handleGoogleSignIn('default')}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] disabled:opacity-50 transition-colors"
                >
                  {googleLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#DFB262]" />
                  )}
                  <span>
                    {googleLoading
                      ? 'Đang xác thực với Google...'
                      : lastAdminEmail
                        ? `Tiếp tục với ${lastAdminEmail}`
                        : 'Đăng nhập bằng Gmail Google (Ban Tổ Chức)'}
                  </span>
                </button>

                {authStatus?.google_oauth_enabled && (
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={() => void handleGoogleSignIn('select_account')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md border border-[#D8CBB8] text-xs font-medium text-[#57473D] hover:bg-[#FAF7F2] hover:text-[#2A1E17] disabled:opacity-50 transition-colors"
                  >
                    <span>Chọn / chuyển tài khoản Gmail khác</span>
                  </button>
                )}

                {authStatus && !authStatus.google_oauth_enabled && (
                  <div className="p-3 rounded-md bg-[#FEF3C7]/70 border border-[#FDE68A] text-xs text-[#92400E] leading-relaxed">
                    <p className="font-semibold">Chưa cấu hình khóa Google OAuth trên Cloudflare</p>
                    <p className="mt-1">
                      Cần thiết lập <code>GOOGLE_CLIENT_ID</code> và{' '}
                      <code>GOOGLE_CLIENT_SECRET</code> cho worker{' '}
                      <strong>duongvedatphatorg2026</strong>.
                      {authStatus.google_redirect_uri
                        ? ` Redirect URI: ${authStatus.google_redirect_uri}`
                        : ''}
                    </p>
                  </div>
                )}

                <p className="pt-1 text-[11px] text-[#7A6A5F] text-center leading-relaxed">
                  Chỉ các địa chỉ Gmail quản trị đã được Ban Tổ Chức phê duyệt (SuperAdmin &amp; Admin)
                  mới được truy cập. Phiên đăng nhập được duy trì tự động 7 ngày.
                </p>
              </div>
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
