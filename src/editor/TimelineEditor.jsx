import React, { useState, useEffect } from "react";

export default function TimelineEditor({ sceneManager }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSeq, setActiveSeq] = useState("None");
  const [elapsed, setElapsed] = useState(0.0);

  useEffect(() => {
    if (!sceneManager || !sceneManager.sequencer) return;

    const timer = setInterval(() => {
      const seq = sceneManager.sequencer;
      setIsPlaying(seq.isPlaying);
      setElapsed(seq.currentTime);
    }, 100);

    return () => clearInterval(timer);
  }, [sceneManager]);

  const triggerSeq = (name) => {
    if (!sceneManager || !sceneManager.sequencer) return;

    setActiveSeq(name);

    const opts = {};
    if (name === "draw") {
      const activeGroup = Object.values(sceneManager.groups)[0];
      if (activeGroup && activeGroup.machines[0]) {
        const mach = activeGroup.machines[0];
        opts.machinePosition = { x: mach.bounds?.centerX || 0, y: 0, z: 0 };
        opts.targetNumber = Math.floor(Math.random() * 10);
      }
    }

    sceneManager.sequencer.play(name, opts, () => {
      setActiveSeq("None");
    });
  };

  const handleStop = () => {
    if (sceneManager && sceneManager.sequencer) {
      sceneManager.sequencer.stop();
      setActiveSeq("None");
    }
  };

  return (
    <div className="bg-slate-950/90 border-b border-slate-800 p-4">
      <h3 className="text-slate-400 font-extrabold text-[10px] uppercase tracking-widest mb-3">
        Timeline Sequencer
      </h3>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => triggerSeq("intro")}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors"
          >
            Intro
          </button>
          <button
            onClick={() => triggerSeq("draw")}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors"
          >
            Draw Close
          </button>
          <button
            onClick={() => triggerSeq("celebration")}
            className="flex-1 bg-amber-600 hover:bg-amber-500 text-white py-1.5 rounded text-[11px] font-bold cursor-pointer transition-colors"
          >
            Win
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono mt-1">
          <span>Active: <span className="text-white font-bold">{activeSeq}</span></span>
          <span>Time: <span className="text-blue-400 font-bold">{elapsed.toFixed(2)}s</span></span>
        </div>
        {isPlaying && (
          <button
            onClick={handleStop}
            className="w-full bg-rose-600 hover:bg-rose-500 text-white py-1 rounded text-xs font-bold cursor-pointer mt-1"
          >
            Stop Playback
          </button>
        )}
      </div>
    </div>
  );
}
