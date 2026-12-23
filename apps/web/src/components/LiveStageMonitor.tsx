"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Radio, Zap } from "lucide-react";

const STAGES = [
  {
    city: "Ludhiana",
    venue: "Imperial Manor Resort",
    act: "DJ / Punjabi Commercial",
    payout: "₹45,000",
    pinged: 142,
    claimedBy: "DJ Kiran B",
    time: "38s",
  },
  {
    city: "Chandigarh",
    venue: "Sector 26 Social / Taj",
    act: "Live Sufi Vocalist",
    payout: "₹68,000",
    pinged: 88,
    claimedBy: "Sandhu Live",
    time: "51s",
  },
  {
    city: "Amritsar",
    venue: "Ranjit Avenue Ballroom",
    act: "4-Pc Baraat Dhol Squad",
    payout: "₹22,000",
    pinged: 64,
    claimedBy: "Sher-e-Punjab Dhol Squad",
    time: "29s",
  },
] as const;

export function LiveStageMonitor({ appBaseUrl }: { appBaseUrl: string }) {
  const [idx, setIdx] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const current = STAGES[idx];
  const cleanBase = appBaseUrl.replace(/\/$/, "");

  return (
    <section id="sos-board" className="py-14 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-bold text-[#F04E14]">
              Emergency SOS Stage Rescue
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Last-minute cancellation?{" "}
              <span className="text-accent">Replace in under 90s.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-muted leading-relaxed">
              One tap inside the MehfilAdda app broadcasts a high-priority push
              notification to verified standby artists nearby. Atomic database
              locking ensures the first performer to claim opens direct chat
              with zero double-booking conflicts.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`${cleanBase}/manager/sos`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#F04E14] px-7 py-3.5 text-xs font-bold text-white transition hover:bg-[#C2390A]"
              >
                <Zap className="h-4 w-4" />
                Open SOS Dispatch
              </a>
              <button
                type="button"
                onClick={() => setPulseKey((k) => k + 1)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full glass px-6 py-3.5 text-xs font-bold text-ink transition hover:text-accent cursor-pointer"
              >
                <Radio className="h-4 w-4" />
                Replay Workflow
              </button>
            </div>
          </motion.div>

          {/* Clean Light SOS Workflow Card */}
          <motion.div
            key={pulseKey}
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6"
          >
            <div className="glass-strong shadow-glass rounded-3xl p-4 sm:p-6">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F04E14] animate-pulse" />
                  <span className="text-xs font-extrabold text-ink">
                    SOS Dispatch Simulator
                  </span>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#FFF3EC] border border-[#FFD3BF] px-2.5 py-0.5 text-[11px] font-bold text-[#C2390A]">
                  Live Fanout
                </span>
              </div>

              {/* City Tabs */}
              <div className="mt-4 flex gap-2">
                {STAGES.map((stage, sIdx) => (
                  <button
                    key={stage.city}
                    type="button"
                    onClick={() => setIdx(sIdx)}
                    aria-pressed={sIdx === idx}
                    className={`min-w-0 flex-1 truncate rounded-full px-2 py-3 text-xs font-bold transition cursor-pointer ${
                      sIdx === idx
                        ? "bg-[#E11D48] text-white"
                        : "bg-[var(--glass-bg)] border border-[var(--glass-border)] text-muted hover:text-ink"
                    }`}
                  >
                    {stage.city}
                  </button>
                ))}
              </div>

              <div className="mt-5 space-y-3 text-xs">
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex flex-col items-start gap-2 rounded-2xl border border-[#FFD3BF] bg-[#FFF3EC] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#C2390A]">
                      1. Emergency Broadcast
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#1C1418]">
                      {current.act} · {current.venue}
                    </p>
                  </div>
                  <span className="shrink-0 text-base font-extrabold text-[#1C1418]">
                    {current.payout}
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: 0.1 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg)] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-muted">
                      2. Instant FCM + Realtime Fanout
                    </p>
                    <p className="mt-1 font-bold text-ink">
                      {current.pinged} Standby Artists Alerted
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--brand-tint)] px-2.5 py-1 text-[11px] font-bold text-accent">
                    High Priority
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: 0.2 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#047857]">
                        3. Claimed Atomically in {current.time}
                      </p>
                      <p className="mt-0.5 font-bold text-[#1C1418]">
                        {current.claimedBy} → Direct Chat Opened
                      </p>
                    </div>
                  </div>
                  <a
                    href={`${cleanBase}/manager/sos`}
                    aria-label="Open SOS dispatch in the app"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E11D48] text-white"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
