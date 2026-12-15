import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ParticipantHeader from "../../components/ParticipantHeader";
import { api } from "../../lib/api";
import { assetUrl, formatDateRange } from "../../lib/format";
import "./events.css";

export default function EventDiscovery() {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [filters, setFilters] = useState({ search: "", city: "" });
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
      });

      if (filters.search) params.set("search", filters.search);
      if (filters.city) params.set("city", filters.city);

      try {
        const result = await api(`/events?${params}`);

        if (!active) return;

        setEvents(result.data || []);
        setPagination(result);
      } catch (err) {
        if (!active) return;

        setError(err.message);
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
  }, [page, filters, retry]);

  function handleSearch(event) {
    event.preventDefault();

    setPage(1);
    setFilters({
      search: search.trim(),
      city: city.trim(),
    });
  }

  function clearFilters() {
    setSearch("");
    setCity("");
    setPage(1);
    setFilters({ search: "", city: "" });
  }

  const featuredEvent = events[0];
  const remainingEvents = events.slice(1);

  return (
    <div className="event-page">
      <ParticipantHeader />

      <main className="event-main">
        <section className="discovery-intro">
          <p className="section-kicker">DISCOVER WHAT'S HAPPENING</p>

          <h1>
            Find your next
            <br />
            <em>experience.</em>
          </h1>

          <p className="intro-description">Talks, workshops, and gatherings worth your time. Find something happening around you.</p>
        </section>

        <section className="event-search">
          <form onSubmit={handleSearch}>
            <label className="search-field">
              <span>WHAT ARE YOU LOOKING FOR?</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events or topics" />
            </label>

            <label className="search-field city-field">
              <span>LOCATION</span>
              <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="City" />
            </label>

            <button className="search-button" type="submit">
              Find events
            </button>
          </form>
        </section>

        <section className="event-results">
          <div className="results-heading">
            <div>
              <p className="section-kicker">THE EVENT JOURNAL</p>
              <h2>Selected gatherings</h2>
            </div>

            {pagination && <span className="results-count">{pagination.total} events</span>}
          </div>

          {(filters.search || filters.city) && (
            <div className="active-filters">
              {filters.search && <span>Search: {filters.search}</span>}
              {filters.city && <span>City: {filters.city}</span>}

              <button type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}

          {loading ? (
            <p className="state-message">Finding events...</p>
          ) : error ? (
            <div className="state-message state-error">
              <p>Events could not be loaded.</p>
              <span>{error}</span>
              <button type="button" onClick={() => setRetry((value) => value + 1)}>
                Retry
              </button>
            </div>
          ) : events.length === 0 ? (
            <div className="empty-events">
              <span className="empty-mark">—</span>
              <h3>No events found.</h3>
              <p>Try another keyword or location.</p>
              <button type="button" onClick={clearFilters}>
                Clear search
              </button>
            </div>
          ) : (
            <>
              <Link to={`/participant/events/${featuredEvent.slug}`} className="featured-event">
                <div className="featured-index">
                  <span>FEATURED EVENT</span>
                  <span>01 / {String(events.length).padStart(2, "0")}</span>
                </div>

                <div className="featured-banner">
                  {featuredEvent.banner ? (
                    <img src={assetUrl(featuredEvent.banner)} alt={`${featuredEvent.name} banner`} />
                  ) : (
                    <div className="featured-banner-fallback">
                      <span>EVENTIN / {featuredEvent.city}</span>
                      <strong>{formatDateRange(featuredEvent.start_date, featuredEvent.end_date)}</strong>
                    </div>
                  )}
                </div>

                <div className="featured-content">
                  <div>
                    <span className="event-location">{featuredEvent.city}</span>

                    <h3>{featuredEvent.name}</h3>

                    <p>{featuredEvent.description}</p>
                  </div>

                  <div className="featured-meta">
                    <span>{formatDateRange(featuredEvent.start_date, featuredEvent.end_date)}</span>
                    <span className="event-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </div>
                </div>
              </Link>

              {remainingEvents.length > 0 && (
                <div className="event-list">
                  {remainingEvents.map((event, index) => (
                    <Link to={`/participant/events/${event.slug}`} className="event-list-item" key={event.id}>
                      <span className="event-list-index">{String(index + 2).padStart(2, "0")}</span>

                      <div className="event-list-banner">
                        {event.banner ? <img src={assetUrl(event.banner)} alt={`${event.name} banner`} loading="lazy" /> : <span>{event.city}</span>}
                      </div>

                      <div className="event-list-info">
                        <span>{event.city}</span>
                        <h3>{event.name}</h3>
                        <p>{event.description}</p>
                      </div>

                      <div className="event-list-date">{formatDateRange(event.start_date, event.end_date)}</div>

                      <span className="event-list-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {pagination && pagination.last_page > 1 && (
                <div className="pagination">
                  <button type="button" onClick={() => setPage((value) => value - 1)} disabled={!pagination.prev_page_url}>
                    Previous
                  </button>

                  <span>
                    {pagination.current_page} / {pagination.last_page}
                  </span>

                  <button type="button" onClick={() => setPage((value) => value + 1)} disabled={!pagination.next_page_url}>
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <footer className="event-footer">
          <span>EVENTIN.</span>
          <span>Find something worth showing up for.</span>
        </footer>
      </main>
    </div>
  );
}
