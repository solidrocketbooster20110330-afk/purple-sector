"use client";

import Link from "next/link";
import BottomNav from "../../components/BottomNav";
import ResultsTabs from "../ResultsTabs";
import { useEffect, useState } from "react";
import {
  fetchGrandPrix,
  getGrandPrixByRound,
  getLatestGrandPrix,
  getRelevantGrandPrix,
  storeGrandPrix,
  type GrandPrix,
} from "../../../lib/grandPrix";

type QualifyingResult = {
  position: string;
  number: string;
  Driver: { driverId?: string; givenName: string; familyName: string };
  Constructor: { constructorId?: string; name: string };
  Q1?: string;
  Q2?: string;
  Q3?: string;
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
  borderRadius: "20px",
  padding: "18px 16px",
  overflowX: "auto" as const,
  backdropFilter: "blur(18px)",
  WebkitBackdropFilter: "blur(18px)",
  boxShadow: "0 14px 30px #0007",
};
const headers = ["POS","NO","DRIVER","TEAM","Q1","Q2","Q3"];

export default function QualifyingPage() {
  const [races,setRaces] = useState<GrandPrix[]>([]);
  const [selectedRace,setSelectedRace] = useState<GrandPrix | null>(null);
  const [results,setResults] = useState<QualifyingResult[]>([]);
  const [open,setOpen] = useState(false);
  const [loading,setLoading] = useState(true);
  const [resultsLoading,setResultsLoading] = useState(false);
  const [resultsError,setResultsError] = useState(false);

  useEffect(() => {
    fetchGrandPrix()
      .then((items) => {
        setRaces(items);
        const queryRound = new URLSearchParams(window.location.search).get("round");
        const selected =
          getGrandPrixByRound(items, queryRound) ??
          getRelevantGrandPrix(items) ??
          getLatestGrandPrix(items);
        setSelectedRace(selected);
        if (selected) storeGrandPrix(selected.round);
      })
      .catch(() => setRaces([]))
      .finally(() => setLoading(false));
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
      type: "qualifying",
    });

    fetch(`/api/race-results?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Qualifying request failed: ${res.status}`);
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

  return (
    <main style={pageStyle}>
      <h1 style={{marginBottom:"6px"}}>⚡ Qualifying Results</h1>
      <div style={{position:"relative",marginBottom:"20px"}}>
        <button type="button" onClick={() => setOpen(v => !v)} style={{display:"inline-flex",alignItems:"center",gap:"8px",padding:0,border:0,background:"transparent",color:"#c4a7ff",fontSize:"18px",fontWeight:"bold",cursor:"pointer"}}>
          <span>{selectedRace?.raceName ?? (loading ? "Loading..." : "Grand Prix")}</span>
          <span style={{fontSize:"12px"}}>{open ? "▲" : "▼"}</span>
        </button>
        {open && (
          <div style={{position:"absolute",top:"32px",left:0,right:0,zIndex:20,background:"rgba(20,14,30,0.96)",border:"1px solid #3a1217",borderRadius:"14px",padding:"8px",maxHeight:"320px",overflowY:"auto",boxShadow:"0 12px 30px rgba(0,0,0,.35)"}}>
            {races.slice().reverse().map(race => (
              <button key={`${race.season}-${race.round}`} type="button" onClick={() => {
                  storeGrandPrix(race.round);
                  window.location.href = `/results/qualifying?round=${race.round}`;
                }} style={{width:"100%",display:"block",textAlign:"left",padding:"10px 12px",marginBottom:"4px",border:0,borderRadius:"10px",background:selectedRace?.round===race.round ? "#c4162a" : "transparent",color:"white",cursor:"pointer",fontSize:"14px"}}>
                {race.raceName}
              </button>
            ))}
          </div>
        )}
      </div>

      <ResultsTabs />

      <div style={cardStyle}>
        {results.length===0 ? (
          <p>{resultsLoading || loading ? "예선 결과를 불러오는 중..." : resultsError ? "예선 결과를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." : "이 라운드의 Qualifying 결과가 아직 등록되지 않았습니다."}</p>
        ) : (
          <table style={{width:"100%",minWidth:"680px",borderCollapse:"collapse",tableLayout:"fixed"}}>
            <colgroup>
              <col style={{width:"60px"}}/><col style={{width:"60px"}}/><col style={{width:"190px"}}/><col style={{width:"150px"}}/><col style={{width:"110px"}}/><col style={{width:"110px"}}/><col style={{width:"110px"}}/>
            </colgroup>
            <thead><tr>{headers.map(h => (
              <th key={h} style={{padding:"11px 7px",color:"#c4a7ff",borderBottom:"2px solid rgba(205,180,255,0.22)",fontSize:"12px",whiteSpace:"nowrap",textAlign:h==="DRIVER"||h==="TEAM"?"left":"center"}}>{h}</th>
            ))}</tr></thead>
            <tbody>{results.map(d => (
              <tr key={d.position}>
                <td style={{padding:"11px 7px",textAlign:"center",fontWeight:"bold",borderBottom:"1px solid rgba(205,180,255,0.12)"}}>{d.position==="1"?"🥇":d.position==="2"?"🥈":d.position==="3"?"🥉":`P${d.position}`}</td>
                <td style={{padding:"11px 7px",textAlign:"center",fontWeight:"bold",borderBottom:"1px solid rgba(205,180,255,0.12)"}}>#{d.number}</td>
                <td style={{ padding: "11px 7px", textAlign: "left", borderBottom: "1px solid rgba(205,180,255,0.12)", whiteSpace: "nowrap" }}>
                  {d.Driver.driverId ? (
                    <Link href={`/championship/${d.Driver.driverId}`} style={{ color: "white", textDecoration: "none", fontWeight: 600 }}>{d.Driver.givenName} {d.Driver.familyName}</Link>
                  ) : (
                    <span style={{ fontWeight: 600 }}>{d.Driver.givenName} {d.Driver.familyName}</span>
                  )}
                </td>
                <td style={{ padding: "11px 7px", textAlign: "left", borderBottom: "1px solid rgba(205,180,255,0.12)", whiteSpace: "nowrap" }}>
                  {d.Constructor.constructorId ? (
                    <Link href={`/championship/constructors/${d.Constructor.constructorId}`} style={{ color: "#c4a7ff", textDecoration: "none" }}>{d.Constructor.name}</Link>
                  ) : (
                    <span>{d.Constructor.name}</span>
                  )}
                </td>
                <td style={{padding:"11px 7px",textAlign:"center",borderBottom:"1px solid rgba(205,180,255,0.12)"}}>{d.Q1 ?? "-"}</td>
                <td style={{padding:"11px 7px",textAlign:"center",borderBottom:"1px solid rgba(205,180,255,0.12)"}}>{d.Q2 ?? "-"}</td>
                <td style={{padding:"11px 7px",textAlign:"center",borderBottom:"1px solid rgba(205,180,255,0.12)"}}>{d.Q3 ?? "-"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>

      <BottomNav />
    </main>
  );
}
