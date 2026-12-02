import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, BookOpen, Check, ChevronDown, CircleHelp, ExternalLink, FileSpreadsheet, HandCoins, LogOut, Moon, Plus, Search, Settings, ShieldCheck, SlidersHorizontal, Sun, Trash2, Users, X } from 'lucide-react';
import { BrowserRouter, Link, Navigate, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { api, API_BASE } from './api';
import { Classroom, fields, Student, User } from './types';
import FundsWorkspace from './FundsWorkspace';
import LegalPage from './LegalPages';

type Session = { accessToken: string; user: User };
const initialSession = (() => { try { return JSON.parse(localStorage.getItem('foxlabs-session') || 'null') as Session | null; } catch { return null; } })();
const emptyStudent = { studentCode: '', fullName: '', dateOfBirth: '', address: '', phone: '', email: '', gender: '', ethnicity: '', position: '' };

export default function App() {
  return <BrowserRouter><Routes><Route path="*" element={<AppContent/>}/></Routes></BrowserRouter>;
}

function AppContent() {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [classes, setClasses] = useState<Classroom[]>([]); const [selected, setSelected] = useState<string>('');
  const [students, setStudents] = useState<Student[]>([]); const [query, setQuery] = useState(''); const [search, setSearch] = useState('');
  const [classesLoading, setClassesLoading] = useState(Boolean(initialSession)); const [studentsLoading, setStudentsLoading] = useState(false);
  const [visible, setVisible] = useState<string[]>(['studentCode', 'fullName', 'dateOfBirth', 'phone', 'email']);
  const [accounts, setAccounts] = useState<User[]>([]); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => localStorage.getItem('foxlabs-theme') === 'dark' ? 'dark' : 'light');
  const [modal, setModal] = useState<'class' | 'student' | 'invite' | null>(null); const [editing, setEditing] = useState<Student | null>(null);
  const location = useLocation(); const navigate = useNavigate(); const pathname = location.pathname;
  const isFundPage = pathname === '/quylop'; const isAdminPage = pathname === '/admin'; const isAccountPage = pathname === '/account';
  const current = classes.find(item => item._id === selected); const isAdmin = session?.user.role === 'ADMIN';
  const token = session?.accessToken;
  const selectedFields = useMemo(() => fields.filter(field => visible.includes(field.key)), [visible]);

  const loadClasses = async (keep = selected) => {
    if (!token) { setClassesLoading(false); return; }
    setClassesLoading(true);
    try { const list = await api<Classroom[]>('/classes', token); setClasses(list); const nextSelected = keep && list.some(item => item._id === keep) ? keep : list[0]?._id || ''; setStudentsLoading(Boolean(nextSelected)); setSelected(nextSelected); }
    catch (e) { fail(e); } finally { setClassesLoading(false); }
  };
  const loadStudents = async () => { if (!token || !selected) { setStudents([]); setStudentsLoading(false); return; } setStudentsLoading(true); try { setStudents(await api<Student[]>(`/classes/${selected}/students?search=${encodeURIComponent(search)}`, token)); } catch (e) { fail(e); } finally { setStudentsLoading(false); } };
  const loadAccounts = async () => { if (!token || !isAdmin) { setAccountsLoading(false); return; } setAccountsLoading(true); try { setAccounts(await api<any[]>('/admin/accounts/bcs', token)); } catch (e) { fail(e); } finally { setAccountsLoading(false); } };
  const fail = (e: unknown) => { setError(e instanceof Error ? e.message : 'Có lỗi xảy ra.'); setNotice(''); };
  const flash = (message: string) => { setNotice(message); setError(''); window.setTimeout(() => setNotice(''), 4000); };
  const setAuth = (next: Session | null) => { setError(''); setSession(next); setClassesLoading(Boolean(next)); setAccountsLoading(next?.user.role === 'ADMIN'); if (next) localStorage.setItem('foxlabs-session', JSON.stringify(next)); else localStorage.removeItem('foxlabs-session'); };
  useEffect(() => { if (token) void loadClasses(); }, [token]);
  useEffect(() => { void loadStudents(); }, [selected, search, token]);
  useEffect(() => { void loadAccounts(); }, [token, isAdmin]);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('foxlabs-theme', theme); }, [theme]);

  if (pathname === '/terms' || pathname === '/privacy') return <LegalPage page={pathname === '/terms' ? 'terms' : 'privacy'} isSignedIn={Boolean(session)}/>;

  async function download(path: string, name: string) {
    try { const blob = await api<Blob>(path, token); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); }
    catch (e) { fail(e); }
  }
  async function upload(file?: File) {
    if (!file || !current) return;
    const body = new FormData(); body.append('file', file); setBusy(true);
    try { const result = await api<{ imported: number; skipped: number; errors: {row:number; reason:string}[] }>(`/classes/${current._id}/students/import`, token, { method: 'POST', body }); await loadStudents(); flash(`Đã nhập ${result.imported} sinh viên; bỏ qua ${result.skipped} dòng.${result.errors.length ? ` Dòng lỗi: ${result.errors.map(e => `${e.row} (${e.reason})`).join('; ')}` : ''}`); }
    catch (e) { fail(e); } finally { setBusy(false); }
  }
  async function deleteClass(item: Classroom) { if (!window.confirm(`Xóa lớp “${item.name}” và toàn bộ danh sách sinh viên?`)) return; try { await api(`/classes/${item._id}`, token, { method: 'DELETE' }); await loadClasses(''); flash('Đã xóa lớp và danh sách sinh viên.'); } catch (e) { fail(e); } }
  async function deleteStudent(item: Student) { if (!window.confirm(`Xóa sinh viên ${item.fullName}?`)) return; try { await api(`/classes/${selected}/students/${item._id}`, token, { method: 'DELETE' }); await loadStudents(); flash('Đã xóa sinh viên.'); } catch (e) { fail(e); } }
  async function deleteAccount(user: User) { if (!window.confirm(`Xóa tài khoản ${user.username}? Tài khoản sẽ bị gỡ khỏi các lớp.`)) return; try { await api(`/admin/accounts/bcs/${user.id}`, token, { method: 'DELETE' }); await loadAccounts(); await loadClasses(); flash('Đã xóa tài khoản BCS.'); } catch (e) { fail(e); } }
  async function removeClassMember(member: Classroom['memberIds'][number]) { if (!current || !window.confirm(`Gỡ ${member.username} khỏi lớp “${current.name}”?`)) return; try { await api(`/classes/${current._id}/members/${member._id}`, token, { method: 'DELETE' }); await loadClasses(current._id); flash(`Đã gỡ ${member.username} khỏi lớp.`); } catch (e) { fail(e); } }

  if (!session) {
    if (pathname === '/login' || pathname === '/register') return <AuthScreen register={pathname === '/register'} error={error} onClearError={() => setError('')} onSuccess={next => { setAuth(next); const from = (location.state as any)?.from as string | undefined; navigate(from || '/', { replace: true }); }} onError={fail}/>;
    return <Navigate to="/login" replace state={{ from: `${pathname}${location.search}` }}/>;
  }
  if (pathname === '/login' || pathname === '/register') return <Navigate to="/" replace/>;
  if (isAdminPage && !isAdmin) return <Navigate to="/" replace/>;
  if (!['/', '/quylop', '/admin', '/account'].includes(pathname)) return <Navigate to="/" replace/>;
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark">f</span><span><b>foxlabs</b><small>STUDENT SPACE</small></span></a>
      <div className="side-label">KHÔNG GIAN CỦA BẠN</div>
      <Link className={`side-link ${pathname === '/' ? 'active' : ''}`} title="Lớp học" to="/"><BookOpen size={17}/> Lớp học</Link>
      <Link className={`side-link ${isFundPage ? 'active' : ''}`} title="Quỹ lớp" to="/quylop"><HandCoins size={17}/> Quỹ lớp</Link>
      {isAdmin && <Link className={`side-link ${isAdminPage ? 'active' : ''}`} to="/admin"><Users size={17}/> Tài khoản BCS</Link>}
      <div className="sidebar-spacer" />
      <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Cần trợ giúp?</b><p>Quản lý lớp học và danh sách của bạn thật đơn giản.</p><a className="button outline discord-invite-link" href="https://discord.gg/gYTGNYcysE" target="_blank" rel="noopener noreferrer">Tham gia Discord <ExternalLink size={14}/></a></div>
      <Link className="profile-button" to="/account"><span className="avatar">{(session.user.fullName || session.user.username).slice(0,1).toUpperCase()}</span><span className="profile-copy"><b>{session.user.fullName || session.user.username}</b><small>Cài đặt tài khoản</small></span><Settings size={16}/></Link>
      <button className="logout-button" onClick={() => { setAuth(null); navigate('/login', { replace: true }); }}><LogOut size={16}/> Đăng xuất</button>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><div className="eyebrow">FOXLABS <span>/</span> {isFundPage ? 'QUẢN LÝ QUỸ' : isAdminPage ? 'QUẢN TRỊ TÀI KHOẢN' : isAccountPage ? 'CÀI ĐẶT TÀI KHOẢN' : 'QUẢN LÝ SINH VIÊN'}</div><h1>{isFundPage ? 'Quỹ lớp học' : isAdminPage ? 'Tài khoản Ban cán sự' : isAccountPage ? 'Cài đặt tài khoản' : 'Không gian lớp học'}</h1></div><div className="top-actions"><button className="theme-toggle" onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Bật giao diện sáng' : 'Bật giao diện tối'} title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}>{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}<span>{theme === 'dark' ? 'Sáng' : 'Tối'}</span></button><span className="role-chip"><ShieldCheck size={15}/>{isAdmin ? 'Quản trị viên' : 'Ban cán sự'}</span><button className="mobile-logout" aria-label="Đăng xuất" onClick={() => { setAuth(null); navigate('/login', { replace: true }); }}><LogOut size={17}/></button></div></header>
      {(notice || error) && <div className={`toast ${error ? 'danger' : ''}`}>{error ? <X size={17}/> : <Check size={17}/>}<span>{error || notice}</span><button onClick={() => {setError('');setNotice('')}} aria-label="Đóng"><X size={15}/></button></div>}
      {isFundPage ? <FundsWorkspace classes={classes} selectedClassId={selected} onSelectClass={setSelected} token={token!} onError={fail} onNotice={flash}/> : isAdminPage ? <AdminAccounts accounts={accounts} loading={accountsLoading} onDelete={deleteAccount}/> : isAccountPage ? <AccountSettings session={session} token={token!} onUpdated={user => { const next = { ...session, user }; setAuth(next); flash('Đã cập nhật tài khoản.'); }} onError={fail}/> : <section className="workspace">
        <div className="class-panel panel"><div className="section-head"><div><div className="eyebrow">DANH SÁCH LỚP</div><h2>Lớp học <span className="count-badge">{classes.length}</span></h2></div><button className="icon-button solid" aria-label="Tạo lớp" title="Tạo lớp học" onClick={() => setModal('class')}><Plus size={18}/></button></div>
          {classesLoading ? <LoadingState label="Đang tải danh sách lớp…"/> : classes.length === 0 ? <div className="empty-class"><div className="empty-icon"><BookOpen size={22}/></div><b>Chưa có lớp học</b><p>Tạo lớp đầu tiên để bắt đầu quản lý sinh viên.</p><button className="button primary" onClick={() => setModal('class')}><Plus size={16}/> Tạo lớp học</button></div> : <div className="class-list">{classes.map(item => <button key={item._id} className={`class-item ${selected === item._id ? 'selected' : ''}`} onClick={() => { setStudentsLoading(true); setStudents([]); setSelected(item._id); }}><span className="class-avatar">{item.name.slice(0,1).toUpperCase()}</span><span className="class-copy"><b>{item.name}</b><small>{item.studentCount} sinh viên · {item.memberIds?.length || 0} BCS</small></span><ChevronDown size={15} className="class-chevron"/></button>)}</div>}
          {isAdmin && current && <div className="admin-members"><b>BCS trong lớp</b>{classesLoading ? <LoadingState label="Đang tải thành viên…" compact/> : <>{current.memberIds?.filter(member => member?.role === 'BCS').map(member => <div className="member-row" key={member._id}><span className="member-avatar">{member.username.slice(0,1).toUpperCase()}</span><span className="member-copy"><strong>{member.username}</strong><small>{member.email}</small></span><AsyncButton className="row-action remove" onAction={() => removeClassMember(member)} loadingText="Đang gỡ…" aria-label={`Gỡ ${member.username} khỏi lớp`} title="Gỡ khỏi lớp"><X size={15}/></AsyncButton></div>)}{!current.memberIds?.some(member => member?.role === 'BCS') && <small className="members-empty">Chưa có tài khoản BCS trong lớp.</small>}</>}</div>}
          {isAdmin && <div className="admin-class-actions">{current && <AsyncButton className="text-danger" onAction={() => deleteClass(current)} loadingText="Đang xóa lớp…"><Trash2 size={15}/> Xóa lớp đang chọn</AsyncButton>}</div>}
        </div>
        <section className="roster-panel panel">
          {current ? <>
            <div className="roster-head"><div><div className="eyebrow">DANH SÁCH SINH VIÊN</div><h2>{current.name}</h2><div className="class-meta"><span><Users size={14}/>{current.studentCount} sinh viên</span><span className="meta-dot"/><span>{current.memberIds?.length || 0} BCS cùng quản lý</span></div></div><div className="roster-actions"><button className="button outline" onClick={() => setModal('invite')}><Users size={16}/><span>Mời BCS</span></button><button className="button primary" onClick={() => {setEditing(null);setModal('student')}}><Plus size={16}/><span>Thêm sinh viên</span></button></div></div>
          <div className="toolbar"><label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && setSearch(query)} placeholder="Tìm theo tên hoặc mã sinh viên"/><button disabled={studentsLoading} onClick={() => { setStudentsLoading(true); setSearch(query); }} aria-label="Tìm kiếm">{studentsLoading ? <Spinner/> : <Search size={15}/>}</button></label><div className="toolbar-actions"><details className="field-menu"><summary className="button outline"><SlidersHorizontal size={16}/><span>Cột hiển thị</span></summary><div className="field-popover"><b>Chọn thông tin hiển thị</b>{fields.map(field => <label key={field.key}><input type="checkbox" checked={visible.includes(field.key)} onChange={e => setVisible(v => e.target.checked ? [...v, field.key] : v.length > 1 ? v.filter(key => key !== field.key) : v)}/>{field.label}</label>)}</div></details><AsyncButton className="button outline" onAction={() => download(`/classes/${selected}/students/export?fields=${visible.join(',')}`, 'foxlabs-sinh-vien.xlsx')} loadingText="Đang xuất…"><ArrowDownToLine size={16}/><span>Xuất Excel</span></AsyncButton><label className={`button outline upload-button ${busy ? 'disabled' : ''}`}>{busy ? <Spinner/> : <ArrowUpFromLine size={16}/>}<span>{busy ? 'Đang nhập…' : 'Nhập Excel'}</span><input type="file" accept=".xlsx" disabled={busy} onChange={e => {void upload(e.target.files?.[0]);e.currentTarget.value=''}}/></label></div></div>
            <AsyncButton className="template-link" onAction={() => download(`/classes/${selected}/students/template`, 'foxlabs-mau-nhap.xlsx')} loadingText="Đang tải mẫu…"><FileSpreadsheet size={15}/> Tải file Excel mẫu</AsyncButton>
            <div className="table-wrap">{studentsLoading ? <LoadingState label="Đang tải danh sách sinh viên…"/> : students.length ? <table><thead><tr>{selectedFields.map(field => <th key={field.key}>{field.label}{field.key === 'fullName' && <span className="sort-mark">↕</span>}</th>)}<th className="actions-col">Thao tác</th></tr></thead><tbody>{students.map(item => <tr key={item._id}>{selectedFields.map(field => <td key={field.key}>{field.key === 'dateOfBirth' ? formatDate(item.dateOfBirth) : (item[field.key] as string) || <span className="muted">—</span>}</td>)}<td className="actions-col"><button className="row-action" onClick={() => {setEditing(item);setModal('student')}}>Sửa</button><AsyncButton className="row-action remove" onAction={() => deleteStudent(item)} loadingText="Đang xóa…" aria-label={`Xóa ${item.fullName}`}><Trash2 size={15}/></AsyncButton></td></tr>)}</tbody></table> : <div className="empty-roster"><div className="empty-icon"><Users size={21}/></div><b>{search ? 'Không tìm thấy sinh viên' : 'Danh sách đang trống'}</b><p>{search ? 'Thử tìm bằng tên hoặc mã sinh viên khác.' : 'Thêm sinh viên hoặc nhập danh sách từ file Excel.'}</p>{!search && <button className="button outline" onClick={() => {setEditing(null);setModal('student')}}><Plus size={15}/> Thêm sinh viên đầu tiên</button>}</div>}</div>
            <div className="table-footer"><span>Đang hiển thị {students.length} sinh viên</span><span>Sắp xếp theo tên gọi <span className="footer-dot"/> Tiếng Việt</span></div>
          </> : <div className="empty-roster workspace-empty"><div className="empty-icon"><BookOpen size={22}/></div><b>Chọn một lớp để bắt đầu</b><p>Danh sách sinh viên và các thao tác sẽ xuất hiện ở đây.</p></div>}
        </section>
      </section>}
      <footer className="footer"><span>© 2026 FoxLabs · Đơn giản hóa việc quản lý lớp học.</span><nav className="legal-links" aria-label="Chính sách"><Link to="/terms">Điều khoản</Link><Link to="/privacy">Bảo mật</Link></nav></footer>
    </main>
    {modal && <Dialog title={modal === 'class' ? 'Tạo lớp học mới' : modal === 'invite' ? 'Mời BCS vào lớp' : editing ? 'Chỉnh sửa thông tin' : 'Thêm sinh viên mới'} onClose={() => setModal(null)}><FormContent mode={modal} editing={editing} classId={selected} token={token!} onDone={async message => {setModal(null);await loadClasses();await loadStudents();flash(message)}} onError={fail}/></Dialog>}
  </div>;
}

function formatDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN').format(date); }
function AuthScreen({ register, error, onClearError, onSuccess, onError }: {register:boolean;error:string;onClearError:()=>void;onSuccess:(s:Session)=>void;onError:(e:unknown)=>void}) {
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); setLoading(true); const data = Object.fromEntries(new FormData(e.currentTarget)); try { const result = await api<Session>(register ? '/auth/register' : '/auth/login', null, { method: 'POST', body: JSON.stringify(register ? { fullName: data.fullName, username: data.username, email: data.email, password: data.password } : { login: data.login, password: data.password }) }); onSuccess(result); } catch (err) { onError(err); } finally { setLoading(false); } }
  return <main className="auth-screen"><section className="auth-card"><Link className="brand auth-brand" to="/"><span className="brand-mark">f</span><span><b>FoxLabs</b><small>STUDENT SPACE</small></span></Link><div className="auth-intro"><div className="eyebrow">FOXLABS · QUẢN LÝ SINH VIÊN</div><h1>{register ? 'Tạo tài khoản BCS' : 'Chào mừng trở lại'}</h1><p>{register ? 'Đăng ký để bắt đầu quản lý lớp học của bạn.' : 'Đăng nhập để tiếp tục công việc của bạn.'}</p></div>{error && <div className="toast auth-error"><X size={16}/><span>{error}</span><button onClick={onClearError} aria-label="Đóng"><X size={14}/></button></div>}<form className="auth-form" onSubmit={submit}>{register && <><label>Họ tên<input name="fullName" required minLength={1} maxLength={160} autoComplete="name" placeholder="Nguyễn Văn A"/></label><label>Username<input name="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9._-]+" placeholder="vd: nguyenvana"/></label><label>Email<input name="email" type="email" required placeholder="ban@example.com"/></label><p className="inline-hint">Username chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.</p></>}{!register && <label>Email hoặc username<input name="login" required autoComplete="username" placeholder="ban@example.com"/></label>}<label>Mật khẩu<input name="password" type="password" required minLength={register ? 10 : 1} autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Ít nhất 10 ký tự' : 'Nhập mật khẩu'}/></label>{register && <div className="policy-consent"><input id="policy-consent" name="policyConsent" type="checkbox" required/><label htmlFor="policy-consent">Tôi đã đọc và đồng ý với</label><span><Link to="/terms" target="_blank" rel="noreferrer">Điều Khoản Dịch Vụ</Link> và <Link to="/privacy" target="_blank" rel="noreferrer">Chính Sách Bảo Mật</Link>.</span></div>}<button className="button primary auth-submit" disabled={loading}>{loading && <Spinner/>}{loading ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button></form><div className="auth-toggle">{register ? 'Đã có tài khoản?' : 'Bạn là BCS mới?'} <Link to={register ? '/login' : '/register'} onClick={onClearError}>{register ? 'Đăng nhập' : 'Tạo tài khoản'}</Link></div><div className="auth-foot"><ShieldCheck size={15}/> Dữ liệu lớp học được bảo vệ an toàn</div><nav className="auth-legal-links" aria-label="Chính sách"><Link to="/terms">Điều khoản dịch vụ</Link><Link to="/privacy">Chính sách bảo mật</Link></nav></section><div className="auth-side"><div className="side-orb orb-one"/><div className="side-orb orb-two"/><div className="side-content"><span className="side-kicker">FOXLABS</span><h2>Mọi thông tin lớp học,<br/><em>gọn trong một nơi.</em></h2><p>Quản lý danh sách sinh viên, cộng tác cùng ban cán sự và xử lý dữ liệu dễ dàng hơn.</p><div className="side-stats"><div><b>01</b><span>Không gian<br/>dùng chung</span></div><i/><div><b>∞</b><span>Tiện ích<br/>mở rộng</span></div></div></div><div className="side-bottom">© 2026 FoxLabs · Làm việc gọn gàng hơn</div></div></main>;
}

