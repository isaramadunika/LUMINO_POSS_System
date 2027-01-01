"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import {
  AlertCircle,
  Camera,
  Flashlight,
  RefreshCw,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface CameraBarcodeScannerProps {
  onDetected: (barcode: string) => void;
  onClose?: () => void;
  continuous?: boolean;
  title?: string;
}

interface NativeBarcodeResult {
  rawValue?: string;
}

interface NativeBarcodeDetector {
  detect: (
    source: HTMLVideoElement | HTMLCanvasElement
  ) => Promise<NativeBarcodeResult[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: {
      formats?: string[];
    }) => NativeBarcodeDetector;
  }
}

const SUPPORTED_ZXING_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.QR_CODE,
];

const SUPPORTED_NATIVE_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "qr_code",
];

/**
 * Applies fast luminance contrast boost + unsharp edge enhancement on a cropped
 * canvas region so slightly blurry or low-contrast barcodes become readable.
 */
function enhanceCanvasForBarcode(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Contrast stretch around midpoint (128) in grayscale
  const contrastFactor = 1.85;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const boosted = Math.max(
      0,
      Math.min(255, (gray - 128) * contrastFactor + 128)
    );
    data[i] = boosted;
    data[i + 1] = boosted;
    data[i + 2] = boosted;
  }

  ctx.putImageData(imageData, 0, 0);
}

