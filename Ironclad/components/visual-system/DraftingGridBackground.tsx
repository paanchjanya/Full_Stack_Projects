import React from "react";

export default function DraftingGridBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
      <svg
        className="w-full h-full"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Major Grid Lines - Rendered on all screen sizes */}
        <g stroke="var(--svg-stroke)" strokeWidth="0.8">
          <path d="M 0,100 L 1920,100 M 0,200 L 1920,200 M 0,300 L 1920,300 M 0,400 L 1920,400 M 0,500 L 1920,500 M 0,600 L 1920,600 M 0,700 L 1920,700 M 0,800 L 1920,800 M 0,900 L 1920,900 M 0,1000 L 1920,1000" />
          <path d="M 100,0 L 100,1080 M 200,0 L 200,1080 M 300,0 L 300,1080 M 400,0 L 400,1080 M 500,0 L 500,1080 M 600,0 L 600,1080 M 700,0 L 700,1080 M 800,0 L 800,1080 M 900,0 L 900,1080 M 1000,0 L 1000,1080 M 1100,0 L 1100,1080 M 1200,0 L 1200,1080 M 1300,0 L 1300,1080 M 1400,0 L 1400,1080 M 1500,0 L 1500,1080 M 1600,0 L 1600,1080 M 1700,0 L 1700,1080 M 1800,0 L 1800,1080" />
        </g>

        {/* Minor Grid Lines - Rendered on Desktop only to reduce DOM weight */}
        <g className="hidden md:block" stroke="var(--svg-stroke)" strokeWidth="0.3" strokeDasharray="1 3">
          {/* Grid minor lines at 20px intervals */}
          <path d="
            M 0,20 L 1920,20 M 0,40 L 1920,40 M 0,60 L 1920,60 M 0,80 L 1920,80
            M 0,120 L 1920,120 M 0,140 L 1920,140 M 0,160 L 1920,160 M 0,180 L 1920,180
            M 0,220 L 1920,220 M 0,240 L 1920,240 M 0,260 L 1920,260 M 0,280 L 1920,280
            M 0,320 L 1920,320 M 0,340 L 1920,340 M 0,360 L 1920,360 M 0,380 L 1920,380
            M 0,420 L 1920,420 M 0,440 L 1920,440 M 0,460 L 1920,460 M 0,480 L 1920,480
            M 0,520 L 1920,520 M 0,540 L 1920,540 M 0,560 L 1920,560 M 0,580 L 1920,580
            M 0,620 L 1920,620 M 0,640 L 1920,640 M 0,660 L 1920,660 M 0,680 L 1920,680
            M 0,720 L 1920,720 M 0,740 L 1920,740 M 0,760 L 1920,760 M 0,780 L 1920,780
            M 0,820 L 1920,820 M 0,840 L 1920,840 M 0,860 L 1920,860 M 0,880 L 1920,880
            M 0,920 L 1920,920 M 0,940 L 1920,940 M 0,960 L 1920,960 M 0,980 L 1920,980
          " />
          <path d="
            M 50,0 L 50,1080 M 150,0 L 150,1080 M 250,0 L 250,1080 M 350,0 L 350,1080 
            M 450,0 L 450,1080 M 550,0 L 550,1080 M 650,0 L 650,1080 M 750,0 L 750,1080 
            M 850,0 L 850,1080 M 950,0 L 950,1080 M 1050,0 L 1050,1080 M 1150,0 L 1150,1080 
            M 1250,0 L 1250,1080 M 1350,0 L 1350,1080 M 1450,0 L 1450,1080 M 1550,0 L 1550,1080 
            M 1650,0 L 1650,1080 M 1750,0 L 1750,1080 M 1850,0 L 1850,1080
          " />
        </g>
      </svg>
    </div>
  );
}
