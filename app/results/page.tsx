"use client";

import Link from "next/link";
import ResultsTabs from "./ResultsTabs";
import { useEffect, useState } from "react";
import { countryFlag, teamColors, displayDriverName } from "../../lib/f1Display";
import {
  fetchGrandPrix,
  getGrandPrixByRound,
  getLatestGrandPrix,
  getRelevantGrandPrix,
  storeGrandPrix,
  type GrandPrix,
} from "../../lib/grandPrix";

type RaceResult = {
  number: string;
  position: string;
  grid: string;
  points: string;
  status: string;
  Time?: { time: string };
  FastestLap?: {
    rank?: string;
    lap?: string;
    Time?: { time: string };
    AverageSpeed?: { units: string; speed: string };
  };
  Driver: { driverId?: string; givenName: string; familyName: string };
  Constructor: { constructorId?: string; name: string };
};

type GrandPrixWithCircuit = GrandPrix & {
  Circuit?: GrandPrix["Circuit"];
};

const pageStyle = {
  minHeight: "100vh",
  background: "linear-gradient(155deg,#090710 0%,#160d25 35%,#24143b 72%,#0a0810 100%)",
  color: "white",
  padding: "20px 14px 90px",
  paddingBottom: "90px",
  fontFamily: "Arial, sans-serif",
};

const cardStyle = {
  background: "linear-gradient(135deg,rgba(104,72,160,0.24),rgba(255,255,255,0.055) 55%,rgba(85,55,130,0.16))",
  border: "1px solid rgba(205,180,255,0.18)",
  borderRadius: "22px",
  padding: "18px 16px",
  backdropFilter: "blur(18px)",
  WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 14px 30px #0007",
  overflowX: "auto" as const,
};

const headers = ["POS", "NO", "DRIVER", "TEAM", "GRID", "STATUS", "PTS"];

function positionLabel(position: string) {
  if (position === "1") return "🥇";
  if (position === "2") return "🥈";
  if (position === "3") return "🥉";
  return `P${position}`;
}

function getStatusText(result: RaceResult) {
  if (result.status.includes("Lap")) {
    const laps = result.status.match(/\d+/)?.[0] ?? "1";
    return `+${laps} Lap`;
  }

  if (result.status === "Finished") {
    return result.Time?.time ?? "Finished";
  }

  return "DNF";
}

function teamInitials(name: string) {
  const words = name
    .replace(/F1 Team|F1|Racing|Team|Formula One/gi, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return name.slice(0, 2).toUpperCase();
}

function teamBadge(name: string) {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "30px",
    height: "30px",
    marginRight: "8px",
    borderRadius: "50%",
    background: teamColors[name] ?? "#5c5c5c",
    color: "#050505",
    fontSize: "11px",
    fontWeight: "900",
    flexShrink: 0,
  } as const;
}

function getFastestLap(results: RaceResult[]) {
  return (
    results
      .filter((result) => result.FastestLap?.Time?.time)
      .sort(
        (a, b) =>
          Number(a.FastestLap?.rank ?? "999") -
          Number(b.FastestLap?.rank ?? "999")
      )[0] ?? null
  );
}

