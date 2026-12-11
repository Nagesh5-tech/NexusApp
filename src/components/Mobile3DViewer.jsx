import React, { useState, useRef, useEffect } from 'react'
import '../styles/mobile3d.css'

export default function Mobile3DViewer({ product }) {
  // 1. Determine Phone Architecture & Styling
  const name = (product?.name || '').toLowerCase()
  const brand = (product?.brand || '').toLowerCase()

  const isApple = brand.includes('apple') || name.includes('iphone')
  const isSamsung = brand.includes('samsung') || name.includes('galaxy')
  const isIQOO = brand.includes('iqoo') || name.includes('neo 9')
  const isOnePlus = brand.includes('oneplus')
  const isPixel = brand.includes('google') || name.includes('pixel')

  // Color Finishes & Themes
  const getTheme = () => {
    if (isIQOO) {
      return {
        defaultFinish: 'fiery-red',
        options: [
          { id: 'fiery-red', name: 'Fiery Red Vegan Leather', light: '#ef4444', base: '#dc2626', dark: '#991b1b', frameLight: '#f87171', frameDark: '#b91c1c', leather: true },
          { id: 'conqueror-black', name: 'Conqueror Black', light: '#334155', base: '#1e293b', dark: '#0f172a', frameLight: '#475569', frameDark: '#1e293b', leather: false },
          { id: 'legend-white', name: 'Legend White', light: '#f8fafc', base: '#e2e8f0', dark: '#cbd5e1', frameLight: '#ffffff', frameDark: '#94a3b8', leather: false }
        ],
        chipName: 'Snapdragon 8 Gen 2',
        chipSub: 'Dual-Chip Q1 • 144Hz AMOLED'
      }
    }
    if (isApple) {
      return {
        defaultFinish: 'desert-titanium',
        options: [
          { id: 'desert-titanium', name: 'Desert Titanium', light: '#e5d3c5', base: '#c9b5a4', dark: '#998675', frameLight: '#eddcd0', frameDark: '#968475', leather: false },
          { id: 'natural-titanium', name: 'Natural Titanium', light: '#d8d7d3', base: '#aba9a4', dark: '#7d7a74', frameLight: '#e4e3e0', frameDark: '#75736d', leather: false },
          { id: 'black-titanium', name: 'Black Titanium', light: '#383a3f', base: '#222326', dark: '#141416', frameLight: '#4b4d54', frameDark: '#161719', leather: false },
          { id: 'white-titanium', name: 'White Titanium', light: '#ffffff', base: '#f1f1f1', dark: '#dbdbdb', frameLight: '#ffffff', frameDark: '#cccccc', leather: false }
        ],
        chipName: 'Apple A18 Pro Bionic',
        chipSub: 'Apple Intelligence • ProMotion 120Hz'
      }
    }
    if (isSamsung) {
      return {
        defaultFinish: 'titanium-gray',
        options: [
          { id: 'titanium-gray', name: 'Titanium Gray', light: '#94a3b8', base: '#64748b', dark: '#334155', frameLight: '#cbd5e1', frameDark: '#475569', leather: false },
          { id: 'titanium-black', name: 'Titanium Black', light: '#334155', base: '#1e293b', dark: '#0f172a', frameLight: '#475569', frameDark: '#0f172a', leather: false },
          { id: 'titanium-violet', name: 'Titanium Violet', light: '#a855f7', base: '#7e22ce', dark: '#581c87', frameLight: '#c084fc', frameDark: '#6b21a8', leather: false },
          { id: 'titanium-yellow', name: 'Titanium Amber', light: '#fde047', base: '#eab308', dark: '#a16207', frameLight: '#fef08a', frameDark: '#ca8a04', leather: false }
        ],
        chipName: 'Snapdragon 8 Gen 3 for Galaxy',
        chipSub: 'Galaxy AI • Quad Telephoto 200MP'
      }
    }
    if (isOnePlus) {
      return {
        defaultFinish: 'emerald-green',
        options: [
          { id: 'emerald-green', name: 'Flowy Emerald', light: '#10b981', base: '#047857', dark: '#064e3b', frameLight: '#34d399', frameDark: '#065f46', leather: false },
          { id: 'silky-black', name: 'Silky Black', light: '#334155', base: '#1e293b', dark: '#020617', frameLight: '#475569', frameDark: '#0f172a', leather: false }
        ],
        chipName: 'Snapdragon 8 Gen 3',
        chipSub: '4th Gen Hasselblad • 100W SUPERVOOC'
      }
    }
    // Default Android Flagship
    return {
      defaultFinish: 'obsidian',
      options: [
        { id: 'obsidian', name: 'Obsidian Black', light: '#334155', base: '#1e293b', dark: '#0f172a', frameLight: '#475569', frameDark: '#0f172a', leather: false },
        { id: 'porcelain', name: 'Porcelain White', light: '#ffffff', base: '#f1f5f9', dark: '#cbd5e1', frameLight: '#ffffff', frameDark: '#94a3b8', leather: false }
      ],
      chipName: isPixel ? 'Google Tensor G4' : 'Octa-Core AI Flagship',
      chipSub: isPixel ? 'Gemini Live • Super Actua Display' : '120Hz Ultra Smooth Display'
    }
  }

  const theme = getTheme()
  const [selectedFinish, setSelectedFinish] = useState(theme.options[0])

  // Update color finish if phone changes
  useEffect(() => {
    setSelectedFinish(theme.options[0])
  }, [product?.product_id])

  // 3D Transform States
  const [rotX, setRotX] = useState(8)
  const [rotY, setRotY] = useState(-25)
  const [scale, setScale] = useState(1)
  const [isAutoSpin, setIsAutoSpin] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [screenOn, setScreenOn] = useState(true)
  const [isFlashing, setIsFlashing] = useState(false)
  const [activePreset, setActivePreset] = useState('angle')

  const dragStartRef = useRef({ x: 0, y: 0, startRotX: 0, startRotY: 0 })

  // Trigger flash pulse
  const triggerFlash = (e) => {
    e.stopPropagation()
    setIsFlashing(true)
    setTimeout(() => setIsFlashing(false), 450)
  }

  // Interactive Drag & Touch Handlers
  const handlePointerDown = (e) => {
    setIsAutoSpin(false)
    setIsDragging(true)
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0
    dragStartRef.current = { x: clientX, y: clientY, startRotX: rotX, startRotY: rotY }
  }

  const handlePointerMove = (e) => {
    if (!isDragging) return
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0
    const deltaX = clientX - dragStartRef.current.x
    const deltaY = clientY - dragStartRef.current.y

    // Smooth drag sensitivity
    const newRotY = (dragStartRef.current.startRotY + deltaX * 0.7) % 360
    const newRotX = Math.max(-65, Math.min(65, dragStartRef.current.startRotX - deltaY * 0.7))

    setRotY(newRotY)
    setRotX(newRotX)
    setActivePreset('custom')
  }

  const handlePointerUp = () => {
    setIsDragging(false)
  }

  // Preset Angle Switches
  const applyPreset = (preset) => {
    setActivePreset(preset)
    setIsAutoSpin(false)
    switch (preset) {
      case 'front':
        setRotX(0)
        setRotY(0)
        setScale(1)
        break
      case 'back':
        setRotX(0)
        setRotY(180)
        setScale(1)
        break
      case 'angle':
        setRotX(10)
        setRotY(-30)
        setScale(1)
        break
      case 'edge':
        setRotX(0)
        setRotY(90)
        setScale(1.05)
        break
      case 'macro':
        setRotX(-12)
        setRotY(165)
        setScale(1.35)
        break
      default:
        break
    }
  }

  return (
    <div 
      className="mobile-3d-container"
      style={{
        '--phone-color-light': selectedFinish.light,
        '--phone-color-base': selectedFinish.base,
        '--phone-color-dark': selectedFinish.dark,
        '--frame-color-light': selectedFinish.frameLight,
        '--frame-color-dark': selectedFinish.frameDark
      }}
    >
      {/* Floating Drag Hint */}
      <div className="studio-drag-hint">
        <span>✨ 360° Studio:</span> Drag to orbit • Click power button to toggle screen
      </div>

      {/* 3D Viewport */}
      <div 
        className="viewport-3d"
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
      >
        <div 
          className={`scene-3d ${!isDragging ? 'animating' : ''} ${isAutoSpin ? 'auto-spin' : ''}`}
          style={!isAutoSpin ? {
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(${scale}, ${scale}, ${scale})`
          } : {}}
        >
          {/* Main 3D Phone Chassis */}
          <div className="phone-body-3d">
            
            {/* 1. FRONT FACE (OLED DISPLAY) */}
            <div className="phone-face front">
              <div 
                className={`screen-oled ${!screenOn ? 'screen-off' : ''}`}
                style={{
                  backgroundImage: screenOn ? `linear-gradient(135deg, ${selectedFinish.dark} 0%, #020617 100%)` : 'none'
                }}
              >
                {/* Dynamic Island or Punch Hole */}
                <div className={`camera-cutout ${isApple ? 'cutout-island' : 'cutout-punch-hole'}`}>
                  {isApple ? (
                    <>
                      <div className="lens-glint"></div>
                      <span style={{ fontSize: '0.55rem', color: '#10b981', fontWeight: 800 }}>⚡ 98%</span>
                    </>
                  ) : (
                    <div className="lens-glint"></div>
                  )}
                </div>

                {screenOn && (
                  <>
                    {/* Status Bar */}
                    <div className="screen-status-bar">
                      <span>9:41</span>
                      <span>5G 📶 98%</span>
                    </div>

                    {/* Glare & Wallpaper Content */}
                    <div className="screen-wallpaper-content">
                      <div className="screen-glare"></div>

                      <div className="screen-widget-clock">
                        <div className="screen-time">09:41</div>
                        <div className="screen-date">Tuesday, November 17</div>
                      </div>

                      {/* Specs Badge Overlay */}
                      <div className="screen-specs-chip">
                        <div className="screen-chip-title">{theme.chipName}</div>
                        <div className="screen-chip-sub">{theme.chipSub}</div>
                      </div>

                      {/* App Dock */}
                      <div className="screen-dock">
                        <div className="dock-icon" style={{ background: '#2563eb' }}>📞</div>
                        <div className="dock-icon" style={{ background: '#16a34a' }}>💬</div>
                        <div className="dock-icon" style={{ background: '#ea580c' }}>🌐</div>
                        <div className="dock-icon" style={{ background: '#9333ea' }}>📷</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 2. BACK FACE (TEXTURE, LOGO & CAMERA MODULE) */}
            <div className={`phone-face back ${selectedFinish.leather ? 'finish-vegan-leather' : 'finish-matte-glass'}`}>
              <div className="back-specular"></div>

              {/* iQOO Dual-Tone Racing Stripe */}
              {isIQOO && selectedFinish.id === 'fiery-red' && (
                <div className="iqoo-racing-stripe"></div>
              )}

              {/* Brand Logo */}
              {isApple ? (
                <svg className="apple-logo-svg" viewBox="0 0 170 170">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.58-7.7-11.64-13.99-6.3-9.77-11.13-20.91-14.49-33.43-3.36-12.52-5.04-24.32-5.04-35.4 0-14.07 3.52-25.75 10.56-35.03 7.04-9.28 16.14-14.02 27.31-14.23 4.58 0 9.87 1.25 15.88 3.75 6.01 2.5 10.03 3.86 12.06 4.09 1.74-.23 5.92-1.64 12.55-4.23 6.63-2.59 12.18-3.79 16.66-3.6 12.43.55 22.25 4.96 29.47 13.23-10.87 6.63-16.19 15.75-15.96 27.37.23 9.03 3.69 16.58 10.37 22.66 6.68 6.08 14.62 9.68 23.82 10.8-2.61 7.61-5.77 15.35-9.49 23.23zM119.22 31.95c0-7.29 2.65-14.07 7.95-20.35 5.3-6.28 11.83-10.45 19.59-12.5 1.09 7.51-1.09 14.49-6.53 20.95-5.44 6.46-12.11 10.43-20.01 11.9z" />
                </svg>
              ) : (
                <div className="phone-brand-logo">{isIQOO ? 'iQOO' : (isSamsung ? 'SAMSUNG' : (isOnePlus ? 'ONEPLUS' : (isPixel ? 'Google' : 'NEXUS')))}</div>
              )}

              {/* 3D CAMERA HOUSING SELECTION */}
              {isApple && (
                <div className="camera-bump-apple">
                  <div className="camera-lens-ring" style={{ position: 'absolute', top: 8, left: 8 }}>
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div className="camera-lens-ring" style={{ position: 'absolute', bottom: 8, left: 8 }}>
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div className="camera-lens-ring" style={{ position: 'absolute', top: 27, right: 8 }}>
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div 
                    className={`flash-ring ${isFlashing ? 'flashing' : ''}`} 
                    style={{ position: 'absolute', top: 10, right: 14 }}
                    onClick={triggerFlash}
                    title="Click to trigger flash"
                  ></div>
                </div>
              )}

              {isSamsung && (
                <div className="camera-bump-samsung">
                  <div className="camera-lens-ring">
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div className="camera-lens-ring">
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div className="camera-lens-ring">
                    <div className="lens-aperture"></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div 
                    className={`flash-ring ${isFlashing ? 'flashing' : ''}`}
                    onClick={triggerFlash}
                    title="Click to trigger flash"
                  ></div>
                </div>
              )}

              {isIQOO && (
                <div className="camera-bump-iqoo">
                  <div className="camera-lens-ring" style={{ width: 34, height: 34 }}>
                    <div className="lens-aperture" style={{ width: 18, height: 18 }}></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div className="camera-lens-ring" style={{ width: 34, height: 34 }}>
                    <div className="lens-aperture" style={{ width: 18, height: 18 }}></div>
                    <div className="lens-reflection"></div>
                  </div>
                  <div 
                    className={`flash-ring ${isFlashing ? 'flashing' : ''}`}
                    onClick={triggerFlash}
                    title="Click to trigger flash"
                  ></div>
                </div>
              )}

              {isOnePlus && (
                <div className="camera-bump-circular">
                  <div className="camera-lens-ring"><div className="lens-aperture"></div><div className="lens-reflection"></div></div>
                  <div className="camera-lens-ring"><div className="lens-aperture"></div><div className="lens-reflection"></div></div>
                  <div className="camera-lens-ring"><div className="lens-aperture"></div><div className="lens-reflection"></div></div>
                  <div className={`flash-ring ${isFlashing ? 'flashing' : ''}`} onClick={triggerFlash}></div>
                </div>
              )}

              {!isApple && !isSamsung && !isIQOO && !isOnePlus && (
                <div className="camera-bump-pixel">
                  <div className="camera-lens-ring" style={{ marginRight: 15 }}><div className="lens-aperture"></div></div>
                  <div className="camera-lens-ring"><div className="lens-aperture"></div></div>
                  <div className={`flash-ring ${isFlashing ? 'flashing' : ''}`} style={{ marginLeft: 15 }} onClick={triggerFlash}></div>
                </div>
              )}
            </div>

            {/* 3. METALLIC EDGES & PHYSICAL BUTTONS */}
            {/* Left Frame: Volume Keys */}
            <div className="phone-edge left">
              <div className="button-physical button-volume"></div>
            </div>

            {/* Right Frame: Power Button */}
            <div className="phone-edge right">
              <div 
                className="button-physical button-power"
                onClick={() => setScreenOn(prev => !prev)}
                title="Click power button to toggle screen"
              ></div>
            </div>

            {/* Top Frame */}
            <div className="phone-edge top"></div>

            {/* Bottom Frame: USB-C & Speakers */}
            <div className="phone-edge bottom">
              <div className="speaker-dots">
                <div className="speaker-dot"></div>
                <div className="speaker-dot"></div>
                <div className="speaker-dot"></div>
              </div>
              <div className="port-usbc"></div>
              <div className="speaker-dots">
                <div className="speaker-dot"></div>
                <div className="speaker-dot"></div>
                <div className="speaker-dot"></div>
              </div>
            </div>

          </div>

          {/* Ambient 3D Ground Shadow */}
          <div className="phone-shadow-3d"></div>
        </div>
      </div>

      {/* Control Studio Bar */}
      <div className="studio-controls-bar">
        {/* Presets Group */}
        <div className="studio-presets-group">
          <button 
            className={`studio-btn ${activePreset === 'front' ? 'active' : ''}`}
            onClick={() => applyPreset('front')}
          >
            📱 Front
          </button>
          <button 
            className={`studio-btn ${activePreset === 'back' ? 'active' : ''}`}
            onClick={() => applyPreset('back')}
          >
            🔄 Back
          </button>
          <button 
            className={`studio-btn ${activePreset === 'angle' ? 'active' : ''}`}
            onClick={() => applyPreset('angle')}
          >
            📐 3D Angle
          </button>
          <button 
            className={`studio-btn ${activePreset === 'macro' ? 'active' : ''}`}
            onClick={() => applyPreset('macro')}
          >
            🔍 Camera Macro
          </button>
          <button 
            className={`studio-btn ${isAutoSpin ? 'active' : ''}`}
            onClick={() => {
              setIsAutoSpin(prev => !prev)
              setActivePreset('spin')
            }}
          >
            🌀 {isAutoSpin ? 'Stop Spin' : '360° Orbit'}
          </button>
        </div>

        {/* Color Finish Picker */}
        <div className="studio-color-swatches">
          <span className="studio-color-label">Finish:</span>
          {theme.options.map(opt => (
            <div
              key={opt.id}
              className={`color-swatch-circle ${selectedFinish.id === opt.id ? 'selected' : ''}`}
              style={{ background: opt.base }}
              onClick={() => setSelectedFinish(opt)}
              title={opt.name}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
