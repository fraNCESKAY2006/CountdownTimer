
import React, { useEffect, useState } from 'react';

interface TimeUnitProps {
  value: number;
  label: string;
}

const TimeUnit: React.FC<TimeUnitProps> = ({ value, label }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (value !== displayValue) {
      setIsAnimating(true);
      // Let the animation play out
      setTimeout(() => {
        setDisplayValue(value);
        setIsAnimating(false);
      }, 400); // slightly less than animation duration
    }
  }, [value, displayValue]);

  const formattedValue = String(displayValue).padStart(2, '0');

  return (
    <div className="flex flex-col items-center justify-center bg-white/5 p-4 md:p-6 rounded-2xl border border-white/10">
      <div className="relative h-20 md:h-24 w-full flex items-center justify-center overflow-hidden">
        <span
          key={displayValue}
          className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-gray-100 to-gray-300 animate-pop-in"
        >
          {formattedValue}
        </span>
      </div>
      <span className="text-sm md:text-base font-medium text-purple-300 uppercase tracking-widest mt-2">
        {label}
      </span>
    </div>
  );
};

export default TimeUnit;