export default function ResultsPage() {
  const [races, setRaces] = useState<GrandPrix[]>([]);
  const [selectedRace, setSelectedRace] =
    useState<GrandPrixWithCircuit | null>(null);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState(false);

  useEffect(() => {
    fetchGrandPrix()
      .then((items) => {
        setRaces(items);
        const queryRound = new URLSearchParams(window.location.search).get(
          "round"
        );
        const selected =
          getGrandPrixByRound(items, queryRound) ??
          getRelevantGrandPrix(items) ??
          getLatestGrandPrix(items);
        setSelectedRace(selected);
        if (selected) storeGrandPrix(selected.round);
      })
      .catch(() => setRaces([]))
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedRace) {
      setResults([]);
      setResultsLoading(false);
      return;
    }

    const controller = new AbortController();
    setResults([]);
    setResultsError(false);
    setResultsLoading(true);

    const params = new URLSearchParams({
      season: selectedRace.season,
      round: selectedRace.round,
      type: "race",
    });

    fetch(`/api/race-results?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Race results request failed: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setResults(Array.isArray(data?.results) ? data.results : []);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          setResults([]);
          setResultsError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setResultsLoading(false);
      });

    return () => controller.abort();
  }, [selectedRace]);

  const fastestLap = getFastestLap(results);
  const selectedCountry = selectedRace?.Circuit?.Location?.country;

  return (
    <main style={pageStyle}>
      <h1 style={{ marginBottom: "6px" }}>🏁 Results</h1>

      <div style={{ position: "relative", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: 0,
            border: 0,
            background: "transparent",
            color: "#c4a7ff",
            fontSize: "18px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          <span>
            {countryFlag(selectedCountry)}{" "}
            {selectedRace?.raceName ?? (loading ? "Loading..." : "Grand Prix")}
          </span>
          <span
            style={{
              fontSize: "12px",
              color: "#bdaed0",
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform 0.15s ease",
            }}
          >
            ▼
          </span>
        </button>

        {open && (
          <div
            style={{
              position: "absolute",
              top: "36px",
              left: 0,
              right: 0,
              zIndex: 20,
              background: "rgba(20,14,30,0.96)",
              border: "1px solid rgba(205,180,255,0.22)",
              borderRadius: "14px",
              padding: "8px",
              maxHeight: "320px",
              overflowY: "auto",
              boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
            }}
          >
            {races
              .slice()
              .reverse()
              .map((race) => {
                const active = selectedRace?.round === race.round;
                return (
                  <button
                    key={`${race.season}-${race.round}`}
                    type="button"
                    onClick={() => {
                      storeGrandPrix(race.round);
                      window.location.href = `/results?round=${race.round}`;
                    }}
                    style={{
                      width: "100%",
                      display: "block",
                      textAlign: "left",
                      padding: "10px 12px",
                      marginBottom: "4px",
                      border: 0,
                      borderRadius: "10px",
                      background: active ? "linear-gradient(135deg,rgba(124,58,237,0.48),rgba(255,255,255,0.08))" : "transparent",
                      color: "white",
                      cursor: "pointer",
                      fontSize: "14px",
                    }}
                  >
                    {countryFlag(race.Circuit?.Location?.country)}{" "}
                    {race.raceName}
                  </button>
                );
              })}
          </div>
        )}
      </div>

      <ResultsTabs />

      {fastestLap && (
        <div
          style={{
            ...cardStyle,
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                color: "#ef233c",
                fontSize: "12px",
                fontWeight: "bold",
                letterSpacing: "0.08em",
              }}
            >
              ⚡ FASTEST LAP
            </div>
            <div
              style={{ fontSize: "20px", fontWeight: "bold", marginTop: "5px" }}
            >
              {displayDriverName(fastestLap.Driver.givenName, fastestLap.Driver.familyName, fastestLap.Driver.driverId)}
            </div>
            <div style={{ color: "#b66b72", marginTop: "4px" }}>
              Lap {fastestLap.FastestLap?.lap ?? "-"}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "24px", fontWeight: "bold" }}>
              {fastestLap.FastestLap?.Time?.time}
            </div>
            {fastestLap.FastestLap?.AverageSpeed && (
              <div
                style={{
                  color: "#b66b72",
                  marginTop: "4px",
                  fontSize: "13px",
                }}
              >
                {fastestLap.FastestLap.AverageSpeed.speed}{" "}
                {fastestLap.FastestLap.AverageSpeed.units}
              </div>
            )}
          </div>
        </div>
      )}

      <div style={cardStyle}>
        {results.length === 0 ? (
          <p>{resultsLoading || loading ? "결과를 불러오는 중..." : resultsError ? "결과를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." : "이 라운드의 Race 결과가 아직 등록되지 않았습니다."}</p>
        ) : (
          <table
            style={{
              width: "100%",
              minWidth: "760px",
              tableLayout: "fixed",
              borderCollapse: "collapse",
            }}
          >
            <colgroup>
              <col style={{ width: "60px" }} />
              <col style={{ width: "60px" }} />
              <col style={{ width: "190px" }} />
              <col style={{ width: "175px" }} />
              <col style={{ width: "70px" }} />
              <col style={{ width: "140px" }} />
              <col style={{ width: "60px" }} />
            </colgroup>

            <thead>
              <tr>
                {headers.map((header) => (
                  <th
                    key={header}
                    style={{
                      padding: "12px 8px",
                      color: "#c4a7ff",
                      borderBottom: "2px solid rgba(205,180,255,0.22)",
                      whiteSpace: "nowrap",
                      textAlign:
                        header === "DRIVER" || header === "TEAM"
                          ? "left"
                          : "center",
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {results.map((driver) => {
                const statusText = getStatusText(driver);

                return (
                  <tr key={driver.position}>
                    <td
                      style={{
                        padding: "11px 7px",
                        textAlign: "center",
                        fontWeight: "bold",
                        borderBottom: "1px solid rgba(205,180,255,0.12)",
                      }}
                    >
                      {positionLabel(driver.position)}
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        textAlign: "center",
                        fontWeight: "bold",
                        borderBottom: "1px solid #3a171b",
                      }}
                    >
                      #{driver.number}
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        borderBottom: "1px solid #3a171b",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {driver.Driver.driverId ? (
                        <Link href={`/championship/${driver.Driver.driverId}`} style={{ color: "white", textDecoration: "none", fontWeight: 600 }}>{displayDriverName(driver.Driver.givenName, driver.Driver.familyName, driver.Driver.driverId)}</Link>
                      ) : (
                        <span style={{ fontWeight: 600 }}>{displayDriverName(driver.Driver.givenName, driver.Driver.familyName, driver.Driver.driverId)}</span>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        borderBottom: "1px solid #3a171b",
                        whiteSpace: "normal",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          maxWidth: "100%",
                        }}
                      >
                        <span style={teamBadge(driver.Constructor.name)}>
                          {teamInitials(driver.Constructor.name)}
                        </span>
                        {driver.Constructor.constructorId ? (
                          <Link href={`/championship/constructors/${driver.Constructor.constructorId}`} style={{ color: "#bdb6b8", textDecoration: "none" }}>
                            {driver.Constructor.name}
                          </Link>
                        ) : (
                          <span style={{ color: "#bdb6b8" }}>{driver.Constructor.name}</span>
                        )}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        textAlign: "center",
                        borderBottom: "1px solid #3a171b",
                      }}
                    >
                      P{driver.grid}
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        textAlign: "center",
                        borderBottom: "1px solid #3a171b",
                        color:
                          statusText === "DNF" ? "#ff6b78" : "white",
                        fontWeight: statusText === "DNF" ? "bold" : "normal",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {statusText}
                    </td>
                    <td
                      style={{
                        padding: "14px 8px",
                        textAlign: "center",
                        fontWeight: "bold",
                        borderBottom: "1px solid #3a171b",
                      }}
                    >
                      {driver.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </main>
  );
}
