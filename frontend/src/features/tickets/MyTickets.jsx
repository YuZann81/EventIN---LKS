import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";

import ParticipantHeader from "../../components/ParticipantHeader";
import { api } from "../../lib/api";
import { formatDate, formatTime } from "../../lib/format";

import "./tickets.css";

const statusLabels = {
  registered: "Registered",
  checked_in: "Checked in",
  cancelled: "Cancelled",
};

function isCancellationOpen(startTime) {
  return Date.now() < new Date(startTime).getTime();
}

function Ticket({ registration, onCancel, cancelling }) {
  const { session } = registration;
  const canCancel = registration.status === "registered" && isCancellationOpen(session.start_time);

  return (
    <article className="ticket">
      <div className="ticket-main">
        <div className="ticket-heading">
          <span className={`ticket-status status-${registration.status}`}>{statusLabels[registration.status] || registration.status}</span>

          <span className="ticket-id">NO. {String(registration.id).padStart(4, "0")}</span>
        </div>

        <div className="ticket-information">
          <p className="ticket-kicker">SESSION ADMISSION</p>

          <h3>{session.title}</h3>

          <p className="ticket-speaker">
            {session.speaker} · {session.room}
          </p>

          <div className="ticket-details">
            <div>
              <span>DATE</span>
              <strong>{formatDate(session.start_time)}</strong>
            </div>

            <div>
              <span>TIME</span>
              <strong>
                {formatTime(session.start_time)}
                {" – "}
                {formatTime(session.end_time)}
              </strong>
            </div>

            <div>
              <span>TYPE</span>
              <strong>{session.type === "free" ? "Free" : "Paid"}</strong>
            </div>
          </div>
        </div>

        <div className="ticket-code">
          <span>TICKET CODE</span>
          <strong>{registration.ticket_code}</strong>
        </div>
      </div>

      <div className="ticket-divider" aria-hidden="true">
        <span />
      </div>

      <div className="ticket-qr-section">
        <div className="ticket-qr">
          <QRCodeSVG value={registration.ticket_code} size={148} level="H" marginSize={4} title={`Ticket ${registration.ticket_code}`} />
        </div>

        <p>Present this code at the event entrance.</p>

        {registration.status === "registered" && (
          <button
            type="button"
            className="ticket-cancel-button"
            onClick={() => onCancel(registration.id)}
            disabled={!canCancel || cancelling}
          >
            {cancelling ? "Cancelling..." : canCancel ? "Cancel registration" : "Cancellation closed"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function MyTickets() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTickets() {
      setLoading(true);
      setError("");

      try {
        const result = await api("/me/registrations");
        if (!active) return;
        setGroups(result.data || []);
      } catch (err) {
        if (!active) return;
        setError(err.message);
        setGroups([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTickets();

    return () => {
      active = false;
    };
  }, [retry]);

  async function handleCancel(registrationId) {
    const confirmed = window.confirm("Cancel this registration? Your ticket will no longer be valid.");

    if (!confirmed) return;

    setCancelling(registrationId);
    setFeedback(null);

    try {
      const result = await api(`/registrations/${registrationId}`, {
        method: "DELETE",
      });

      setGroups((current) =>
        current.map((group) => ({
          ...group,
          registrations: group.registrations.map((registration) =>
            registration.id === registrationId ? { ...registration, ...result.data } : registration,
          ),
        })),
      );

      setFeedback({
        type: "success",
        text: result.message || "Registration cancelled successfully.",
      });
    } catch (err) {
      const validationMessages = Object.values(err.errors || {})
        .flat()
        .join(" ");

      setFeedback({
        type: "error",
        text: validationMessages || err.message,
      });
    } finally {
      setCancelling(null);
    }
  }

  const totalTickets = groups.reduce((total, group) => total + group.registrations.length, 0);

  return (
    <div className="event-page">
      <ParticipantHeader />

      <main className="event-main tickets-main">
        <section className="tickets-intro">
          <p className="section-kicker">YOUR EVENT HISTORY</p>
          <h1>
            Your
            <br />
            <em>tickets.</em>
          </h1>

          <p>Every event you have registered for, gathered in one place.</p>
        </section>

        <section className="tickets-content">
          <div className="results-heading">
            <div>
              <p className="section-kicker">ADMISSIONS</p>
              <h2>My registrations</h2>
            </div>

            {!loading && !error && <span className="results-count">{totalTickets} tickets</span>}
          </div>

          {feedback && (
            <div className={`feedback feedback-${feedback.type}`} role="status">
              {feedback.text}
            </div>
          )}

          {loading ? (
            <p className="state-message" aria-live="polite">
              Loading your tickets...
            </p>
          ) : error ? (
            <div className="ticket-empty">
              <h3>Tickets could not be loaded.</h3>
              <p>{error}</p>
              <button type="button" onClick={() => setRetry((value) => value + 1)}>
                Try again
              </button>
            </div>
          ) : groups.length === 0 ? (
            <div className="ticket-empty">
              <span className="empty-mark">—</span>
              <h3>No tickets yet.</h3>
              <p>Your registrations will appear here.</p>
              <Link to="/participant">Explore events ↗</Link>
            </div>
          ) : (
            <div className="ticket-event-groups">
              {groups.map((group) => (
                <section className="ticket-event-group" key={group.event.id}>
                  <div className="ticket-event-heading">
                    <div>
                      <span>{group.event.city}</span>
                      <h3>{group.event.name}</h3>
                      <p>{formatDate(group.event.start_date)}</p>
                    </div>

                    <Link to={`/participant/events/${group.event.slug}`} aria-label={`View ${group.event.name}`}>
                      View event ↗
                    </Link>
                  </div>

                  <div className="ticket-list">
                    {group.registrations.map((registration) => (
                      <Ticket
                        key={registration.id}
                        registration={registration}
                        onCancel={handleCancel}
                        cancelling={cancelling === registration.id}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
