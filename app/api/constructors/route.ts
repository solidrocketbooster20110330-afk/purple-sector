const API = "https://api.jolpi.ca/ergast/f1/2026/constructorstandings.json";

export async function GET() {
  try {
    const res = await fetch(API, {
      next: { revalidate: 900 },
      headers: {
        Accept: "application/json",
        "User-Agent": "PurpleSector/1.0 (F1 information website)",
      },
    });
    if (!res.ok) {
      console.error("Constructor standings upstream status:", res.status);
      return Response.json({ error: "Failed to load constructor standings" }, { status: 502 });
    }
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      console.error("Constructor standings returned non-JSON:", contentType);
      return Response.json({ error: "Invalid constructor standings response" }, { status: 502 });
    }
    const data = await res.json();
    const standings = data?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings;
    if (!Array.isArray(standings)) {
      console.error("Constructor standings payload did not contain an array");
      return Response.json({ error: "Constructor standings are unavailable" }, { status: 502 });
    }
    return Response.json(standings, {
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("Constructors API error:", error);
    return Response.json({ error: "Failed to load constructor standings" }, { status: 500 });
  }
}
