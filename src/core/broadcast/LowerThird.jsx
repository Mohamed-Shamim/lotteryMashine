import React, { useEffect, useState, useRef } from "react";
import { EventBus, EVENTS } from "../events/EventBus.js";
import { gsap } from "gsap";

export default function LowerThird() {
  const [drawnNumbers, setDrawnNumbers] = useState([]);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleDrawComplete = (event) => {
      const { targetNumber } = event.detail;
      setDrawnNumbers((prev) => {
        const next = [...prev, targetNumber];
        return next;
      });
    };

    const handleReset = () => {
      setDrawnNumbers([]);
    };

    EventBus.addEventListener(EVENTS.DRAW_COMPLETE, handleDrawComplete);
    EventBus.addEventListener(EVENTS.RESET_MACHINE, handleReset);

    return () => {
      EventBus.removeEventListener(EVENTS.DRAW_COMPLETE, handleDrawComplete);
      EventBus.removeEventListener(EVENTS.RESET_MACHINE, handleReset);
    };
  }, []);

  useEffect(() => {
    if (drawnNumbers.length > 0 && containerRef.current) {
      const lastChild = containerRef.current.lastElementChild;
      if (lastChild) {
        gsap.fromTo(
          lastChild,
          { scale: 0, rotation: -45, y: 20, opacity: 0 },
          { scale: 1, rotation: 0, y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.7)" }
        );
      }
    }
  }, [drawnNumbers]);

  return (
    <div className="absolute bottom-8 left-8 z-50 flex items-center bg-black/60 backdrop-blur-md px-6 py-4 rounded-xl border border-white/10 shadow-2xl">
      <div className="mr-6 border-r border-white/20 pr-6">
        <h4 className="text-xs uppercase tracking-widest text-blue-400 font-bold">Live Draw</h4>
        <h2 className="text-xl font-black text-white tracking-tight">RESULTS</h2>
      </div>
      <div ref={containerRef} className="flex gap-3">
        {drawnNumbers.map((num, i) => (
          <div
            key={`${num}-${i}`}
            className="w-12 h-12 flex items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-black text-lg border-2 border-white shadow-lg shadow-indigo-500/30"
          >
            {num}
          </div>
        ))}
        {drawnNumbers.length === 0 && (
          <div className="text-white/40 text-sm italic font-medium">Waiting for draw...</div>
        )}
      </div>
    </div>
  );
}
