import React, { useEffect, useState, useRef } from "react";
import { EventBus } from "../events/EventBus.js";
import { gsap } from "gsap";

export default function WinnerBanner() {
  const [winNum, setWinNum] = useState(null);
  const cardRef = useRef(null);

  useEffect(() => {
    const handleCelebration = (event) => {
      const { targetNumber } = event.detail || {};
      if (targetNumber !== undefined) {
        setWinNum(targetNumber);
      }
    };

    EventBus.addEventListener("CELEBRATION_TRIGGERED", handleCelebration);
    return () => {
      EventBus.removeEventListener("CELEBRATION_TRIGGERED", handleCelebration);
    };
  }, []);

  useEffect(() => {
    if (winNum !== null && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.5, opacity: 0, y: 100 },
        { scale: 1, opacity: 1, y: 0, duration: 0.8, ease: "elastic.out(1, 0.75)" }
      );
    }
  }, [winNum]);

  if (winNum === null) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 pointer-events-none">
      <div
        ref={cardRef}
        className="flex flex-col items-center bg-gradient-to-br from-slate-900/95 to-slate-950/95 backdrop-blur-xl px-16 py-10 rounded-2xl border border-amber-400/30 shadow-[0_25px_60px_rgba(245,158,11,0.25)] pointer-events-auto"
      >
        <h4 className="text-amber-400 text-xs font-black uppercase tracking-[0.3em] mb-2 animate-pulse">
          Winning Ball
        </h4>
        <h2 className="text-3xl font-black text-white tracking-tight mb-8">
          DRAW SUCCESS
        </h2>
        <div className="w-24 h-24 flex items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 text-slate-950 font-black text-4xl border-4 border-white shadow-xl shadow-amber-500/20">
          {winNum}
        </div>
        <button
          onClick={() => setWinNum(null)}
          className="mt-8 px-6 py-2 bg-white/10 hover:bg-white/20 text-white text-xs uppercase tracking-widest font-black rounded-lg border border-white/10 transition-colors pointer-events-auto cursor-pointer"
        >
          Confirm
        </button>
      </div>
    </div>
  );
}
