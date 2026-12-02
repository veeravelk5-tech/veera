import React from 'react';

const HEART_ITEMS = [
  { left: '6%', top: '14%', size: 18, delay: '0s', duration: '9s' },
  { left: '18%', top: '68%', size: 14, delay: '1.8s', duration: '11s' },
  { left: '34%', top: '24%', size: 12, delay: '3.2s', duration: '10s' },
  { left: '54%', top: '74%', size: 16, delay: '0.9s', duration: '12s' },
  { left: '72%', top: '18%', size: 20, delay: '2.4s', duration: '9.5s' },
  { left: '88%', top: '56%', size: 15, delay: '4.1s', duration: '10.5s' },
  { left: '92%', top: '84%', size: 13, delay: '1.2s', duration: '11.5s' },
];

export const FloatingHeartsBackdrop: React.FC<{ color?: string }> = ({
  color = '#9F1239',
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {HEART_ITEMS.map((item, idx) => (
        <svg
          key={idx}
          width={item.size}
          height={item.size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.25"
          className="absolute animate-float-slow opacity-15"
          style={{
            left: item.left,
            top: item.top,
            animationDelay: item.delay,
            animationDuration: item.duration,
          }}
        >
          <path d="M12 20.5s-7.5-4.7-9.6-9.2C.9 8.1 2.7 4.5 6.4 4.5c2.2 0 4 1.2 5.6 3.1 1.6-1.9 3.4-3.1 5.6-3.1 3.7 0 5.5 3.6 4 6.8-2.1 4.5-9.6 9.2-9.6 9.2Z" />
        </svg>
      ))}
    </div>
  );
};
