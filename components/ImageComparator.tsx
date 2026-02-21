import React, { useState, useRef } from 'react';

interface ImageComparatorProps {
  beforeImage: string;
  afterImage: string;
  orientation?: 'horizontal' | 'vertical';
}

export const ImageComparator: React.FC<ImageComparatorProps> = ({ 
  beforeImage, 
  afterImage, 
  orientation = 'vertical' 
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    
    if (orientation === 'horizontal') {
      const x = ('touches' in e ? e.touches[0].clientX : e.clientX) - rect.left;
      const percentage = (x / rect.width) * 100;
      setSliderPosition(Math.max(0, Math.min(100, percentage)));
    } else {
      const y = ('touches' in e ? e.touches[0].clientY : e.clientY) - rect.top;
      const percentage = (y / rect.height) * 100;
      setSliderPosition(Math.max(0, Math.min(100, percentage)));
    }
  };
  
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const onMouseMove = (moveEvent: MouseEvent) => handleMove(moveEvent as any);
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const onTouchMove = (moveEvent: TouchEvent) => handleMove(moveEvent as any);
    const onTouchEnd = () => {
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);
  };

  const isVertical = orientation === 'vertical';

  return (
    <div
      ref={imageContainerRef}
      className={`relative w-full max-w-2xl mx-auto aspect-square rounded-xl overflow-hidden border-2 border-slate-700 shadow-lg select-none ${isVertical ? 'cursor-ns-resize' : 'cursor-ew-resize'}`}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* Before Image */}
      <img 
        src={beforeImage} 
        alt="Before" 
        className="absolute inset-0 w-full h-full object-cover pointer-events-none" 
        draggable="false"
      />

      {/* After Image (clipped) */}
      <div
        className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
        style={{ 
          clipPath: isVertical 
            ? `inset(0 0 ${100 - sliderPosition}% 0)` 
            : `inset(0 ${100 - sliderPosition}% 0 0)` 
        }}
      >
        <img 
            src={afterImage} 
            alt="After" 
            className="w-full h-full object-cover pointer-events-none"
            draggable="false"
        />
      </div>

      {/* Slider Handle Line */}
      <div
        className={`absolute bg-white/50 backdrop-blur-sm pointer-events-none ${isVertical ? 'left-0 right-0 h-1' : 'top-0 bottom-0 w-1'}`}
        style={isVertical 
          ? { top: `calc(${sliderPosition}% - 0.5px)` }
          : { left: `calc(${sliderPosition}% - 0.5px)` }
        }
      >
        {/* Slider Handle Circle */}
        <div className={`absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-white/50 shadow-2xl flex items-center justify-center backdrop-blur-md border-2 border-white/75`}>
          <svg xmlns="http://www.w3.org/2000/svg" className={`w-6 h-6 text-slate-800 ${isVertical ? 'rotate-0' : '-rotate-90'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
          </svg>
        </div>
      </div>
    </div>
  );
};