import React, { useState, useEffect, useRef } from 'react'
import EcoLogo from './EcoLogo'
import '../styles/nexus_auth.css'

const BACKEND_URL = ''
const IS_STATIC_GITHUB_PAGES = typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')

function getDemoUsers() {
  try {
    const raw = localStorage.getItem('nexus_gh_demo_users')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveDemoUsers(users) {
  try {
    localStorage.setItem('nexus_gh_demo_users', JSON.stringify(users))
  } catch {
    // ignore storage errors
  }
}

// Web Audio API Cyber Synthesizer
class CyberAudio {
  constructor() {
    this.ctx = null
    this.enabled = true
  }

  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      this.ctx = new AudioCtx()
    }
  }

  playTone(freq, type = 'sine', duration = 0.08, gainVal = 0.04) {
    if (!this.enabled) return
    try {
      this.init()
      if (!this.ctx) return
      if (this.ctx.state === 'suspended') {
        this.ctx.resume()
      }
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime)
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration)
      osc.connect(gain)
      gain.connect(this.ctx.destination)
      osc.start()
      osc.stop(this.ctx.currentTime + duration)
    } catch (e) {
      // Audio permitted upon user gesture
    }
  }

  click() {
    this.playTone(880, 'sine', 0.04, 0.03)
  }

  tabSwitch() {
    this.playTone(520, 'triangle', 0.08, 0.04)
    setTimeout(() => this.playTone(780, 'sine', 0.07, 0.03), 40)
  }

  success() {
    this.playTone(587, 'sine', 0.1, 0.04)
    setTimeout(() => this.playTone(880, 'sine', 0.18, 0.04), 100)
    setTimeout(() => this.playTone(1174, 'sine', 0.25, 0.05), 200)
  }

  error() {
    this.playTone(320, 'sawtooth', 0.12, 0.04)
    setTimeout(() => this.playTone(240, 'sawtooth', 0.16, 0.04), 80)
  }
}

const audio = new CyberAudio()

