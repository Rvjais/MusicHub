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
    <section id="sos-board" className="bg-[#F5F7FA] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-bold text-[#EF4444]">
              Emergency SOS Stage Rescue
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
              Last-minute cancellation?{" "}
              <span className="text-[#1B5EFF]">Replace in under 90s.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-[#64748B] leading-relaxed">
              One tap inside the ShowWale app broadcasts a high-priority push
              notification to verified standby artists nearby. Atomic database
              locking ensures the first performer to claim opens direct chat
              with zero double-booking conflicts.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`${cleanBase}/manager/sos`}
                className="inline-flex items-center gap-2 rounded-full bg-[#EF4444] px-7 py-3.5 text-xs font-bold text-white transition hover:bg-[#DC2626]"
              >
                <Zap className="h-4 w-4" />
                Open SOS Dispatch
              </a>
              <button
                type="button"
                onClick={() => setPulseKey((k) => k + 1)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-6 py-3.5 text-xs font-bold text-[#0F172A] transition hover:border-[#1B5EFF] hover:text-[#1B5EFF] cursor-pointer"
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
            <div className="rounded-3xl border border-[#E5EAF2] bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between border-b border-[#E5EAF2] pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444] animate-pulse" />
                  <span className="text-xs font-extrabold text-[#0F172A]">
                    SOS Dispatch Simulator
                  </span>
                </div>
                <span className="rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]">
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
                    className={`flex-1 rounded-full py-2 text-xs font-bold transition cursor-pointer ${
                      sIdx === idx
                        ? "bg-[#1B5EFF] text-white"
                        : "bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A]"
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
                  className="flex items-center justify-between rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4"
                >
                  <div>
                    <p className="text-[11px] font-bold text-[#DC2626]">
                      1. Emergency Broadcast
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#0F172A]">
                      {current.act} · {current.venue}
                    </p>
                  </div>
                  <span className="text-base font-extrabold text-[#0F172A]">
                    {current.payout}
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: 0.1 }}
                  className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div>
                    <p className="text-[11px] font-bold text-[#64748B]">
                      2. Instant FCM + Realtime Fanout
                    </p>
                    <p className="mt-1 font-bold text-[#0F172A]">
                      {current.pinged} Standby Artists Alerted
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-bold text-[#1B5EFF]">
                    High Priority
                  </span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: 0.2 }}
                  className="flex items-center justify-between rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-[#047857] shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-[#047857]">
                        3. Claimed Atomically in {current.time}
                      </p>
                      <p className="mt-0.5 font-bold text-[#0F172A]">
                        {current.claimedBy} → Direct Chat Opened
                      </p>
                    </div>
                  </div>
                  <a
                    href={`${cleanBase}/manager/sos`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1B5EFF] text-white"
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
