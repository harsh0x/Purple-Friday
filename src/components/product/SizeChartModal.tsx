"use client";

import React, { useEffect } from "react";
import { X, Ruler } from "lucide-react";

export type SizeChartType = "polo" | "round-neck" | "hoodie";

interface SizeChartRow {
  size: string;
  length: number;
  chest: number;
}

const TSHIRT_ROWS: SizeChartRow[] = [
  { size: "S", length: 25, chest: 36 },
  { size: "M", length: 26, chest: 38 },
  { size: "L", length: 27, chest: 40 },
  { size: "XL", length: 28, chest: 42 },
  { size: "2XL", length: 29, chest: 44 },
  { size: "3XL", length: 30, chest: 46 },
  { size: "4XL", length: 31, chest: 48 },
];

const HOODIE_ROWS: SizeChartRow[] = [
  { size: "S", length: 25, chest: 36 },
  { size: "M", length: 26, chest: 38 },
  { size: "L", length: 27, chest: 40 },
  { size: "XL", length: 28, chest: 42 },
  { size: "2XL", length: 29, chest: 44 },
];

const LABELS: Record<SizeChartType, string> = {
  polo: "Polo T-Shirts",
  "round-neck": "Round Neck T-Shirts",
  hoodie: "Hoodies & Sweatshirts",
};

function GarmentDiagram({ type }: { type: SizeChartType }) {
  return (
    <div className="flex flex-col items-center justify-center p-4 bg-paper border border-ink/20 rounded-xs">
      <svg
        viewBox="0 0 220 220"
        className="w-full max-w-[190px] h-auto text-ink"
        fill="none"
        aria-hidden="true"
      >
        {type === "hoodie" ? (
          <>
            {/* Hoodie outline */}
            <path
              d="M78 36 C78 18, 142 18, 142 36 L150 48 L192 78 L176 116 L158 104 L158 192 L62 192 L62 104 L44 116 L28 78 L70 48 Z"
              fill="#FFFFFF"
              stroke="#15101F"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Hood inner */}
            <path
              d="M84 34 C88 54, 132 54, 136 34"
              stroke="#15101F"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Kangaroo pocket */}
            <path
              d="M82 146 L138 146 L144 176 L76 176 Z"
              stroke="#15101F"
              strokeWidth="1.75"
              strokeLinejoin="round"
              fill="#F7F4EC"
            />
          </>
        ) : (
          <>
            {/* T-shirt body outline */}
            <path
              d="M82 38 L66 44 L24 78 L44 112 L62 98 L62 192 L158 192 L158 98 L176 112 L196 78 L154 44 L138 38"
              fill="#FFFFFF"
              stroke="#15101F"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {type === "polo" ? (
              <>
                {/* Polo collar + placket */}
                <path
                  d="M82 38 L110 58 L138 38"
                  fill="#F7F4EC"
                  stroke="#15101F"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M82 38 C90 28, 130 28, 138 38"
                  stroke="#15101F"
                  strokeWidth="2"
                />
                <rect
                  x="105"
                  y="55"
                  width="10"
                  height="30"
                  fill="#F7F4EC"
                  stroke="#15101F"
                  strokeWidth="1.75"
                />
                <circle cx="110" cy="64" r="1.5" fill="#15101F" />
                <circle cx="110" cy="76" r="1.5" fill="#15101F" />
              </>
            ) : (
              /* Round neck collar */
              <path
                d="M82 38 C92 54, 128 54, 138 38"
                stroke="#15101F"
                strokeWidth="2.25"
                strokeLinecap="round"
              />
            )}
          </>
        )}

        {/* Length measurement guide (vertical) */}
        <line
          x1="80"
          y1="42"
          x2="80"
          y2="190"
          stroke="#6A2CFF"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <line x1="75" y1="42" x2="85" y2="42" stroke="#6A2CFF" strokeWidth="2" />
        <line x1="75" y1="190" x2="85" y2="190" stroke="#6A2CFF" strokeWidth="2" />
        <rect x="14" y="118" width="52" height="18" rx="2" fill="#D6FF3F" stroke="#15101F" strokeWidth="1.5" />
        <text x="40" y="130" textAnchor="middle" fontSize="9" fontWeight="bold" fontFamily="monospace" fill="#15101F">
          LENGTH
        </text>

        {/* Chest measurement guide (horizontal) */}
        <line
          x1="64"
          y1="96"
          x2="156"
          y2="96"
          stroke="#6A2CFF"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <line x1="64" y1="91" x2="64" y2="101" stroke="#6A2CFF" strokeWidth="2" />
        <line x1="156" y1="91" x2="156" y2="101" stroke="#6A2CFF" strokeWidth="2" />
        <rect x="146" y="70" width="48" height="18" rx="2" fill="#6A2CFF" stroke="#15101F" strokeWidth="1.5" />
        <text x="170" y="82" textAnchor="middle" fontSize="9" fontWeight="bold" fontFamily="monospace" fill="#FFFFFF">
          CHEST
        </text>
      </svg>
      <p className="mt-2 font-mono text-[10px] text-ink/65 text-center">
        Chest measured 1&quot; below armhole; Length from shoulder seam.
      </p>
    </div>
  );
}

export function SizeChartModal({
  isOpen,
  onClose,
  type,
}: {
  isOpen: boolean;
  onClose: () => void;
  type: SizeChartType;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const rows = type === "hoodie" ? HOODIE_ROWS : TSHIRT_ROWS;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size Chart"
      onClick={onClose}
    >
      <div
        className="bg-paper-pure border-2 border-ink shadow-[6px_6px_0_0_#15101F] max-w-2xl w-full rounded-sm overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-ink text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-ink">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Ruler className="w-4 h-4 text-spot-lime" />
            <h3 className="font-display font-bold text-base sm:text-lg tracking-tight">
              Size Chart
            </h3>
            <span className="font-mono text-[10px] font-bold uppercase bg-spot-lime text-ink px-2 py-0.5 rounded-xs border border-ink">
              {LABELS[type]}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size chart"
            className="p-1 rounded-xs text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-5">
            <GarmentDiagram type={type} />
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div className="border-2 border-ink rounded-xs overflow-hidden shadow-[3px_3px_0_0_#15101F]">
              <table className="w-full text-center font-mono text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-ink text-white uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3 border-r border-white/20">Size</th>
                    <th className="py-2.5 px-3 border-r border-white/20">Length (in)</th>
                    <th className="py-2.5 px-3">Chest (in)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.size}
                      className={`border-t border-ink/20 ${
                        idx % 2 === 0 ? "bg-white" : "bg-paper"
                      }`}
                    >
                      <td className="py-2 px-3 font-bold text-ink border-r border-ink/15">
                        {row.size}
                      </td>
                      <td className="py-2 px-3 text-ink/85 border-r border-ink/15">
                        {row.length}
                      </td>
                      <td className="py-2 px-3 font-semibold text-violet">
                        {row.chest}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="font-mono text-[11px] text-ink/65">
              All garment measurements are in inches with ±0.5 in tolerance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
