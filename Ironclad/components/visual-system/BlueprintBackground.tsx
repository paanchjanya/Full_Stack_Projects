import React from "react";

export default function BlueprintBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      <svg
        className="w-full h-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* CSS variable mappings: --svg-stroke and --svg-accent */}
        <g stroke="var(--svg-stroke)" strokeWidth="1">
          {/* Main Grid Lines (Visible on all sizes, simplified) */}
          <path d="M 0,100 L 1440,100 M 0,200 L 1440,200 M 0,300 L 1440,300 M 0,400 L 1440,400 M 0,500 L 1440,500 M 0,600 L 1440,600 M 0,700 L 1440,700 M 0,800 L 1440,800" />
          <path d="M 150,0 L 150,900 M 300,0 L 300,900 M 450,0 L 450,900 M 600,0 L 600,900 M 750,0 L 750,900 M 900,0 L 900,900 M 1050,0 L 1050,900 M 1200,0 L 1200,900 M 1350,0 L 1350,900" />

          {/* Desktop Only detailed blueprint lines to prevent rendering lag on mobile */}
          <g className="hidden md:block animate-blueprint-draw" strokeWidth="1.2">
            {/* Top-left compass alignment marker */}
            <circle cx="200" cy="200" r="120" />
            <circle cx="200" cy="200" r="60" strokeDasharray="3 3" />
            <line x1="50" y1="200" x2="350" y2="200" />
            <line x1="200" y1="50" x2="200" y2="350" />
            
            {/* Structural diagonal guide rails */}
            <line x1="0" y1="0" x2="1440" y2="900" />
            <line x1="1440" y1="0" x2="0" y2="900" strokeDasharray="8 4" />

            {/* Bottom-right CAD dimensional arc */}
            <circle cx="1200" cy="650" r="160" />
            <polygon points="1200,490 1360,650 1200,810 1040,650" strokeDasharray="5 5" />
            
            {/* Isometric drafting markers */}
            <path d="M 800,200 L 950,286 L 800,372 L 650,286 Z" />
            <line x1="800" y1="200" x2="800" y2="372" />
            <line x1="950" y1="286" x2="650" y2="286" />

            {/* Technical measurement annotations */}
            <path d="M 50,40 L 50,20 M 50,30 L 150,30 M 150,40 L 150,20" />
            <path d="M 1200,450 L 1250,450 M 1225,450 L 1225,500" stroke="var(--svg-accent)" strokeWidth="1.5" />
          </g>

          {/* Accent Highlight elements */}
          <g stroke="var(--svg-accent)" strokeWidth="1.5" className="animate-blueprint-draw">
            {/* Left coordinate marker */}
            <circle cx="150" cy="400" r="5" fill="var(--svg-accent)" />
            <circle cx="150" cy="400" r="15" />
            <line x1="100" y1="400" x2="200" y2="400" />
            
            {/* Right coordinate marker */}
            <circle cx="1200" cy="300" r="5" fill="var(--svg-accent)" />
            <circle cx="1200" cy="300" r="25" />
          </g>
        </g>
      </svg>
    </div>
  );
}
