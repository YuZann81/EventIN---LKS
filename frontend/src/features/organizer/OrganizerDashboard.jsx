import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { api } from "../../lib/api";
import { formatDate, formatTime } from "../../lib/format";
import "./organizer.css";

const initialEventForm = {
  name: "",
  slug: "",
  description: "",
  city: "",
  start_date: "",
  end_date: "",
};

const initialSessionForm = {
  title: "",
  speaker: "",
  room: "",
  start_time: "",
  end_time: "",
  quota: "30",
  type: "free",
  price: "",
};

function FieldError({ errors, field }) {
  return errors[field]?.length ? <small className="organizer-field-error">{errors[field][0]}</small> : null;
}

function getApiError(error) {
  return (
    Object.values(error.errors || {})
      .flat()
      .join(" ") || error.message
  );
}

function toJakartaDateTime(value) {
  return value ? `${value}:00+07:00` : "";
}

function EventForm({ onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initialEventForm);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  function update(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setError("");

    try {
      await onSubmit(form);
    } catch (err) {
      setErrors(err.errors || {});
      setError(getApiError(err));
    }
  }

  return (
    <form className="organizer-form" onSubmit={submit}>
      <div className="organizer-form-heading">
        <p className="section-kicker">NEW EVENT</p>
        <h3>Create an event</h3>
        <p>Introduce your event and make it ready for its first session.</p>
      </div>

      {error && <div className="organizer-alert">{error}</div>}

      <label>
        Event name
        <input name="name" value={form.name} onChange={update} maxLength={255} required />
        <FieldError errors={errors} field="name" />
      </label>

      <label>
        Event slug
        <input name="slug" value={form.slug} onChange={update} placeholder="example-event" pattern="[a-z0-9-]+" maxLength={255} required />
        <span className="organizer-field-hint">Lowercase letters, numbers, and hyphens only.</span>
        <FieldError errors={errors} field="slug" />
      </label>

      <label>
        Description
        <textarea name="description" value={form.description} onChange={update} rows={4} />
        <FieldError errors={errors} field="description" />
      </label>

      <label>
        City
        <input name="city" value={form.city} onChange={update} required />
        <FieldError errors={errors} field="city" />
      </label>

      <div className="organizer-form-row">
        <label>
          Start date
          <input type="date" name="start_date" value={form.start_date} onChange={update} required />
          <FieldError errors={errors} field="start_date" />
        </label>

        <label>
          End date
          <input type="date" name="end_date" value={form.end_date} onChange={update} min={form.start_date || undefined} required />
          <FieldError errors={errors} field="end_date" />
        </label>
      </div>

      <div className="organizer-form-actions">
        <button type="button" className="organizer-secondary-button" onClick={onCancel}>
          Cancel
        </button>

        <button type="submit" className="organizer-primary-button" disabled={loading}>
          {loading ? "Creating..." : "Create event"}
        </button>
      </div>
    </form>
  );
}

