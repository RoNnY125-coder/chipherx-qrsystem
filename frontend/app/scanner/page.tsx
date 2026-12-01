"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import { apiFetch } from "../lib/api";

interface ScanResult {
  participantName: string;
  teamName: string;
  attendanceStatus: string;
  scannedAt: string;
  isDuplicate?: boolean;
}

export default function Scanner() {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [scanning, setScanning] = useState(false);
  const [sending, setSending] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [showDemoTools, setShowDemoTools] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const sendToBackend = async (qrToken: string) => {
    setSending(true);
    setStatus("Verifying participant QR code...");
    setError("");
    setScanResult(null);

    try {
      const result = await apiFetch<{ success: boolean; data?: ScanResult; message?: string }>("/api/attendance/scan", {
        method: "POST",
        headers: {
          "x-staff-id": "gate_volunteer",
        },
        body: JSON.stringify({ qrToken: qrToken.trim() }),
      });

      if (!result.ok && result.status !== 409) {
        setError(result.error.status === 0 ? "Cannot reach server. Please try again." : result.error.message);
        setStatus("");
        return;
      }
      const data: { success?: boolean; data?: ScanResult; message?: string } =
        (result.ok ? result.data : result.payload) ?? {};

      if (result.ok && data.success && data.data) {
        // Fresh successful attendance registration
        setScanResult({
          participantName: data.data.participantName,
          teamName: data.data.teamName,
          attendanceStatus: "PRESENT",
          scannedAt: data.data.scannedAt,
          isDuplicate: false,
        });
        setStatus("");
      } else if (!result.ok && result.status === 409 && data?.data) {
        // Attendance was already registered earlier
        setScanResult({
          participantName: data.data.participantName,
          teamName: data.data.teamName,
          attendanceStatus: "ALREADY ADMITTED",
          scannedAt: data.data.scannedAt,
          isDuplicate: true,
        });
        setStatus("");
      } else {
        setError(data.message || "Invalid QR code. Entry denied.");
        setStatus("");
      }
    } catch {
      setError("Cannot reach server. Please try again.");
      setStatus("");
    } finally {
      setSending(false);
    }
  };

  const startCamera = async () => {
    try {
      setStatus("Starting camera...");
      setError("");
      setScanResult(null);
      setScanning(true);

      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      const onSuccess = async (decodedText: string) => {
        await scanner.stop().catch(console.error);
        setScanning(false);
        await sendToBackend(decodedText);
      };

      try {
        await scanner.start({ facingMode: "environment" }, config, onSuccess, () => {});
      } catch {
        // Fallback to front/laptop camera or first available camera device
        const cameras = await Html5Qrcode.getCameras().catch(() => []);
        if (cameras.length > 0) {
          await scanner.start(cameras[0].id, config, onSuccess, () => {});
        } else {
          await scanner.start({ facingMode: "user" }, config, onSuccess, () => {});
        }
      }

      setStatus("Camera active — point at the participant's QR code");
    } catch (err) {
      console.error("Camera error:", err);
      setScanning(false);
      setStatus("");
      setError(
        err instanceof Error
          ? `${err.message} — Try closing other apps using the camera, or use "Upload QR Image" below.`
          : "Unable to start camera. Check camera permissions or use Upload QR Image."
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setScanResult(null);
    setStatus("Reading QR image...");

    try {
      if (scanning && scannerRef.current) {
        await scannerRef.current.stop().catch(console.error);
        setScanning(false);
      }
      const scanner = new Html5Qrcode("qr-reader");
      const decodedText = await scanner.scanFile(file, false);
      await sendToBackend(decodedText);
    } catch (err) {
      console.error("QR file scan error:", err);
      setStatus("");
      setError("Could not read a valid QR code from that image.");
    } finally {
      e.target.value = "";
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(console.error);
      scannerRef.current = null;
    }
    setScanning(false);
    setStatus("");
  };

  const resetScanner = () => {
    setScanResult(null);
    setError("");
    setStatus("");
    setManualToken("");
  };

  const handleResetAttendance = async () => {
    try {
      setStatus("Resetting attendance in database...");
      const result = await apiFetch<{ success: boolean; message?: string }>("/api/attendance/reset", {
        method: "POST",
        headers: { "x-staff-id": "gate_volunteer" },
      });
      setStatus("");
      if (!result.ok) {
        setError(result.error.status === 403 ? "Reset is disabled on this server." : result.error.message);
      } else {
        setResetMessage(result.data.message || "Attendance reset successfully!");
        setScanResult(null);
        setError("");
        setTimeout(() => setResetMessage(""), 4000);
      }
    } catch {
      setStatus("");
      setError("Cannot reach server. Please try again.");
    }
  };

  return (
    <main className="min-h-screen bg-[#080b18] px-5 py-10 text-white">
      <div className="mx-auto max-w-xl text-center">
        {/* Brand */}
        <h1 className="text-3xl font-extrabold tracking-wider text-cyan-400">CIPHERX</h1>
        <h2 className="mt-4 text-2xl font-bold">Event Gate Entry Scanner</h2>
        <p className="mt-2 text-sm text-gray-400">
          Scan participant QR code to grant entry & record attendance.
        </p>

        {/* Camera Viewport */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4 shadow-2xl">
          <div id="qr-reader" className="overflow-hidden rounded-xl bg-black"></div>
        </div>

        {/* Primary Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {!scanning && !scanResult && (
            <>
              <button
                onClick={startCamera}
                className="rounded-xl bg-cyan-400 px-8 py-3.5 text-base font-bold text-black shadow-lg shadow-cyan-400/20 transition hover:bg-cyan-300"
              >
                📷 Start Camera Scanner
              </button>
              <label className="cursor-pointer rounded-xl border border-cyan-400/50 bg-cyan-400/10 px-6 py-3.5 text-base font-bold text-cyan-300 transition hover:bg-cyan-400/20">
                📁 Scan QR Image File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </>
          )}

          {scanning && (
            <button
              onClick={stopCamera}
              className="rounded-xl border border-red-400 px-6 py-3 font-bold text-red-400 transition hover:bg-red-400 hover:text-black"
            >
              ⏹ Stop Camera
            </button>
          )}

          {(scanResult || error) && !scanning && (
            <button
              onClick={resetScanner}
              className="rounded-xl bg-cyan-400 px-8 py-3.5 text-base font-bold text-black shadow-lg shadow-cyan-400/20 transition hover:bg-cyan-300"
            >
              🔄 Scan Next Participant
            </button>
          )}
        </div>

        {/* Live Status Indicator */}
        {status && (
          <p className="mt-4 text-sm font-medium text-cyan-400 animate-pulse">{status}</p>
        )}

        {/* Sending Animation */}
        {sending && (
          <div className="mt-4 flex items-center justify-center gap-2 text-cyan-400">
            <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm font-medium">Verifying with Supabase database...</span>
          </div>
        )}

        {resetMessage && (
          <div className="mt-4 rounded-xl border border-green-400/30 bg-green-500/10 p-3 text-xs text-green-300">
            ✅ {resetMessage}
          </div>
        )}

        {/* =================================================================== */}
        {/* RESULT CARD: VERIFIED ENTRY / DUPLICATE ATTEMPT */}
        {/* =================================================================== */}
        {scanResult && (
          <div
            className={`mt-6 rounded-2xl border p-6 text-left shadow-2xl transition-all ${
              scanResult.isDuplicate
                ? "border-amber-400/50 bg-gradient-to-b from-amber-950/40 to-black/60"
                : "border-green-400/50 bg-gradient-to-b from-green-950/40 to-black/60"
            }`}
          >
            {/* Header Banner */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{scanResult.isDuplicate ? "⚠️" : "✅"}</span>
                <div>
                  <h3
                    className={`text-xl font-extrabold ${
                      scanResult.isDuplicate ? "text-amber-400" : "text-green-400"
                    }`}
                  >
                    {scanResult.isDuplicate
                      ? "ENTRY REJECTED — ALREADY ADMITTED"
                      : "ENTRY GRANTED — ATTENDANCE RECORDED"}
                  </h3>
                  <p className="text-xs text-gray-400">
                    {scanResult.isDuplicate
                      ? "This QR code was already scanned earlier. Do not allow duplicate entry."
                      : "Verified in database. Participant is clear to enter the venue."}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  scanResult.isDuplicate
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/50"
                    : "bg-green-400/20 text-green-300 border border-green-400/50"
                }`}
              >
                {scanResult.attendanceStatus}
              </span>
            </div>

            {/* PARTICIPANT & TEAM DETAILS */}
            <div className="mt-5 space-y-4">
              {/* Participant Name */}
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  👤 Participant Name
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white tracking-wide">
                  {scanResult.participantName}
                </p>
              </div>

              {/* Team Name */}
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  🛡️ Team Name
                </p>
                <p className="mt-1 text-2xl font-bold text-cyan-300 tracking-wide">
                  {scanResult.teamName}
                </p>
              </div>

              {/* Timestamp & Gate Info */}
              <div className="rounded-xl border border-white/5 bg-black/40 p-3 text-xs text-gray-300 flex justify-between items-center">
                <span>
                  {scanResult.isDuplicate ? "Original Check-in Time:" : "Entry Check-in Time:"}
                </span>
                <span className="font-mono text-cyan-300 font-semibold">
                  {new Date(scanResult.scannedAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
            </div>

            {/* Scan Next Button */}
            <button
              onClick={resetScanner}
              className="mt-5 w-full rounded-xl bg-cyan-400 py-3.5 text-center font-bold text-black shadow-lg transition hover:bg-cyan-300"
            >
              Scan Next Participant →
            </button>
          </div>
        )}

        {/* ERROR CARD */}
        {error && (
          <div className="mt-6 rounded-2xl border border-red-400/40 bg-red-950/30 p-6 text-center shadow-xl">
            <span className="text-4xl">❌</span>
            <h3 className="mt-2 text-xl font-bold text-red-400">ENTRY DENIED</h3>
            <p className="mt-2 text-sm text-gray-300">{error}</p>
            <button
              onClick={resetScanner}
              className="mt-4 rounded-lg bg-red-400 px-6 py-2.5 text-sm font-bold text-black transition hover:bg-red-300"
            >
              Try Again
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* PRESENTATION / DEMO CONTROLS (COLLAPSIBLE) */}
        {/* =================================================================== */}
        <div className="mt-10 border-t border-white/10 pt-6">
          <button
            onClick={() => setShowDemoTools(!showDemoTools)}
            className="text-xs font-semibold text-gray-400 hover:text-cyan-400 transition flex items-center justify-center gap-1 mx-auto"
          >
            <span>{showDemoTools ? "▲ Hide Demo & Testing Tools" : "▼ Show Demo & Testing Tools"}</span>
          </button>

          {showDemoTools && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-left space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">Presentation Tools</h4>
                  <p className="text-xs text-gray-400">
                    Use these during your lead presentation if testing on laptop.
                  </p>
                </div>

                <button
                  onClick={handleResetAttendance}
                  className="rounded-lg border border-yellow-400/40 bg-yellow-400/10 px-3 py-1.5 text-xs font-bold text-yellow-300 hover:bg-yellow-400 hover:text-black transition"
                >
                  🔄 Reset Attendance for Demo
                </button>
              </div>

              {/* Quick Sample Token Test Buttons */}
              <div>
                <p className="text-xs font-semibold text-gray-400 mb-2">
                  Quick One-Click Test Scans:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      sendToBackend(
                        "TH26_099d0dedb4dd9dd8c8fecdacdf8111cd1e71beff7eedb25b40295d92df3f0d94"
                      )
                    }
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300 hover:border-cyan-400 hover:text-cyan-300 transition"
                  >
                    Aarav Mehta (Team CyberKnights)
                  </button>

                  <button
                    onClick={() =>
                      sendToBackend(
                        "TH26_3c2e45c3eb4d05dfa59c7adf485152cf721b5e4a2ffeb83533b54489edf275a8"
                      )
                    }
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300 hover:border-cyan-400 hover:text-cyan-300 transition"
                  >
                    Rohan Verma (Team CyberKnights)
                  </button>

                  <button
                    onClick={() =>
                      sendToBackend(
                        "TH26_2dfe07f6f8e1e32bb4eee76a013881cace97c6276acf56a2137152861aa942a7"
                      )
                    }
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300 hover:border-cyan-400 hover:text-cyan-300 transition"
                  >
                    Isha Sharma (Team CyberKnights)
                  </button>
                </div>
              </div>

              {/* Manual Input */}
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                  Manual QR Token Input:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Paste TH26_... token"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    className="flex-1 rounded-lg border border-white/20 bg-black/50 px-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => sendToBackend(manualToken)}
                    disabled={!manualToken.trim() || sending}
                    className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-8">
          <Link href="/" className="text-xs text-gray-500 hover:text-cyan-400 transition">
            ← Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
