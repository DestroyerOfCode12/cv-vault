import { useEffect, useState } from 'react';

interface ScoreGaugeProps {
  value: number;
  label: string;
}

export function ScoreGauge({ value, label }: ScoreGaugeProps) {
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedValue(value), 50);
    return () => clearTimeout(timer);
  }, [value]);

  const getColor = () => {
    if (value < 50) return '#EF4444';
    if (value < 75) return '#F59E0B';
    return '#10B981';
  };

  const color = getColor();
  const radius = 60;
  const arcAngle = 180;
  const strokeDasharray = (2 * Math.PI * radius * arcAngle) / 360;
  const progress = (animatedValue / 100) * strokeDasharray;

  return (
    <div className="flex flex-col items-center">
      <svg width="160" height="100" viewBox="0 0 160 100">
        <path
          d={`M 10 90 A ${radius} ${radius} 0 0 1 150 90`}
          fill="none"
          stroke="#252A3D"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d={`M 10 90 A ${radius} ${radius} 0 0 1 150 90`}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDasharray - progress}
          style={{ transition: 'stroke-dashoffset 300ms ease-out' }}
        />
      </svg>
      <div
        className="text-3xl font-bold -mt-10"
        style={{ color }}
      >
        {value}%
      </div>
      <div className="text-text-secondary text-sm mt-2">{label}</div>
    </div>
  );
}
