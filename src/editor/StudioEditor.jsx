import React, { useState } from "react";
import SceneHierarchy from "./SceneHierarchy.jsx";
import PropertyInspector from "./PropertyInspector.jsx";
import TimelineEditor from "./TimelineEditor.jsx";
import CameraPathEditor from "./CameraPathEditor.jsx";

export default function StudioEditor({ sceneManager }) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute top-4 right-4 z-50 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-lg border border-slate-700 shadow-xl cursor-pointer"
      >
        Studio Editor
      </button>
    );
  }

  return (
    <div className="absolute top-4 right-4 bottom-4 z-50 w-72 flex flex-col bg-slate-950/95 border border-slate-800 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between bg-slate-900 px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse"></span>
          <h2 className="text-white font-black text-xs uppercase tracking-wider">
            Studio Panel
          </h2>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="text-slate-400 hover:text-white font-bold text-xs uppercase cursor-pointer"
        >
          Collapse
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <SceneHierarchy sceneManager={sceneManager} />
        <PropertyInspector sceneManager={sceneManager} />
        <TimelineEditor sceneManager={sceneManager} />
        <CameraPathEditor sceneManager={sceneManager} />
      </div>

      <div className="bg-slate-900/50 px-4 py-2 border-t border-slate-800 text-[10px] text-slate-500 text-center font-mono">
        v3.0.0-cinematic
      </div>
    </div>
  );
}
