import { Link, useParams } from "react-router-dom";
import { catalog } from "../api/endpoints";
import { useAsync } from "../lib/useAsync";
import { categoryLabel, formatDuration, formatKES } from "../lib/format";
import Glyph from "../components/Glyph";
import { Alert, Empty, Loading } from "../components/ui";

export default function BusinessDetail() {
  const { id } = useParams();
  const { data, error, loading, reload } = useAsync(
    () => Promise.all([catalog.business(id), catalog.services(id)]),
    [id]
  );

  if (loading) return <div className="container page"><Loading label="Loading business…" /></div>;
  if (error)
    return (
      <div className="container page">
        <Alert>{error.status === 404 ? "This business isn’t available." : error.message}</Alert>
        {error.status === 404 ? <Link to="/">Back to all businesses</Link> : <button className="btn secondary" onClick={reload}>Try again</button>}
      </div>
    );

  const [business, services] = data;
  // The API's staff list key has been `staff_member` / `staff_members` depending on backend version.
  const staff = business.staff_members || business.staff_member || [];

  return (
    <div className="container page">
      <p className="small" style={{ marginBottom: 20 }}>
        <Link to="/">← All businesses</Link>
      </p>

      <div className="biz-head">
        <span className="biz-glyph">
          <Glyph category={business.category} />
        </span>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}>{business.name}</h1>
          <div className="meta">
            <span>{categoryLabel(business.category)}</span>
            {business.address ? <span>{business.address}</span> : null}
            {business.phone_number ? <a href={`tel:${business.phone_number}`}>{business.phone_number}</a> : null}
            {business.email ? <a href={`mailto:${business.email}`}>{business.email}</a> : null}
          </div>
        </div>
      </div>

      {business.description ? <p style={{ marginTop: 20 }}>{business.description}</p> : null}

      <section className="section" aria-labelledby="services-h">
        <h2 id="services-h">Services</h2>
        {services.length === 0 ? (
          <Empty title="No services listed yet">This business hasn’t added anything you can book online.</Empty>
        ) : (
          <ul className="svc-list">
            {services.map((s) => (
              <li key={s.id} className="svc">
                <div>
                  <h3>{s.name}</h3>
                  {s.description ? <p>{s.description}</p> : null}
                </div>
                <div className="price">
                  {formatKES(s.price)}
                  <span className="dur">{formatDuration(s.duration_minutes)}</span>
                </div>
                <Link className="btn sm" to={`/book/${business.id}?service=${s.id}`}>
                  Book
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {staff.length ? (
        <section className="section" aria-labelledby="staff-h">
          <h2 id="staff-h">Who you can book</h2>
          <div className="staff">
            {staff.map((m) => (
              <span key={m.id}>{m.display_name}</span>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
