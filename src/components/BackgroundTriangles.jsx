import React from 'react';

export default function BackgroundTriangles() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-90 print:hidden"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 1280 960"
    >
      {/* Top-left edge */}
      <rect x="22" y="28" width="26" height="26" fill="none" stroke="#08132B" strokeWidth="1.6" strokeOpacity="0.48" />
      <path d="M36 40 L60 66 L28 68 Z" fill="none" stroke="#B83B0A" strokeWidth="1.6" strokeOpacity="0.6" strokeLinejoin="round" />
      {/* Top-right edge */}
      <rect x="1226" y="24" width="28" height="28" fill="none" stroke="#08132B" strokeWidth="1.6" strokeOpacity="0.46" />
      <path d="M1214 38 L1238 62 L1206 64 Z" fill="none" stroke="#B83B0A" strokeWidth="1.6" strokeOpacity="0.58" strokeLinejoin="round" />
      {/* Mid-left edge */}
      <rect x="16" y="432" width="24" height="24" fill="none" stroke="#08132B" strokeWidth="1.5" strokeOpacity="0.44" />
      <path d="M26 446 L48 468 L18 470 Z" fill="none" stroke="#08132B" strokeWidth="1.5" strokeOpacity="0.48" strokeLinejoin="round" />
      {/* Mid-right edge */}
      <rect x="1238" y="440" width="24" height="24" fill="none" stroke="#B83B0A" strokeWidth="1.5" strokeOpacity="0.56" />
      <path d="M1228 452 L1250 474 L1220 476 Z" fill="none" stroke="#08132B" strokeWidth="1.5" strokeOpacity="0.46" strokeLinejoin="round" />
      {/* Bottom-left edge */}
      <rect x="24" y="888" width="28" height="28" fill="none" stroke="#08132B" strokeWidth="1.6" strokeOpacity="0.46" />
      <path d="M38 874 L62 900 L30 902 Z" fill="none" stroke="#B83B0A" strokeWidth="1.6" strokeOpacity="0.6" strokeLinejoin="round" />
      {/* Bottom-right edge */}
      <rect x="1224" y="886" width="26" height="26" fill="none" stroke="#B83B0A" strokeWidth="1.6" strokeOpacity="0.58" />
      <path d="M1212 872 L1236 898 L1204 900 Z" fill="none" stroke="#08132B" strokeWidth="1.6" strokeOpacity="0.48" strokeLinejoin="round" />
    </svg>
  );
}
