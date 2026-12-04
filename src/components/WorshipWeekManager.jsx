import { useEffect, useMemo, useState } from "react";
import logo from "../assets/logo.png";
import ecuadorCoatOfArms from "../assets/escudo-ecuador.png";
import churchWatermark from "../assets/logo-marca-agua.png";
import "./WorshipWeekManager.css";

const ACTIVITIES = [
  "Oración de inicio",
  "Dirección del culto",
  "Lectura de la Palabra",
  "Adoración",
  "Alabanza",
  "Oración por las ofrendas",
  "Especial",
  "Predicación",
];

const SERVICE_TYPES = [
  "Escuela dominical",
  "Ministerial",
  "Culto de oración",
  "Culto de doctrina bíblica",
  "Culto de doctrina bíblica",
  "Vigilia",
];

const RESPONSIBILITY_TYPES = [
  "Líder responsable de la semana",
  "Ujier responsable de la semana",
  "Pastor encargado",
  "Pastora encargada",
];

const API = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const emptyAssignment = () => ({ church_member_id: "", participant_name: "", participant_mode: "member" });

const PRINT_STYLES = `
  @page { size: A4 portrait; margin: 8mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { width: 100%; height: 100%; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; color: #111; }
  .plan-paper { position: relative; isolation: isolate; display: flex; flex-direction: column; width: 100%; height: 100%; overflow: hidden; padding: 0; background: #fff; color: #111; font-size: 9pt; }
  .plan-paper-watermark { position: absolute; z-index: 0; top: 50%; left: 50%; width: 96%; transform: translate(-50%, -50%); opacity: .13; pointer-events: none; }
  .plan-paper-watermark img { display: block; width: 100%; height: auto; filter: grayscale(1); }
  .plan-paper-header, .plan-paper-services, .plan-paper-bottom { position: relative; z-index: 1; }
  .plan-paper-header { display: grid; grid-template-columns: 25mm minmax(0, 1fr) 25mm; gap: 2mm; align-items: center; margin: 0 0 4mm; text-align: center; flex: none; }
  .plan-paper-header img { display: block; width: 24mm; height: 24mm; object-fit: contain; }
  .plan-paper-header > div { grid-column: 2; grid-row: 1; }
  .plan-paper-header img:last-of-type { grid-column: 3; grid-row: 1; justify-self: end; }
  .plan-paper-header strong { display: block; font-size: 10pt; line-height: 1.2; }
  .plan-paper-header span { display: block; margin-top: 1mm; font-size: 8pt; }
  .plan-paper-header h3 { margin: 2mm 0 1mm; color: #ee0000; font-size: 12pt; }
  .plan-paper-header p, .plan-paper-header small { display: block; margin: 1mm 0; color: #ee0000; font-size: 8pt; }
  .plan-paper-services { display: grid; grid-auto-rows: min-content; align-content: start; gap: 1mm; flex: 1 1 auto; min-height: 0; }
  .plan-paper-day { margin: 0; break-inside: avoid; page-break-inside: avoid; }
  .plan-paper-day-heading { display: flex; justify-content: space-between; align-items: end; gap: 4mm; margin: 0 0 .7mm; padding: 0 0 .8mm; border-bottom: 1px solid #ee0000; color: #ee0000; }
  .plan-paper-day-heading strong { font-size: 9pt; line-height: 1.1; }
  .plan-paper-rows { display: grid; grid-template-columns: minmax(0, 1fr) minmax(65mm, .72fr); column-gap: 5mm; }
  .plan-paper-row { display: contents; font-size: 9pt; line-height: 1.12; }
  .plan-paper-row span { padding: .15mm 0; overflow-wrap: anywhere; }
  .plan-paper-row span:first-child { padding-left: 3px; }
  .plan-paper-row span:last-child { color: #39403d; }
  .plan-paper-bottom { flex: 0 0 auto; margin-top: auto; }
  .plan-paper-extra { margin: 0 0 2mm; padding: 2mm 0 0; border: 0; font-size: 9pt; break-inside: avoid; page-break-inside: avoid; }
  .plan-paper-responsibility-list { display: grid; gap: 1mm; }
  .plan-paper-extra .plan-paper-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(65mm, .72fr); column-gap: 5mm; }
  .plan-paper-pastor-row { display: grid; grid-template-columns: 1fr 1fr; column-gap: 4mm; margin-top: 2mm; }
  .plan-paper-pastor-row .plan-paper-row { display: block; text-align: center; font-size: 9pt; font-weight: 600; }
  .plan-paper-signature-row { display: grid; grid-template-columns: 1fr 1fr; column-gap: 4mm; }
  .plan-paper-signature { height: 6mm; margin: 3mm 12mm 0; border-top: 1px solid #39403d; }
  .plan-paper-footer { display: grid; gap: 1mm; margin-top: 3mm; padding: 0; color: #111; text-align: center; font-size: 8pt; line-height: 1.15; }
  @media screen { body { width: 210mm; height: 297mm; margin: 0 auto; padding: 8mm; } }
`;

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFrom(value) {
  return new Date(`${value}T12:00:00`);
}

