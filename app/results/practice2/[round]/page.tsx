"use client";

import { useEffect, useState } from "react";
import ResultsTabs from "../../ResultsTabs";
import { useParams } from "next/navigation";
import {
  fetchGrandPrix,
  getGrandPrixByRound,
  getLatestGrandPrix,
  getRelevantGrandPrix,
  getSessionTargetTime,
  getStoredGrandPrixRound,
  getWeekendSessionName,
  type GrandPrix,
} from "../../../../lib/grandPrix";

type OpenF1Session = {
  session_key: number;
  session_name: string;
  date_start: string;
  country_name?: string;
  location?: string;
  is_cancelled?: boolean;
};

type Result = {
  position: number;
  driver_number: number;
  duration?: number | (number | null)[];
  gap_to_leader?: number | string | (number | string | null)[];
  number_of_laps?: number;
  dnf?: boolean;
  dns?: boolean;
  dsq?: boolean;
};

type Driver = {
  driver_number: number;
  full_name: string;
  team_name: string;
};

type Row = Result & {
  full_name: string;
  team_name: string;
};

const pageStyle = {
  minHeight: "100vh",
  background: "linear-gradient(155deg,#090710 0%,#160d25 35%,#24143b 72%,#0a0810 100%)",
  color: "white",
  padding: "20px",
  paddingBottom: "90px",
  fontFamily: "Arial, sans-serif",
};

const cardStyle = {
  background: "linear-gradient(135deg,rgba(104,72,160,0.24),rgba(255,255,255,0.055) 55%,rgba(85,55,130,0.16))",
  border: "1px solid rgba(205,180,255,0.18)",
  borderRadius: "20px",
  padding: "18px 16px",
  overflowX: "auto" as const,
  backdropFilter: "blur(18px)",
  WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 14px 30px #0007",
};

const qualifyingHeaders = ["POS", "NO", "DRIVER", "TEAM", "Q1", "Q2", "Q3"];
const practiceHeaders = ["POS", "NO", "DRIVER", "TEAM", "TIME", "GAP", "LAPS"];

function formatTime(duration?: number | null) {
  if (!Number.isFinite(duration)) return "-";

  const ms = Math.round((duration as number) * 1000);
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = ms % 1000;

  return `${minutes > 0 ? `${minutes}:` : ""}${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`;
}

function formatGap(gap?: number | string | null) {
  if (gap === null || gap === undefined || gap === 0) return "LEADER";
  if (typeof gap === "string") return gap;
  if (!Number.isFinite(gap)) return "-";
  return `+${gap.toFixed(3)}s`;
}

function phaseTime(duration: Result["duration"], index: number) {
  if (Array.isArray(duration)) return duration[index] ?? null;
  return index === 0 ? duration ?? null : null;
}


function sessionLabel(session: OpenF1Session | null) {
  return session
    ? `${session.country_name ?? session.location ?? "Latest"} Grand Prix`
    : "Latest Grand Prix";
}

