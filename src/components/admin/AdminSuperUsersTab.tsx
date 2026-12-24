import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Loader2, RefreshCw, Shield, UserPlus } from 'lucide-react';
import type { AdminRole, AuditLogEntity } from '../../domain/entities';
import {
  createAdminUser,
  listAdminUsers,
  listAuditLogs,
  type ManagedAdminUser,
} from '../../lib/adminApi';

export function AdminSuperUsersTab() {
  const [users, setUsers] = useState<ManagedAdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLogEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create user form
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AdminRole>('admin');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [uList, lList] = await Promise.all([listAdminUsers(), listAuditLogs(80)]);
      setUsers(uList);
      setLogs(lList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách quản trị viên & nhật ký.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    setNotice('');
    try {
      await createAdminUser({
        email: email.trim(),
        full_name: fullName.trim(),
        role,
      });
      setEmail('');
      setFullName('');
      setRole('admin');
      setNotice(
        'Đã cấp quyền Gmail quản trị mới. Tài khoản có thể đăng nhập trực tiếp bằng Gmail Google ngay lập tức (không cần mật khẩu hay OTP).'
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm tài khoản quản trị.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-[#E4D9C8] p-10 text-center text-sm text-[#7A6A5F] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#6E2220]" />
        <span>Đang tải danh sách quản trị &amp; nhật ký kiểm toán...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-md bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-medium text-[#166534]">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md bg-[#FEE2E2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Admin Accounts & Invite Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleCreateUser}
          className="lg:col-span-5 bg-white rounded-lg border border-[#E4D9C8] p-5 space-y-3"
        >
          <h3 className="font-semibold text-sm text-[#2A1E17] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#6E2220]" />
            <span>Cấp quyền Gmail quản trị mới</span>
          </h3>
          <p className="text-xs text-[#7A6A5F] leading-relaxed">
            Chỉ SuperAdmin mới có thể thêm Gmail vào danh sách được phép đăng nhập trang quản trị.
          </p>

          <div>
            <label className="block text-xs font-medium text-[#57473D]">Địa chỉ Gmail *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@gmail.com"
              className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57473D]">Họ tên hiển thị *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Cư Sĩ Minh An"
              className="mt-1 w-full min-h-[38px] px-3 rounded border border-[#D8CBB8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57473D]">Phân quyền</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="mt-1 w-full min-h-[38px] px-2.5 rounded border border-[#D8CBB8] text-xs bg-white"
            >
              <option value="admin">Admin (Điều hành đoàn, thu tiền, Visa, CMS)</option>
              <option value="super_admin">SuperAdmin (Toàn quyền + Quản lý tài khoản &amp; Audit Log)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-xs font-medium hover:bg-[#551917] disabled:opacity-60"
          >
            {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Thêm Gmail quản trị</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E4D9C8] bg-[#FAF7F2] flex items-center justify-between">
            <h3 className="font-semibold text-sm text-[#2A1E17] flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#965310]" />
              <span>Danh sách Gmail được cấp quyền ({users.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => void loadData()}
              className="text-xs text-[#57473D] hover:text-[#2A1E17] inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E4D9C8] text-[#57473D]">
                  <th className="py-2.5 px-4">Gmail / Tên</th>
                  <th className="py-2.5 px-4">Vai trò</th>
                  <th className="py-2.5 px-4">Xác minh Gmail</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D9C8]/75">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#2A1E17]">{u.email}</p>
                      <p className="text-[#7A6A5F]">{u.full_name}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded font-medium border ${
                          u.role === 'super_admin'
                            ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                            : 'bg-[#F2EBE0] text-[#57473D] border-[#E4D9C8]'
                        }`}
                      >
                        {u.role === 'super_admin' ? 'SuperAdmin' : 'Admin'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {u.email_verified ? (
                        <span className="text-[#166534] font-medium">Đã xác minh</span>
                      ) : (
                        <span className="text-[#92400E]">Chờ đăng nhập lần đầu</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {u.is_active ? (
                        <span className="text-[#166534]">Đang hoạt động</span>
                      ) : (
                        <span className="text-[#991B1B]">Đã khóa</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-lg border border-[#E4D9C8] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E4D9C8] bg-[#FAF7F2]">
          <h3 className="font-semibold text-sm text-[#2A1E17]">
            Nhật ký kiểm toán bảo mật ({logs.length} thao tác gần nhất)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4D9C8] text-[#57473D]">
                <th className="py-2.5 px-4">Thời gian</th>
                <th className="py-2.5 px-4">Hành động</th>
                <th className="py-2.5 px-4">Đối tượng</th>
                <th className="py-2.5 px-4">Chi tiết</th>
                <th className="py-2.5 px-4">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4D9C8]/75">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="py-2.5 px-4 tabular-nums text-[#57473D] whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString('vi-VN')}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#6E2220] whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-[#2A1E17] whitespace-nowrap">
                    {log.target_type} · <span className="font-mono text-[#7A6A5F]">{log.target_id.slice(0, 14)}</span>
                  </td>
                  <td className="py-2.5 px-4 text-[#57473D] max-w-xs truncate font-mono">
                    {log.metadata_json}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#7A6A5F] whitespace-nowrap">
                    {log.ip_address || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
