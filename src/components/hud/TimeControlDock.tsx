"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { fmtClock } from "@/lib/transit/network";
import { getSimSeconds, getSpeed, goLive, isLive, setSimTime, setSpeed, type SimSpeed } from "@/lib/time/timeEngine";

const MIN = 5 * 3600;
const MAX = 23 * 3600;

export default function TimeControlDock() {
  const [open, setOpen] = useState(false);
  const [, force] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [sim, setSim] = useState(12 * 3600);

  useEffect(() => {
    setMounted(true);
    setOpen(window.innerWidth >= 1024);
    setSim(getSimSeconds());
    const t = setInterval(() => setSim(getSimSeconds()), 1000);
    return () => clearInterval(t);
  }, []);

  const live = mounted ? isLive() : true;
  const speed = mounted ? getSpeed() : 1;
  const btn = (active: boolean) =>
    `pill ${active ? "bg-[#0E7490] text-white" : "glass"}`;

  return (
    <div className="pointer-events-auto fixed bottom-[68px] left-1/2 z-20 max-w-[calc(100vw-24px)] -translate-x-1/2 lg:bottom-4">
      <div className="glass flex flex-col items-center gap-1.5 px-3 py-1.5 sm:gap-2 sm:py-2">
        <div className="flex items-center gap-2">
          <button className={btn(live)} onClick={() => { goLive(); force((n) => n + 1); }}>
            <span className={live ? "livepulse" : ""}>● </span>LIVE
          </button>
          {([10, 30, 60] as SimSpeed[]).map((s) => (
            <button key={s} className={btn(!live && speed === s)} onClick={() => { setSpeed(s); force((n) => n + 1); }}>
              {s}x
            </button>
          ))}
          <button className="pill glass flex items-center justify-center !px-2.5" onClick={() => setOpen(!open)} aria-label={open ? "Tutup slider waktu" : "Buka slider waktu"}>
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
        {open && (
          <div className="flex w-[300px] max-w-[80vw] items-center gap-2">
            <span className="num muted text-[11px]">05:00</span>
            <input
              type="range"
              min={MIN}
              max={MAX}
              step={60}
              value={Math.min(MAX, Math.max(MIN, sim))}
              onChange={(e) => {
                setSimTime(Number(e.target.value));
                setSim(Number(e.target.value));
                force((n) => n + 1);
              }}
              className="h-1 flex-1 accent-[#0E7490]"
              aria-label="Geser waktu"
              aria-valuetext={`${fmtClock(sim, false)} WIB`}
            />
            <span className="num muted text-[11px]">23:00</span>
          </div>
        )}
        <div className="num text-[11px] muted">{fmtClock(sim, false)} WIB · {live ? "langsung" : `simulasi ${speed}x`}</div>
      </div>
    </div>
  );
}
