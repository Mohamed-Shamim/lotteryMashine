import React, { useEffect, useState, useRef } from "react";
import { EventBus } from "../events/EventBus.js";
import { gsap } from "gsap";

export default function CountdownOverlay() {
  const [count, setCount] = useState(null);
  const numberRef = useRef(null);

  useEffect(() => {
    const handleStateChange = (event) => {
      const { to } = event.detail || {};
      if (to === "INTRO") {
        setCount(3);
      }
    };

    EventBus.addEventListener("APP_STATE_CHANGED", handleStateChange);
    return () => {
      EventBus.removeEventListener("APP_STATE_CHANGED", handleStateChange);
    };
  }, []);

  useEffect(() => {
    if (count === null) return;

    if (count > 0) {
      const tl = gsap.timeline({
        onComplete: () => {
          setCount(count - 1);
        },
      });

      tl.fromTo(
        numberRef.current,
        { scale: 3, opacity: 0, rotate: 15 },
        { scale: 1, opacity: 1, rotate: 0, duration: 0.8, ease: "power3.out" }
      );
      tl.to(numberRef.current, {
        scale: 0.5,
        opacity: 0,
        duration: 0.2,
      });
    } else {
      setCount(null);
    }
  }, [count]);

  if (count === null) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none">
      <div
        ref={numberRef}
        className="text-[12rem] font-black text-transparent bg-clip-text bg-gradient-to-tr from-amber-400 via-orange-500 to-yellow-300 drop-shadow-[0_15px_30px_rgba(251,191,36,0.4)]"
      >
        {count}
      </div>
    </div>
  );
}
