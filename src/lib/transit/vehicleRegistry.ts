import type { VehicleRenderState } from "@/types/transit";

/** Posisi armada per-frame. Mutable, di luar React/Zustand agar tidak memicu re-render. */
export const vehicleRegistry = new Map<string, VehicleRenderState>();
