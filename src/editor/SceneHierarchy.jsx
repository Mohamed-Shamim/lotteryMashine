import React, { useState } from "react";

export default function SceneHierarchy({ sceneManager }) {
  const [visibleItems, setVisibleItems] = useState({
    machines: true,
    lights: true,
    particles: true,
    debug: false,
  });

  const toggleVisibility = (key, group) => {
    if (!sceneManager) return;
    
    let targetGroup = null;
    if (key === "machines") targetGroup = sceneManager.scene; // Or target group inside scene
    
    // Toggle state
    const nextVal = !visibleItems[key];
    setVisibleItems((prev) => ({ ...prev, [key]: nextVal }));

    // Apply visibility to three layers
    if (key === "lights" && sceneManager.lightingLayer) {
      sceneManager.lightingLayer.visible = nextVal;
    } else if (key === "particles" && sceneManager.fxLayer) {
      sceneManager.fxLayer.visible = nextVal;
    } else if (key === "debug" && sceneManager.debugLayer) {
      sceneManager.debugLayer.visible = nextVal;
    }
  };

  return (
    <div className="bg-slate-950/90 border-b border-slate-800 p-4">
      <h3 className="text-slate-400 font-extrabold text-[10px] uppercase tracking-widest mb-3">
        Scene Hierarchy
      </h3>
      <div className="flex flex-col gap-2">
        {Object.entries(visibleItems).map(([key, isVisible]) => (
          <div key={key} className="flex items-center justify-between text-xs text-slate-300">
            <span className="capitalize">{key} Group</span>
            <button
              onClick={() => toggleVisibility(key)}
              className={`px-3 py-1 rounded font-bold cursor-pointer transition-colors ${
                isVisible ? "bg-blue-600 hover:bg-blue-500 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-400"
              }`}
            >
              {isVisible ? "Visible" : "Hidden"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
