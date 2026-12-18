import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { catalog } from "../api/endpoints";
import { useAsync } from "../lib/useAsync";
import { CATEGORIES, categoryLabel } from "../lib/format";
import Glyph from "../components/Glyph";
import { Alert, Empty, Loading } from "../components/ui";

const PAGE_SIZE = 10;

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const page = Number(params.get("page") || 1);
  const [draft, setDraft] = useState(q);

  const { data, error, loading, reload } = useAsync(
    () => catalog.businesses({ search: q, category, page, page_size: PAGE_SIZE }),
    [q, category, page]
  );

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const results = data?.results ?? [];
  const total = data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <h1>Book it today. Pay from your phone.</h1>
            <p className="lede">
              Find a salon, garage, cleaner, photographer or consultant near you, pick a time, and pay with an M-Pesa prompt.
            </p>
            <form
              className="search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                update({ q: draft.trim() });
              }}
            >
              <label className="sr-only" htmlFor="q">
                Search businesses
              </label>
              <input
                id="q"
                className="input"
                type="search"
                placeholder="Search by name, service or area"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button className="btn" type="submit">
                Search
              </button>
            </form>
            <div className="cats" role="group" aria-label="Filter by category">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className="chip"
                  aria-pressed={category === c.value}
                  onClick={() => update({ category: category === c.value ? "" : c.value })}
                >
                  <Glyph category={c.value} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <article className="slip hero-slip" aria-label="How booking works">
            <div className="slip-body">
              <h3>Your booking, in three steps</h3>
              <ol>
                <li>
                  <span className="n">1</span>
                  <div>
                    <b>Choose a service</b>
                    <span>See the price and how long it takes.</span>
                  </div>
                </li>
                <li>
                  <span className="n">2</span>
                  <div>
                    <b>Pick a day and time</b>
                    <span>Optionally ask for a specific person.</span>
                  </div>
                </li>
                <li>
                  <span className="n">3</span>
                  <div>
                    <b>Approve the M-Pesa prompt</b>
                    <span>Your slot is confirmed once payment lands.</span>
                  </div>
                </li>
              </ol>
            </div>
            <hr className="slip-tear" />
            <div className="slip-foot muted small">No account needed. Sign in only if you want to manage bookings later.</div>
          </article>
        </div>
      </section>

      <div className="container">
        <div className="results-head">
          <h2>{q || category ? "Matching businesses" : "Businesses on Service Hub"}</h2>
          {!loading && !error ? (
            <span className="muted">
              {total} {total === 1 ? "result" : "results"}
              {category ? ` in ${categoryLabel(category).toLowerCase()}` : ""}
              {q ? ` for “${q}”` : ""}
            </span>
          ) : null}
          {q || category ? (
            <button
              className="btn ghost sm"
              onClick={() => {
                setDraft("");
                setParams({});
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>

        {error ? (
          <Alert>
            {error.message}{" "}
            <button className="btn ghost sm" onClick={reload}>
              Try again
            </button>
          </Alert>
        ) : loading ? (
          <Loading label="Finding businesses…" />
        ) : results.length === 0 ? (
          <Empty title="No businesses match that search">Try a different word, or clear the category filter.</Empty>
        ) : (
          <>
            <ul className="biz-list">
              {results.map((b) => (
                <li key={b.id}>
                  <Link to={`/businesses/${b.id}`} className="biz">
                    <span className="biz-glyph">
                      <Glyph category={b.category} />
                    </span>
                    <div>
                      <h3>{b.name}</h3>
                      <p>{b.description || `${categoryLabel(b.category)} services`}</p>
                      {b.address ? <div className="where">{categoryLabel(b.category)} · {b.address}</div> : <div className="where">{categoryLabel(b.category)}</div>}
                    </div>
                    <span className="go">View services</span>
                  </Link>
                </li>
              ))}
            </ul>
            {pages > 1 ? (
              <nav className="pager" aria-label="Pagination">
                <button className="btn secondary sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                  Previous
                </button>
                <span className="muted small">
                  Page {page} of {pages}
                </span>
                <button className="btn secondary sm" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>
                  Next
                </button>
              </nav>
            ) : null}
          </>
        )}
      </div>
      <div style={{ height: 72 }} />
    </>
  );
}
