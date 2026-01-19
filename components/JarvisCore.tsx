
import React from 'react';
import { JarvisStatus } from '../types';

interface Props {
  status: JarvisStatus;
}

const JarvisCore: React.FC<Props> = ({ status }) => {
  const getPulseClass = () => {
    switch (status) {
      case JarvisStatus.LISTENING: return 'animate-pulse scale-110 opacity-100';
      case JarvisStatus.SPEAKING: return 'scale-105 opacity-90';
      case JarvisStatus.THINKING: return 'animate-spin-slow';
      default: return 'scale-100 opacity-60';
    }
  };

  const getCoreColor = () => {
    switch (status) {
      case JarvisStatus.LISTENING: return '#22d3ee'; // cyan-400
      case JarvisStatus.SPEAKING: return '#fbbf24'; // amber-400
      case JarvisStatus.ERROR: return '#ef4444'; // red-500
      default: return '#0891b2'; // cyan-600
    }
  };

  return (
    <div className="relative flex items-center justify-center w-64 h-64 md:w-80 md:h-80">
      {/* Outer Rotating Ring */}
      <div className="absolute inset-0 border-2 border-dashed border-cyan-500/30 rounded-full orbit-slow"></div>
      
      {/* Middle Segmented Ring */}
      <div className="absolute inset-4 border-4 border-double border-cyan-400/50 rounded-full orbit-fast"></div>
      
      {/* The Core */}
      <div 
        className={`relative w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center transition-all duration-500 glass shadow-[0_0_30px_rgba(0,255,255,0.3)] ${getPulseClass()}`}
        style={{ borderColor: getCoreColor() }}
      >
        <div 
          className="w-12 h-12 md:w-16 md:h-16 rounded-full blur-md animate-pulse"
          style={{ backgroundColor: getCoreColor() }}
        ></div>
        <div 
          className="absolute inset-0 rounded-full border border-cyan-400/20"
          style={{ background: `radial-gradient(circle, ${getCoreColor()}33 0%, transparent 70%)` }}
        ></div>
      </div>

      {/* Geometric Accents */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-4 text-[10px] tracking-widest opacity-50">MARK-42 CORESYS</div>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 -mb-4 text-[10px] tracking-widest opacity-50 uppercase">{status}</div>
    </div>
  );
};

export default JarvisCore;
