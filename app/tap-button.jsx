"use client";

import { useRef } from "react";

// Following a fast swipe the browser can deliver touchend but omit the
// synthetic click. Handle a short stationary tap once, leaving mouse and
// keyboard activation to the native button.
export function TapButton({ onClick, ...props }) {
  const touch = useRef(null);
  return (
    <button type="button" {...props} onClick={onClick}
      onTouchStart={(event) => {
        touch.current = event.touches.length === 1 ? event.touches[0] : null;
      }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={(event) => {
        const start = touch.current;
        const end = event.changedTouches[0];
        touch.current = null;
        if (!event.cancelable || !start || start.identifier !== end.identifier) return;
        if (Math.hypot(start.clientX - end.clientX, start.clientY - end.clientY) > 8) return;
        event.preventDefault();
        onClick();
      }}
    />
  );
}
