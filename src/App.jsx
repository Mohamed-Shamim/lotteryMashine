import { useEffect, useRef, useState, useCallback } from "react";
import { SceneManager } from "./core/scene/SceneManager.js";
import { MasterShowDirector } from "./core/draw/MasterShowDirector.js";
import { ResultManager } from "./core/draw/ResultManager.js";
import { DRAW_GROUPS } from "./core/config/drawConfig.js";
import { THEME } from "./core/config/uiConfig.js";
import { setupEventListeners } from "./core/events/setupListeners.js";
import { AssetPipeline } from "./core/loaders/AssetPipeline.js";
import BroadcastOverlayManager from "./core/broadcast/BroadcastOverlayManager.jsx";
import StudioEditor from "./editor/StudioEditor.jsx";

export default function App() {
  const mountRef = useRef(null);
  const sceneManagerRef = useRef(null);
  const showDirectorRef = useRef(null);
  const resultManagerRef = useRef(null);
  const [status, setStatus] = useState("LOADING");
  const [progress, setProgress] = useState(0);
  const [sceneManager, setSceneManager] = useState(null);

  useEffect(() => {
    setupEventListeners();

    let manager;
    let isMounted = true;

    const init = async () => {
      const pipeline = new AssetPipeline();
      pipeline.queue("envMap", "exr", "/studio_small_09_1k.exr");

      try {
        await pipeline.loadAll((progressVal) => {
          if (isMounted) {
            setProgress(progressVal);
          }
        });
      } catch (err) {
        console.error(
          "Asset pipeline loading failed, continuing with fallbacks:",
          err,
        );
      }

      if (!isMounted) return;

      manager = new SceneManager(mountRef.current, pipeline, () => {
        if (isMounted) {
          setStatus("READY");
          setSceneManager(manager);
        }
      });
      sceneManagerRef.current = manager;
      showDirectorRef.current = new MasterShowDirector(manager);
      resultManagerRef.current = new ResultManager();
    };

    init();
    return () => {
      isMounted = false;
      if (manager) {
        manager.dispose();
      }
    };
  }, []);

  const handleDrawTrigger = useCallback(async () => {
    if (status !== "READY" || !showDirectorRef.current) return;

    setStatus("DRAWING");

    // Resolve draw numbers via the result manager config
    const numbers = await resultManagerRef.current.generateResults(DRAW_GROUPS);

    await showDirectorRef.current.executeShow(numbers);

    setStatus("READY");
  }, [status]);

  return (
    <div
      className="w-full h-full absolute top-0 left-0 overflow-hidden font-sans select-none"
      style={{
        background: `radial-gradient(circle at 50% 40%, ${THEME.bgInner} 0%, ${THEME.bgOuter} 100%)`,
      }}
    >
      <div ref={mountRef} className="w-full h-full absolute top-0 left-0 z-0" />

      {/* Broadcast Overlays */}
      <BroadcastOverlayManager />

      {/* Studio Editor Overlay */}
      {/* {sceneManager && <StudioEditor sceneManager={sceneManager} />} */}

      <div className="absolute top-0 left-0 w-full h-full z-10 pointer-events-none flex flex-col justify-between p-6 md:p-10">
        <header className="flex justify-between items-start w-full text-white">
          <div className="flex items-center space-x-3">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="#facc15"
              className="drop-shadow-lg"
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-xl font-bold tracking-widest">LOTTERY</span>
              <span className="text-[#aa90f6] text-[10px] font-bold tracking-widest mt-1">
                LIVE DRAW
              </span>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-center mt-2">
            <h2 className="text-[#aa90f6] text-[10px] md:text-xs tracking-[0.3em] uppercase font-semibold mb-2">
              Official Live Draw
            </h2>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 opacity-60">
                <div className="w-[4px] h-[4px] rounded-full border border-[#aa90f6]"></div>
                <div className="h-[1px] w-16 md:w-32 bg-gradient-to-r from-transparent to-[#aa90f6]"></div>
              </div>
              <h1 className="text-white text-xl md:text-3xl font-bold tracking-[0.15em] uppercase whitespace-nowrap drop-shadow-md">
                Good Luck To Everyone!
              </h1>
              <div className="flex items-center space-x-2 opacity-60">
                <div className="h-[1px] w-16 md:w-32 bg-gradient-to-l from-transparent to-[#aa90f6]"></div>
                <div className="w-[4px] h-[4px] rounded-full border border-[#aa90f6]"></div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end text-right mt-1">
            <span className="text-sm font-semibold tracking-wider">
              May 20, 2026
            </span>
            <span className="text-[#8b8e9f] text-[11px] tracking-widest mt-1 mb-2 uppercase">
              Wednesday 10:11 AM
            </span>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-[#facc15] shadow-[0_0_8px_#facc15] animate-pulse"></div>
              <span className="text-[#aa90f6] text-[10px] font-bold tracking-widest">
                LIVE
              </span>
            </div>
          </div>
        </header>

        <footer className="flex flex-col items-center pb-4">
          <button
            onClick={handleDrawTrigger}
            disabled={status !== "READY"}
            className={`pointer-events-auto group flex items-center justify-center gap-3 bg-gradient-to-b from-[#b49df3] to-[#997bea] text-white text-lg font-bold tracking-[0.15em] uppercase px-10 py-4 rounded-2xl shadow-[0_8px_30px_rgba(163,133,240,0.3)] border border-white/20 transition-all duration-300 ease-out ${
              status === "READY"
                ? "hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(163,133,240,0.5)] cursor-pointer"
                : "opacity-60 scale-95 saturate-50 cursor-not-allowed"
            }`}
          >
            {status === "READY" ? (
              <>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="transform group-hover:scale-110 transition-transform"
                >
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
                <span>Start Draw</span>
              </>
            ) : status === "LOADING" ? (
              <span>Loading Assets ({Math.round(progress * 100)}%)</span>
            ) : (
              <span className="animate-pulse">In Progress...</span>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}
