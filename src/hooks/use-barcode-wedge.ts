"use client";

import { useEffect, useRef } from "react";

/**
 * Listens for rapid keystrokes from external USB/Bluetooth HID barcode scanners
 * (which emulate keyboard input ending with Enter) without hijacking normal typing.
 */
export function useBarcodeWedge(
  onScan: (barcode: string) => void,
  enabled = true
) {
  const bufferRef = useRef("");
  const lastKeyTimeRef = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      // If user is typing inside an input/textarea, let the input handle it
      if (isInputFocused) return;

      const now = Date.now();
      if (now - lastKeyTimeRef.current > 120) {
        bufferRef.current = "";
      }
      lastKeyTimeRef.current = now;

      if (e.key === "Enter") {
        const code = bufferRef.current.trim();
        bufferRef.current = "";
        if (code.length >= 3) {
          e.preventDefault();
          onScanRef.current(code);
        }
        return;
      }

      if (e.key.length === 1) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);
}