export default function PracticePage() {
  const params = useParams<{ round: string }>();
  const routeRound = params?.round ?? "";

  const [selected, setSelected] = useState<OpenF1Session | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [races, setRaces] = useState<GrandPrix[]>([]);
  const [selectedRace, setSelectedRace] = useState<GrandPrix | null>(null);

  const sessionName = getWeekendSessionName(selectedRace, "Practice 2");
  const isSprintQualifying = sessionName === "Sprint Qualifying";

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchGrandPrix(),
      fetch("https://api.openf1.org/v1/sessions").then((res) =>
        res.ok ? res.json() : []
      ),
    ])
      .then(([gpList, sessionData]) => {
        if (cancelled) return;

        const storedRound = getStoredGrandPrixRound();
        const selectedGp =
          routeRound === "latest"
            ? getLatestGrandPrix(gpList)
            : getGrandPrixByRound(gpList, routeRound) ??
              getGrandPrixByRound(gpList, storedRound) ??
              getRelevantGrandPrix(gpList) ??
              getLatestGrandPrix(gpList);

        setRaces(gpList);
        setSelectedRace(selectedGp);
        setRows([]);

        if (!selectedGp) {
          setSelected(null);
          return;
        }

        const selectedSessionName = getWeekendSessionName(
          selectedGp,
          "Practice 2"
        );

        const targetTime = getSessionTargetTime(
          selectedGp,
          selectedSessionName
        );

        const sessions = (Array.isArray(sessionData) ? sessionData : [])
          .filter(
            (session: OpenF1Session) =>
              session.session_name === selectedSessionName &&
              !session.is_cancelled &&
              Number.isFinite(new Date(session.date_start).getTime()) &&
              new Date(session.date_start).getTime() <= Date.now()
          )
          .sort(
            (a: OpenF1Session, b: OpenF1Session) =>
              new Date(a.date_start).getTime() -
              new Date(b.date_start).getTime()
          );

        const matchingSession = Number.isFinite(targetTime)
          ? sessions
              .filter(
                (session: OpenF1Session) =>
                  Math.abs(
                    new Date(session.date_start).getTime() - targetTime
                  ) <=
                  6 * 60 * 60 * 1000
              )
              .sort(
                (a: OpenF1Session, b: OpenF1Session) =>
                  Math.abs(new Date(a.date_start).getTime() - targetTime) -
                  Math.abs(new Date(b.date_start).getTime() - targetTime)
              )[0] ?? null
          : null;

        setSelected(matchingSession);
      })
      .catch(() => {
        if (!cancelled) {
          setRaces([]);
          setSelected(null);
          setRows([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [routeRound]);

  useEffect(() => {
    if (!selected) return;

    let cancelled = false;
    setRows([]);

    Promise.all([
      fetch(
        `https://api.openf1.org/v1/session_result?session_key=${selected.session_key}`
      ).then((res) => (res.ok ? res.json() : [])),
      fetch(
        `https://api.openf1.org/v1/drivers?session_key=${selected.session_key}`
      ).then((res) => (res.ok ? res.json() : [])),
    ])
      .then(([data, drivers]) => {
        if (cancelled) return;

        const results = (Array.isArray(data) ? data : [])
          .filter(
            (result: Result) =>
              Number.isFinite(result.position) &&
              Number.isFinite(result.driver_number)
          )
          .sort((a: Result, b: Result) => a.position - b.position);

        const driverList = Array.isArray(drivers)
          ? (drivers as Driver[])
          : [];

        setRows(
          results.map((result: Result) => {
            const driver = driverList.find(
              (item) => item.driver_number === result.driver_number
            );

            return {
              ...result,
              full_name:
                driver?.full_name ?? `Driver #${result.driver_number}`,
              team_name: driver?.team_name ?? "Unknown Team",
            };
          })
        );
      });

    return () => {
      cancelled = true;
    };
  }, [selected, isSprintQualifying]);

  return (
    <main style={pageStyle}>
      <h1>
        {isSprintQualifying
          ? "🏎️ Sprint Qualifying"
          : "🛠 Practice 2"}
      </h1>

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
            {selectedRace?.raceName ??
              (selected
                ? sessionLabel(selected)
                : loading
                ? "Loading..."
                : "Latest Grand Prix")}
          </span>
          <span style={{ fontSize: "12px" }}>{open ? "▲" : "▼"}</span>
        </button>

        {open && (
          <div
            style={{
              position: "absolute",
              top: "32px",
              left: 0,
              right: 0,
              zIndex: 20,
              background: "linear-gradient(135deg,rgba(104,72,160,0.24),rgba(255,255,255,0.055) 55%,rgba(85,55,130,0.16))",
              border: "1px solid rgba(205,180,255,0.18)",
              borderRadius: "14px",
              padding: "8px",
              maxHeight: "320px",
              overflowY: "auto",
              boxShadow: "0 12px 30px rgba(0,0,0,.35)",
            }}
          >
            {races.slice().reverse().map((race) => (
              <button
                key={`${race.season}-${race.round}`}
                type="button"
                onClick={() => {
                  localStorage.setItem("selectedGrandPrix", race.round);
                  window.location.href = `/results/practice2/${race.round}`;
                }}
                style={{
                  width: "100%",
                  display: "block",
                  textAlign: "left",
                  padding: "10px 12px",
                  marginBottom: "4px",
                  border: 0,
                  borderRadius: "10px",
                  background:
                    selectedRace?.round === race.round
                      ? "#c4162a"
                      : "transparent",
                  color: "white",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                {race.raceName}
              </button>
            ))}
          </div>
        )}
      </div>

      <ResultsTabs />

      <div style={cardStyle}>
        {rows.length === 0 ? (
          <p>
            {loading
              ? "결과를 불러오는 중..."
              : sessionName + " 데이터 없음"}
          </p>
        ) : (
          <table
            style={{
              width: "100%",
              minWidth: "760px",
              borderCollapse: "collapse",
              tableLayout: "fixed",
            }}
          >
            <colgroup>
              {[
                "60px",
                "60px",
                "190px",
                "150px",
                "110px",
                "110px",
                "110px",
              ].map((width) => (
                <col key={width} style={{ width }} />
              ))}
            </colgroup>

            <thead>
              <tr>
                {(isSprintQualifying
                  ? qualifyingHeaders
                  : practiceHeaders
                ).map((header) => (
                  <th
                    key={header}
                    style={{
                      textAlign:
                        header === "DRIVER" || header === "TEAM"
                          ? "left"
                          : "center",
                      padding: "11px 7px",
                      color: "#c4a7ff",
                      fontSize: "12px",
                      borderBottom: "2px solid rgba(205,180,255,0.24)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr key={row.driver_number}>
                  <td
                    style={{
                      ...cellStyle,
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    P{row.position}
                  </td>
                  <td
                    style={{
                      ...cellStyle,
                      textAlign: "center",
                      fontWeight: "bold",
                    }}
                  >
                    #{row.driver_number}
                  </td>
                  <td style={cellStyle}>{row.full_name}</td>
                  <td style={{ ...cellStyle, color: "#c4a7ff" }}>
                    {row.team_name}
                  </td>

                  {isSprintQualifying ? (
                    <>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {formatTime(phaseTime(row.duration, 0))}
                      </td>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {formatTime(phaseTime(row.duration, 1))}
                      </td>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {formatTime(phaseTime(row.duration, 2))}
                      </td>
                    </>
                  ) : (
                    <>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {formatTime(
                          Array.isArray(row.duration)
                            ? row.duration[0] ?? null
                            : row.duration
                        )}
                      </td>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {formatGap(
                          Array.isArray(row.gap_to_leader)
                            ? row.gap_to_leader[0] ?? null
                            : row.gap_to_leader
                        )}
                      </td>
                      <td style={{ ...cellStyle, textAlign: "center" }}>
                        {row.number_of_laps ?? "-"}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </main>
  );
}

const cellStyle = {
  padding: "11px 7px",
  borderBottom: "1px solid rgba(205,180,255,0.12)",
  whiteSpace: "nowrap" as const,
};
