import React from "react";

export default function CircuitBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      <svg
        className="w-full h-full"
        viewBox="0 0 1000 800"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g stroke="var(--svg-stroke)" strokeWidth="1.2">
          {/* Base traces (Universal) */}
          <path d="M 0,150 L 250,150 L 300,200 L 500,200" />
          <path d="M 1000,600 L 750,600 L 700,550 L 600,550" />
          <path d="M 100,0 L 100,100 L 150,150 L 150,300" strokeDasharray="4 2" />

          {/* Node circles */}
          <circle cx="250" cy="150" r="3.5" fill="var(--svg-stroke)" />
          <circle cx="500" cy="200" r="3.5" fill="var(--svg-stroke)" />
          <circle cx="750" cy="600" r="3.5" fill="var(--svg-stroke)" />
          <circle cx="600" cy="550" r="3.5" fill="var(--svg-stroke)" />

          {/* Desktop Only complex traces to save DOM weight on mobile */}
          <g className="hidden md:block" strokeWidth="1">
            <path d="M 200,450 L 350,450 L 400,500 L 400,650" />
            <path d="M 800,200 L 650,200 L 600,150 L 600,50" />
            
            <circle cx="350" cy="450" r="3" fill="var(--svg-stroke)" />
            <circle cx="400" cy="650" r="3" fill="var(--svg-stroke)" />
            <circle cx="650" cy="200" r="3" fill="var(--svg-stroke)" />
            <circle cx="600" cy="50" r="3" fill="var(--svg-stroke)" />

            {/* Accent colored traces */}
            <path d="M 150,500 L 220,570 L 380,570" stroke="var(--svg-accent)" strokeWidth="1.5" />
            <circle cx="150" cy="500" r="4" fill="var(--svg-accent)" stroke="none" />
            <circle cx="380" cy="570" r="4" fill="var(--svg-accent)" stroke="none" />
          </g>
        </g>
      </svg>
    </div>
  );
}
