"use client";

import { useEffect, useState } from "react";

type FiaDocument = { title: string; url: string };

type NewsItem = {
  title: string;
  link: string;
  pubDate?: string | null;
  thumbnail?: string;
  enclosure?: { link?: string };
  content?: string;
  description?: string;
};

function getImageUrl(item: NewsItem) {
  if (item.thumbnail) return item.thumbnail;
  if (item.enclosure?.link) return item.enclosure.link;

  const html = item.content || item.description || "";
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] || "";
}

function formatDate(value?: string | null) {
  if (!value) return "Formula1.com";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [section, setSection] = useState<"news" | "fia">("news");
  const [fiaDocuments, setFiaDocuments] = useState<FiaDocument[]>([]);
  const [fiaLoading, setFiaLoading] = useState(false);
  const [fiaError, setFiaError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadNews() {
      try {
        const res = await fetch("/api/news", { cache: "no-store" });
        if (!res.ok) throw new Error("News request failed");
        const data: unknown = await res.json();
        if (!cancelled) setNews(Array.isArray(data) ? (data as NewsItem[]) : []);
      } catch {
        if (!cancelled) setNews([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadNews();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (section !== "fia" || fiaDocuments.length > 0 || fiaLoading) return;
    let cancelled = false;
    async function loadFiaDocuments() {
      setFiaLoading(true);
      setFiaError("");
      try {
        const response = await fetch("/api/fia-documents", { cache: "no-store" });
        if (!response.ok) throw new Error("FIA documents request failed");
        const data: unknown = await response.json();
        if (!cancelled) setFiaDocuments(Array.isArray(data) ? (data as FiaDocument[]) : []);
      } catch {
        if (!cancelled) setFiaError("FIA 문서를 불러오지 못했습니다. 공식 FIA 문서 페이지에서 확인해 주세요.");
      } finally {
        if (!cancelled) setFiaLoading(false);
      }
    }
    void loadFiaDocuments();
    return () => { cancelled = true; };
  }, [section, fiaDocuments.length, fiaLoading]);

  const filters = ["All", "McLaren", "Mercedes", "Red Bull", "Ferrari", "Williams", "Racing Bulls", "Aston Martin", "Alpine", "Haas", "Audi", "Cadillac", "Drivers"];
  const filteredNews = news.filter((item) => {
    const title = item.title.toLowerCase();
    if (!title.includes(search.trim().toLowerCase())) return false;
    if (filter === "All") return true;
    if (filter === "Drivers") return /verstappen|hamilton|leclerc|norris|piastri|russell|alonso|sainz|lawson|hadjar|antonelli|bearman|gasly|ocon|albon|colapinto|bottas|perez|hulkenberg|stroll|tsunoda/i.test(item.title);
    return title.includes(filter.toLowerCase());
  });

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(155deg,#090710 0%,#160d25 35%,#24143b 72%,#0a0810 100%)",
        color: "white",
        padding: "20px 14px 90px",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <h1 style={{ margin: "8px 0 6px", fontSize: "clamp(25px, 6vw, 32px)", letterSpacing: "-0.7px" }}>
          Latest F1 News
        </h1>
        <p style={{ margin: "0 0 22px", color: "#aaa2b5", fontSize: "13px" }}>
          The latest stories from the F1 world
        </p>

        <div style={{ display: "flex", gap: "8px", margin: "0 0 14px" }}>
          {(["news", "fia"] as const).map((item) => (
            <button key={item} type="button" onClick={() => setSection(item)} style={{ flex: 1, minHeight: "42px", borderRadius: "12px", border: `1px solid ${section === item ? "rgba(205,180,255,0.55)" : "rgba(205,180,255,0.16)"}`, background: section === item ? "linear-gradient(135deg,rgba(124,58,237,0.42),rgba(255,255,255,0.09))" : "rgba(255,255,255,0.045)", color: section === item ? "#eee5ff" : "#c1bacb", fontWeight: 800, cursor: "pointer" }}>
              {item === "news" ? "F1 NEWS" : "FIA DOCUMENTS"}
            </button>
          ))}
        </div>

        {section === "news" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "10px", marginBottom: "14px" }}>
          <input aria-label="Search news" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search teams, drivers or headlines..." style={{ width: "100%", minHeight: "42px", boxSizing: "border-box", padding: "10px 13px", borderRadius: "12px", border: "1px solid #3a2b4d", background: "rgba(255,255,255,0.055)", color: "white", outline: "none", backdropFilter: "blur(12px)" }} />
          <div style={{ display: "flex", gap: "7px", overflowX: "auto", paddingBottom: "4px" }}>
            {filters.map((item) => <button key={item} type="button" onClick={() => setFilter(item)} style={{ flexShrink: 0, border: `1px solid ${filter === item ? "rgba(205,180,255,0.55)" : "rgba(205,180,255,0.16)"}`, background: filter === item ? "linear-gradient(135deg,rgba(124,58,237,0.42),rgba(255,255,255,0.09))" : "rgba(255,255,255,0.045)", color: filter === item ? "#ddd0ff" : "#c1bacb", borderRadius: "999px", padding: "8px 12px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>{item}</button>)}
          </div>
        </div>
        )}

        {section === "news" ? (
        <div style={{ display: "grid", gap: "12px" }}>
          {filteredNews.slice(0, 10).map((item, index) => {
            const imageUrl = getImageUrl(item);
            return (
              <a
                key={item.link || index}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "flex",
                  alignItems: "stretch",
                  minHeight: "108px",
                  overflow: "hidden",
                  borderRadius: "16px",
                  background: "linear-gradient(135deg,rgba(104,72,160,0.22),rgba(255,255,255,0.055) 55%,rgba(85,55,130,0.14))",
                  border: "1px solid rgba(205,180,255,0.18)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  color: "white",
                  textDecoration: "none",
                  WebkitTapHighlightColor: "transparent",
                }}
              >
                <div
                  style={{
                    width: "clamp(104px, 31vw, 150px)",
                    minWidth: "clamp(104px, 31vw, 150px)",
                    minHeight: "108px",
                    background: "linear-gradient(135deg, #30213f, #141018)",
                    overflow: "hidden",
                  }}
                >
                  {imageUrl ? (
                    // RSS thumbnail supplied by the publisher.
                    <img
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      style={{ display: "block", width: "100%", height: "100%", minHeight: "108px", objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      style={{ height: "100%", minHeight: "108px", display: "flex", alignItems: "center", justifyContent: "center", color: "#a78bfa", fontSize: "28px", fontWeight: 900 }}
                    >
                      F1
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", flex: 1, minWidth: 0, flexDirection: "column", justifyContent: "center", padding: "12px 13px" }}>
                  <h2 style={{ margin: 0, fontSize: "clamp(14px, 3.8vw, 17px)", lineHeight: 1.35, fontWeight: 750, overflowWrap: "anywhere" }}>
                    {item.title}
                  </h2>
                  <p style={{ margin: "10px 0 0", color: "#a9a2b2", fontSize: "12px" }}>
                    {formatDate(item.pubDate)}
                  </p>
                </div>
              </a>
            );
          })}

          {!loading && filteredNews.length === 0 && news.length > 0 && (
            <p style={{ padding: "18px 4px", color: "#b8afc4" }}>No stories match this filter. Try another team or search term.</p>
          )}
          {!loading && news.length === 0 && (
            <p style={{ padding: "18px 4px", color: "#b8afc4" }}>
              뉴스를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </p>
          )}
          {loading && (
            <p style={{ padding: "18px 4px", color: "#b8afc4" }}>Loading news…</p>
          )}
        </div>
        ) : (
          <section style={{ display: "grid", gap: "10px" }}>
            <div style={{ padding: "14px 15px", borderRadius: "14px", border: "1px solid rgba(205,180,255,0.2)", background: "rgba(255,255,255,0.045)" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "17px" }}>Official FIA F1 Documents</h2>
              <p style={{ margin: 0, color: "#b8afc4", fontSize: "12px", lineHeight: 1.5 }}>Stewards decisions, summons, infringements, session classifications and race director notes. Documents open from the official FIA website.</p>
              <a href="https://www.fia.com/documents/championships/fia-formula-one-world-championship-" target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: "10px", color: "#c4a7ff", fontSize: "13px", fontWeight: 800, textDecoration: "none" }}>Open FIA document archive ↗</a>
            </div>
            {fiaLoading && <p style={{ color: "#b8afc4", padding: "12px 4px" }}>Loading FIA documents…</p>}
            {fiaError && <p style={{ color: "#f0b6b6", padding: "12px 4px" }}>{fiaError}</p>}
            {!fiaLoading && !fiaError && fiaDocuments.length === 0 && <p style={{ color: "#b8afc4", padding: "12px 4px" }}>No documents found. Use the official FIA archive above.</p>}
            {fiaDocuments.map((doc, index) => (
              <a key={doc.url || index} href={doc.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", padding: "14px 15px", borderRadius: "14px", border: "1px solid rgba(205,180,255,0.18)", background: "linear-gradient(135deg,rgba(104,72,160,0.2),rgba(255,255,255,0.045))", color: "white", textDecoration: "none" }}>
                <div style={{ fontSize: "14px", lineHeight: 1.45, fontWeight: 750 }}>{doc.title}</div>
                <div style={{ marginTop: "7px", color: "#b9a2e8", fontSize: "11px", fontWeight: 700 }}>FIA OFFICIAL DOCUMENT · PDF ↗</div>
              </a>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