export default function AuthPortal({ currentUser, onLoginSuccess, onLogout, onGoToDashboard, onGoToAdmin }) {
  const [authMode, setAuthMode] = useState(() => {
    try {
      return localStorage.getItem('nexus_has_registered') === 'true' ? 'login' : 'signup'
    } catch {
      return 'signup'
    }
  }) // 'login' | 'signup'
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [backendOnline, setBackendOnline] = useState(false)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)

  // Fields
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('CUSTOMER')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [keepSignedIn, setKeepSignedIn] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showRepeatPassword, setShowRepeatPassword] = useState(false)

  // Validation
  const [errors, setErrors] = useState({})

  const canvasRef = useRef(null)
  const cardRef = useRef(null)

  const showToast = (message, type = 'info') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  // Toggle cyber sound
  const toggleSound = () => {
    const next = !soundEnabled
    setSoundEnabled(next)
    audio.enabled = next
    if (next) {
      audio.click()
      showToast('Audio effects enabled', 'success')
    } else {
      showToast('Audio effects muted', 'info')
    }
  }

  // Real-time backend liveness check
  useEffect(() => {
    if (IS_STATIC_GITHUB_PAGES) {
      setBackendOnline(true)
      return
    }
    const checkBackend = async () => {
      try {
        await fetch(`${BACKEND_URL}/api/auth/login`, {
          method: 'GET',
          mode: 'no-cors',
          cache: 'no-store'
        })
        setBackendOnline(true)
      } catch (err) {
        setBackendOnline(false)
      }
    }
    checkBackend()
    const timer = setInterval(checkBackend, 5000)
    return () => clearInterval(timer)
  }, [])

  // ==========================================
  // Interactive 3D Generative Canvas Vortex Engine (Gold & Emerald Harmony)
  // ==========================================
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    let animationFrameId
    let time = 0
    let mouse = { x: 0, y: 0, targetX: 0, targetY: 0 }
    let width = 0
    let height = 0

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.scale(dpr, dpr)
    }

    resize()
    window.addEventListener('resize', resize)

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      mouse.targetX = (e.clientX - cx) * 0.0008
      mouse.targetY = (e.clientY - cy) * 0.0008
    }
    window.addEventListener('mousemove', onMouseMove)

    // 150 sparkling cosmic dust particles matching Gold & Emerald color language
    const particles = []
    for (let i = 0; i < 150; i++) {
      const rand = Math.random()
      const color = rand > 0.65 ? '#fbbf24' : (rand > 0.35 ? '#4ade80' : (rand > 0.15 ? '#f59e0b' : '#34d399'))
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 40 + Math.random() * 240,
        speed: (0.002 + Math.random() * 0.006) * (Math.random() > 0.5 ? 1 : -1),
        yOffset: (Math.random() - 0.5) * 160,
        size: 0.8 + Math.random() * 2.8,
        color: color,
        alpha: 0.2 + Math.random() * 0.8,
        pulseSpeed: 0.02 + Math.random() * 0.04
      })
    }

    // 4 Parametric Neon Ribbons in Solar Amber & Emerald Green
    const ribbonConfigs = [
      { color1: '#f59e0b', color2: '#fbbf24', r: 130, twist: 3, width: 10.5, speed: 1.0, phase: 0 },
      { color1: '#10b981', color2: '#4ade80', r: 155, twist: 2, width: 14.5, speed: -0.85, phase: 1.8 },
      { color1: '#fbbf24', color2: '#10b981', r: 180, twist: 4, width: 9, speed: 1.2, phase: 3.5 },
      { color1: '#f97316', color2: '#34d399', r: 100, twist: 3, width: 11.5, speed: -1.3, phase: 4.8 }
    ]

    const render = () => {
      time += 0.015
      mouse.x += (mouse.targetX - mouse.x) * 0.05
      mouse.y += (mouse.targetY - mouse.y) * 0.05

      const cx = width * 0.5
      const cy = height * 0.5

      ctx.clearRect(0, 0, width, height)

      // 1. Radiant Glowing Cosmic Core (Amber & Emerald)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const coreGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 200)
      coreGlow.addColorStop(0, 'rgba(251, 191, 36, 0.45)')
      coreGlow.addColorStop(0.35, 'rgba(74, 222, 128, 0.28)')
      coreGlow.addColorStop(0.7, 'rgba(245, 158, 11, 0.09)')
      coreGlow.addColorStop(1, 'transparent')
      ctx.fillStyle = coreGlow
      ctx.beginPath()
      ctx.arc(cx, cy, 200, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // 2. 3D Parametric Glowing Ribbons
      ribbonConfigs.forEach(ribbon => {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        const points = []
        const steps = 95
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * Math.PI * 2
          const currentT = time * ribbon.speed + ribbon.phase
          const baseR = ribbon.r + Math.sin(u * ribbon.twist + currentT) * 40
          const x3d = Math.cos(u) * baseR
          const y3d = Math.sin(u) * (baseR * 0.46) + Math.cos(u * 2 + currentT) * 50
          const z3d = Math.sin(u * ribbon.twist + currentT) * 65

          // Mouse tilt rotation
          const rotY = mouse.x * 2.2
          const rotX = mouse.y * 2.2
          const xRot = x3d * Math.cos(rotY) + z3d * Math.sin(rotY)
          const yRot = y3d * Math.cos(rotX) - z3d * Math.sin(rotX)
          points.push({ x: cx + xRot, y: cy + yRot })
        }

        ctx.beginPath()
        ctx.moveTo(points[0].x, points[0].y)
        for (let i = 1; i < points.length; i++) {
          const xc = (points[i].x + points[i - 1].x) / 2
          const yc = (points[i].y + points[i - 1].y) / 2
          ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc)
        }

        const grad = ctx.createLinearGradient(cx - 160, cy - 160, cx + 160, cy + 160)
        grad.addColorStop(0, ribbon.color1)
        grad.addColorStop(1, ribbon.color2)
        ctx.strokeStyle = grad
        ctx.lineWidth = ribbon.width
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.shadowColor = ribbon.color1
        ctx.shadowBlur = 28
        ctx.stroke()

        // White core highlight
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.9
        ctx.shadowBlur = 10
        ctx.stroke()
        ctx.restore()
      })

      // 3. Sparkling Cosmic Particles & Star Gleams
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      particles.forEach(p => {
        p.angle += p.speed
        p.alpha += Math.sin(time * 5 + p.angle) * 0.015
        const curAlpha = Math.max(0.1, Math.min(1, p.alpha))

        const px = cx + Math.cos(p.angle) * p.radius
        const py = cy + Math.sin(p.angle) * (p.radius * 0.46) + p.yOffset

        ctx.fillStyle = p.color
        ctx.shadowColor = p.color
        ctx.shadowBlur = 14
        ctx.globalAlpha = curAlpha
        ctx.beginPath()
        ctx.arc(px, py, p.size, 0, Math.PI * 2)
        ctx.fill()

        // Diamond star gleam
        if (p.size > 2.1) {
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 0.8
          ctx.beginPath()
          ctx.moveTo(px - p.size * 2, py)
          ctx.lineTo(px + p.size * 2, py)
          ctx.moveTo(px, py - p.size * 2)
          ctx.lineTo(px, py + p.size * 2)
          ctx.stroke()
        }
      })
      ctx.restore()

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouseMove)
    }
  }, [])

  // ==========================================
  // Interactive 3D Parallax Tilt on Auth Card
  // ==========================================
  const handleCardMouseMove = (e) => {
    const card = cardRef.current
    if (!card || window.innerWidth < 1024) return
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const tiltX = (y / (rect.height / 2)) * -6.5
    const tiltY = (x / (rect.width / 2)) * 6.5
    card.style.transform = `perspective(1200px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.01, 1.01, 1.01)`
  }

  const handleCardMouseLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
  }

  // Password strength calculation
  const getPasswordStrength = (pass) => {
    if (!pass) return { text: 'Empty', width: '0%', color: '#64748b' }
    let score = 0
    if (pass.length >= 6) score += 1
    if (pass.length >= 10) score += 1
    if (/[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^A-Za-z0-9]/.test(pass)) score += 1

    if (score <= 1) return { text: 'Weak', width: '25%', color: '#ef4444' }
    if (score === 2) return { text: 'Fair', width: '50%', color: '#f59e0b' }
    if (score === 3 || score === 4) return { text: 'Strong', width: '75%', color: '#10b981' }
    return { text: 'Unbreakable', width: '100%', color: '#4ade80' }
  }

  const passStrength = getPasswordStrength(password)

  const handleToggleMode = (mode) => {
    audio.tabSwitch()
    setAuthMode(mode)
    setErrors({})
  }

  const handleInputChange = (setter) => (e) => {
    audio.click()
    setter(e.target.value)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    const newErrors = {}

    if (authMode === 'login') {
      const identifier = email.trim()
      if (!identifier) newErrors.email = 'Please enter your email or username'
      if (!password) newErrors.password = 'Please enter your password'

      if (Object.keys(newErrors).length > 0) {
        audio.error()
        setErrors(newErrors)
        return
      }

      setLoading(true)
      audio.click()

      try {
        let respOk = false
        let data = {}

        if (IS_STATIC_GITHUB_PAGES) {
          const demoUsers = getDemoUsers()
          const matched = demoUsers.find(
            u =>
              (u.username.toLowerCase() === identifier.toLowerCase() ||
                u.email.toLowerCase() === identifier.toLowerCase()) &&
              u.password === password
          )
          if (matched) {
            respOk = true
            data = {
              username: matched.username,
              email: matched.email,
              role: matched.role || 'CUSTOMER',
              message: `Welcome back, ${matched.username}!`
            }
          } else {
            data = {
              error: demoUsers.length === 0
                ? 'No account registered yet on this browser. Please register first.'
                : 'Invalid username or password'
            }
          }
        } else {
          const resp = await fetch(`${BACKEND_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              username: identifier,
              password: password
            })
          })
          respOk = resp.ok
          data = await resp.json().catch(() => ({}))
        }

        if (respOk) {
          audio.success()
          showToast(data.message || `Welcome back, ${data.username}!`, 'success')
          try {
            localStorage.setItem('nexus_has_registered', 'true')
            if (keepSignedIn) {
              localStorage.setItem('nexus_auth_session', JSON.stringify(data))
              sessionStorage.removeItem('nexus_auth_session')
            } else {
              sessionStorage.setItem('nexus_auth_session', JSON.stringify(data))
              localStorage.removeItem('nexus_auth_session')
            }
          } catch (storageErr) {
            console.warn('Storage error:', storageErr)
          }
          setTimeout(() => {
            onLoginSuccess(data)
          }, 600)
        } else {
          audio.error()
          const msg = data.error || data.message || 'Invalid username or password'
          setErrors({ password: msg })
          showToast(msg, 'error')
        }
      } catch (err) {
        audio.error()
        showToast('Cannot connect to Spring Boot at http://localhost:9090.', 'error')
        setErrors({ email: 'Backend server unreachable' })
      } finally {
        setLoading(false)
      }
    } else {
      // Sign Up
      const userVal = username.trim()
      const emailVal = email.trim()
      const passVal = password
      const repeatVal = repeatPassword

      if (!userVal) newErrors.username = 'Please choose a username'
      if (!emailVal) {
        newErrors.email = 'Please enter your email address'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        newErrors.email = 'Enter a valid email address'
      }
      if (!passVal) {
        newErrors.password = 'Please enter a password'
      } else if (passVal.length < 6) {
        newErrors.password = 'Password must be at least 6 characters'
      }
      if (repeatVal !== passVal) {
        newErrors.repeatPassword = 'Passwords do not match'
      }

      if (Object.keys(newErrors).length > 0) {
        audio.error()
        setErrors(newErrors)
        return
      }

      setLoading(true)
      audio.click()

      try {
        let respOk = false
        let data = {}

        if (IS_STATIC_GITHUB_PAGES) {
          const demoUsers = getDemoUsers()
          if (demoUsers.some(u => u.username.toLowerCase() === userVal.toLowerCase())) {
            data = { error: 'Username already registered' }
          } else if (demoUsers.some(u => u.email.toLowerCase() === emailVal.toLowerCase())) {
            data = { error: 'Email already registered' }
          } else {
            saveDemoUsers([...demoUsers, { username: userVal, email: emailVal, password: passVal, role }])
            respOk = true
            data = { message: 'Account created! Please sign in to open your home page.' }
          }
        } else {
          const resp = await fetch(`${BACKEND_URL}/api/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              username: userVal,
              email: emailVal,
              password: passVal,
              role: role
            })
          })
          respOk = resp.ok
          data = await resp.json().catch(() => ({}))
        }

        if (respOk) {
          audio.success()
          try {
            localStorage.setItem('nexus_has_registered', 'true')
          } catch (storageErr) {
            console.warn('Storage error:', storageErr)
          }
          showToast(data.message || 'Account created successfully! Please sign in.', 'success')
          setAuthMode('login')
          setEmail(userVal)
          setPassword('')
          setRepeatPassword('')
        } else {
          audio.error()
          const msg = data.error || data.message || 'Registration failed'
          showToast(msg, 'error')
          if (msg.toLowerCase().includes('username')) newErrors.username = msg
          else if (msg.toLowerCase().includes('email')) newErrors.email = msg
          else newErrors.password = msg
          setErrors(newErrors)
        }
      } catch (err) {
        audio.error()
        showToast('Cannot connect to Spring Boot at http://localhost:9090.', 'error')
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <div className="nexus-viewport">
      {/* Ambient background glow layers matching gold and green energy */}
      <div className="ambient-glow glow-gold"></div>
      <div className="ambient-glow glow-green"></div>
      <div className="ambient-glow glow-blue"></div>
      <div className="grid-overlay"></div>

      {/* Browser Chrome Header with Eco-Energy Backside Logo at Top Left Corner */}
      <header className="browser-top-bar">
        <div className="top-bar-left-cluster">
          {/* Top-Left Corner NEXUS Eco-Energy Logo */}
          <div className="top-corner-brand" onClick={() => audio.click()} title="NEXUS">
            <EcoLogo size={42} />
            <span className="corner-brand-name">NEXUS</span>
          </div>

          {/* Window control dots */}
          <div className="browser-dots">
            <span className="dot-circle dot-red"></span>
            <span className="dot-circle dot-yellow"></span>
            <span className="dot-circle dot-green"></span>
          </div>
        </div>

        <div className="browser-url-bar">
          <span className="url-lock">⚡</span>
          <span className="url-text">nexus.energy</span>
          <span className="url-sub">{authMode === 'login' ? '/login' : '/register'}</span>
        </div>

        <div className="browser-actions">
          {currentUser && (
            <button
              onClick={onLogout}
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#f87171',
                padding: '6px 12px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.82rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Sign Out of active account"
            >
              <span>Sign Out ({currentUser.username || 'User'})</span>
            </button>
          )}

          {currentUser?.role === 'ADMIN' && (
            <button 
              onClick={onGoToAdmin}
              style={{
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.3) 0%, rgba(99, 102, 241, 0.15) 100%)',
                border: '1px solid rgba(99, 102, 241, 0.6)',
                color: '#c7d2fe',
                padding: '6px 14px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '800',
                fontSize: '0.84rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 0 12px rgba(99, 102, 241, 0.3)'
              }}
              title="Open Admin Control Center"
            >
              <span>🛡️ Admin Center</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Split-Screen Canvas (Spacious & Elongated) */}
      <main className="nexus-main-stage">
        {/* LEFT HALF: VISUAL SHOWCASE WITH 3D CANVAS VORTEX */}
        <section className="nexus-visual-half">
          {/* Interactive 3D Canvas Vortex & Ambient Breathing Flare */}
          <div className="visual-canvas-container">
            <canvas ref={canvasRef} className="hero-vortex-canvas"></canvas>
            <div className="canvas-ambient-flare"></div>
          </div>

          {/* Top-Left Floating Award Card with Pulsing Gold Dot */}
          <div className="tag-award-card">
            <span className="pulsing-dot"></span>
            <p className="tag-award-text">
              Trendy, award-winning<br />
              <strong>dark-AI login page</strong>
            </p>
          </div>

          {/* Bottom-Left Floating Empower Card */}
          <div className="tag-empower-card">
            <p className="empower-subtitle">
              Empowering the next generation<br />of sustainable commerce
            </p>
            <h3 className="empower-brand">NEXUS POWER</h3>
          </div>
        </section>

        {/* RIGHT HALF: ELONGATED CENTERED GLASS CARD WITH 3D PARALLAX */}
        <section className="nexus-card-half">
          <div 
            ref={cardRef} 
            className="nexus-auth-card"
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
          >
            {/* Sparkle 4-point star decoration in gold */}
            <div className="star-sparkle-deco">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"/>
              </svg>
            </div>

            {/* Brand Logo Header: Prominent Glowing Eco-Energy Emblem & Brand Name */}
            <div className="card-brand-header">
              <EcoLogo size={68} />
              <span className="nexus-logo-text">NEXUS</span>
            </div>

            {/* Titles */}
            <div className="card-title-group">
              <h2 className="card-main-title">
                {authMode === 'login' ? 'Welcome to the future.' : 'Join the future.'}
              </h2>
              <p className="card-sub-title">
                {authMode === 'login' ? 'Sign in to your dashboard.' : 'Create your verified account.'}
              </p>
            </div>

            {/* Mode Switcher Tabs (Register / Login) */}
            <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signup'}
                className={`auth-mode-tab ${authMode === 'signup' ? 'active' : ''}`}
                onClick={() => handleToggleMode('signup')}
              >
                Register
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                className={`auth-mode-tab ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => handleToggleMode('login')}
              >
                Sign In
              </button>
            </div>

            {/* Auth Form with slide animation & generous vertical spacing */}
            <form key={authMode} className="auth-form-body form-mode-slide" onSubmit={handleSubmit} noValidate>
              {/* Username (Sign Up Only) */}
              {authMode === 'signup' && (
                <div>
                  <div className={`input-field-capsule ${errors.username ? 'has-error' : ''}`}>
                    <span className="capsule-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                    </span>
                    <input 
                      type="text" 
                      className="capsule-input" 
                      placeholder="Username"
                      value={username}
                      onChange={handleInputChange(setUsername)}
                    />
                  </div>
                  {errors.username && <p className="error-text-line">{errors.username}</p>}
                </div>
              )}

              {/* Email Address / Username */}
              <div>
                <div className={`input-field-capsule ${errors.email ? 'has-error' : ''}`}>
                  <span className="capsule-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                    </svg>
                  </span>
                  <input 
                    type={authMode === 'signup' ? 'email' : 'text'} 
                    className="capsule-input" 
                    placeholder={authMode === 'login' ? 'Username' : 'Email Address'}
                    value={email}
                    onChange={handleInputChange(setEmail)}
                  />
                </div>
                {errors.email && <p className="error-text-line">{errors.email}</p>}
              </div>

              {/* Role Dropdown (Sign Up Only) */}
              {authMode === 'signup' && (
                <div>
                  <div className="input-field-capsule">
                    <span className="capsule-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                        <polyline points="2 17 12 22 22 17"/>
                        <polyline points="2 12 12 17 22 12"/>
                      </svg>
                    </span>
                    <select 
                      className="capsule-select"
                      value={role}
                      onChange={(e) => { audio.click(); setRole(e.target.value); }}
                    >
                      <option value="CUSTOMER">Customer (Shopping & Orders)</option>
                      <option value="ADMIN">Admin (Store & System Operator)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Password */}
              <div>
                <div className={`input-field-capsule ${errors.password ? 'has-error' : ''}`}>
                  <span className="capsule-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                  </span>
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    className="capsule-input" 
                    placeholder="Password"
                    value={password}
                    onChange={handleInputChange(setPassword)}
                  />
                  <button 
                    type="button" 
                    className="btn-toggle-pass" 
                    onClick={() => { audio.click(); setShowPassword(!showPassword); }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password && <p className="error-text-line">{errors.password}</p>}

                {/* Password Strength Meter (Sign Up) */}
                {authMode === 'signup' && (
                  <div className="password-meter-wrap" style={{ marginTop: '8px' }}>
                    <div className="meter-track">
                      <div 
                        className="meter-fill" 
                        style={{ width: passStrength.width, backgroundColor: passStrength.color }}
                      ></div>
                    </div>
                    <span className="meter-label" style={{ color: passStrength.color }}>
                      Strength: {passStrength.text}
                    </span>
                  </div>
                )}
              </div>

              {/* Confirm Password (Sign Up Only) */}
              {authMode === 'signup' && (
                <div>
                  <div className={`input-field-capsule ${errors.repeatPassword ? 'has-error' : ''}`}>
                    <span className="capsule-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                      </svg>
                    </span>
                    <input 
                      type={showRepeatPassword ? 'text' : 'password'} 
                      className="capsule-input" 
                      placeholder="Confirm Password"
                      value={repeatPassword}
                      onChange={handleInputChange(setRepeatPassword)}
                    />
                    <button 
                      type="button" 
                      className="btn-toggle-pass" 
                      onClick={() => { audio.click(); setShowRepeatPassword(!showRepeatPassword); }}
                    >
                      {showRepeatPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {errors.repeatPassword && <p className="error-text-line">{errors.repeatPassword}</p>}
                </div>
              )}

              {/* Auxiliary Row: Keep signed in & Forgot Password */}
              <div className="card-aux-row">
                <label className="custom-checkbox-label">
                  <input 
                    type="checkbox" 
                    checked={keepSignedIn}
                    onChange={(e) => { audio.click(); setKeepSignedIn(e.target.checked); }}
                  />
                  <span>Keep me signed in</span>
                </label>
                {authMode === 'login' && (
                  <a 
                    href="#forgot" 
                    className="link-forgot"
                    onClick={(e) => {
                      e.preventDefault()
                      audio.click()
                      showToast('Password reset instructions sent to your email.')
                    }}
                  >
                    Forgot password?
                  </a>
                )}
              </div>


              {/* Primary CTA Button (Solar Amber to Emerald Green) */}
              <button 
                type="submit" 
                className="btn-primary-cta" 
                disabled={loading}
              >
                {loading ? (
                  <span>Processing...</span>
                ) : (
                  <span>{authMode === 'login' ? 'Sign In' : 'Create Account'}</span>
                )}
              </button>
            </form>

            {/* Social Logins Row (Google, GitHub, Apple) */}
            <div className="social-login-grid">
              <button 
                className="btn-social-item" 
                onClick={() => { audio.click(); showToast('Redirecting to Google OAuth...'); }}
                title="Continue with Google"
              >
                <span className="social-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12 5c1.56 0 2.97.55 4.08 1.45l3.05-3.05C17.29 1.7 14.81 1 12 1 7.42 1 3.51 3.59 1.57 7.37l3.66 2.84C6.12 7.22 8.82 5 12 5z"/>
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.72-4.94 3.72-8.69z"/>
                    <path fill="#FBBC05" d="M5.23 14.79c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.57 7.37C.57 9.38 0 11.62 0 14s.57 4.62 1.57 6.63l3.66-2.84z"/>
                    <path fill="#34A853" d="M12 23c3.24 0 5.96-1.08 7.95-2.92l-3.7-2.87c-1.08.73-2.47 1.17-4.25 1.17-3.18 0-5.88-2.22-6.77-5.21L1.57 16c1.94 3.78 5.85 6.37 10.43 6.37z"/>
                  </svg>
                </span>
                <span>Google</span>
              </button>

              <button 
                className="btn-social-item" 
                onClick={() => { audio.click(); showToast('Redirecting to GitHub OAuth...'); }}
                title="Continue with GitHub"
              >
                <span className="social-icon">
                  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                  </svg>
                </span>
                <span>GitHub</span>
              </button>

              <button 
                className="btn-social-item" 
                onClick={() => { audio.click(); showToast('Redirecting to Apple ID...'); }}
                title="Continue with Apple"
              >
                <span className="social-icon">
                  <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.84c.62-.75 1.04-1.8 0.93-2.84-.9.04-2 .6-2.65 1.35-.57.66-.99 1.72-.88 2.76 1.01.08 2.02-.52 2.6-1.27z"/>
                  </svg>
                </span>
                <span>Apple</span>
              </button>
            </div>

            {/* Bottom Switch Link */}
            <div className="card-bottom-footer">
              {authMode === 'login' ? (
                <span>
                  New here?{' '}
                  <button 
                    type="button" 
                    className="footer-toggle-btn"
                    onClick={() => handleToggleMode('signup')}
                  >
                    Create an account.
                  </button>
                </span>
              ) : (
                <span>
                  Already have an account?{' '}
                  <button 
                    type="button" 
                    className="footer-toggle-btn"
                    onClick={() => handleToggleMode('login')}
                  >
                    Sign in.
                  </button>
                </span>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Toast Notification Container */}
      {toast && (
        <div className="nexus-toast-container">
          <div className={`nexus-toast ${toast.type === 'error' ? 'error' : ''}`}>
            <span>{toast.type === 'error' ? '⚠️' : '⚡'}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  )
}
