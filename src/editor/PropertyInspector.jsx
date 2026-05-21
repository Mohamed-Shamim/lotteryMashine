import React, { useState } from "react";

export default function PropertyInspector({ sceneManager }) {
  const [params, setParams] = useState({
    gravity: -9.82,
    windForce: 20.0,
  });

  const handleChange = (key, value) => {
    const numeric = parseFloat(value);
    setParams((prev) => ({ ...prev, [key]: numeric }));

    if (!sceneManager) return;

    if (key === "gravity") {
      Object.values(sceneManager.groups).forEach((group) => {
        if (group.physicsWorld && group.physicsWorld.world) {
          const grav = { x: 0.0, y: numeric, z: 0.0 };
          group.physicsWorld.world.gravity = grav;
        }
      });
    } else if (key === "windForce") {
      Object.values(sceneManager.groups).forEach((group) => {
        group.machines.forEach((mach) => {
          mach.windForceMultiplier = numeric;
        });
      });
    }
  };

  return (
    <div className="bg-slate-950/90 border-b border-slate-800 p-4">
      <h3 className="text-slate-400 font-extrabold text-[10px] uppercase tracking-widest mb-3">
        Property Inspector
      </h3>
      <div className="flex flex-col gap-4">
        {/* Gravity */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Gravity Y</span>
            <span className="font-mono text-blue-400">{params.gravity.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-20.0"
            max="0.0"
            step="0.1"
            value={params.gravity}
            onChange={(e) => handleChange("gravity", e.target.value)}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        {/* Wind Vortex Force */}
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Vortex Wind Force</span>
            <span className="font-mono text-blue-400">{params.windForce.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="5.0"
            max="50.0"
            step="0.5"
            value={params.windForce}
            onChange={(e) => handleChange("windForce", e.target.value)}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>


      </div>
    </div>
  );
}