function addDays(value, count) {
  const date = dateFrom(value);
  date.setDate(date.getDate() + count);
  return localDate(date);
}

function nextSunday() {
  const today = new Date();
  const daysUntilSunday = (7 - today.getDay()) % 7 || 7;
  today.setDate(today.getDate() + daysUntilSunday);
  return localDate(today);
}

function inclusiveDayCount(start, end) {
  return Math.max(1, Math.round((dateFrom(end) - dateFrom(start)) / 86400000) + 1);
}

function dateLabel(value, options = {}) {
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long", year: "numeric", ...options }).format(dateFrom(value));
}

function weekdayShort(value) {
  return new Intl.DateTimeFormat("es-EC", { weekday: "short" }).format(dateFrom(value)).replace(".", "").toUpperCase();
}

function formatRange(week) {
  const start = dateFrom(week.week_start);
  const end = dateFrom(week.week_end);
  const startDay = new Intl.DateTimeFormat("es-EC", { day: "numeric" }).format(start);
  const endDay = new Intl.DateTimeFormat("es-EC", { day: "numeric" }).format(end);
  const startMonth = new Intl.DateTimeFormat("es-EC", { month: "long" }).format(start);
  const endMonth = new Intl.DateTimeFormat("es-EC", { month: "long" }).format(end);
  const year = end.getFullYear();
  return start.getMonth() === end.getMonth()
    ? `${startDay}–${endDay} de ${endMonth}, ${year}`
    : `${startDay} de ${startMonth} – ${endDay} de ${endMonth}, ${year}`;
}

function blankWeek(start = nextSunday()) {
  const days = SERVICE_TYPES.map((serviceType, position) => ({
    service_date: addDays(start, position),
    service_type: serviceType,
    position,
    notes: "",
    items: ACTIVITIES.map((activity, itemPosition) => ({ ...emptyAssignment(), activity, position: itemPosition })),
  }));

  return {
    week_start: start,
    week_end: addDays(start, days.length - 1),
    church_location: "Iglesia Central",
    notes: "",
    status: "draft",
    days,
    responsibilities: RESPONSIBILITY_TYPES.map((responsibility, position) => ({ ...emptyAssignment(), responsibility, position })),
  };
}

function toDraft(week) {
  const dayCount = inclusiveDayCount(week.week_start, week.week_end);
  const sourceDays = week.days || [];
  const days = Array.from({ length: dayCount }, (_, position) => {
    const serviceDate = addDays(week.week_start, position);
    const existing = sourceDays.find((day) => day.service_date === serviceDate);

    return existing ? {
      ...existing,
      position,
      items: (existing.items || []).map((item, itemPosition) => ({
        ...emptyAssignment(),
        ...item,
        church_member_id: item.church_member_id ? String(item.church_member_id) : "",
        participant_mode: item.church_member_id ? "member" : item.participant_name ? "guest" : "member",
        position: itemPosition,
      })),
    } : {
      service_date: serviceDate,
      service_type: "",
      position,
      notes: "",
      items: [],
    };
  });

  return {
    week_start: week.week_start,
    week_end: week.week_end,
    church_location: week.church_location || "Iglesia Central",
    notes: week.notes || "",
    status: week.status || "draft",
    days,
    responsibilities: (week.responsibilities || []).map((item, position) => ({
      ...emptyAssignment(),
      ...item,
      church_member_id: item.church_member_id ? String(item.church_member_id) : "",
      participant_mode: item.church_member_id ? "member" : item.participant_name ? "guest" : "member",
      position,
    })),
  };
}

function memberName(member) {
  return `${member?.first_name || ""} ${member?.last_name || ""}`.trim();
}

