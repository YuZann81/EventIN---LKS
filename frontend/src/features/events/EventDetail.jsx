import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ParticipantHeader from "../../components/ParticipantHeader";
import { api } from "../../lib/api";
import { assetUrl, formatDate, formatTime } from "../../lib/format";
import "./events.css";

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatPrice(session) {
  return session.type === "free" ? "Free admission" : currencyFormatter.format(Number(session.price));
}

function getRegisteredSessionIds(groups) {
  const registrations = groups.flatMap((group) => group.registrations || []);

  return new Set(
    registrations
      .filter((registration) => ["registered", "checked_in"].includes(registration.status))
      .map((registration) => Number(registration.session?.id)),
  );
}

function SessionQuota({ session }) {
  const quota = Math.max(0, Number(session.quota) || 0);
  const remaining = Math.min(quota, Math.max(0, Number(session.remaining_quota) || 0));

  const occupied = quota - remaining;
  const percentage = quota > 0 ? Math.round((occupied / quota) * 100) : 0;

  return (
    <div className="session-quota">
      <div className="quota-meta">
        <span>CAPACITY</span>
        <strong>
          {remaining} of {quota} spots remaining
        </strong>
      </div>

      <div
        className="quota-track"
        role="progressbar"
        aria-label={`Session capacity for ${session.title}`}
        aria-valuemin={0}
        aria-valuemax={quota}
        aria-valuenow={occupied}
      >
        <div className="quota-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

export default function EventDetail() {
  const { slug } = useParams();

  const [event, setEvent] = useState(null);
  const [registeredSessionIds, setRegisteredSessionIds] = useState(() => new Set());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registrationError, setRegistrationError] = useState("");
  const [registrationStatusLoaded, setRegistrationStatusLoaded] = useState(false);

  const [registering, setRegistering] = useState(null);
  const [message, setMessage] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError("");
      setRegistrationError("");
      setRegistrationStatusLoaded(false);
      setMessage(null);

      const [eventResult, registrationsResult] = await Promise.allSettled([
        api(`/events/${encodeURIComponent(slug)}`),
        api("/me/registrations"),
      ]);

      if (!active) return;

      if (eventResult.status === "fulfilled") {
        setEvent(eventResult.value.data);
      } else {
        setEvent(null);

        setError(eventResult.reason.status === 404 ? "This event is not available." : eventResult.reason.message);
      }

      if (registrationsResult.status === "fulfilled") {
        setRegisteredSessionIds(getRegisteredSessionIds(registrationsResult.value.data || []));
        setRegistrationStatusLoaded(true);
      } else {
        setRegistrationError("Unable to verify your registration status. Please try again.");
      }

      setLoading(false);
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [slug, retry]);

  async function handleRegister(session) {
    if (
      !registrationStatusLoaded ||
      registeredSessionIds.has(Number(session.id)) ||
      Number(session.remaining_quota) <= 0 ||
      registering !== null
    ) {
      return;
    }

    setRegistering(session.id);
    setMessage(null);

    try {
      const result = await api(`/sessions/${session.id}/register`, {
        method: "POST",
        body: {},
      });

      setRegisteredSessionIds((current) => {
        const updated = new Set(current);
        updated.add(Number(session.id));
        return updated;
      });

      setEvent((current) => ({
        ...current,
        sessions: current.sessions.map((item) =>
          item.id === session.id
            ? {
                ...item,
                remaining_quota: Math.max(0, Number(item.remaining_quota) - 1),
              }
            : item,
        ),
      }));

      setMessage({
        type: "success",
        text: "Registration successful.",
        ticketCode: result.data.ticket_code,
      });
    } catch (err) {
      const validationMessages = Object.values(err.errors || {})
        .flat()
        .join(" ");

      setMessage({
        type: "error",
        text: validationMessages || err.message,
      });
    } finally {
      setRegistering(null);
    }
  }

  return (
    <div className="event-page">
      <ParticipantHeader />

      <main className="event-main detail-main">
        <Link to="/participant" className="back-link">
          ← Back to events
        </Link>

        {loading ? (
          <p className="state-message" aria-live="polite">
            Loading event...
          </p>
        ) : error ? (
          <div className="empty-events">
            <span className="empty-mark">—</span>
            <h3>Event unavailable.</h3>
            <p>{error}</p>

            <Link to="/participant" className="detail-back-button">
              Explore other events
            </Link>
          </div>
        ) : event ? (
          <>
            <section className="detail-heading">
              <p className="section-kicker">EVENT DETAILS</p>

              <span className="event-location">{event.city}</span>

              <h1>{event.name}</h1>

              <p className="detail-description">{event.description || "No description provided."}</p>

              {event.banner && (
                <div className="detail-banner">
                  <img src={assetUrl(event.banner)} alt={`${event.name} banner`} />
                </div>
              )}

              <div className="detail-date">
                <span>EVENT DATES</span>
                <strong>
                  {formatDate(event.start_date)}
                  {" — "}
                  {formatDate(event.end_date)}
                </strong>
              </div>
            </section>

            <section className="session-section">
              <div className="results-heading">
                <div>
                  <p className="section-kicker">PROGRAM</p>
                  <h2>Sessions & schedule</h2>
                </div>

                <span className="results-count">{event.sessions?.length || 0} sessions</span>
              </div>

              {registrationError && (
                <div className="feedback feedback-error" role="alert">
                  {registrationError}{" "}
                  <button type="button" className="inline-retry" onClick={() => setRetry((value) => value + 1)}>
                    Retry
                  </button>
                </div>
              )}

              {message && (
                <div className={`feedback feedback-${message.type}`} role="status" aria-live="polite">
                  <p>{message.text}</p>

                  {message.ticketCode && (
                    <p className="issued-ticket">
                      Ticket code: <strong>{message.ticketCode}</strong>
                    </p>
                  )}
                </div>
              )}

              {!event.sessions?.length ? (
                <div className="empty-events">
                  <h3>No sessions available.</h3>
                  <p>There are no sessions listed for this event yet.</p>
                </div>
              ) : (
                <div className="session-list">
                  {event.sessions.map((session, index) => {
                    const remaining = Number(session.remaining_quota) || 0;
                    const isFull = remaining <= 0;

                    const isRegistered = registeredSessionIds.has(Number(session.id));

                    const isRegistering = registering === session.id;

                    const disabled = !registrationStatusLoaded || isFull || isRegistered || registering !== null;

                    return (
                      <article className="session-item" key={session.id}>
                        <div className="session-number">{String(index + 1).padStart(2, "0")}</div>

                        <div className="session-info">
                          <span className="session-time">
                            {formatDate(session.start_time)}
                            {" · "}
                            {formatTime(session.start_time)}
                            {" – "}
                            {formatTime(session.end_time)}
                          </span>

                          <h3>{session.title}</h3>

                          <p>
                            {session.speaker}
                            {" · "}
                            {session.room}
                          </p>

                          <div className="session-meta">
                            <span>{formatPrice(session)}</span>
                            <span>{session.quota} total spots</span>
                          </div>

                          <SessionQuota session={session} />
                        </div>

                        <div className="session-action">
                          <button
                            type="button"
                            onClick={() => handleRegister(session)}
                            disabled={disabled}
                            className={`register-button ${isRegistered ? "is-registered" : ""}`}
                          >
                            {isRegistering
                              ? "Registering..."
                              : !registrationStatusLoaded
                                ? "Checking..."
                                : isRegistered
                                  ? "Already registered"
                                  : isFull
                                    ? "Fully booked"
                                    : "Register ↗"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
