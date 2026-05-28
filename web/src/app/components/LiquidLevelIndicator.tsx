import React from 'react';
import { motion } from 'motion/react';
import { getLevelColor } from '@/utils/status';

interface LiquidLevelIndicatorProps {
  level: number; // 0-100
  size?: 'sm' | 'md' | 'lg';
  showPercentage?: boolean;
}

export function LiquidLevelIndicator({ 
  level, 
  size = 'md', 
  showPercentage = true 
}: LiquidLevelIndicatorProps) {
  const sizeClasses = {
    sm: 'w-16 h-24',
    md: 'w-24 h-36',
    lg: 'w-32 h-48',
  };

  const color = getLevelColor(level);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`${sizeClasses[size]} relative rounded-lg border-2 border-gray-300 overflow-hidden bg-gray-50`}>
        {/* Liquid */}
        <motion.div
          className="absolute bottom-0 left-0 right-0"
          initial={{ height: '0%' }}
          animate={{ height: `${level}%` }}
          transition={{ duration: 1, ease: 'easeInOut' }}
          style={{ backgroundColor: color }}
        >
          {/* Wave effect */}
          <motion.div
            className="absolute top-0 left-0 right-0 h-2"
            style={{ 
              backgroundColor: color,
              filter: 'brightness(1.1)'
            }}
            animate={{
              x: [0, -10, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <svg 
              className="w-full h-full" 
              viewBox="0 0 100 10" 
              preserveAspectRatio="none"
            >
              <motion.path
                d="M0,5 Q25,0 50,5 T100,5 L100,10 L0,10 Z"
                fill={color}
                animate={{
                  d: [
                    "M0,5 Q25,0 50,5 T100,5 L100,10 L0,10 Z",
                    "M0,5 Q25,8 50,5 T100,5 L100,10 L0,10 Z",
                    "M0,5 Q25,0 50,5 T100,5 L100,10 L0,10 Z",
                  ],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            </svg>
          </motion.div>
        </motion.div>

        {/* Level markers */}
        <div className="absolute inset-0 flex flex-col justify-between py-2 px-1 pointer-events-none">
          {[100, 75, 50, 25].map((mark) => (
            <div key={mark} className="flex items-center">
              <div className="w-1 h-px bg-gray-400" />
              <span className="text-[10px] text-gray-500 ml-1">{mark}</span>
            </div>
          ))}
        </div>
      </div>

      {showPercentage && (
        <div className="text-center">
          <p className="font-semibold" style={{ color }}>{level}%</p>
          <p className="text-xs text-gray-500">Nivel actual</p>
        </div>
      )}
    </div>
  );
}
