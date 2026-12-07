"use client";

import { motion, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useTransitStore } from "@/store/useTransitStore";

const spring = { type: "spring", stiffness: 320, damping: 28 } as const;

/** Side sheet 380px di desktop, bottom sheet yang bisa ditarik di mobile. */
export default function SheetShell({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  const close = useTransitStore((s) => s.closeSheet);
  const doClose = onClose ?? close;
  const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90) doClose();
  };

  return (
    <motion.section
      role="dialog"
      aria-label={title}
      initial={isMobile ? { y: "100%" } : { x: 420, opacity: 0 }}
      animate={isMobile ? { y: 0 } : { x: 0, opacity: 1 }}
      exit={isMobile ? { y: "100%" } : { x: 420, opacity: 0 }}
      transition={spring}
      drag={isMobile ? "y" : false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.4 }}
      onDragEnd={onDragEnd}
      className="glass pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[64dvh] flex-col !rounded-b-none lg:inset-x-auto lg:bottom-4 lg:right-3 lg:top-[84px] lg:max-h-none lg:w-[380px] lg:!rounded-b-2xl"
      style={isMobile ? { paddingBottom: "env(safe-area-inset-bottom)" } : undefined}
    >
      <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/30 lg:hidden" />
      <header className="flex items-center justify-between px-4 pb-1 pt-3">
        <h2 className="text-[18px] font-semibold leading-tight">{title}</h2>
        <button onClick={doClose} aria-label="Tutup" className="pill glass flex items-center justify-center !p-2">
          <X className="h-4 w-4" />
        </button>
      </header>
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-4">{children}</div>
    </motion.section>
  );
}
