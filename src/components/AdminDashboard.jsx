import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "../assets/logo.png";
import WorshipWeekManager from "./WorshipWeekManager";

const API = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "iesj_admin_token";
const NAV = ["Resumen", "Integrantes", "Plan de cultos", "Ministerios", "Configuración"];

async function api(path, token, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.message || Object.values(data?.errors || {}).flat()[0] || "No se pudo completar la solicitud.";
    throw new Error(message);
  }
  return data;
}

function Icon({ children }) { return <span className="admin-icon" aria-hidden="true">{children}</span>; }
function initials(name = "") { return name.split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase(); }
function fullName(member) { return `${member.first_name} ${member.last_name}`.trim(); }

export default function AdminDashboard() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [page, setPage] = useState("Integrantes");
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState({ members: 0, baptized: 0, in_discipleship: 0, ministries: 0, active: 0 });
  const [teamUsers, setTeamUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const canEdit = ["admin", "pastor", "secretary"].includes(user?.role);
  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const params = new URLSearchParams({ search: query, per_page: "100" });
      if (filter !== "all") params.set("baptized", filter === "baptized" ? "true" : "false");
      const [memberData, statData] = await Promise.all([api(`/members?${params}`, token), api("/dashboard/stats", token)]);
      setMembers(memberData.data || []);
      setStats(statData);
    } catch (err) { setError(err.message); }
  }, [token, query, filter]);

  const refreshTeam = useCallback(async () => {
    if (!token || user?.role !== "admin") return;
    try { const data = await api("/team/users", token); setTeamUsers(data.data || []); }
    catch (err) { setError(err.message); }
  }, [token, user]);

  useEffect(() => {
    if (!token) return;
    api("/auth/me", token).then(({ user: current }) => setUser(current)).catch(() => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); });
  }, [token]);
  useEffect(() => { const timer = window.setTimeout(refresh, 250); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => { if (page === "Configuración") refreshTeam(); }, [page, refreshTeam]);

  async function login(event) {
    event.preventDefault(); setLoginBusy(true); setLoginError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api("/auth/login", null, { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      sessionStorage.setItem(TOKEN_KEY, result.token); setUser(result.user); setToken(result.token);
    } catch (err) { setLoginError(err.message); }
    finally { setLoginBusy(false); }
  }

  async function logout() {
    try { await api("/auth/logout", token, { method: "POST" }); } catch { /* Clear local access even if the network is unavailable. */ }
    sessionStorage.removeItem(TOKEN_KEY); setToken(null); setUser(null);
  }

  async function saveMember(event) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.is_baptized = form.get("is_baptized") === "on";
    for (const key of ["email", "phone", "birth_date", "address", "ministry", "baptism_date", "discipleship_level", "church_position", "notes"]) if (!payload[key]) payload[key] = null;
    try {
      const path = modal.member ? `/members/${modal.member.id}` : "/members";
      await api(path, token, { method: modal.member ? "PUT" : "POST", body: JSON.stringify(payload) });
      setModal(null); setNotice(modal.member ? "Perfil actualizado." : "Integrante agregado."); refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function deleteMember(member) {
    if (!window.confirm(`¿Archivar el perfil de ${fullName(member)}?`)) return;
    try { await api(`/members/${member.id}`, token, { method: "DELETE" }); setNotice("Perfil archivado."); setModal(null); refresh(); }
    catch (err) { setError(err.message); }
  }

  async function addDiploma(event, member) {
    const box = event.currentTarget.parentElement;
    const payload = { name: box.querySelector('[name="diploma_name"]').value, issuer: box.querySelector('[name="diploma_issuer"]').value || null };
    if (!payload.name.trim()) return;
    try { const result = await api(`/members/${member.id}/diplomas`, token, { method: "POST", body: JSON.stringify(payload) }); setModal((current) => ({ ...current, member: { ...current.member, diplomas: [...(current.member.diplomas || []), result.data] } })); setNotice("Diploma agregado."); refresh(); }
    catch (err) { setError(err.message); }
  }

  async function saveTeamUser(event) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/team/users", token, { method: "POST", body: JSON.stringify(Object.fromEntries(form.entries())) });
      setModal(null); setNotice("Cuenta del equipo creada."); refreshTeam();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function updateTeamRole(account, role) {
    try { await api(`/team/users/${account.id}`, token, { method: "PUT", body: JSON.stringify({ role }) }); setNotice("Rol actualizado."); refreshTeam(); }
    catch (err) { setError(err.message); }
  }

  async function toggleTeamUser(account) {
    try { await api(`/team/users/${account.id}`, token, { method: "PUT", body: JSON.stringify({ is_active: !account.is_active }) }); setNotice(account.is_active ? "Cuenta desactivada." : "Cuenta activada."); refreshTeam(); }
    catch (err) { setError(err.message); }
  }

  const memberList = useMemo(() => members.map((member, i) => ({ ...member, initials: initials(fullName(member)), color: ["violet", "blue", "rose", "amber", "teal"][i % 5] })), [members]);

  if (!token) return <main className="admin-login-page"><section className="admin-login-card"><a href="/" className="login-brand"><img src={logo} alt="Logo Iglesia" /><span><strong>Soldados de Jesucristo</strong><small>ESMERALDAS CENTRAL</small></span></a><div className="admin-eyebrow">ACCESO DEL EQUIPO</div><h1>Bienvenido</h1><p>Ingresa tus credenciales para administrar la iglesia.</p><form onSubmit={login}><label>Correo electrónico<input required name="email" type="email" autoComplete="username" placeholder="tu@correo.com" /></label><label>Contraseña<input required name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" /></label>{loginError && <div className="admin-form-error">{loginError}</div>}<button className="admin-primary" disabled={loginBusy}>{loginBusy ? "Ingresando..." : "Ingresar al panel →"}</button></form><a href="/" className="login-back">← Volver al sitio de la iglesia</a></section></main>;

  return <div className="admin-shell">
    <aside className="admin-sidebar"><a className="admin-brand" href="/"><img src={logo} alt="" /><span><strong>Soldados de Jesucristo</strong><small>ESMERALDAS CENTRAL</small></span></a><div className="admin-workspace-label">GESTIÓN DE IGLESIA</div><nav className="admin-nav" aria-label="Navegación de administración">{NAV.map((item, index) => <button key={item} className={page === item ? "active" : ""} onClick={() => { setPage(item); setError(""); }}><Icon>{["⌂", "♙", "☷", "♧", "⚙"][index]}</Icon>{item}{item === "Plan de cultos" && <span className="nav-soon">NUEVO</span>}</button>)}</nav><div className="admin-sidebar-bottom"><div className="admin-help">¿Necesitas ayuda?<br /><span>Consulta la guía del sistema</span><button onClick={() => setNotice("La guía estará disponible próximamente.")}>Ver guía →</button></div><a className="admin-back" href="/">← Volver al sitio público</a></div></aside>
    <main className="admin-main"><header className="admin-topbar"><div className="admin-breadcrumb">Administración <span>/</span> <strong>{page}</strong></div><div className="admin-user"><div className="admin-user-avatar">{initials(user?.name || "AD")}</div><span><strong>{user?.name || "Equipo de iglesia"}</strong><small>{({ admin: "Administrador", pastor: "Pastor", secretary: "Secretaría", ministry_leader: "Líder de ministerio" })[user?.role] || "Equipo"}</small></span><button onClick={logout} title="Cerrar sesión">Salir</button></div></header><div className="admin-content">
      {(page === "Integrantes" || page === "Resumen") && <>
        <div className="admin-welcome"><div><div className="admin-eyebrow">PANEL DE ADMINISTRACIÓN</div><h1>{page === "Resumen" ? "Resumen" : "Integrantes"}</h1><p>Administra la información y el crecimiento de tu comunidad.</p></div>{canEdit && <button className="admin-primary" onClick={() => { setError(""); setModal({ type: "member", member: null }); }}><span>＋</span> Nuevo integrante</button>}</div>
        <section className="admin-stats"><article><div className="stat-top"><span>Total de integrantes</span><span className="stat-icon mint">♙</span></div><strong>{stats.members}</strong><small>Perfiles registrados</small></article><article><div className="stat-top"><span>Personas bautizadas</span><span className="stat-icon blue-bg">♧</span></div><strong>{stats.baptized}</strong><small>De la comunidad</small></article><article><div className="stat-top"><span>En discipulado</span><span className="stat-icon gold-bg">✦</span></div><strong>{stats.in_discipleship}</strong><small>Con nivel asignado</small></article><article><div className="stat-top"><span>Ministerios activos</span><span className="stat-icon violet-bg">♧</span></div><strong>{stats.ministries}</strong><small>Áreas de servicio</small></article></section>
        <section className="admin-list-card"><div className="admin-list-heading"><div><h2>Directorio de integrantes</h2><p>Consulta y organiza los perfiles de tu iglesia.</p></div></div><div className="admin-toolbar"><label className="admin-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, correo o ministerio..." /></label><label className="admin-filter"><span>Bautismo:</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Todos</option><option value="baptized">Bautizados</option><option value="not-baptized">Pendiente</option></select></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>INTEGRANTE</th><th>MINISTERIO</th><th>BAUTISMO</th><th>DISCIPULADO</th><th>CARGO</th><th></th></tr></thead><tbody>{memberList.map((member) => <tr key={member.id}><td><div className="member-cell"><span className={`member-avatar ${member.color}`}>{member.initials}</span><span><strong>{fullName(member)}</strong><small>{member.email || member.phone || "Sin datos de contacto"}</small></span></div></td><td>{member.ministry || "—"}</td><td><span className={`status-pill ${member.is_baptized ? "status-yes" : "status-no"}`}><i />{member.is_baptized ? "Bautizado" : "Pendiente"}</span></td><td>{member.discipleship_level || <span className="table-muted">Sin asignar</span>}</td><td><span className="role-pill">{member.church_position || "Integrante"}</span></td><td><button className="row-action" onClick={() => { setError(""); setModal({ type: "member", member }); }} aria-label={`Ver perfil de ${fullName(member)}`}>{canEdit ? "···" : "Ver"}</button></td></tr>)}</tbody></table>{memberList.length === 0 && <div className="admin-empty">{error ? "No se pudo cargar la información." : "Aún no hay integrantes registrados. Usa “Nuevo integrante” para comenzar."}</div>}</div><div className="admin-pagination"><span>Mostrando <strong>{memberList.length}</strong> de <strong>{stats.members}</strong> integrantes</span><span className="pagination-note">Los perfiles solo son visibles para el equipo autorizado.</span></div></section>
      </>}
      {page === "Plan de cultos" && <WorshipWeekManager token={token} canEdit={canEdit} setNotice={setNotice} />}
      {page === "Ministerios" && <section className="admin-placeholder"><span>♧</span><div className="admin-eyebrow">SIGUIENTE MÓDULO</div><h1>Ministerios</h1><p>La asignación de integrantes a ministerios ya está disponible desde su perfil. En la siguiente mejora podremos administrar ministerios, sus responsables y equipos desde esta sección.</p><button className="admin-secondary" onClick={() => setPage("Integrantes")}>Ir al directorio de integrantes</button></section>}
      {page === "Configuración" && <><div className="admin-welcome"><div><div className="admin-eyebrow">ACCESO Y PERMISOS</div><h1>Cuentas del equipo</h1><p>Invita a las personas que podrán entrar al panel y asigna su rol.</p></div>{user?.role === "admin" && <button className="admin-primary" onClick={() => { setError(""); setModal({ type: "account" }); }}><span>＋</span> Nueva cuenta</button>}</div><section className="admin-list-card"><div className="admin-list-heading"><div><h2>Usuarios autorizados</h2><p>Las cuentas de acceso son distintas de los perfiles del directorio.</p></div></div><div className="team-list">{teamUsers.map((account) => <article className="team-row" key={account.id}><div className="admin-user-avatar">{initials(account.name)}</div><div className="team-details"><strong>{account.name}</strong><small>{account.email}</small></div><select aria-label={`Rol de ${account.name}`} value={account.role} disabled={user?.role !== "admin" || account.id === user?.id} onChange={(event) => updateTeamRole(account, event.target.value)}><option value="admin">Administrador</option><option value="pastor">Pastor</option><option value="secretary">Secretaría</option><option value="ministry_leader">Líder de ministerio</option><option value="viewer">Solo lectura</option></select><span className={`status-pill ${account.is_active ? "status-yes" : "status-no"}`}>{account.is_active ? "Activa" : "Desactivada"}</span>{user?.role === "admin" && account.id !== user?.id && <button className="admin-secondary" onClick={() => toggleTeamUser(account)}>{account.is_active ? "Desactivar" : "Activar"}</button>}</article>)}{teamUsers.length === 0 && <div className="admin-empty">No se encontraron cuentas del equipo.</div>}</div></section><div className="admin-permission-note">Por seguridad, no compartas cuentas. Cada integrante del equipo debe usar su propio acceso.</div></>}
      {error && <div className="admin-inline-error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
      <footer className="admin-footer">Iglesia Evangélica Soldados de Jesucristo <span>•</span> Filial Esmeraldas Central</footer>
    </div></main>
    {notice && <div className="admin-toast" role="status">✓ &nbsp;{notice}<button onClick={() => setNotice("")}>×</button></div>}
    {modal?.type === "member" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="admin-modal admin-modal-wide" role="dialog" aria-modal="true" aria-labelledby="member-form-title"><div className="modal-heading"><div><div className="admin-eyebrow">DIRECTORIO</div><h2 id="member-form-title">{modal.member ? "Perfil de integrante" : "Nuevo integrante"}</h2><p>Los datos personales solo son accesibles al equipo con permisos.</p></div><button onClick={() => setModal(null)} aria-label="Cerrar">×</button></div><form onSubmit={saveMember}>{error && <div className="admin-form-error" role="alert">{error}</div>}<div className="modal-fields"><label>Nombres *<input name="first_name" required defaultValue={modal.member?.first_name || ""} /></label><label>Apellidos *<input name="last_name" required defaultValue={modal.member?.last_name || ""} /></label></div><div className="modal-fields"><label>Correo electrónico<input name="email" type="email" defaultValue={modal.member?.email || ""} /></label><label>Teléfono<input name="phone" defaultValue={modal.member?.phone || ""} /></label></div><div className="modal-fields"><label>Fecha de nacimiento<input name="birth_date" type="date" defaultValue={modal.member?.birth_date || ""} /></label><label>Ministerio<input name="ministry" defaultValue={modal.member?.ministry || ""} placeholder="Ej. Alabanza" /></label></div><div className="modal-fields"><label>Nivel de discipulado<input name="discipleship_level" defaultValue={modal.member?.discipleship_level || ""} placeholder="Ej. Nivel I" /></label><label>Cargo en la misión<input name="church_position" defaultValue={modal.member?.church_position || ""} placeholder="Ej. Líder de jóvenes" /></label></div><label>Dirección<input name="address" defaultValue={modal.member?.address || ""} /></label><label className="baptized-check"><input type="checkbox" name="is_baptized" defaultChecked={modal.member?.is_baptized || false} /> Está bautizado</label><label>Fecha de bautismo<input name="baptism_date" type="date" defaultValue={modal.member?.baptism_date || ""} /></label><label>Notas internas<textarea name="notes" rows="2" defaultValue={modal.member?.notes || ""} /></label>{modal.member?.diplomas?.length > 0 && <div className="diploma-list"><strong>Diplomas y certificados</strong>{modal.member.diplomas.map((diploma) => <span key={diploma.id}>✦ {diploma.name}{diploma.issuer ? ` · ${diploma.issuer}` : ""}</span>)}</div>}{modal.member && canEdit && <div className="diploma-add"><input name="diploma_name" placeholder="Nombre del diploma" /><input name="diploma_issuer" placeholder="Otorgado por" /><button type="button" className="admin-secondary" onClick={(event) => addDiploma(event, modal.member)}>＋ Diploma</button></div>}<div className="modal-actions">{modal.member && canEdit && <button type="button" className="admin-danger" onClick={() => deleteMember(modal.member)}>Archivar perfil</button>}<button type="button" className="admin-secondary" onClick={() => setModal(null)}>Cerrar</button>{canEdit && <button type="submit" className="admin-primary" disabled={busy}>{busy ? "Guardando..." : "Guardar cambios"}</button>}</div></form></section></div>}
    {modal?.type === "account" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="account-form-title"><div className="modal-heading"><div><div className="admin-eyebrow">CUENTAS DEL EQUIPO</div><h2 id="account-form-title">Nueva cuenta</h2><p>Se creará un acceso personal para esta persona.</p></div><button onClick={() => setModal(null)} aria-label="Cerrar">×</button></div><form onSubmit={saveTeamUser}>{error && <div className="admin-form-error" role="alert">{error}</div>}<label>Nombre completo<input name="name" required /></label><label>Correo electrónico<input name="email" type="email" required /></label><label>Contraseña temporal <input name="password" type="password" minLength="12" required /><small className="field-help">Mínimo 12 caracteres. Entrégala por un canal privado y acuerden cambiarla.</small></label><label>Rol<select name="role" defaultValue="secretary"><option value="admin">Administrador</option><option value="pastor">Pastor</option><option value="secretary">Secretaría</option><option value="ministry_leader">Líder de ministerio</option><option value="viewer">Solo lectura</option></select></label><div className="modal-actions"><button type="button" className="admin-secondary" onClick={() => setModal(null)}>Cancelar</button><button className="admin-primary" disabled={busy}>{busy ? "Creando..." : "Crear cuenta"}</button></div></form></section></div>}
  </div>;
}
