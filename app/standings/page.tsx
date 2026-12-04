import { displayDriverName } from "../../lib/f1Display";
import Link from "next/link";

type DriverStanding = {
  position: string;
  points: string;
  Driver: {
    givenName: string;
    familyName: string;
    driverId?: string;
  };
};

const pageStyle = {
  minHeight: "100vh",
  background: "linear-gradient(180deg, #050505 0%, #08070d 28%, #120c1d 58%, #1b1230 100%)",
  color: "white",
  padding: "24px",
  paddingBottom: "100px",
  fontFamily: "Arial, sans-serif",
};

export default async function StandingsPage() {
  let drivers: DriverStanding[] = [];

  try {
    const res = await fetch(
      "https://api.jolpi.ca/ergast/f1/current/driverstandings.json",
      {
        next: { revalidate: 3600 },
        headers: {
          Accept: "application/json",
          "User-Agent": "PurpleSector/1.0 (F1 information website)",
        },
      }
    );

    const contentType = res.headers.get("content-type") ?? "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      drivers =
        data?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];
    } else {
      console.error("Standings API returned an invalid response:", res.status, contentType);
    }
  } catch (error) {
    console.error("Failed to load driver standings:", error);
  }

  return (
    <main style={pageStyle}>
      <Link
        href="/"
        style={{
          display: "inline-block",
          color: "white",
          textDecoration: "none",
          background: "#1a2157",
          padding: "10px 18px",
          borderRadius: "10px",
          marginBottom: "25px",
        }}
      >
        ← Home
      </Link>

      <h1>🏆 Driver Championship</h1>

      <div
        style={{
          background: "#131942",
          border: "1px solid #2b347a",
          borderRadius: "20px",
          padding: "20px",
          marginTop: "20px",
        }}
      >
        {drivers.slice(0, 20).map((driver, index) => (
          <div
            key={driver.position}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "14px 0",
              borderBottom:
                index === Math.min(drivers.length, 20) - 1
                  ? "none"
                  : "1px solid #2b347a",
            }}
          >
            <span>
              {driver.position}. {displayDriverName(driver.Driver.givenName, driver.Driver.familyName, driver.Driver.driverId)}
            </span>
            <strong>{driver.points} pts</strong>
          </div>
        ))}

        {drivers.length === 0 && (
          <p style={{ color: "#a9adff" }}>Driver 데이터가 없습니다.</p>
        )}
      </div>
    </main>
  );
}