function AdminAccounts({ accounts, loading, onDelete }: { accounts: User[]; loading: boolean; onDelete: (user: User) => Promise<void> }) { return <section className="accounts-panel panel"><div className="section-head"><div><div className="eyebrow">QUẢN TRỊ</div><h2>Tài khoản BCS <span className="count-badge">{accounts.length}</span></h2></div></div><div className="account-list">{loading ? <LoadingState label="Đang tải danh sách tài khoản…" compact/> : accounts.map(account => <div key={account.id} className="account-row"><span className="avatar">{(account.fullName || account.username).slice(0,1).toUpperCase()}</span><span className="account-copy"><b>{account.fullName || account.username}</b><small>{account.username} · {account.email}</small></span><AsyncButton className="row-action remove" onAction={() => onDelete(account)} loadingText="Đang xóa…" aria-label={`Xóa ${account.username}`}><Trash2 size={16}/></AsyncButton></div>)}{!loading && !accounts.length && <p className="muted">Chưa có tài khoản BCS.</p>}</div></section>; }

function AccountSettings({ session, token, onUpdated, onError }: { session: Session; token: string; onUpdated: (user: User) => void; onError: (error: unknown) => void }) {
  const [profileBusy, setProfileBusy] = useState(false); const [passwordBusy, setPasswordBusy] = useState(false); const [message, setMessage] = useState('');
  async function updateProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProfileBusy(true); const element = event.currentTarget; const form = new FormData(element);
    try { const user = await api<User>('/auth/me', token, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(form)) }); onUpdated({ ...session.user, ...user }); setMessage('Đã cập nhật họ tên và email.'); element.reset(); }
    catch (error) { onError(error); } finally { setProfileBusy(false); }
  }
  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordBusy(true); const element = event.currentTarget; const form = new FormData(element);
    try { await api('/auth/password', token, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(form)) }); setMessage('Đã đổi mật khẩu.'); element.reset(); }
    catch (error) { onError(error); } finally { setPasswordBusy(false); }
  }
  return <div className="account-settings">
    <form className="panel settings-card" onSubmit={updateProfile}><div className="settings-heading"><h2>Thông tin tài khoản</h2><p>Cập nhật họ tên hoặc email đăng nhập.</p></div><label>Họ tên<input name="fullName" required minLength={1} maxLength={160} defaultValue={session.user.fullName || ''}/></label><label>Email<input name="email" type="email" required defaultValue={session.user.email}/></label><label>Xác nhận bằng mật khẩu hiện tại<input name="currentPassword" type="password" required autoComplete="current-password"/></label><div className="dialog-actions"><button className="button primary" disabled={profileBusy}>{profileBusy && <Spinner/>}{profileBusy ? 'Đang lưu…' : 'Lưu thông tin'}</button></div></form>
    <form className="panel settings-card" onSubmit={changePassword}><div className="settings-heading"><h2>Đổi mật khẩu</h2><p>Mật khẩu mới cần có ít nhất 10 ký tự.</p></div><label>Mật khẩu hiện tại<input name="currentPassword" type="password" required autoComplete="current-password"/></label><label>Mật khẩu mới<input name="newPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><label>Xác nhận mật khẩu mới<input name="confirmPassword" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><div className="dialog-actions"><button className="button primary" disabled={passwordBusy}>{passwordBusy && <Spinner/>}{passwordBusy ? 'Đang đổi…' : 'Đổi mật khẩu'}</button></div></form>
    {message && <p className="settings-message">{message}</p>}
  </div>;
}

