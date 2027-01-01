"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { AlertCircle, Camera, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CameraBarcodeScannerProps {
  onDetected: (barcode: string) => void;
  onClose?: () => void;
  continuous?: boolean;
  title?: string;
}

export function CameraBarcodeScanner({
  onDetected,
  onClose,
  continuous = true,
  title = "Live Barcode Scanner",
}: CameraBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  const playBeep = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1150, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // Ignore if Web Audio is blocked
    }
  };

  useEffect(() => {
    let active = true;
    const reader = new BrowserMultiFormatReader();

    async function start() {
      setError(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setError("Camera API is unavailable. Ensure HTTPS or localhost is used.");
          return;
        }

        const videoInputs = await BrowserMultiFormatReader.listVideoInputDevices();
        if (!active) return;
        setDevices(videoInputs);

        // Prefer back/environment camera on smartphones
        let deviceId = selectedDeviceId;
        if (!deviceId && videoInputs.length > 0) {
          const rearCamera = videoInputs.find((d) =>
            /back|rear|environment/i.test(d.label)
          );
          deviceId = rearCamera?.deviceId ?? videoInputs[0].deviceId;
        }

        if (!videoRef.current) return;

        const controls = await reader.decodeFromVideoDevice(
          deviceId,
          videoRef.current,
          (result) => {
            if (!result) return;
            const code = result.getText().trim();
            if (!code) return;

            const now = Date.now();
            if (
              lastScanRef.current.code === code &&
              now - lastScanRef.current.time < 1400
            ) {
              return;
            }
            lastScanRef.current = { code, time: now };
            setLastScanned(code);
            playBeep();
            onDetectedRef.current(code);

            if (!continuous) {
              controlsRef.current?.stop();
            }
          }
        );

        if (!active) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Camera permission denied or no camera available."
        );
      }
    }

    start();

    return () => {
      active = false;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [selectedDeviceId, continuous]);

  const handleSwitchCamera = () => {
    if (devices.length < 2) return;
    const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const next = devices[(idx + 1) % devices.length];
    if (next) setSelectedDeviceId(next.deviceId);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-slate-950/90">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Camera className="h-4 w-4 text-cyan-400" />
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {devices.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSwitchCamera}
              title="Switch Camera"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          )}
          {onClose && (
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-rose-300">
          <AlertCircle className="h-6 w-6" />
          <p>{error}</p>
        </div>
      ) : (
        <div className="relative aspect-video w-full bg-black">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            playsInline
            muted
          />
          {/* Target Reticle */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-36 w-64 max-w-[82%] rounded-xl border-2 border-cyan-400/80 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
              <div className="absolute left-2 right-2 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
            </div>
          </div>
          {lastScanned && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-semibold text-white shadow-lg">
              Scanned: {lastScanned}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