function assignedCount(day) {
  return (day.items || []).filter((item) => item.church_member_id || item.participant_name?.trim()).length;
}

function assignedName(item) {
  return item.participant_name || "Por asignar";
}

async function request(path, token, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message || Object.values(data?.errors || {}).flat()[0] || "No se pudo completar la solicitud.");
  return data;
}

function ParticipantSelect({ item, members, disabled, onChange }) {
  const value = item.church_member_id ? String(item.church_member_id) : item.participant_mode === "guest" ? "__guest" : "";

  return <div className="plan-assignment-control">
    <select aria-label="Responsable" value={value} disabled={disabled} onChange={(event) => {
      const selected = event.target.value;
      onChange(selected === "__guest"
        ? { church_member_id: "", participant_mode: "guest" }
        : { church_member_id: selected, participant_name: "", participant_mode: "member" });
    }}>
      <option value="">Por asignar</option>
      {members.map((member) => <option value={member.id} key={member.id}>{member.full_name}</option>)}
      <option value="__guest">Otro participante…</option>
    </select>
    {item.participant_mode === "guest" && <input aria-label="Nombre del invitado" value={item.participant_name || ""} disabled={disabled} onChange={(event) => onChange({ participant_name: event.target.value })} placeholder="Nombre del invitado" />}
  </div>;
}