function Spinner() { return <span className="loading-spinner" aria-hidden="true"/>; }
function LoadingState({ label, compact = false }: { label: string; compact?: boolean }) { return <div className={`loading-state ${compact ? 'compact' : ''}`} role="status"><Spinner/><span>{label}</span></div>; }
function AsyncButton({ onAction, loadingText, children, disabled, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { onAction: () => Promise<unknown>; loadingText: string }) {
  const [loading, setLoading] = useState(false);
  async function run() { if (loading || disabled) return; setLoading(true); try { await onAction(); } finally { setLoading(false); } }
  return <button {...props} className={className} disabled={disabled || loading} aria-busy={loading || undefined} onClick={() => void run()}>{loading && <Spinner/>}{loading ? loadingText : children}</button>;
}

function Dialog({ title, onClose, children }: {title:string;onClose:()=>void;children:React.ReactNode}) { useEffect(() => { const key = (e:KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown',key); return () => window.removeEventListener('keydown',key); },[onClose]); return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header><div><div className="eyebrow">FOXLABS</div><h2 id="dialog-title">{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Đóng"><X size={19}/></button></header>{children}</section></div>; }
function FormContent({ mode, editing, classId, token, onDone, onError }: {mode:'class'|'student'|'invite';editing:Student|null;classId:string;token:string;onDone:(s:string)=>void;onError:(e:unknown)=>void}) {
  const [loading,setLoading] = useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) { e.preventDefault(); if (loading) return; setLoading(true); const data = Object.fromEntries(new FormData(e.currentTarget)); try {
    if (mode==='class') { await api('/classes',token,{method:'POST',body:JSON.stringify(data)}); onDone('Đã tạo lớp học.'); }
    else if (mode==='invite') { await api(`/classes/${classId}/invitations`,token,{method:'POST',body:JSON.stringify(data)}); onDone('Đã thêm BCS vào lớp.'); }
    else { const path=`/classes/${classId}/students${editing?`/${editing._id}`:''}`; const studentData = Object.fromEntries(Object.entries(data).map(([key,value]) => [key, value === '' ? null : value])); await api(path,token,{method:editing?'PATCH':'POST',body:JSON.stringify(studentData)}); onDone(editing?'Đã cập nhật thông tin sinh viên.':'Đã thêm sinh viên.'); }
  } catch(err) { onError(err); } finally { setLoading(false); } }
  if (mode==='class') return <form className="dialog-form" onSubmit={submit}><label>Tên lớp<input autoFocus name="name" required maxLength={100} placeholder="Ví dụ: 12A1 · Khóa 2026"/></label><div className="dialog-actions"><button type="submit" className="button primary" disabled={loading}>{loading && <Spinner/>}{loading?'Đang lưu…':'Tạo lớp học'}</button></div></form>;
  if (mode==='invite') return <form className="dialog-form" onSubmit={submit}><label>Username hoặc email<input autoFocus name="identifier" required placeholder="Tìm tài khoản BCS đã đăng ký"/></label><p className="form-hint">BCS sẽ được thêm vào lớp ngay và có thể cùng quản lý danh sách.</p><div className="dialog-actions"><button type="submit" className="button primary" disabled={loading}>{loading && <Spinner/>}{loading?'Đang thêm…':'Mời vào lớp'}</button></div></form>;
  const values = editing || emptyStudent;
  return <form className="dialog-form student-form" onSubmit={submit}><div className="form-grid"><label>Mã sinh viên <sup>*</sup><input autoFocus name="studentCode" defaultValue={values.studentCode} required maxLength={50}/></label><label>Họ tên <sup>*</sup><input name="fullName" defaultValue={values.fullName} required maxLength={160}/></label><label>Ngày sinh <sup>*</sup><input name="dateOfBirth" type="date" defaultValue={editing ? editing.dateOfBirth.slice(0,10) : ''} required/></label><label>Giới tính<input name="gender" type="text" maxLength={80} defaultValue={values.gender} placeholder="Nhập giới tính"/></label><label>Số điện thoại<input name="phone" type="text" maxLength={30} defaultValue={values.phone}/></label><label>Email<input name="email" type="text" maxLength={254} defaultValue={values.email}/></label><label>Dân tộc<input name="ethnicity" defaultValue={values.ethnicity}/></label><label>Chức vụ<input name="position" defaultValue={values.position}/></label><label className="full-field">Địa chỉ<input name="address" defaultValue={values.address}/></label></div><div className="required-hint"><sup>*</sup> Thông tin bắt buộc</div><div className="dialog-actions"><button type="submit" className="button primary" disabled={loading}>{loading && <Spinner/>}{loading?'Đang lưu…':editing?'Lưu thay đổi':'Thêm sinh viên'}</button></div></form>;
}