export function CameraBarcodeScanner({
  onDetected,
  onClose,
  continuous = true,
  title = "Smart Fast Barcode Scanner",
}: CameraBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | undefined>(
    undefined
  );
  const [error, setError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [flashSuccess, setFlashSuccess] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<1 | 1.5 | 2>(1);
  const [engineLabel, setEngineLabel] = useState<"Fast Native" | "ZXing HD">(
    "ZXing HD"
  );

  const playBeep = () => {
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(50);
      }
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1250, ctx.currentTime);
      gain.gain.setValueAtTime(0.09, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // Ignore if audio is restricted
    }
  };

  const handleCodeDetected = useCallback(
    (rawCode: string): boolean => {
      const code = rawCode.trim();
      if (!code || code.length < 3) return false;

      const now = Date.now();
      if (
        lastScanRef.current.code === code &&
        now - lastScanRef.current.time < 950
      ) {
        return false;
      }

      lastScanRef.current = { code, time: now };
      setLastScanned(code);
      setFlashSuccess(true);
      setTimeout(() => setFlashSuccess(false), 380);
      playBeep();
      onDetectedRef.current(code);
      return true;
    },
    []
  );

  useEffect(() => {
    let active = true;
    let rafId = 0;
    let frameCount = 0;
    let decoding = false;

    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_ZXING_FORMATS);
    hints.set(DecodeHintType.TRY_HARDER, true);
    const zxingReader = new BrowserMultiFormatReader(hints);

    let nativeDetector: NativeBarcodeDetector | null = null;
    if (typeof window !== "undefined" && "BarcodeDetector" in window && window.BarcodeDetector) {
      try {
        nativeDetector = new window.BarcodeDetector({
          formats: SUPPORTED_NATIVE_FORMATS,
        });
        setEngineLabel("Fast Native");
      } catch {
        nativeDetector = null;
      }
    }

    async function startCamera() {
      setError(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setError(
            "Camera API is unavailable. Please open over HTTPS or localhost."
          );
          return;
        }

        const videoConstraints: MediaTrackConstraints = selectedDeviceId
          ? {
              deviceId: { exact: selectedDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0] ?? null;
        trackRef.current = track;

        // Enable continuous autofocus & check torch capability if supported by hardware
        if (track) {
          const caps = (track.getCapabilities?.() ?? {}) as Record<string, unknown>;
          if (caps.torch) {
            setTorchSupported(true);
          } else {
            setTorchSupported(false);
          }

          const advancedConstraints: Record<string, unknown>[] = [];
          if (
            Array.isArray(caps.focusMode) &&
            caps.focusMode.includes("continuous")
          ) {
            advancedConstraints.push({ focusMode: "continuous" });
          }
          if (
            Array.isArray(caps.exposureMode) &&
            caps.exposureMode.includes("continuous")
          ) {
            advancedConstraints.push({ exposureMode: "continuous" });
          }
          if (advancedConstraints.length > 0) {
            track
              .applyConstraints({
                advanced: advancedConstraints as MediaTrackConstraintSet[],
              })
              .catch(() => {});
          }
        }

        // List available cameras after permission is granted
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        if (active) {
          setDevices(allDevices.filter((d) => d.kind === "videoinput"));
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }

        let lastTick = 0;

        const scanLoop = async (ts: number) => {
          if (!active) return;

          // Scan ~12 times/sec for ultra-fast detection without overheating mobile CPU
          if (ts - lastTick >= 80 && !decoding && video.readyState >= 2) {
            lastTick = ts;
            decoding = true;
            frameCount += 1;

            try {
              let foundCode: string | null = null;

              // 1. Try hardware-accelerated Native BarcodeDetector directly on live video
              if (nativeDetector) {
                try {
                  const results = await nativeDetector.detect(video);
                  if (results[0]?.rawValue) {
                    foundCode = results[0].rawValue;
                  }
                } catch {
                  // Continue to enhanced canvas pass
                }
              }

              // 2. Cropped-center + Contrast-Enhanced pass for blurry / unclear cameras
              if (!foundCode && canvasRef.current && video.videoWidth > 0) {
                const canvas = canvasRef.current;
                const vw = video.videoWidth;
                const vh = video.videoHeight;

                // Focus on center 82% x 55% ROI where user holds the barcode
                const cropW = Math.floor(vw * 0.84);
                const cropH = Math.floor(vh * 0.58);
                const cropX = Math.floor((vw - cropW) / 2);
                const cropY = Math.floor((vh - cropH) / 2);

                const targetW = Math.min(cropW, 900);
                const targetH = Math.round((cropH / cropW) * targetW);
                canvas.width = targetW;
                canvas.height = targetH;

                const ctx = canvas.getContext("2d", {
                  willReadFrequently: true,
                });

                if (ctx) {
                  ctx.drawImage(
                    video,
                    cropX,
                    cropY,
                    cropW,
                    cropH,
                    0,
                    0,
                    targetW,
                    targetH
                  );

                  // Alternate between raw crop and high-contrast enhanced crop every frame
                  if (frameCount % 2 === 0) {
                    enhanceCanvasForBarcode(ctx, targetW, targetH);
                  }

                  if (nativeDetector) {
                    try {
                      const enhancedResults = await nativeDetector.detect(canvas);
                      if (enhancedResults[0]?.rawValue) {
                        foundCode = enhancedResults[0].rawValue;
                      }
                    } catch {
                      // Fall through to ZXing
                    }
                  }

                  if (!foundCode) {
                    try {
                      const zxingResult = zxingReader.decodeFromCanvas(canvas);
                      const txt = zxingResult.getText();
                      if (txt) foundCode = txt;
                    } catch {
                      // No barcode in this frame
                    }
                  }
                }
              }

              if (foundCode && active) {
                const accepted = handleCodeDetected(foundCode);
                if (accepted && !continuous) {
                  active = false;
                  stream.getTracks().forEach((t) => t.stop());
                  return;
                }
              }
            } finally {
              decoding = false;
            }
          }

          if (active) {
            rafId = requestAnimationFrame(scanLoop);
          }
        };

        rafId = requestAnimationFrame(scanLoop);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Camera permission denied or no camera available."
        );
      }
    }

    startCamera();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      trackRef.current = null;
    };
  }, [selectedDeviceId, continuous, handleCodeDetected]);

  // Apply hardware zoom if supported, plus visual CSS zoom fallback
  const handleCycleZoom = () => {
    const nextZoom: 1 | 1.5 | 2 =
      zoomLevel === 1 ? 1.5 : zoomLevel === 1.5 ? 2 : 1;
    setZoomLevel(nextZoom);

    const track = trackRef.current;
    if (track) {
      const caps = (track.getCapabilities?.() ?? {}) as {
        zoom?: { min: number; max: number };
      };
      if (caps.zoom) {
        const clamped = Math.min(
          caps.zoom.max,
          Math.max(caps.zoom.min, nextZoom)
        );
        track
          .applyConstraints({
            advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      }
    }
  };

  const handleToggleTorch = async () => {
    const track = trackRef.current;
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // Ignore if device blocks torch toggle
    }
  };

  const handleSwitchCamera = () => {
    if (devices.length < 2) return;
    const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
    const next = devices[(idx + 1) % devices.length];
    if (next) setSelectedDeviceId(next.deviceId);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-slate-950/95 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-white sm:text-sm">
          <Camera className="h-4 w-4 text-cyan-400" />
          <span>{title}</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300">
            <Sparkles className="h-2.5 w-2.5" />
            {engineLabel} + Blur Boost
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCycleZoom}
            title="Zoom for small/blurry barcodes"
            className="h-8 px-2 text-xs"
          >
            <ZoomIn className="h-3.5 w-3.5 text-cyan-400" />
            {zoomLevel}x
          </Button>
          {torchSupported && (
            <Button
              type="button"
              variant={torchOn ? "default" : "ghost"}
              size="sm"
              onClick={handleToggleTorch}
              title="Toggle Flashlight"
              className="h-8 px-2"
            >
              <Flashlight className="h-3.5 w-3.5" />
            </Button>
          )}
          {devices.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSwitchCamera}
              title="Switch Camera"
              className="h-8 px-2"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          )}
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 px-2"
            >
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
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          <video
            ref={videoRef}
            className="h-full w-full object-cover transition-transform duration-200"
            style={{ transform: `scale(${zoomLevel})` }}
            playsInline
            muted
          />

          {/* Dynamic Target Reticle */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={`relative h-36 w-72 max-w-[86%] rounded-2xl border-2 transition-colors duration-150 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)] ${
                flashSuccess
                  ? "border-emerald-400 bg-emerald-400/15"
                  : "border-cyan-400/85"
              }`}
            >
              <div
                className={`absolute left-3 right-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse ${
                  flashSuccess
                    ? "bg-emerald-400 shadow-[0_0_16px_#34d399]"
                    : "bg-cyan-400 shadow-[0_0_12px_#22d3ee]"
                }`}
              />
            </div>
          </div>

          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-2">
            {lastScanned ? (
              <div className="rounded-full bg-emerald-500/95 px-3.5 py-1 text-xs font-semibold text-white shadow-lg">
                Scanned: {lastScanned}
              </div>
            ) : (
              <div className="rounded-full bg-slate-950/75 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-md">
                Hold barcode inside box • Tap {zoomLevel}x to zoom
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
