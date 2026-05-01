import React from 'react';
import { useTheme } from '../contexts/ThemeContext.jsx';

const LoadingSpinner = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen flex items-center justify-center overflow-hidden ${
        isDark ? 'bg-[#192429]' : 'bg-[#EFF0F1]'
      }`}
    >
      <div className="relative flex h-36 w-36 items-center justify-center">
        <div
          className={`absolute inset-2 rounded-full blur-2xl animate-pulse ${
            isDark ? 'bg-[#00EAEA]/20' : 'bg-[#00A8B5]/15'
          }`}
        />
        <div
          className={`absolute inset-0 rounded-full border-[4px] shadow-[0_0_45px_rgba(0,234,234,0.12)] ${
            isDark ? 'border-white/10 bg-[#0b5368]/45' : 'border-[#324752]/12 bg-white/70'
          }`}
        />
        <div
          className={`absolute inset-4 rounded-full border ${
            isDark ? 'border-white/10' : 'border-white/20'
          }`}
        />
        <div className="relative z-10 flex h-20 w-20 items-center justify-center">
          <span className={`absolute inset-0 rounded-full border-[5px] ${isDark ? 'border-white/10' : 'border-[#324752]/10'}`} />
          <span className="absolute inset-0 rounded-full border-[5px] border-transparent border-t-[#00EAEA] border-r-[#00A8B5] animate-spin" style={{ animationDuration: '1100ms' }} />
          <span className={`h-3.5 w-3.5 rounded-full ${isDark ? 'bg-white/90' : 'bg-[#00A8B5]'} shadow-[0_0_18px_rgba(0,234,234,0.55)] animate-pulse`} />
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;
