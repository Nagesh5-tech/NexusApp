import React from 'react'

export default function EcoLogo({ size = 52, className = '' }) {
  const idSuffix = Math.random().toString(36).substring(2, 7)

  return (
    <div 
      className={`eco-logo-badge ${className}`}
      style={{ 
        width: size, 
        height: size, 
        position: 'relative', 
        display: 'inline-flex',
        alignItems: 'center', 
        justifyContent: 'center',
        flexShrink: 0,
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}
    >
      <svg 
        viewBox="0 0 140 140" 
        width={size} 
        height={size} 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        style={{
          overflow: 'visible',
          filter: 'drop-shadow(0 0 14px rgba(245, 158, 11, 0.75)) drop-shadow(0 0 18px rgba(74, 222, 128, 0.65))'
        }}
      >
        <defs>
          {/* Amber-Orange Arc Gradient */}
          <linearGradient id={`amberArc-${idSuffix}`} x1="10%" y1="90%" x2="50%" y2="10%">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="30%" stopColor="#f59e0b" />
            <stop offset="70%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>

          {/* Green Stem & Sprout Gradient */}
          <linearGradient id={`greenStem-${idSuffix}`} x1="40%" y1="95%" x2="75%" y2="20%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="50%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#15803d" />
          </linearGradient>

          {/* Electric Lightning Bolt Multi-Stop Gradient */}
          <linearGradient id={`lightningGrad-${idSuffix}`} x1="30%" y1="10%" x2="70%" y2="90%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="20%" stopColor="#fffbeb" />
            <stop offset="45%" stopColor="#fef08a" />
            <stop offset="75%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          {/* Leaves Gradient */}
          <linearGradient id={`leafGradA-${idSuffix}`} x1="20%" y1="85%" x2="80%" y2="15%">
            <stop offset="0%" stopColor="#16a34a" />
            <stop offset="45%" stopColor="#22c55e" />
            <stop offset="85%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#86efac" />
          </linearGradient>

          <linearGradient id={`leafGradB-${idSuffix}`} x1="90%" y1="90%" x2="10%" y2="10%">
            <stop offset="0%" stopColor="#15803d" />
            <stop offset="50%" stopColor="#22c55e" />
            <stop offset="90%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#a7f3d0" />
          </linearGradient>

          <linearGradient id={`leafGradC-${idSuffix}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#166534" />
            <stop offset="50%" stopColor="#16a34a" />
            <stop offset="90%" stopColor="#4ade80" />
            <stop offset="100%" stopColor="#86efac" />
          </linearGradient>

          {/* Radiant Core Glow */}
          <radialGradient id={`coreAura-${idSuffix}`} cx="45%" cy="52%" r="50%">
            <stop offset="0%" stopColor="rgba(254, 240, 138, 0.55)" />
            <stop offset="40%" stopColor="rgba(245, 158, 11, 0.3)" />
            <stop offset="80%" stopColor="rgba(74, 222, 128, 0.12)" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>

        {/* Ambient Core Aura Glow */}
        <circle cx="54" cy="68" r="38" fill={`url(#coreAura-${idSuffix})`} />

        {/* 1. Left Arc: Amber/Orange Solar Ring */}
        <path 
          d="M 52 110 
             A 44 44 0 1 1 54 22" 
          stroke={`url(#amberArc-${idSuffix})`} 
          strokeWidth="8.5" 
          strokeLinecap="round" 
        />

        {/* 2. Right Connecting Arc flowing into Botanical Stem */}
        <path 
          d="M 52 110 
             C 68 110, 84 102, 87 82
             C 89 65, 84 50, 92 28" 
          stroke={`url(#greenStem-${idSuffix})`} 
          strokeWidth="7.5" 
          strokeLinecap="round" 
          fill="none"
        />

        {/* 3. Central Dynamic Lightning Bolt (Exact geometry from image) */}
        <path 
          d="M 59 18 
             L 38 64 
             L 57 64 
             L 32 116 
             L 68 58 
             L 48 58 
             Z" 
          fill={`url(#lightningGrad-${idSuffix})`}
          stroke="#fffbeb"
          strokeWidth="1.2"
          strokeLinejoin="round"
          style={{
            filter: 'drop-shadow(0 0 8px rgba(254, 240, 138, 0.95)) drop-shadow(0 0 14px rgba(245, 158, 11, 0.8))'
          }}
        />

        {/* 4. Three Sprouting Green Leaves */}
        {/* Leaf 1: Main Upright Center Leaf */}
        <path 
          d="M 90 35 
             C 85 18, 96 8, 106 8 
             C 114 18, 110 34, 90 35 Z" 
          fill={`url(#leafGradA-${idSuffix})`}
          stroke="#15803d"
          strokeWidth="1"
        />
        {/* Leaf 1 Center Vein */}
        <path d="M 93 30 Q 99 19 104 11" stroke="#14532d" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />

        {/* Leaf 2: Left Curved Leaf */}
        <path 
          d="M 83 52 
             C 69 44, 67 28, 78 20 
             C 88 25, 88 42, 83 52 Z" 
          fill={`url(#leafGradB-${idSuffix})`}
          stroke="#15803d"
          strokeWidth="1"
        />
        {/* Leaf 2 Center Vein */}
        <path d="M 82 46 Q 78 32 76 25" stroke="#14532d" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />

        {/* Leaf 3: Lower Outward Leaf */}
        <path 
          d="M 88 70 
             C 100 62, 118 63, 126 72 
             C 114 84, 98 81, 88 70 Z" 
          fill={`url(#leafGradC-${idSuffix})`}
          stroke="#15803d"
          strokeWidth="1"
        />
        {/* Leaf 3 Center Vein */}
        <path d="M 92 71 Q 106 71 121 73" stroke="#14532d" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
      </svg>
    </div>
  )
}
