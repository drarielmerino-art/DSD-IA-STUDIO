
import React from 'react';

interface IntensitySliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const IntensitySlider: React.FC<IntensitySliderProps> = ({
  label,
  value,
  onChange,
  min = 1,
  max = 10,
  step = 1,
}) => {
  const percentage = ((value - min) / (max - min)) * 100;
  
  // A custom style is used for the track progress because Tailwind doesn't directly support styling pseudo-elements of range inputs in a cross-browser way.
  const trackStyle = {
    background: `linear-gradient(to right, #38bdf8 ${percentage}%, #475569 ${percentage}%)`, // blue-400 and slate-600
  };

  return (
    <div className="w-full flex flex-col items-center gap-2">
      <div className="w-full flex justify-between text-sm text-slate-400 px-1">
        <label htmlFor="intensity-slider" className="font-semibold text-slate-300">{label}</label>
        <span className="font-bold text-slate-200 bg-slate-700/50 px-2 py-0.5 rounded-md">{value}</span>
      </div>
      <input
        id="intensity-slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-lg appearance-none cursor-pointer range-lg bg-slate-700"
        style={trackStyle}
      />
      <div className="w-full flex justify-between text-xs text-slate-500 px-1">
        <span>Natural</span>
        <span>Hollywood</span>
      </div>
    </div>
  );
};
