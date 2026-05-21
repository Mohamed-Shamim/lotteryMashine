import React from "react";
import LowerThird from "./LowerThird.jsx";
import CountdownOverlay from "./CountdownOverlay.jsx";
import WinnerBanner from "./WinnerBanner.jsx";

export default function BroadcastOverlayManager() {
  return (
    <div className="absolute inset-0 z-40 pointer-events-none select-none">
      <LowerThird />
      <CountdownOverlay />
      <WinnerBanner />
    </div>
  );
}
