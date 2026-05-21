import React, { useState } from "react";
import * as THREE from "three";

export default function CameraPathEditor({ sceneManager }) {
  const [orbitActive, setOrbitActive] = useState(false);

  const triggerCut = (name) => {
    if (!sceneManager || !sceneManager.cameraDirector) return;

    setOrbitActive(false);
    sceneManager.cameraDirector.stopIdleMovement();

    const targets = {
      wide: { pos: new THREE.Vector3(0, 0.3, 28), tgt: new THREE.Vector3(0, 0, 0) },
      left: { pos: new THREE.Vector3(-4.5, 0.8, 11), tgt: new THREE.Vector3(-5, 0.25, 0) },
      right: { pos: new THREE.Vector3(4.5, 0.8, 11), tgt: new THREE.Vector3(5, 0.25, 0) },
      top: { pos: new THREE.Vector3(0, 5, 20), tgt: new THREE.Vector3(0, 0.25, 0) },
    };

    const target = targets[name];
    if (target) {
      sceneManager.cameraDirector.panTo(target.pos, target.tgt, 1.2);
    }
  };

  const handleOrbitToggle = () => {
    if (!sceneManager || !sceneManager.cameraDirector) return;

    const nextVal = !orbitActive;
    setOrbitActive(nextVal);

    if (nextVal) {
      sceneManager.cameraDirector.startIdleMovement();
    } else {
      sceneManager.cameraDirector.stopIdleMovement();
    }
  };

  return (
    <div className="bg-slate-950/90 border-b border-slate-800 p-4">
      <h3 className="text-slate-400 font-extrabold text-[10px] uppercase tracking-widest mb-3">
        Camera Director & Path
      </h3>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => triggerCut("wide")}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 py-1 px-1 rounded text-[10px] font-bold cursor-pointer transition-colors"
          >
            Wide Orbit
          </button>
          <button
            onClick={() => triggerCut("top")}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 py-1 px-1 rounded text-[10px] font-bold cursor-pointer transition-colors"
          >
            Bird's Eye
          </button>
          <button
            onClick={() => triggerCut("left")}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 py-1 px-1 rounded text-[10px] font-bold cursor-pointer transition-colors"
          >
            Left Target
          </button>
          <button
            onClick={() => triggerCut("right")}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 py-1 px-1 rounded text-[10px] font-bold cursor-pointer transition-colors"
          >
            Right Target
          </button>
        </div>
        <button
          onClick={handleOrbitToggle}
          className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer mt-1 transition-colors ${
            orbitActive ? "bg-amber-600 hover:bg-amber-500 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-300"
          }`}
        >
          {orbitActive ? "Cancel Orbit Orbit" : "Trigger Orbital Orbit"}
        </button>
      </div>
    </div>
  );
}
