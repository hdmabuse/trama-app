"use client";

import React, { useRef, useEffect, useState } from "react";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  snapPoints?: number[];
  children: React.ReactNode;
}

export function BottomSheet({ isOpen, onClose, snapPoints = [0.7], children }: BottomSheetProps) {
  const [currentSnap, setCurrentSnap] = useState(snapPoints[0]);
  const [offset, setOffset] = useState(0);
  const startY = useRef(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentSnap(snapPoints[0]);
      setOffset(0);
    }
  }, [isOpen, snapPoints]);

  function handleTouchStart(e: React.TouchEvent | React.MouseEvent) {
    startY.current = "touches" in e ? e.touches[0].clientY : e.clientY;
  }

  function handleTouchMove(e: React.TouchEvent) {
    const currentY = e.touches[0].clientY;
    const delta = currentY - startY.current;
    if (delta > 0) {
      setOffset(delta);
    }
  }

  function handleTouchEnd() {
    if (offset > 80) {
      onClose();
    } else {
      setOffset(0);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={sheetRef}
        className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl flex flex-col"
        style={{
          height: `${currentSnap * 100}%`,
          transform: `translateY(${offset}px)`,
          transition: offset === 0 ? "transform 0.3s ease-out" : "none",
        }}
      >
        <div
          className="flex justify-center py-3 cursor-pointer"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-10 h-1 rounded-full bg-stone-300" />
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-safe" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
