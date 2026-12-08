import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

type Court = {
  id: number;
  name: string;
};

type Reservation = {
  id: number;
  courtId: number;
  date: string;
  startTime: string;
  endTime: string;
  customerName: string;
};

const hours = Array.from(
  { length: 14 },
  (_, index) => `${String(index + 8).padStart(2, "0")}:00`
);
const today = new Date().toISOString().slice(0, 10);

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date(`${value}T12:00:00`));
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(
      payload.erro ?? payload.error ?? "Não foi possível concluir a ação."
    );
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

export default function Home() {
  const [date, setDate] = useState(today);
  const [courts, setCourts] = useState<Court[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selected, setSelected] = useState<{
    courtId: number;
    startTime: string;
  } | null>(null);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [newCourt, setNewCourt] = useState("");
  const [notice, setNotice] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [courtData, reservationData] = await Promise.all([
        //Pega todas as quadras aqui
        request<Court[]>("/api/courts"),
        request<Reservation[]>(`/api/reservations?date=${date}`),
      ]);
      setCourts(courtData);
      setReservations(reservationData);
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Falha ao carregar dados.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [date]);

  const reservationMap = useMemo(
    () =>
      new Map(
        reservations.map((item) => [`${item.courtId}-${item.startTime}`, item])
      ),
    [reservations]
  );

  const activeSelection = editing
    ? { courtId: editing.courtId, startTime: editing.startTime }
    : selected;

  const openForm = (courtId: number, startTime: string) => {
    const reservation = reservationMap.get(`${courtId}-${startTime}`);
    if (reservation) {
      setEditing(reservation);
      setCustomerName(reservation.customerName);
    } else {
      setSelected({ courtId, startTime });
      setCustomerName("");
    }
    setNotice(null);
  };

  const closeForm = () => {
    setSelected(null);
    setEditing(null);
    setCustomerName("");
  };

  const saveReservation = async () => {
    if (!activeSelection || !customerName.trim()) return;
    try {
      const body = {
        courtId: activeSelection.courtId,
        date,
        startTime: activeSelection.startTime,
        customerName: customerName.trim(),
      };
      await request(
        editing ? `/api/reservations/${editing.id}` : "/api/reservations",
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(body),
        }
      );
      closeForm();
      await load();
      setNotice({
        kind: "ok",
        text: editing ? "Reserva atualizada." : "Reserva confirmada.",
      });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível salvar.",
      });
    }
  };

  const cancelReservation = async (reservation: Reservation) => {
    if (!window.confirm(`Cancelar a reserva de ${reservation.customerName}?`)) {
      return;
    }
    try {
      await request(`/api/reservations/${reservation.id}`, {
        method: "DELETE",
      });
      closeForm();
      await load();
      setNotice({ kind: "ok", text: "Horário liberado." });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível cancelar.",
      });
    }
  };

  const addCourt = async () => {
    if (!newCourt.trim()) return;
    try {
      await request("/api/courts", {
        method: "POST",
        body: JSON.stringify({ name: newCourt.trim() }),
      });
      setNewCourt("");
      await load();
      setNotice({ kind: "ok", text: "Quadra adicionada." });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível adicionar a quadra.",
      });
    }
  };

  const deleteCourt = async (court: Court) => {
    if (!window.confirm(`Deseja excluir a ${court.name}?`)) return;
    try {
      await request(`/api/courts/${court.id}`, {
        method: "DELETE",
      });
      if (activeSelection?.courtId === court.id) closeForm();
      await load();
      setNotice({ kind: "ok", text: `${court.name} excluída.` });
    } catch (error) {
      setNotice({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível excluir a quadra.",
      });
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">Q</div>
          <div>
            <strong>Quadras Fácil</strong>
            <span>RESERVAS SEM COMPLICAÇÃO</span>
          </div>
        </div>
        <div className="header-actions">
        </div>
      </header>

      <main className="content-wrap">
        <section className="intro-row">
          <div>
            <p className="eyebrow">AGENDA ESPORTIVA</p>
            <h1>
              Escolha o horário.
              <br />
              <em>O resto fica simples.</em>
            </h1>
            <p className="intro-copy">
              Consulte a disponibilidade, escolha sua quadra e deixe o seu
              momento marcado.
            </p>
          </div>
          <div className="date-card">
            <CalendarDays size={20} />
            <label htmlFor="date">Data da reserva</label>
            <input
              id="date"
              type="date"
              value={date}
              min={today}
              onChange={(event) => setDate(event.target.value)}
            />
            <small>{formatDate(date)}</small>
          </div>
        </section>

        {notice && (
          <div className={`notice ${notice.kind}`}>
            <span>
              {notice.kind === "ok" ? (
                <Check size={17} />
              ) : (
                <CircleHelp size={17} />
              )}
            </span>
            {notice.text}
            <button onClick={() => setNotice(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="stats-row">
          <div>
            <span>QUADRAS ATIVAS</span>
            <strong>{courts.length || "—"}</strong>
          </div>
          <div>
            <span>JANELA DE HORÁRIOS</span>
            <strong>08 — 22h</strong>
          </div>
          <div>
            <span>RESERVAS NO DIA</span>
            <strong>{reservations.length}</strong>
          </div>
        </section>

        <section className="schedule-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">VISÃO DO DIA</p>
              <h2>Agenda de quadras</h2>
            </div>
            <div className="legend">
              <span>
                <i className="dot free" /> Livre
              </span>
              <span>
                <i className="dot booked" /> Reservado
              </span>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">Carregando agenda…</div>
          ) : (
            <div className="schedule-card">
              <div className="schedule-head">
                <div className="corner-label">QUADRA / HORA</div>
                {hours.map((hour) => (
                  <div key={hour} className="hour-label">
                    <Clock3 size={13} />
                    {hour}
                  </div>
                ))}
              </div>

              {courts.map((court) => (
                <div className="court-row" key={court.id}>
                  <div className="court-label">
                    <span className="court-number">
                      {String(court.id).padStart(2, "0")}
                    </span>
                    <strong>{court.name}</strong>
                  </div>

                  {hours.map((hour) => {
                    const reservation = reservationMap.get(
                      `${court.id}-${hour}`
                    );
                    return (
                      <button
                        key={hour}
                        className={`slot ${reservation ? "booked" : "free"}`}
                        onClick={() => openForm(court.id, hour)}
                        title={
                          reservation
                            ? `Reservado por ${reservation.customerName}`
                            : "Clique para reservar"
                        }
                      >
                        {reservation ? (
                          <>
                            <span>{reservation.customerName.slice(0, 12)}</span>
                            <small>reservado</small>
                          </>
                        ) : (
                          <Plus size={16} />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </section>

        {activeSelection && (
          <div
            className="reservation-modal-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (event.currentTarget === event.target) closeForm();
            }}
          >
            <section
              className="reservation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reservation-modal-title"
            >
              <button
                className="reservation-modal-close"
                onClick={closeForm}
                aria-label="Fechar janela de reserva"
              >
                <X size={18} />
              </button>

              <p className="eyebrow">
                {editing ? "EDITAR RESERVA" : "NOVA RESERVA"}
              </p>
              <h2 id="reservation-modal-title">
                {editing
                  ? "Ajuste os dados do agendamento"
                  : "Reserve este horário"}
              </h2>
              <p className="panel-meta">
                {courts.find((court) => court.id === activeSelection.courtId)?.name}{" "}
                · {activeSelection.startTime} —{" "}
                {String(Number(activeSelection.startTime.slice(0, 2)) + 1).padStart(
                  2,
                  "0"
                )}
                :00 · {formatDate(date)}
              </p>

              <div className="reservation-form">
                <label>
                  Nome de quem vai jogar
                  <input
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Ex.: Ana Souza"
                    autoFocus
                  />
                </label>

                <div className="form-actions">
                  <button className="button ghost" onClick={closeForm}>
                    Cancelar
                  </button>
                  {editing && (
                    <button
                      className="button danger"
                      onClick={() => cancelReservation(editing)}
                    >
                      <Trash2 size={16} /> Cancelar reserva
                    </button>
                  )}
                  <button
                    className="button primary"
                    onClick={saveReservation}
                    disabled={!customerName.trim()}
                  >
                    {editing ? <Pencil size={16} /> : <Check size={16} />} {" "}
                    {editing ? "Salvar alteração" : "Confirmar horário"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        <section className="admin-panel">
          <div>
            <p className="eyebrow">CONFIGURAÇÃO</p>
            <h2>Gerenciar quadras</h2>
            <p>
              O padrão inicial é de 5 quadras. Você pode adicionar mais ou
              excluir uma quadra.
            </p>
          </div>

          <div className="admin-form">
            <input
              value={newCourt}
              onChange={(event) => setNewCourt(event.target.value)}
              placeholder="Nome da nova quadra"
            />
            <button className="button secondary" onClick={addCourt}>
              <Plus size={16} /> Adicionar
            </button>
          </div>

          <div className="court-management-list">
            {courts.map((court) => (
              <div className="court-management-item" key={court.id}>
                <span>{court.name}</span>
                <button
                  className="button danger"
                  onClick={() => deleteCourt(court)}
                >
                  <Trash2 size={16} /> Excluir
                </button>
              </div>
            ))}
          </div>
        </section>

        <footer className="study-note">
          
        </footer>
      </main>
    </div>
  );
}
