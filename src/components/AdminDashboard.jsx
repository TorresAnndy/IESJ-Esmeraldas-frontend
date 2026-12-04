import { useCallback, useEffect, useMemo, useState } from "react";
import logo from "../assets/logo.png";
import WorshipWeekManager from "./WorshipWeekManager";

const API = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "iesj_admin_token";
const NAV = [
  { label: "Resumen", icon: "⌂", permission: "dashboard.view" },
  { label: "Integrantes", icon: "♙", permission: "members.view" },
  { label: "Plan de cultos", icon: "☷", permission: "worship.view" },
  { label: "Ministerios", icon: "♧", permission: "ministries.view" },
  { label: "Configuración", icon: "⚙", adminOnly: true },
];

async function api(path, token, options = {}) {
  const { isMultipart, ...fetchOptions } = options;
  const response = await fetch(`${API}${path}`, { ...fetchOptions, headers: { Accept: "application/json", ...(options.body && !isMultipart ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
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
function hasPermission(user, permission) { return user?.role === "admin" || user?.permissions?.includes(permission); }
function groupPermissions(permissions) { return permissions.reduce((groups, permission) => ({ ...groups, [permission.group]: [...(groups[permission.group] || []), permission] }), {}); }

export default function AdminDashboard() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [page, setPage] = useState("Resumen");
  const [members, setMembers] = useState([]);
  const [ministries, setMinistries] = useState([]);
  const [stats, setStats] = useState({ members: 0, baptized: 0, in_discipleship: 0, ministries: 0, active: 0 });
  const [teamRoles, setTeamRoles] = useState([]);
  const [permissionCatalog, setPermissionCatalog] = useState([]);
  const [rolesReady, setRolesReady] = useState(false);
  const [memberAccount, setMemberAccount] = useState(null);
  const [accountReady, setAccountReady] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const visibleNavigation = useMemo(() => NAV.filter((item) => item.adminOnly ? user?.role === "admin" : hasPermission(user, item.permission)), [user]);
  const canManageMembers = hasPermission(user, "members.manage");
  const canManageMinistries = hasPermission(user, "ministries.manage");
  const canEditWorship = hasPermission(user, "worship.manage");
  const refresh = useCallback(async () => {
    if (!token || !user) return;
    try {
      const params = new URLSearchParams({ search: query, per_page: "100" });
      if (filter !== "all") params.set("baptized", filter === "baptized" ? "true" : "false");
      const requests = [];
      if (hasPermission(user, "members.view")) requests.push(api(`/members?${params}`, token).then((memberData) => setMembers(memberData.data || [])));
      else setMembers([]);
      if (hasPermission(user, "dashboard.view")) requests.push(api("/dashboard/stats", token).then(setStats));
      else setStats({ members: 0, baptized: 0, in_discipleship: 0, ministries: 0, active: 0 });
      if (hasPermission(user, "ministries.view")) requests.push(api("/ministries", token).then((data) => setMinistries(data.data || [])));
      else setMinistries([]);
      if (hasPermission(user, "ministries.manage") && !hasPermission(user, "members.view")) requests.push(api("/ministry-participants", token).then((data) => setMembers(data.data || [])));
      await Promise.all(requests);
    } catch (err) { setError(err.message); }
  }, [token, user, query, filter]);

  const refreshTeam = useCallback(async () => {
    if (!token || user?.role !== "admin") return;
    setRolesReady(false);
    try {
      const rolesData = await api("/team/roles", token);
      setTeamRoles(rolesData.data || []);
      setPermissionCatalog(rolesData.permission_catalog || []);
    }
    catch (err) { setError(err.message); }
    finally { setRolesReady(true); }
  }, [token, user]);

  useEffect(() => {
    if (!token) return;
    api("/auth/me", token).then(({ user: current }) => setUser(current)).catch(() => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); });
  }, [token]);
  useEffect(() => {
    if (!user) return;
    if (!visibleNavigation.some((item) => item.label === page)) setPage(visibleNavigation[0]?.label || "");
  }, [user, visibleNavigation, page]);
  useEffect(() => { const timer = window.setTimeout(refresh, 250); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => { if (user?.role === "admin") refreshTeam(); }, [user, refreshTeam]);
  useEffect(() => {
    if (!token || user?.role !== "admin" || !modal?.member || !["member", "member-account"].includes(modal.type)) return;
    setMemberAccount(null);
    setAccountReady(false);
    api(`/members/${modal.member.id}/account`, token).then(({ data }) => setMemberAccount(data)).catch((err) => setError(err.message)).finally(() => setAccountReady(true));
  }, [token, user, modal?.member?.id, modal?.type]);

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
    if (!canManageMembers) return;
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
    if (!canManageMembers) return;
    if (!window.confirm(`¿Archivar el perfil de ${fullName(member)}?`)) return;
    try { await api(`/members/${member.id}`, token, { method: "DELETE" }); setNotice("Perfil archivado."); setModal(null); refresh(); }
    catch (err) { setError(err.message); }
  }

  async function addDiploma(event, member) {
    if (!canManageMembers) return;
    const box = event.currentTarget.parentElement;
    const payload = { name: box.querySelector('[name="diploma_name"]').value, issuer: box.querySelector('[name="diploma_issuer"]').value || null };
    if (!payload.name.trim()) return;
    try { const result = await api(`/members/${member.id}/diplomas`, token, { method: "POST", body: JSON.stringify(payload) }); setModal((current) => ({ ...current, member: { ...current.member, diplomas: [...(current.member.diplomas || []), result.data] } })); setNotice("Diploma agregado."); refresh(); }
    catch (err) { setError(err.message); }
  }

  async function saveMemberAccount(event) {
    if (user?.role !== "admin" || !modal?.member) return;
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.is_active = form.get("is_active") === "on";
    if (!payload.password) delete payload.password;
    try {
      const { data } = await api(`/members/${modal.member.id}/account`, token, { method: "PUT", body: JSON.stringify(payload) });
      setMemberAccount(data); setNotice(memberAccount ? "Acceso actualizado." : "Acceso creado."); setModal({ type: "member", member: modal.member });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function saveTeamRole(event) {
    event.preventDefault();
    if (user?.role !== "admin") return;
    setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const permissions = form.getAll("permissions");
    const payload = { name: form.get("name"), description: form.get("description") || null, permissions };
    try {
      const isEditing = Boolean(modal.role);
      await api(isEditing ? `/team/roles/${modal.role.id}` : "/team/roles", token, { method: isEditing ? "PUT" : "POST", body: JSON.stringify(payload) });
      setModal(null);
      setNotice(isEditing ? "Permisos del rol actualizados." : "Rol creado.");
      refreshTeam();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function deleteTeamRole(role) {
    if (user?.role !== "admin" || role.is_system || !window.confirm(`¿Eliminar el rol ${role.name}?`)) return;
    try {
      await api(`/team/roles/${role.id}`, token, { method: "DELETE" });
      setNotice("Rol eliminado.");
      refreshTeam();
    } catch (err) { setError(err.message); }
  }

  async function saveMinistry(event) {
    if (!canManageMinistries) return;
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const isEditing = Boolean(modal.ministry);
    if (isEditing) form.append("_method", "PUT");
    try {
      const { data } = await api(isEditing ? `/ministries/${modal.ministry.id}` : "/ministries", token, { method: "POST", body: form, isMultipart: true });
      setModal(null); setNotice(isEditing ? "Ministerio actualizado." : "Ministerio creado.");
      setMinistries((current) => isEditing ? current.map((ministry) => ministry.id === data.id ? data : ministry) : [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
      refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function deleteMinistry(ministry) {
    if (!canManageMinistries || !window.confirm(`¿Eliminar el ministerio ${ministry.name}?`)) return;
    try {
      await api(`/ministries/${ministry.id}`, token, { method: "DELETE" });
      setMinistries((current) => current.filter((item) => item.id !== ministry.id));
      setNotice("Ministerio eliminado.");
    } catch (err) { setError(err.message); }
  }

  const memberList = useMemo(() => members.map((member, i) => ({ ...member, initials: initials(fullName(member)), color: ["violet", "blue", "rose", "amber", "teal"][i % 5] })), [members]);

  if (!token) return <main className="admin-login-page"><section className="admin-login-card"><a href="/" className="login-brand"><img src={logo} alt="Logo Iglesia" /><span><strong>Soldados de Jesucristo</strong><small>ESMERALDAS CENTRAL</small></span></a><div className="admin-eyebrow">ACCESO DEL EQUIPO</div><h1>Bienvenido</h1><p>Ingresa tus credenciales para administrar la iglesia.</p><form onSubmit={login}><label>Correo electrónico<input required name="email" type="email" autoComplete="username" placeholder="tu@correo.com" /></label><label>Contraseña<input required name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" /></label>{loginError && <div className="admin-form-error">{loginError}</div>}<button className="admin-primary" disabled={loginBusy}>{loginBusy ? "Ingresando..." : "Ingresar al panel →"}</button></form><a href="/" className="login-back">← Volver al sitio de la iglesia</a></section></main>;

  return <div className="admin-shell">
    <aside className="admin-sidebar"><a className="admin-brand" href="/"><img src={logo} alt="" /><span><strong>Soldados de Jesucristo</strong><small>ESMERALDAS CENTRAL</small></span></a><div className="admin-workspace-label">GESTIÓN DE IGLESIA</div><nav className="admin-nav" aria-label="Navegación de administración">{visibleNavigation.map((item) => <button key={item.label} className={page === item.label ? "active" : ""} onClick={() => { setPage(item.label); setError(""); }}><Icon>{item.icon}</Icon>{item.label}{item.label === "Plan de cultos" && <span className="nav-soon">NUEVO</span>}</button>)}</nav><div className="admin-sidebar-bottom"><div className="admin-help">¿Necesitas ayuda?<br /><span>Consulta la guía del sistema</span><button onClick={() => setNotice("La guía estará disponible próximamente.")}>Ver guía →</button></div><a className="admin-back" href="/">← Volver al sitio público</a></div></aside>
    <main className="admin-main"><header className="admin-topbar"><div className="admin-breadcrumb">Administración <span>/</span> <strong>{page}</strong></div><div className="admin-user"><div className="admin-user-avatar">{initials(user?.name || "AD")}</div><span><strong>{user?.name || "Equipo de iglesia"}</strong><small>{user?.role_name || ({ admin: "Administrador", pastor: "Pastor", secretary: "Secretaría", ministry_leader: "Líder de ministerio" })[user?.role] || "Equipo"}</small></span><button onClick={logout} title="Cerrar sesión">Salir</button></div></header><div className="admin-content">
      {page === "Resumen" && <>
        <div className="admin-welcome"><div><div className="admin-eyebrow">PANEL DE ADMINISTRACIÓN</div><h1>Resumen</h1><p>Indicadores generales de la comunidad.</p></div></div>
        <section className="admin-stats"><article><div className="stat-top"><span>Total de integrantes</span><span className="stat-icon mint">♙</span></div><strong>{stats.members}</strong><small>Perfiles registrados</small></article><article><div className="stat-top"><span>Personas bautizadas</span><span className="stat-icon blue-bg">♧</span></div><strong>{stats.baptized}</strong><small>De la comunidad</small></article><article><div className="stat-top"><span>En discipulado</span><span className="stat-icon gold-bg">✦</span></div><strong>{stats.in_discipleship}</strong><small>Con nivel asignado</small></article><article><div className="stat-top"><span>Ministerios activos</span><span className="stat-icon violet-bg">♧</span></div><strong>{stats.ministries}</strong><small>Áreas de servicio</small></article></section>
      </>}
      {page === "Integrantes" && <>
        <div className="admin-welcome"><div><div className="admin-eyebrow">PANEL DE ADMINISTRACIÓN</div><h1>Integrantes</h1><p>Administra la información y el crecimiento de tu comunidad.</p></div>{canManageMembers && <button className="admin-primary" onClick={() => { setError(""); setModal({ type: "member", member: null }); }}><span>＋</span> Nuevo integrante</button>}</div>
        <section className="admin-list-card"><div className="admin-list-heading"><div><h2>Directorio de integrantes</h2><p>Consulta y organiza los perfiles de tu iglesia.</p></div></div><div className="admin-toolbar"><label className="admin-search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, correo o ministerio..." /></label><label className="admin-filter"><span>Bautismo:</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Todos</option><option value="baptized">Bautizados</option><option value="not-baptized">Pendiente</option></select></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>INTEGRANTE</th><th>MINISTERIO</th><th>BAUTISMO</th><th>DISCIPULADO</th><th>CARGO</th><th></th></tr></thead><tbody>{memberList.map((member) => <tr key={member.id}><td><div className="member-cell"><span className={`member-avatar ${member.color}`}>{member.initials}</span><span><strong>{fullName(member)}</strong><small>{member.email || member.phone || "Sin datos de contacto"}</small></span></div></td><td>{member.ministry || "—"}</td><td><span className={`status-pill ${member.is_baptized ? "status-yes" : "status-no"}`}><i />{member.is_baptized ? "Bautizado" : "Pendiente"}</span></td><td>{member.discipleship_level || <span className="table-muted">Sin asignar</span>}</td><td><span className="role-pill">{member.church_position || "Integrante"}</span></td><td><button className="row-action" onClick={() => { setError(""); setModal({ type: "member", member }); }} aria-label={`Ver perfil de ${fullName(member)}`}>{canManageMembers ? "···" : "Ver"}</button></td></tr>)}</tbody></table>{memberList.length === 0 && <div className="admin-empty">{error ? "No se pudo cargar la información." : "Aún no hay integrantes registrados. Usa “Nuevo integrante” para comenzar."}</div>}</div><div className="admin-pagination"><span>Mostrando <strong>{memberList.length}</strong> de <strong>{stats.members}</strong> integrantes</span><span className="pagination-note">Los perfiles solo son visibles para el equipo autorizado.</span></div></section>
      </>}
      {page === "Plan de cultos" && <WorshipWeekManager token={token} canEdit={canEditWorship} setNotice={setNotice} />}
      {page === "Ministerios" && <><div className="admin-welcome"><div><div className="admin-eyebrow">ORGANIZACIÓN</div><h1>Ministerios</h1><p>Administra las áreas de servicio y sus integrantes.</p></div>{canManageMinistries && <button className="admin-primary" onClick={() => { setError(""); setModal({ type: "ministry", ministry: null }); }}>＋ Crear ministerio</button>}</div><section className="ministry-grid">{ministries.map((ministry) => <article className="ministry-card" key={ministry.id}><div className="ministry-card-top"><div className="ministry-logo">{ministry.logo_url ? <img src={ministry.logo_url} alt={`Logo de ${ministry.name}`} /> : <span>♧</span>}</div><span className={`status-pill ${ministry.is_active ? "status-yes" : "status-no"}`}><i />{ministry.is_active ? "Activo" : "Inactivo"}</span></div><div className="ministry-card-body"><h2>{ministry.name}</h2><p>{ministry.description || "Sin descripción."}</p><div className="ministry-members-heading"><strong>Integrantes</strong><span>{ministry.members_count}</span></div><div className="ministry-member-list">{ministry.members.slice(0, 4).map((member) => <span key={member.id}>{initials(`${member.first_name} ${member.last_name}`)} {member.first_name} {member.last_name}</span>)}{ministry.members_count > 4 && <small>+{ministry.members_count - 4} más</small>}{ministry.members_count === 0 && <small>Sin integrantes asignados</small>}</div></div>{canManageMinistries && <div className="ministry-card-actions"><button className="admin-secondary" onClick={() => { setError(""); setModal({ type: "ministry", ministry }); }}>Editar</button><button className="admin-danger" onClick={() => deleteMinistry(ministry)}>Eliminar</button></div>}</article>)}{ministries.length === 0 && <div className="admin-empty ministry-empty">{error ? "No se pudieron cargar los ministerios." : "Aún no hay ministerios. Usa “Crear ministerio” para agregar el primero."}</div>}</section></>}
      {!page && <section className="admin-placeholder"><div className="admin-eyebrow">ACCESO RESTRINGIDO</div><h1>No tienes vistas asignadas</h1><p>Solicita al administrador que asigne los permisos correspondientes a tu rol.</p></section>}
      {page === "Configuración" && <><div className="admin-welcome"><div><div className="admin-eyebrow">ACCESO Y PERMISOS</div><h1>Roles y permisos</h1><p>Cada rol reúne permisos para vistas y acciones del sistema.</p></div><button className="admin-primary" onClick={() => { setError(""); setModal({ type: "role", role: null }); }}>＋ Crear rol</button></div><section className="admin-list-card"><div className="admin-list-heading"><div><h2>Roles disponibles</h2><p>Asigna un rol a una cuenta desde la ficha del integrante.</p></div></div><div className="team-role-grid">{teamRoles.map((role) => <article className="team-role-card" key={role.id}><div className="team-role-heading"><div><h3>{role.name}</h3><small>{role.slug === "admin" ? "Control total" : `${role.users_count} ${role.users_count === 1 ? "cuenta" : "cuentas"}`}{role.is_system ? " · Rol del sistema" : " · Rol personalizado"}</small></div>{role.slug !== "admin" && <div><button className="admin-secondary" onClick={() => { setError(""); setModal({ type: "role", role }); }}>Editar</button>{!role.is_system && role.users_count === 0 && <button className="admin-danger" onClick={() => deleteTeamRole(role)}>Eliminar</button>}</div>}</div><p>{role.description || (role.slug === "admin" ? "Acceso completo a todo el sistema." : "Sin descripción.")}</p><div className="role-permission-tags">{role.slug === "admin" ? <span>Todos los permisos</span> : role.permissions.map((key) => <span key={key}>{permissionCatalog.find((permission) => permission.key === key)?.label || key}</span>)}</div></article>)}{teamRoles.length === 0 && <div className="admin-empty">{rolesReady ? "No hay roles configurados." : "Cargando roles…"}</div>}</div></section><div className="admin-permission-note">Los accesos de cada persona se administran desde Integrantes. Sus acciones disponibles corresponden a los permisos de su rol.</div></>}
      {error && <div className="admin-inline-error" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
      <footer className="admin-footer">Iglesia Evangélica Soldados de Jesucristo <span>•</span> Filial Esmeraldas Central</footer>
    </div></main>
    {notice && <div className="admin-toast" role="status">✓ &nbsp;{notice}<button onClick={() => setNotice("")}>×</button></div>}
    {modal?.type === "member" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="admin-modal admin-modal-wide" role="dialog" aria-modal="true" aria-labelledby="member-form-title"><div className="modal-heading"><div><div className="admin-eyebrow">DIRECTORIO</div><h2 id="member-form-title">{modal.member ? "Perfil de integrante" : "Nuevo integrante"}</h2><p>{canManageMembers ? "Administra los datos del perfil." : "Consulta los datos del perfil."}</p></div><button onClick={() => setModal(null)} aria-label="Cerrar">×</button></div><form onSubmit={saveMember}>{error && <div className="admin-form-error" role="alert">{error}</div>}<fieldset className="member-form-fields" disabled={!canManageMembers}><div className="modal-fields"><label>Nombres *<input name="first_name" required defaultValue={modal.member?.first_name || ""} /></label><label>Apellidos *<input name="last_name" required defaultValue={modal.member?.last_name || ""} /></label></div><div className="modal-fields"><label>Correo electrónico<input name="email" type="email" defaultValue={modal.member?.email || ""} /></label><label>Teléfono<input name="phone" defaultValue={modal.member?.phone || ""} /></label></div><div className="modal-fields"><label>Fecha de nacimiento<input name="birth_date" type="date" defaultValue={modal.member?.birth_date || ""} /></label><label>Ministerio<input name="ministry" defaultValue={modal.member?.ministry || ""} placeholder="Ej. Alabanza" /></label></div><div className="modal-fields"><label>Nivel de discipulado<input name="discipleship_level" defaultValue={modal.member?.discipleship_level || ""} placeholder="Ej. Nivel I" /></label><label>Cargo en la misión<input name="church_position" defaultValue={modal.member?.church_position || ""} placeholder="Ej. Líder de jóvenes" /></label></div><label>Dirección<input name="address" defaultValue={modal.member?.address || ""} /></label><label className="baptized-check"><input type="checkbox" name="is_baptized" defaultChecked={modal.member?.is_baptized || false} /> Está bautizado</label><label>Fecha de bautismo<input name="baptism_date" type="date" defaultValue={modal.member?.baptism_date || ""} /></label><label>Notas internas<textarea name="notes" rows="2" defaultValue={modal.member?.notes || ""} /></label></fieldset>{modal.member?.diplomas?.length > 0 && <div className="diploma-list"><strong>Diplomas y certificados</strong>{modal.member.diplomas.map((diploma) => <span key={diploma.id}>✦ {diploma.name}{diploma.issuer ? ` · ${diploma.issuer}` : ""}</span>)}</div>}{modal.member && canManageMembers && <div className="diploma-add"><input name="diploma_name" placeholder="Nombre del diploma" /><input name="diploma_issuer" placeholder="Otorgado por" /><button type="button" className="admin-secondary" onClick={(event) => addDiploma(event, modal.member)}>＋ Diploma</button></div>}<div className="modal-actions">{modal.member && user?.role === "admin" && <button type="button" className="admin-secondary" onClick={() => { setError(""); setModal({ type: "member-account", member: modal.member }); }}>Configurar acceso al sistema</button>}{modal.member && canManageMembers && <button type="button" className="admin-danger" onClick={() => deleteMember(modal.member)}>Archivar perfil</button>}<button type="button" className="admin-secondary" onClick={() => setModal(null)}>Cerrar</button>{canManageMembers && <button type="submit" className="admin-primary" disabled={busy}>{busy ? "Guardando..." : "Guardar cambios"}</button>}</div></form></section></div>}
    {modal?.type === "member-account" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal({ type: "member", member: modal.member }); }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="member-account-title"><div className="modal-heading"><div><div className="admin-eyebrow">ACCESO DEL INTEGRANTE</div><h2 id="member-account-title">{memberAccount ? "Administrar acceso" : "Crear acceso"}</h2><p>La persona accederá a las vistas y acciones incluidas en su rol.</p></div><button onClick={() => setModal({ type: "member", member: modal.member })} aria-label="Cerrar">×</button></div>{!rolesReady || !accountReady ? <p>Cargando roles y datos de acceso…</p> : <form key={memberAccount?.id || `member-${modal.member.id}-account`} onSubmit={saveMemberAccount}>{error && <div className="admin-form-error" role="alert">{error}</div>}<label>Nombre completo<input name="name" required defaultValue={memberAccount?.name || `${modal.member.first_name} ${modal.member.last_name}`} /></label><label>Correo de acceso<input name="email" type="email" required defaultValue={memberAccount?.email || modal.member.email || ""} /></label><label>Rol<select name="role" required defaultValue={memberAccount?.role || teamRoles.find((role) => role.slug === "viewer")?.slug || teamRoles[0]?.slug}>{teamRoles.map((role) => <option key={role.id} value={role.slug}>{role.name}</option>)}</select></label><label>{memberAccount ? "Nueva contraseña (opcional)" : "Contraseña temporal"}<input name="password" type="password" minLength="12" required={!memberAccount} /><small className="field-help">Mínimo 12 caracteres. Si se deja vacío, conserva la contraseña actual.</small></label>{memberAccount && <label className="baptized-check"><input type="checkbox" name="is_active" defaultChecked={memberAccount.is_active} /> Cuenta activa</label>}<div className="modal-actions"><button type="button" className="admin-secondary" onClick={() => setModal({ type: "member", member: modal.member })}>Volver</button><button className="admin-primary" disabled={busy || !teamRoles.length}>{busy ? "Guardando…" : memberAccount ? "Guardar acceso" : "Crear acceso"}</button></div></form>}</section></div>}
    {modal?.type === "role" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="admin-modal admin-modal-wide" role="dialog" aria-modal="true" aria-labelledby="role-form-title"><div className="modal-heading"><div><div className="admin-eyebrow">ACCESO Y PERMISOS</div><h2 id="role-form-title">{modal.role ? `Editar ${modal.role.name}` : "Crear rol"}</h2><p>Selecciona las vistas y acciones disponibles para este rol.</p></div><button onClick={() => setModal(null)} aria-label="Cerrar">×</button></div><form key={modal.role?.id || "new-role"} onSubmit={saveTeamRole}>{error && <div className="admin-form-error" role="alert">{error}</div>}<label>Nombre del rol<input name="name" required maxLength="100" defaultValue={modal.role?.name || ""} /></label><label>Descripción<input name="description" maxLength="255" defaultValue={modal.role?.description || ""} placeholder="Describe las responsabilidades de este rol" /></label><div className="permission-groups">{Object.entries(groupPermissions(permissionCatalog)).map(([group, permissions]) => <fieldset className="permission-group" key={group}><legend>{group}</legend>{permissions.map((permission) => <label key={permission.key}><input type="checkbox" name="permissions" value={permission.key} defaultChecked={modal.role?.permissions?.includes(permission.key) || false} /><span><strong>{permission.label}</strong><small>{permission.key}</small></span></label>)}</fieldset>)}</div><div className="modal-actions"><button type="button" className="admin-secondary" onClick={() => setModal(null)}>Cancelar</button><button className="admin-primary" disabled={busy}>{busy ? "Guardando..." : "Guardar rol"}</button></div></form></section></div>}
    {modal?.type === "ministry" && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="admin-modal admin-modal-wide" role="dialog" aria-modal="true" aria-labelledby="ministry-form-title"><div className="modal-heading"><div><div className="admin-eyebrow">ORGANIZACIÓN</div><h2 id="ministry-form-title">{modal.ministry ? "Editar ministerio" : "Crear ministerio"}</h2><p>Define su imagen, descripción, integrantes y estado.</p></div><button onClick={() => setModal(null)} aria-label="Cerrar">×</button></div><form key={modal.ministry?.id || "new-ministry"} onSubmit={saveMinistry} encType="multipart/form-data">{error && <div className="admin-form-error" role="alert">{error}</div>}<label>Nombre del ministerio<input name="name" required maxLength="120" defaultValue={modal.ministry?.name || ""} /></label><label>Descripción<textarea name="description" rows="3" maxLength="1000" defaultValue={modal.ministry?.description || ""} placeholder="Describe brevemente el propósito del ministerio" /></label><div className="modal-fields ministry-form-row"><label>Logo del ministerio<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" /> <small className="field-help">PNG, JPG o WebP. Máximo 2 MB.</small></label>{modal.ministry?.logo_url && <div className="ministry-form-logo"><img src={modal.ministry.logo_url} alt={`Logo actual de ${modal.ministry.name}`} /><span>Logo actual</span></div>}</div><label>Estado<select name="is_active" defaultValue={modal.ministry?.is_active === false ? "0" : "1"}><option value="1">Activo</option><option value="0">Inactivo</option></select></label><input type="hidden" name="member_ids_present" value="1" /><fieldset className="ministry-member-picker"><legend>Integrantes</legend><p>Selecciona las personas que pertenecen a este ministerio.</p><div>{members.map((member) => <label key={member.id}><input type="checkbox" name="member_ids[]" value={member.id} defaultChecked={modal.ministry?.members?.some((assigned) => assigned.id === member.id) || false} /><span>{member.first_name} {member.last_name}</span></label>)}</div>{members.length === 0 && <small>No hay integrantes disponibles para asignar.</small>}</fieldset><div className="modal-actions"><button type="button" className="admin-secondary" onClick={() => setModal(null)}>Cancelar</button><button className="admin-primary" disabled={busy}>{busy ? "Guardando…" : modal.ministry ? "Guardar cambios" : "Crear ministerio"}</button></div></form></section></div>}
  </div>;
}