function SessionForm({ event, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initialSessionForm);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  function update(inputEvent) {
    const { name, value } = inputEvent.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function submit(eventSubmit) {
    eventSubmit.preventDefault();
    setErrors({});
    setError("");

    try {
      await onSubmit({
        ...form,
        start_time: toJakartaDateTime(form.start_time),
        end_time: toJakartaDateTime(form.end_time),
        quota: Number(form.quota),
        price: form.type === "paid" ? Number(form.price) : 0,
      });
    } catch (err) {
      setErrors(err.errors || {});
      setError(getApiError(err));
    }
  }

  const dateMin = event.start_date?.slice(0, 10) ? `${event.start_date.slice(0, 10)}T00:00` : undefined;
  const dateMax = event.end_date?.slice(0, 10) ? `${event.end_date.slice(0, 10)}T23:59` : undefined;

  return (
    <form className="organizer-form" onSubmit={submit}>
      <div className="organizer-form-heading">
        <p className="section-kicker">PROGRAM / {event.name}</p>
        <h3>Add a session</h3>
        <p>Set the speaker, room, schedule, and admission quota.</p>
      </div>

      {error && <div className="organizer-alert">{error}</div>}

      <label>
        Session title
        <input name="title" value={form.title} onChange={update} required />
        <FieldError errors={errors} field="title" />
      </label>

      <label>
        Speaker
        <input name="speaker" value={form.speaker} onChange={update} required />
        <FieldError errors={errors} field="speaker" />
      </label>

      <label>
        Room
        <input name="room" value={form.room} onChange={update} required />
        <FieldError errors={errors} field="room" />
      </label>

      <div className="organizer-form-row">
        <label>
          Start time
          <input type="datetime-local" name="start_time" value={form.start_time} onChange={update} min={dateMin} max={dateMax} required />
          <FieldError errors={errors} field="start_time" />
        </label>

        <label>
          End time
          <input type="datetime-local" name="end_time" value={form.end_time} onChange={update} min={form.start_time || dateMin} max={dateMax} required />
          <FieldError errors={errors} field="end_time" />
        </label>
      </div>

      <label>
        Quota
        <input type="number" name="quota" min="1" value={form.quota} onChange={update} required />
        <FieldError errors={errors} field="quota" />
      </label>

      <div className="organizer-form-row">
        <label>
          Session type
          <select name="type" value={form.type} onChange={update}>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          <FieldError errors={errors} field="type" />
        </label>

        {form.type === "paid" && (
          <label>
            Price (IDR)
            <input type="number" name="price" min="0" step="1" value={form.price} onChange={update} required />
            <FieldError errors={errors} field="price" />
          </label>
        )}
      </div>

      <p className="organizer-field-hint">Session time is entered in Western Indonesian Time (WIB).</p>

      <div className="organizer-form-actions">
        <button type="button" className="organizer-secondary-button" onClick={onCancel}>
          Cancel
        </button>

        <button type="submit" className="organizer-primary-button" disabled={loading}>
          {loading ? "Saving..." : "Add session"}
        </button>
      </div>
    </form>
  );
}

function OrganizerHeader({ user, onLogout, loggingOut }) {
  return (
    <header className="organizer-header">
      <div className="organizer-header-inner">
        <Link to="/organizer" className="organizer-brand">
          eventin<span>.</span>
        </Link>

        <div className="organizer-header-account">
          <div>
            <strong>{user.name}</strong>
            <span>EVENT ORGANIZER</span>
          </div>

          <button type="button" className="organizer-text-button" onClick={onLogout} disabled={loggingOut}>
            {loggingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}

export default function OrganizerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [eventsRetry, setEventsRetry] = useState(0);
  const [selectedSlug, setSelectedSlug] = useState("");

  const [view, setView] = useState("sessions");
  const [showEventForm, setShowEventForm] = useState(false);
  const [showSessionForm, setShowSessionForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [registrations, setRegistrations] = useState([]);
  const [registrationStatus, setRegistrationStatus] = useState("");
  const [registrationsLoading, setRegistrationsLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationRetry, setRegistrationRetry] = useState(0);

  const [ticketCode, setTicketCode] = useState("");
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkInResult, setCheckInResult] = useState(null);
  const [checkInError, setCheckInError] = useState("");

  const selectedEvent = events.find((event) => event.slug === selectedSlug) || events[0] || null;
  const selectedEventSlug = selectedEvent?.slug || "";

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setLoadError("");

      try {
        const result = await api(`/organizer/events?page=${page}`);
        if (!active) return;

        setEvents(result.data || []);
        setPagination(result);

        setSelectedSlug((current) => {
          if (result.data?.some((event) => event.slug === current)) {
            return current;
          }

          return result.data?.[0]?.slug || "";
        });
      } catch (error) {
        if (!active) return;

        setLoadError(error.message);
        setEvents([]);
        setPagination(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvents();

    return () => {
      active = false;
    };
  }, [page, eventsRetry]);

  useEffect(() => {
    if (view !== "registrations" || !selectedEventSlug) return;

    let active = true;

    async function loadRegistrations() {
      setRegistrationsLoading(true);
      setRegistrationError("");

      const params = new URLSearchParams();

      if (registrationStatus) {
        params.set("status", registrationStatus);
      }

      const query = params.toString();
      const path = `/events/${encodeURIComponent(selectedEventSlug)}/registrations${query ? `?${query}` : ""}`;

      try {
        const result = await api(path);

        if (active) {
          setRegistrations(result.data || []);
        }
      } catch (error) {
        if (active) {
          setRegistrationError(error.message);
          setRegistrations([]);
        }
      } finally {
        if (active) setRegistrationsLoading(false);
      }
    }

    loadRegistrations();

    return () => {
      active = false;
    };
  }, [view, selectedEventSlug, registrationStatus, registrationRetry]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  async function handleCreateEvent(form) {
    setSaving(true);
    setFeedback(null);

    try {
      const result = await api("/events", {
        method: "POST",
        body: form,
      });

      setSelectedSlug(result.data.slug);
      setPage(1);
      setEventsRetry((value) => value + 1);
      setShowEventForm(false);
      setShowSessionForm(false);
      setView("sessions");

      setFeedback({
        type: "success",
        text: "Event created successfully.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateSession(form) {
    if (!selectedEvent) return;

    setSaving(true);
    setFeedback(null);

    try {
      await api(`/events/${encodeURIComponent(selectedEvent.slug)}/sessions`, {
        method: "POST",
        body: form,
      });

      setEventsRetry((value) => value + 1);
      setShowSessionForm(false);
      setView("sessions");

      setFeedback({
        type: "success",
        text: "Session created successfully.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!selectedEvent) return;

    setSaving(true);
    setFeedback(null);

    try {
      await api(`/events/${encodeURIComponent(selectedEvent.slug)}/publish`, {
        method: "POST",
        body: {},
      });

      setEventsRetry((value) => value + 1);

      setFeedback({
        type: "success",
        text: "Event published successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: getApiError(error),
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckIn(event) {
    event.preventDefault();

    setCheckInLoading(true);
    setCheckInResult(null);
    setCheckInError("");

    try {
      const result = await api("/check-in", {
        method: "POST",
        body: { ticket_code: ticketCode.trim() },
      });

      setCheckInResult(result);
      setTicketCode("");

      if (view === "registrations") {
        setRegistrationRetry((value) => value + 1);
      }
    } catch (error) {
      setCheckInError(getApiError(error));
    } finally {
      setCheckInLoading(false);
    }
  }

  const sessions = selectedEvent?.sessions || [];

  return (
    <div className="organizer-page">
      <OrganizerHeader user={user} onLogout={handleLogout} loggingOut={loggingOut} />

      <main className="organizer-main">
        <section className="organizer-intro">
          <div>
            <p className="section-kicker">ORGANIZER WORKSPACE</p>
            <h1>
              Your events,
              <br />
              <em>in motion.</em>
            </h1>
          </div>

          <button
            type="button"
            className="organizer-primary-button"
            onClick={() => {
              setFeedback(null);
              setShowEventForm(true);
              setShowSessionForm(false);
            }}
          >
            + Create event
          </button>
        </section>

        {feedback && (
          <div className={`organizer-feedback organizer-feedback-${feedback.type}`} role="status">
            {feedback.text}
          </div>
        )}

        <div className="organizer-layout">
          <aside className="organizer-event-rail">
            <div className="organizer-rail-heading">
              <div>
                <p className="section-kicker">YOUR COLLECTION</p>
                <h2>Events</h2>
              </div>

              {pagination && <span>{pagination.total}</span>}
            </div>

            {loading ? (
              <p className="organizer-muted">Loading events...</p>
            ) : loadError ? (
              <div className="organizer-inline-error">
                <p>{loadError}</p>
                <button type="button" onClick={() => setEventsRetry((value) => value + 1)}>
                  Retry
                </button>
              </div>
            ) : events.length === 0 ? (
              <p className="organizer-muted">No events yet. Create your first event.</p>
            ) : (
              <div className="organizer-event-list">
                {events.map((event) => (
                  <button
                    type="button"
                    key={event.id}
                    className={`organizer-event-choice ${selectedEvent?.id === event.id ? "active" : ""}`}
                    onClick={() => {
                      setSelectedSlug(event.slug);
                      setShowEventForm(false);
                      setShowSessionForm(false);
                      setView("sessions");
                      setFeedback(null);
                    }}
                  >
                    <span>{event.city}</span>
                    <strong>{event.name}</strong>
                    <small>
                      {event.sessions_count ?? event.sessions?.length ?? 0} sessions
                      {" · "}
                      {event.is_published ? "Published" : "Draft"}
                    </small>
                  </button>
                ))}
              </div>
            )}

            {pagination && pagination.last_page > 1 && (
              <div className="organizer-pagination">
                <button type="button" onClick={() => setPage((current) => current - 1)} disabled={!pagination.prev_page_url}>
                  Previous
                </button>

                <span>
                  {pagination.current_page} / {pagination.last_page}
                </span>

                <button type="button" onClick={() => setPage((current) => current + 1)} disabled={!pagination.next_page_url}>
                  Next
                </button>
              </div>
            )}
          </aside>

          <section className="organizer-workspace">
            {showEventForm ? (
              <EventForm onSubmit={handleCreateEvent} onCancel={() => setShowEventForm(false)} loading={saving} />
            ) : !selectedEvent ? (
              <div className="organizer-empty">
                <span>—</span>
                <h2>No event selected.</h2>
                <p>Create an event to begin managing its program.</p>
              </div>
            ) : (
              <>
                <section className="organizer-event-overview">
                  <div className="organizer-event-overview-top">
                    <p className="section-kicker">EVENT / {String(selectedEvent.id).padStart(3, "0")}</p>

                    <span className={`organizer-published ${selectedEvent.is_published ? "published" : "draft"}`}>
                      {selectedEvent.is_published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <span className="organizer-event-city">{selectedEvent.city}</span>

                  <h2>{selectedEvent.name}</h2>

                  <p className="organizer-event-description">{selectedEvent.description || "No description provided."}</p>

                  <div className="organizer-event-meta">
                    <span>
                      {formatDate(selectedEvent.start_date)}
                      {" — "}
                      {formatDate(selectedEvent.end_date)}
                    </span>

                    <span>{sessions.length} sessions</span>
                  </div>

                  <div className="organizer-event-actions">
                    <button
                      type="button"
                      className="organizer-secondary-button"
                      onClick={() => {
                        setShowSessionForm(true);
                        setShowEventForm(false);
                        setView("sessions");
                      }}
                    >
                      + Add session
                    </button>

                    <button
                      type="button"
                      className="organizer-primary-button"
                      onClick={handlePublish}
                      disabled={saving || selectedEvent.is_published || sessions.length === 0}
                    >
                      {selectedEvent.is_published
                        ? "Already published"
                        : sessions.length === 0
                          ? "Add a session to publish"
                          : saving
                            ? "Publishing..."
                            : "Publish event"}
                    </button>
                  </div>
                </section>

                <nav className="organizer-tabs" aria-label="Event management">
                  <button
                    type="button"
                    className={view === "sessions" ? "active" : ""}
                    onClick={() => {
                      setView("sessions");
                      setShowSessionForm(false);
                    }}
                  >
                    Sessions
                  </button>

                  <button
                    type="button"
                    className={view === "registrations" ? "active" : ""}
                    onClick={() => {
                      setView("registrations");
                      setShowSessionForm(false);
                    }}
                  >
                    Registrations
                  </button>

                  <button
                    type="button"
                    className={view === "checkin" ? "active" : ""}
                    onClick={() => {
                      setView("checkin");
                      setShowSessionForm(false);
                    }}
                  >
                    Check-in
                  </button>
                </nav>

                {showSessionForm ? (
                  <SessionForm event={selectedEvent} onSubmit={handleCreateSession} onCancel={() => setShowSessionForm(false)} loading={saving} />
                ) : view === "sessions" ? (
                  <section className="organizer-panel">
                    <div className="organizer-panel-heading">
                      <div>
                        <p className="section-kicker">EVENT PROGRAM</p>
                        <h3>Sessions</h3>
                      </div>
                      <span>{sessions.length} total</span>
                    </div>

                    {sessions.length === 0 ? (
                      <p className="organizer-muted">No sessions have been added to this event.</p>
                    ) : (
                      <div className="organizer-session-list">
                        {sessions.map((session, index) => {
                          const quota = Number(session.quota) || 0;
                          const occupied = Number(session.occupied_quota) || 0;
                          const remaining = Math.max(0, quota - occupied);
                          const percentage = quota ? Math.min(100, (occupied / quota) * 100) : 0;

                          return (
                            <article className="organizer-session" key={session.id}>
                              <span className="organizer-session-index">{String(index + 1).padStart(2, "0")}</span>

                              <div className="organizer-session-info">
                                <span>
                                  {formatDate(session.start_time)}
                                  {" · "}
                                  {formatTime(session.start_time)}
                                  {" – "}
                                  {formatTime(session.end_time)}
                                </span>

                                <h4>{session.title}</h4>

                                <p>
                                  {session.speaker}
                                  {" · "}
                                  {session.room}
                                </p>

                                <div className="organizer-quota">
                                  <div>
                                    <span>Remaining capacity</span>
                                    <strong>
                                      {remaining} / {quota}
                                    </strong>
                                  </div>

                                  <div className="organizer-quota-track">
                                    <span style={{ width: `${percentage}%` }} />
                                  </div>
                                </div>
                              </div>

                              <span className="organizer-session-type">{session.type}</span>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ) : view === "registrations" ? (
                  <section className="organizer-panel">
                    <div className="organizer-panel-heading">
                      <div>
                        <p className="section-kicker">ATTENDEE RECORDS</p>
                        <h3>Registrations</h3>
                      </div>

                      <select aria-label="Filter registrations by status" value={registrationStatus} onChange={(event) => setRegistrationStatus(event.target.value)}>
                        <option value="">All statuses</option>
                        <option value="registered">Registered</option>
                        <option value="checked_in">Checked in</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    {registrationsLoading ? (
                      <p className="organizer-muted">Loading registrations...</p>
                    ) : registrationError ? (
                      <div className="organizer-inline-error">
                        <p>{registrationError}</p>
                        <button type="button" onClick={() => setRegistrationRetry((value) => value + 1)}>
                          Retry
                        </button>
                      </div>
                    ) : registrations.length === 0 ? (
                      <p className="organizer-muted">No registrations found for this filter.</p>
                    ) : (
                      <div className="organizer-registration-list">
                        {registrations.map((registration) => (
                          <article className="organizer-registration" key={registration.id}>
                            <div>
                              <strong>{registration.participant_name}</strong>
                              <span>{registration.session?.title}</span>
                              <small>{registration.ticket_code}</small>
                            </div>

                            <span className={`organizer-status status-${registration.status}`}>{registration.status.replace("_", " ")}</span>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                ) : (
                  <section className="organizer-panel">
                    <div className="organizer-panel-heading">
                      <div>
                        <p className="section-kicker">TICKET VALIDATION</p>
                        <h3>Check-in attendee</h3>
                      </div>
                    </div>

                    <form className="organizer-checkin-form" onSubmit={handleCheckIn}>
                      <label>
                        Ticket code
                        <input value={ticketCode} onChange={(event) => setTicketCode(event.target.value)} placeholder="EVN-7K2P9Q" maxLength={100} required />
                      </label>

                      <button type="submit" className="organizer-primary-button" disabled={checkInLoading}>
                        {checkInLoading ? "Checking..." : "Verify & check in"}
                      </button>
                    </form>

                    {checkInError && (
                      <div className="organizer-alert" role="alert">
                        {checkInError}
                      </div>
                    )}

                    {checkInResult && (
                      <div className="organizer-checkin-success" role="status">
                        <p>{checkInResult.message}</p>
                        <strong>{checkInResult.data.ticket_code}</strong>
                        <span>Checked in successfully.</span>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
