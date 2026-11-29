"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface ParticipantInfo {
  name: string;
  teamName: string;
  email?: string;
  attendanceStatus?: string;
}

const checkpoints = [
  { id: 1, name: "Checkpoint 01", status: "Completed", points: 100 },
  { id: 2, name: "Checkpoint 02", status: "Completed", points: 100 },
  { id: 3, name: "Checkpoint 03", status: "Pending", points: 0 },
  { id: 4, name: "Checkpoint 04", status: "Locked", points: 0 },
];

export default function Dashboard() {
  const [participant, setParticipant] = useState<ParticipantInfo | null>(null);
  const [participantsList, setParticipantsList] = useState<ParticipantInfo[]>([]);

  useEffect(() => {
    // Check URL or localStorage on mount
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email");
    const nameParam = params.get("name");
    const teamParam = params.get("team");

    if (nameParam && teamParam) {
      const info = { name: nameParam, teamName: teamParam };
      localStorage.setItem("cipherx_participant", JSON.stringify(info));
      queueMicrotask(() => setParticipant(info));
    } else {
      const saved = localStorage.getItem("cipherx_participant");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          queueMicrotask(() => setParticipant(parsed));
        } catch (e) {
          console.error(e);
        }
      }
    }

    // Fetch list of real participants from backend
    fetch("/api/participants")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          const list: ParticipantInfo[] = data.data;
          setParticipantsList(list);

          if (emailParam) {
            const matched = list.find(
              (p) => p.email?.toLowerCase() === emailParam.toLowerCase()
            );
            if (matched) {
              setParticipant(matched);
              localStorage.setItem("cipherx_participant", JSON.stringify(matched));
            }
          } else if (!localStorage.getItem("cipherx_participant") && list.length > 0) {
            setParticipant(list[0]);
          }
        }
      })
      .catch((err) => console.error("Could not fetch participants:", err));
  }, []);

  const handleSelectParticipant = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedEmail = e.target.value;
    const selected = participantsList.find((p) => p.email === selectedEmail);
    if (selected) {
      setParticipant(selected);
      localStorage.setItem("cipherx_participant", JSON.stringify(selected));
    }
  };

  return (
    <main className="min-h-screen bg-[#080b18] p-6 text-white md:p-10">
      {/* Header */}
      <nav className="flex items-center justify-between border-b border-white/10 pb-6">
        <h1 className="text-2xl font-bold tracking-wider text-cyan-400">CIPHERX</h1>
        <div className="flex items-center gap-4">
          <Link href="/scanner" className="text-sm text-cyan-400 hover:underline">
            📷 Open Scanner
          </Link>
          <Link href="/login" className="text-sm text-gray-400 hover:text-cyan-400">
            Logout
          </Link>
        </div>
      </nav>

      {/* Participant Switcher / Preview Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center gap-3">
          <span className="text-lg">👤</span>
          <div>
            <p className="text-xs text-gray-400">ACTIVE PARTICIPANT VIEW</p>
            <p className="text-sm font-bold text-white">
              {participant ? participant.name : "Loading..."}
            </p>
          </div>
        </div>

        {participantsList.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400">Switch Participant:</label>
            <select
              value={participant?.email || ""}
              onChange={handleSelectParticipant}
              className="rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
            >
              {participantsList.map((p) => (
                <option key={p.email || p.name} value={p.email} className="bg-[#111629]">
                  {p.name} ({p.teamName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Welcome & Team Banner */}
      <section className="mt-8 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 via-transparent to-transparent p-8">
        <p className="text-xs font-semibold tracking-widest text-cyan-400 uppercase">
          PARTICIPANT DASHBOARD
        </p>

        {/* PROMINENT PARTICIPANT & TEAM NAME */}
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-white md:text-4xl">
              Welcome, <span className="text-cyan-300">{participant?.name || "Participant"}</span>!
            </h2>
            <p className="mt-2 text-lg font-semibold text-gray-300">
              Team:{" "}
              <span className="rounded-lg bg-cyan-400/20 px-3 py-1 text-cyan-300 font-bold border border-cyan-400/30">
                🛡️ {participant?.teamName || "Team Alpha"}
              </span>
            </p>
          </div>

          {participant?.attendanceStatus && (
            <span
              className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
                participant.attendanceStatus === "PRESENT"
                  ? "bg-green-500/20 text-green-400 border border-green-500/40"
                  : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40"
              }`}
            >
              Attendance: {participant.attendanceStatus}
            </span>
          )}
        </div>

        <p className="mt-4 text-sm text-gray-400">
          Your treasure hunt journey has begun. Scan checkpoints to earn points for your team!
        </p>
      </section>

      {/* Stats */}
      <section className="mt-8 grid gap-5 sm:grid-cols-3">
        {[
          { label: "Total Score", value: "200 pts" },
          { label: "Checkpoints Completed", value: "2 / 4" },
          { label: "Current Rank", value: "#03" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/10 bg-white/5 p-6">
            <p className="text-sm text-gray-400">{stat.label}</p>
            <h3 className="mt-3 text-3xl font-bold text-cyan-400">{stat.value}</h3>
          </div>
        ))}
      </section>

      {/* Overall Progress */}
      <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Overall Progress</h3>
          <span className="font-semibold text-cyan-400">50%</span>
        </div>

        <div className="mt-4 h-3 w-full rounded-full bg-gray-700">
          <div className="h-3 w-1/2 rounded-full bg-cyan-400"></div>
        </div>

        <p className="mt-3 text-sm text-gray-400">2 out of 4 checkpoints completed</p>
      </section>

      {/* Checkpoints */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-2xl font-bold">Your Checkpoints</h3>
          <Link
            href="/scanner"
            className="rounded-lg bg-cyan-400 px-5 py-3 font-bold text-black transition hover:bg-cyan-300"
          >
            📷 Scan Checkpoint QR →
          </Link>
        </div>

        <div className="mt-6 space-y-4">
          {checkpoints.map((checkpoint) => (
            <div
              key={checkpoint.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-5"
            >
              <div>
                <h4 className="font-semibold">{checkpoint.name}</h4>
                <p className="mt-1 text-sm text-gray-400">
                  {checkpoint.points} points earned
                </p>
              </div>

              <span
                className={`rounded-full px-4 py-2 text-sm ${
                  checkpoint.status === "Completed"
                    ? "bg-green-500/15 text-green-400"
                    : checkpoint.status === "Pending"
                    ? "bg-yellow-500/15 text-yellow-400"
                    : "bg-gray-500/15 text-gray-400"
                }`}
              >
                {checkpoint.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Leaderboard CTA */}
      <section className="mt-10 rounded-xl border border-white/10 bg-white/5 p-6">
        <h3 className="text-xl font-bold">Want to see the competition?</h3>
        <p className="mt-2 text-gray-400">
          Check where {participant?.teamName || "your team"} stands against others.
        </p>
        <Link
          href="/leaderboard"
          className="mt-4 inline-block font-semibold text-cyan-400 hover:underline"
        >
          View Leaderboard →
        </Link>
      </section>
    </main>
  );
}