export default function WorshipWeekManager({ token, canEdit, setNotice }) {
  const [weeks, setWeeks] = useState([]);
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState("week");
  const [savedOpen, setSavedOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const [weekResponse, memberResponse] = await Promise.all([
          request("/worship-weeks?per_page=50", token),
          request("/members?per_page=100&status=active", token),
        ]);
        if (!mounted) return;
        const savedWeeks = weekResponse.data || [];
        const latest = savedWeeks[0] || null;
        setWeeks(savedWeeks);
        setMembers((memberResponse.data || []).map((member) => ({ ...member, full_name: memberName(member) })));
        setSelected(latest);
        setDraft(latest ? toDraft(latest) : blankWeek());
        setActiveDayIndex(0);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [token]);

  const activeDay = draft?.days?.[activeDayIndex] || null;
  const completion = useMemo(() => (draft?.days || []).map((day) => ({ assigned: assignedCount(day), total: day.items?.length || 0 })), [draft]);
  const completedDays = completion.filter(({ total, assigned }) => total > 0 && assigned >= total).length;
  const serviceDays = (draft?.days || []).filter((day) => day.service_type?.trim()).length;
  const pendingDays = Math.max(0, (draft?.days?.length || 0) - completedDays);
  const previewDays = previewMode === "day" && activeDay ? [activeDay] : (draft?.days || [])
    .filter((day) => day.service_type?.trim())
    .sort((first, second) => {
      const weekdayOrder = (day) => dateFrom(day.service_date).getDay() || 7;
      return weekdayOrder(first) - weekdayOrder(second);
    });
  const weeklyResponsibilities = (draft?.responsibilities || []).filter((item) => item.responsibility.trim());
  const pastoralResponsibilities = weeklyResponsibilities.filter((item) => /pastor/i.test(item.responsibility));
  const otherResponsibilities = weeklyResponsibilities.filter((item) => !/pastor/i.test(item.responsibility));

  function canDiscardChanges() {
    if (!dirty) return true;
    return window.confirm("Tienes cambios sin guardar. ¿Quieres descartarlos?");
  }

  function openWeek(week) {
    if (!canDiscardChanges()) return;
    setSelected(week);
    setDraft(toDraft(week));
    setActiveDayIndex(0);
    setPreviewMode("week");
    setDirty(false);
    setSavedOpen(false);
    setError("");
  }

  function createNew(start = nextSunday()) {
    if (!canDiscardChanges()) return;
    let availableStart = start;
    while (weeks.some((week) => week.week_start === availableStart)) availableStart = addDays(availableStart, 7);
    setSelected(null);
    setDraft(blankWeek(availableStart));
    setActiveDayIndex(0);
    setPreviewMode("week");
    setDirty(false);
    setSavedOpen(false);
    setError("");
  }

  function shiftWeek(offset) {
    if (!draft) return;
    const nextStart = addDays(draft.week_start, offset * 7);
    const savedWeek = weeks.find((week) => week.week_start === nextStart);
    if (savedWeek) {
      openWeek(savedWeek);
      return;
    }
    if (!canDiscardChanges()) return;
    setSelected(null);
    setDraft(blankWeek(nextStart));
    setActiveDayIndex(0);
    setDirty(false);
    setError("");
  }

  function changeStartDate(value) {
    if (!draft || !value) return;
    const requiredWeekday = draft.days.length === 6 ? 0 : 1;
    if (dateFrom(value).getDay() !== requiredWeekday) {
      setError(draft.days.length === 6 ? "El plan semanal debe comenzar en domingo." : "Este plan guardado comienza en lunes.");
      return;
    }
    const dayCount = draft.days.length;
    setDraft((current) => ({
      ...current,
      week_start: value,
      week_end: addDays(value, dayCount - 1),
      days: current.days.map((day, position) => ({ ...day, service_date: addDays(value, position) })),
    }));
    setDirty(true);
    setError("");
  }

  function updateDay(dayIndex, changes) {
    setDraft((current) => ({ ...current, days: current.days.map((day, index) => index === dayIndex ? { ...day, ...changes } : day) }));
    setDirty(true);
  }

  function updateItem(dayIndex, itemIndex, changes) {
    const items = draft.days[dayIndex].items.map((item, index) => index === itemIndex ? { ...item, ...changes } : item);
    updateDay(dayIndex, { items });
  }

  function addActivity() {
    updateDay(activeDayIndex, { items: [...activeDay.items, { ...emptyAssignment(), activity: "", position: activeDay.items.length }] });
  }

  function updateResponsibility(index, changes) {
    setDraft((current) => ({ ...current, responsibilities: current.responsibilities.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item) }));
    setDirty(true);
  }

  async function saveWeek(event) {
    event?.preventDefault();
    if (!canEdit || !draft) return;
    setBusy(true);
    setError("");
    const payload = {
      week_start: draft.week_start,
      week_end: draft.week_end,
      church_location: draft.church_location.trim() || "Iglesia Central",
      status: selected?.status || draft.status || "draft",
      notes: draft.notes || null,
      days: draft.days.map((day, position) => ({
        service_date: day.service_date,
        service_type: day.service_type.trim() || null,
        position,
        notes: day.notes?.trim() || null,
        items: day.items.filter((item) => item.activity.trim()).map((item, itemPosition) => ({
          activity: item.activity.trim(),
          church_member_id: item.church_member_id ? Number(item.church_member_id) : null,
          participant_name: item.participant_name?.trim() || null,
          position: itemPosition,
        })),
      })),
      responsibilities: draft.responsibilities.filter((item) => item.responsibility.trim()).map((item, position) => ({
        responsibility: item.responsibility.trim(),
        church_member_id: item.church_member_id ? Number(item.church_member_id) : null,
        participant_name: item.participant_name?.trim() || null,
        position,
      })),
    };

    try {
      const path = selected ? `/worship-weeks/${selected.id}` : "/worship-weeks";
      const result = await request(path, token, { method: selected ? "PUT" : "POST", body: JSON.stringify(payload) });
      setSelected(result.data);
      setDraft(toDraft(result.data));
      setWeeks((current) => [result.data, ...current.filter((week) => week.id !== result.data.id)].sort((a, b) => b.week_start.localeCompare(a.week_start)));
      setDirty(false);
      setNotice(selected ? "Culto semanal actualizado." : "Culto semanal guardado.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteWeek() {
    if (!selected || !canEdit || !window.confirm(`¿Eliminar el plan de cultos del ${formatRange(selected)}?`)) return;
    try {
      await request(`/worship-weeks/${selected.id}`, token, { method: "DELETE" });
      const remaining = weeks.filter((week) => week.id !== selected.id);
      setWeeks(remaining);
      setSelected(remaining[0] || null);
      setDraft(remaining[0] ? toDraft(remaining[0]) : blankWeek());
      setActiveDayIndex(0);
      setDirty(false);
      setNotice("Plan de cultos eliminado.");
    } catch (err) {
      setError(err.message);
    }
  }

  function printPlan() {
    const paper = document.querySelector(".plan-paper");
    if (!paper) return;

    const printWindow = window.open("", "_blank", "popup=yes,width=1000,height=1200");
    if (!printWindow) {
      setNotice("El navegador bloqueó la ventana de impresión. Permite ventanas emergentes y vuelve a intentarlo.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="${document.baseURI}"><title>Orden semanal de culto</title><style>${PRINT_STYLES}</style></head><body>${paper.outerHTML}</body></html>`);
    printWindow.document.close();
    const imagesReady = Promise.all(Array.from(printWindow.document.images, (image) => image.decode().catch(() => {})));
    imagesReady.then(() => {
      printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
      printWindow.focus();
      printWindow.print();
    });
  }

  if (loading) return <section className="plan-page"><div className="plan-loading">Cargando el plan de cultos…</div></section>;
  if (!draft) return <section className="plan-page"><div className="plan-error" role="alert">{error || "No se pudo preparar el plan de cultos."}</div></section>;

  return <section className="plan-page">
    <header className="plan-heading plan-no-print">
      <div>
        <div className="admin-eyebrow">ORGANIZACIÓN</div>
        <h1>Plan de cultos</h1>
        <p>Cada servicio, cada responsable. Todo listo para compartir.</p>
      </div>
      <div className="plan-heading-actions">
        <button className="plan-saved-button" type="button" onClick={() => setSavedOpen((open) => !open)}>▤ &nbsp;Programas guardados <span>{weeks.length}</span></button>
        {canEdit && <button className="plan-new-button" type="button" onClick={() => createNew()}><span>＋</span>Nuevo culto</button>}
      </div>
    </header>

    {savedOpen && <section className="plan-saved-panel plan-no-print"><div className="plan-saved-panel-heading"><div><h2>Programas guardados</h2><p>Abre un plan semanal para revisar o continuar editándolo.</p></div><button type="button" onClick={() => setSavedOpen(false)} aria-label="Cerrar programas guardados">×</button></div>
      {weeks.length ? <div className="plan-saved-list">{weeks.map((week) => <button type="button" key={week.id} className={`plan-saved-row ${selected?.id === week.id ? "is-current" : ""}`} onClick={() => openWeek(week)}><span className="plan-calendar-mark">▦</span><span><strong>{formatRange(week)}</strong><small>{week.church_location} · {(week.days || []).filter((day) => day.service_type).length} cultos</small></span><span className={`plan-status ${week.status === "confirmed" ? "is-complete" : "is-pending"}`}>{week.status === "confirmed" ? "Confirmado" : "Borrador"}</span><span>→</span></button>)}</div> : <div className="plan-saved-empty">Todavía no hay programas guardados.</div>}
    </section>}

    {error && <div className="plan-error plan-no-print" role="alert">{error}<button type="button" onClick={() => setError("")}>×</button></div>}

    <div className="plan-week-controls plan-no-print">
      <div className="plan-date-range">
        <span className="plan-calendar-mark" aria-hidden="true">▦</span>
        <input type="date" aria-label="Inicio de la semana" value={draft.week_start} onChange={(event) => changeStartDate(event.target.value)} disabled={!canEdit} />
        <span className="plan-range-dash">–</span>
        <span className="plan-range-end">{dateLabel(draft.week_end, { day: "numeric", month: "long", year: "numeric" })}</span>
        <button type="button" aria-label="Semana anterior" onClick={() => shiftWeek(-1)}>‹</button>
        <button type="button" aria-label="Semana siguiente" onClick={() => shiftWeek(1)}>›</button>
      </div>
      <span className="plan-week-service-count">{serviceDays} cultos esta semana</span>
      <div className="plan-summary-pills"><span className="plan-status is-complete">✓ &nbsp;{completedDays} completo{completedDays === 1 ? "" : "s"}</span><span className="plan-status is-pending">{pendingDays} por completar</span></div>
    </div>

    <div className="plan-day-strip plan-no-print">
      {draft.days.map((day, index) => {
        const count = completion[index] || { assigned: 0, total: 0 };
        const complete = count.total > 0 && count.assigned >= count.total;
        const progress = count.total ? Math.round((count.assigned / count.total) * 100) : 0;
        return <button type="button" key={day.service_date} className={`plan-day-card ${index === activeDayIndex ? "is-active" : ""} ${complete ? "is-complete" : ""}`} onClick={() => setActiveDayIndex(index)}>
          <span className="plan-day-card-label">{weekdayShort(day.service_date)}</span>
          <strong>{dateFrom(day.service_date).getDate()}</strong>
          <span className="plan-day-card-service">{day.service_type || "Sin culto"}</span>
          <span className="plan-day-assignment-count">{count.assigned} de {count.total} asignados</span>
          <span className="plan-progress"><i style={{ width: `${progress}%` }} /></span>
        </button>;
      })}
    </div>

    <div className="plan-workspace">
      <form className="plan-editor-card plan-no-print" onSubmit={saveWeek}>
        <div className="plan-section-heading">
          <div><h2>Detalles del culto</h2><p>Define el día y asigna a cada participante.</p></div>
          {activeDay && (() => { const count = completion[activeDayIndex] || { assigned: 0, total: 0 }; const complete = count.total > 0 && count.assigned >= count.total; return <span className={`plan-status ${complete ? "is-complete" : "is-pending"}`}> {complete ? "✓ Completo" : `${count.assigned} de ${count.total} asignados`}</span>; })()}
        </div>

        <div className="plan-event-fields">
          <label>Fecha del culto<span className="plan-readonly-field">{activeDay ? dateLabel(activeDay.service_date, { weekday: "long" }) : "—"}<span aria-hidden="true">▦</span></span></label>
          <label>Nombre del culto<select value={activeDay?.service_type || ""} disabled={!canEdit} onChange={(event) => updateDay(activeDayIndex, { service_type: event.target.value })}><option value="">Selecciona un culto</option>{activeDay?.service_type && !SERVICE_TYPES.includes(activeDay.service_type) && <option value={activeDay.service_type}>{activeDay.service_type}</option>}{SERVICE_TYPES.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
          <label>Lugar del culto<input value={draft.church_location} disabled={!canEdit} onChange={(event) => { setDraft((current) => ({ ...current, church_location: event.target.value })); setDirty(true); }} placeholder="Iglesia Central" /></label>
        </div>

        <div className="plan-order-heading"><div><h3>Orden del culto</h3><p>Asigna un responsable a cada actividad.</p></div><span>{completion[activeDayIndex]?.assigned || 0} de {completion[activeDayIndex]?.total || 0} responsables asignados</span></div>
        <div className="plan-order-table">
          <div className="plan-order-table-head"><span>ACTIVIDAD</span><span>RESPONSABLE</span><span aria-hidden="true"></span></div>
          {activeDay?.items.map((item, index) => <div className="plan-order-row" key={`${activeDay.service_date}-${index}`}>
            <span className="plan-order-number">{String(index + 1).padStart(2, "0")}</span>
            <input aria-label="Actividad del culto" value={item.activity} disabled={!canEdit} onChange={(event) => updateItem(activeDayIndex, index, { activity: event.target.value })} placeholder="Ej. Oración de inicio" />
            <ParticipantSelect item={item} members={members} disabled={!canEdit} onChange={(changes) => updateItem(activeDayIndex, index, changes)} />
            {canEdit && <button className="plan-remove-activity" type="button" aria-label="Quitar actividad" onClick={() => updateDay(activeDayIndex, { items: activeDay.items.filter((_, itemIndex) => itemIndex !== index) })}>×</button>}
          </div>)}
        </div>
        {canEdit && <button className="plan-add-activity" type="button" onClick={addActivity}>＋ &nbsp;Agregar actividad</button>}
        <details className="plan-responsibilities">
          <summary>Responsables generales de la semana <span>{draft.responsibilities.length}</span></summary>
          <div className="plan-responsibility-list">{draft.responsibilities.map((item, index) => <div className="plan-responsibility-row" key={`responsibility-${index}`}><input aria-label="Responsabilidad semanal" value={item.responsibility} disabled={!canEdit} onChange={(event) => { setDraft((current) => ({ ...current, responsibilities: current.responsibilities.map((responsibility, itemIndex) => itemIndex === index ? { ...responsibility, responsibility: event.target.value } : responsibility) })); setDirty(true); }} placeholder="Responsabilidad" /><ParticipantSelect item={item} members={members} disabled={!canEdit} onChange={(changes) => updateResponsibility(index, changes)} />{canEdit && <button className="plan-remove-activity" type="button" aria-label="Quitar responsable" onClick={() => { setDraft((current) => ({ ...current, responsibilities: current.responsibilities.filter((_, itemIndex) => itemIndex !== index) })); setDirty(true); }}>×</button>}</div>)}
            {canEdit && <button className="plan-add-activity" type="button" onClick={() => { setDraft((current) => ({ ...current, responsibilities: [...current.responsibilities, { ...emptyAssignment(), responsibility: "", position: current.responsibilities.length }] })); setDirty(true); }}>＋ &nbsp;Agregar responsable</button>}
          </div>
        </details>

        <footer className="plan-editor-footer"><span className={dirty ? "has-changes" : ""}>{dirty ? "● Cambios sin guardar" : "✓ Sin cambios pendientes"}</span>{selected && canEdit && <button className="plan-delete-button" type="button" onClick={deleteWeek}>Eliminar plan</button>}{canEdit && <button className="plan-save-button" type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar culto"}</button>}</footer>
      </form>

      <aside className="plan-preview-card">
        <div className="plan-preview-heading"><h2>Vista de impresión</h2><p>{draft.days.length === 6 ? "De domingo a viernes, en una sola hoja." : "Programa semanal listo para imprimir."}</p></div>
        <div className="plan-preview-toggle plan-no-print" role="group" aria-label="Alcance de impresión"><button type="button" className={previewMode === "day" ? "is-selected" : ""} onClick={() => setPreviewMode("day")}>Este culto</button><button type="button" className={previewMode === "week" ? "is-selected" : ""} onClick={() => setPreviewMode("week")}>Toda la semana</button></div>
        <div className="plan-paper">
          <div className="plan-paper-watermark" aria-hidden="true"><img src={churchWatermark} alt="" /></div>
          <header className="plan-paper-header"><img src={logo} alt="Emblema de la iglesia" /><div><strong>IGLESIA EVANGÉLICA<br />SOLDADOS DE JESUCRISTO</strong><span>FILIAL ESMERALDAS CENTRAL</span><h3>DIRECCIÓN DE CULTO</h3><p>{previewMode === "week" ? "SEMANA " : ""}DEL {dateLabel(previewMode === "day" && activeDay ? activeDay.service_date : draft.week_start).toUpperCase()} AL {dateLabel(previewMode === "day" && activeDay ? activeDay.service_date : draft.week_end).toUpperCase()}</p><small>{draft.church_location.toUpperCase()}</small></div><img src={ecuadorCoatOfArms} alt="Escudo del Ecuador" /></header>
          <div className="plan-paper-services">{previewDays.map((day) => <section className="plan-paper-day" key={day.service_date}><div className="plan-paper-day-heading"><strong>{dateLabel(day.service_date, { weekday: "long" }).toUpperCase()}</strong><strong>{day.service_type?.toUpperCase() || "CULTO"}</strong></div><div className="plan-paper-rows">{(day.items || []).filter((item) => item.activity.trim()).map((item, index) => <div className="plan-paper-row" key={`${day.service_date}-paper-${index}`}><span>› &nbsp;{item.activity}</span><span>{assignedName(item)}</span></div>)}</div></section>)}</div>
          <div className="plan-paper-bottom">{previewMode === "week" && weeklyResponsibilities.length > 0 && <section className="plan-paper-extra"><div className="plan-paper-responsibility-list">{otherResponsibilities.map((item, index) => <div className="plan-paper-row" key={`resp-${index}`}><span>{item.responsibility}</span><span>{assignedName(item)}</span></div>)}{pastoralResponsibilities.length > 0 && <><div className="plan-paper-signature-row">{pastoralResponsibilities.map((item, index) => <div className="plan-paper-signature" key={`signature-${index}`} aria-label={`Firma de ${assignedName(item)}`}><span /></div>)}</div><div className="plan-paper-pastor-row">{pastoralResponsibilities.map((item, index) => <div className="plan-paper-row" key={`pastor-${index}`}><span>{assignedName(item)}</span></div>)}</div></>}</div></section>}
            <footer className="plan-paper-footer"><strong>IGLESIA EVANGELICA SOLDODOS DE JESUCRISTO FILIAL ESMERALDAS CENTRAL</strong><span>UNA IGLESIA QUE CAMINA CON LA PRESENCIA DE DIOS,</span><span>BAJO EL GOBIERNO Y EL PODER DEL ESPIRITU SANTO</span></footer></div>
        </div>
        <div className="plan-paper-meta plan-no-print">A4 · Vertical · {previewMode === "week" ? "1 página" : "Culto seleccionado"}</div>
        <div className="plan-print-actions plan-no-print"><button type="button" className="plan-print-button" onClick={printPlan}>▣ &nbsp;Imprimir semana</button><button type="button" className="plan-pdf-button" onClick={printPlan}>⇩ &nbsp;Descargar PDF</button></div>
      </aside>
    </div>
  </section>;
}
