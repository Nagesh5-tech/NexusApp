/**
 * NEXUS // Interactive Core Controller & Canvas Engine
 * Features:
 * 1. 3D Generative Neon Ribbon & Cosmic Particle Vortex (Canvas)
 * 2. Theme Switching: Nexus AI 2.0 vs Nexus Store (E-Commerce)
 * 3. Smooth Auth Switching: Login vs Sign Up (Image 1 & Image 2)
 * 4. Password Visibility Toggles
 * 5. Synthesized Cyber UI Audio Feedback (Web Audio API)
 * 6. Form Validation & Toast Notifications
 * 7. Interactive 3D Card Parallax
 */

// ==========================================
// 1. Audio Synthesizer (Cyber Beeps & Clicks)
// ==========================================
class CyberAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
  }

  playTone(freq, type = 'sine', duration = 0.08, gainVal = 0.04) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      // Audio context might be restricted before gesture
    }
  }

  click() {
    this.playTone(880, 'sine', 0.04, 0.03);
  }

  tabSwitch() {
    this.playTone(520, 'triangle', 0.08, 0.04);
    setTimeout(() => this.playTone(780, 'sine', 0.07, 0.03), 40);
  }

  success() {
    this.playTone(587, 'sine', 0.1, 0.04);
    setTimeout(() => this.playTone(880, 'sine', 0.18, 0.04), 100);
    setTimeout(() => this.playTone(1174, 'sine', 0.25, 0.05), 200);
  }

  error() {
    this.playTone(320, 'sawtooth', 0.12, 0.04);
    setTimeout(() => this.playTone(240, 'sawtooth', 0.16, 0.04), 80);
  }
}

const audio = new CyberAudio();

// ==========================================
// 2. Neon Ribbon & Particle Vortex Canvas Engine
// ==========================================
class NeonVortexEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.ribbonPoints = [];
    this.time = 0;
    this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.active = true;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      this.mouse.targetX = (e.clientX - cx) * 0.0008;
      this.mouse.targetY = (e.clientY - cy) * 0.0008;
    });

    // Create 140 sparkling cosmic dust particles
    this.particles = [];
    for (let i = 0; i < 150; i++) {
      this.particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 40 + Math.random() * 220,
        speed: (0.002 + Math.random() * 0.006) * (Math.random() > 0.5 ? 1 : -1),
        yOffset: (Math.random() - 0.5) * 140,
        size: 0.8 + Math.random() * 2.5,
        color: Math.random() > 0.6 ? '#00f2fe' : (Math.random() > 0.5 ? '#a855f7' : '#ec4899'),
        alpha: 0.2 + Math.random() * 0.8,
        pulseSpeed: 0.02 + Math.random() * 0.04
      });
    }

    this.animate();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.scale(dpr, dpr);
  }

  animate() {
    if (!this.active) {
      requestAnimationFrame(() => this.animate());
      return;
    }

    this.time += 0.015;
    this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.05;
    this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.05;

    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.48;
    const cy = h * 0.5;

    ctx.clearRect(0, 0, w, h);

    // 1. Draw glowing cosmic core
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const coreGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 180);
    coreGlow.addColorStop(0, 'rgba(0, 242, 254, 0.45)');
    coreGlow.addColorStop(0.3, 'rgba(168, 85, 247, 0.25)');
    coreGlow.addColorStop(0.7, 'rgba(236, 72, 153, 0.08)');
    coreGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Draw 3D Parametric Glowing Ribbons
    const ribbonConfigs = [
      { color1: '#00f2fe', color2: '#38bdf8', r: 120, twist: 3, width: 9, speed: 1.0, phase: 0 },
      { color1: '#a855f7', color2: '#ec4899', r: 145, twist: 2, width: 14, speed: -0.85, phase: 1.8 },
      { color1: '#4facfe', color2: '#a855f7', r: 170, twist: 4, width: 8, speed: 1.2, phase: 3.5 },
      { color1: '#ec4899', color2: '#00f2fe', r: 95, twist: 3, width: 11, speed: -1.3, phase: 4.8 }
    ];

    ribbonConfigs.forEach((ribbon, rIdx) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const points = [];
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const currentT = this.time * ribbon.speed + ribbon.phase;
        
        // Torus knot-like parametric curve
        const baseR = ribbon.r + Math.sin(u * ribbon.twist + currentT) * 35;
        const x3d = Math.cos(u) * baseR;
        const y3d = Math.sin(u) * (baseR * 0.45) + Math.cos(u * 2 + currentT) * 45;
        const z3d = Math.sin(u * ribbon.twist + currentT) * 60;

        // Apply mouse tilt
        const rotY = this.mouse.x * 2;
        const rotX = this.mouse.y * 2;
        const xRot = x3d * Math.cos(rotY) + z3d * Math.sin(rotY);
        const yRot = y3d * Math.cos(rotX) - z3d * Math.sin(rotX);

        points.push({ x: cx + xRot, y: cy + yRot, z: z3d });
      }

      // Draw Ribbon Path with Gradient & Shadow
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const xc = (points[i].x + points[i - 1].x) / 2;
        const yc = (points[i].y + points[i - 1].y) / 2;
        ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
      }

      const grad = ctx.createLinearGradient(cx - 150, cy - 150, cx + 150, cy + 150);
      grad.addColorStop(0, ribbon.color1);
      grad.addColorStop(1, ribbon.color2);

      ctx.strokeStyle = grad;
      ctx.lineWidth = ribbon.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = ribbon.color1;
      ctx.shadowBlur = 24;
      ctx.stroke();

      // Inner intense core stroke
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.shadowBlur = 10;
      ctx.stroke();

      ctx.restore();
    });

    // 3. Draw Sparkling Cosmic Particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.particles.forEach(p => {
      p.angle += p.speed;
      p.alpha += Math.sin(this.time * 5 + p.angle) * 0.015;
      const curAlpha = Math.max(0.1, Math.min(1, p.alpha));

      const px = cx + Math.cos(p.angle) * p.radius;
      const py = cy + Math.sin(p.angle) * (p.radius * 0.45) + p.yOffset;

      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.globalAlpha = curAlpha;

      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Occasional star diamond gleam
      if (p.size > 2) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(px - p.size * 2, py);
        ctx.lineTo(px + p.size * 2, py);
        ctx.moveTo(px, py - p.size * 2);
        ctx.lineTo(px, py + p.size * 2);
        ctx.stroke();
      }
    });
    ctx.restore();

    requestAnimationFrame(() => this.animate());
  }
}

// ==========================================
// 3. Main Portal Application Logic
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Canvas
  const canvasEngine = new NeonVortexEngine('ribbonCanvas');

  // DOM Elements
  const tabLogin = document.getElementById('tabLogin');
  const tabSignup = document.getElementById('tabSignup');
  const tabIndicator = document.getElementById('tabIndicator');
  
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const submitBtn = document.getElementById('submitBtn');
  const submitBtnText = document.getElementById('submitBtnText');
  const submitBtnLoader = document.getElementById('submitBtnLoader');
  const socialDividerText = document.getElementById('socialDividerText');
  const footerPromptText = document.getElementById('footerPromptText');
  const switchAuthModeBtn = document.getElementById('switchAuthModeBtn');

  const groupUsername = document.getElementById('groupUsername');
  const groupRepeatPassword = document.getElementById('groupRepeatPassword');
  const formOptions = document.getElementById('formOptions');

  const inputUsername = document.getElementById('inputUsername');
  const inputEmail = document.getElementById('inputEmail');
  const inputPassword = document.getElementById('inputPassword');
  const inputRepeatPassword = document.getElementById('inputRepeatPassword');
  
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const toggleRepeatPasswordBtn = document.getElementById('toggleRepeatPasswordBtn');
  
  const authForm = document.getElementById('authForm');
  const soundToggle = document.getElementById('soundToggle');
  const soundIconOn = soundToggle.querySelector('.sound-icon-on');
  const soundIconOff = soundToggle.querySelector('.sound-icon-off');

  // Modes (AI vs Store)
  const modeAiBtn = document.getElementById('modeAiBtn');
  const modeShopBtn = document.getElementById('modeShopBtn');
  const aiVisualContent = document.getElementById('aiVisualContent');
  const shopVisualContent = document.getElementById('shopVisualContent');
  const aiBottomCard = document.getElementById('aiBottomCard');

  // Backend Configuration (Spring Boot on port 9090)
  const BACKEND_URL = 'http://localhost:9090';
  const API_ENDPOINTS = {
    login: `${BACKEND_URL}/api/auth/login`,
    register: `${BACKEND_URL}/api/users`
  };

  // Backend Status & Navigation Profile Elements
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const userNavChip = document.getElementById('userNavChip');
  const navAvatar = document.getElementById('navAvatar');
  const navUsername = document.getElementById('navUsername');
  const navRole = document.getElementById('navRole');
  const navLogoutBtn = document.getElementById('navLogoutBtn');
  const groupRole = document.getElementById('groupRole');
  const selectRole = document.getElementById('selectRole');

  // Forgot password modal
  const forgotPasswordLink = document.getElementById('forgotPasswordLink');
  const forgotModal = document.getElementById('forgotModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  const modalSendBtn = document.getElementById('modalSendBtn');
  const modalResetEmail = document.getElementById('modalResetEmail');

  // State
  let currentAuthMode = 'login'; // 'login' | 'signup'
  let currentThemeMode = 'ai';   // 'ai' | 'shop'

  // ==========================================
  // Auth Tab Switcher
  // ==========================================
  function setAuthMode(mode) {
    if (currentAuthMode === mode) return;
    currentAuthMode = mode;
    audio.tabSwitch();

    if (mode === 'login') {
      tabLogin.classList.add('active');
      tabSignup.classList.remove('active');
      tabLogin.setAttribute('aria-selected', 'true');
      tabSignup.setAttribute('aria-selected', 'false');
      tabIndicator.style.transform = 'translateX(0%)';

      // Animate form elements
      groupUsername.classList.add('hidden');
      if (groupRole) groupRole.classList.add('hidden');
      groupRepeatPassword.classList.add('hidden');
      formOptions.classList.remove('hidden');

      inputEmail.placeholder = 'Email Address';

      authTitle.textContent = 'Welcome to the future.';
      authSubtitle.textContent = 'Sign in to your dashboard.';
      submitBtnText.textContent = 'Sign In';
      socialDividerText.textContent = 'Social sign in';
      footerPromptText.textContent = 'New here?';
      switchAuthModeBtn.textContent = 'Create an account.';
    } else {
      tabSignup.classList.add('active');
      tabLogin.classList.remove('active');
      tabSignup.setAttribute('aria-selected', 'true');
      tabLogin.setAttribute('aria-selected', 'false');
      tabIndicator.style.transform = 'translateX(100%)';

      groupUsername.classList.remove('hidden');
      if (groupRole) groupRole.classList.remove('hidden');
      groupRepeatPassword.classList.remove('hidden');
      formOptions.classList.add('hidden');

      inputEmail.placeholder = 'Email';

      authTitle.textContent = 'Create your account';
      authSubtitle.textContent = 'Start your journey with NEXUS.';
      submitBtnText.textContent = currentThemeMode === 'shop' 
        ? 'CREATE ACCOUNT & START SHOPPING' 
        : 'Create Account';
      socialDividerText.textContent = 'Social register';
      footerPromptText.textContent = 'Already have an account?';
      switchAuthModeBtn.textContent = 'Sign in here.';
    }

    clearErrors();
  }

  tabLogin.addEventListener('click', () => setAuthMode('login'));
  tabSignup.addEventListener('click', () => setAuthMode('signup'));
  switchAuthModeBtn.addEventListener('click', () => {
    setAuthMode(currentAuthMode === 'login' ? 'signup' : 'login');
  });

  // ==========================================
  // Theme Mode Switcher (AI vs E-Commerce Store)
  // ==========================================
  function setThemeMode(theme) {
    if (currentThemeMode === theme) return;
    currentThemeMode = theme;
    audio.tabSwitch();

    if (theme === 'ai') {
      modeAiBtn.classList.add('active');
      modeShopBtn.classList.remove('active');
      aiVisualContent.classList.add('active');
      shopVisualContent.classList.remove('active');
      aiBottomCard.style.display = 'block';

      if (currentAuthMode === 'signup') {
        submitBtnText.textContent = 'Create Account';
      }
    } else {
      modeShopBtn.classList.add('active');
      modeAiBtn.classList.remove('active');
      shopVisualContent.classList.add('active');
      aiVisualContent.classList.remove('active');
      aiBottomCard.style.display = 'none';

      // Auto-toggle to Sign Up or set matching CTA as shown in screenshot 2!
      if (currentAuthMode === 'signup') {
        submitBtnText.textContent = 'CREATE ACCOUNT & START SHOPPING';
      }
    }
  }

  modeAiBtn.addEventListener('click', () => setThemeMode('ai'));
  modeShopBtn.addEventListener('click', () => setThemeMode('shop'));

  // ==========================================
  // Password Visibility Toggle
  // ==========================================
  function setupPasswordToggle(btn, input) {
    btn.addEventListener('click', () => {
      audio.click();
      const isPassword = input.getAttribute('type') === 'password';
      input.setAttribute('type', isPassword ? 'text' : 'password');
      btn.textContent = isPassword ? 'Hide' : 'Show';
    });
  }

  setupPasswordToggle(togglePasswordBtn, inputPassword);
  setupPasswordToggle(toggleRepeatPasswordBtn, inputRepeatPassword);

  // ==========================================
  // Audio Toggle
  // ==========================================
  soundToggle.addEventListener('click', () => {
    audio.enabled = !audio.enabled;
    if (audio.enabled) {
      soundIconOn.classList.remove('hidden');
      soundIconOff.classList.add('hidden');
      audio.click();
      showToast('Sound effects enabled', 'success');
    } else {
      soundIconOn.classList.add('hidden');
      soundIconOff.classList.remove('hidden');
      showToast('Sound effects muted', 'info');
    }
  });

  // ==========================================
  // Form Validation & Submission
  // ==========================================
  function clearErrors() {
    ['errUsername', 'errEmail', 'errPassword', 'errRepeatPassword'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '';
    });
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ==========================================
  // Backend Health Checker (Spring Boot port 9090)
  // ==========================================
  async function checkBackendHealth() {
    try {
      // mode: 'no-cors' probes port 9090 liveness without being blocked by CORS preflight
      await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store'
      });
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Backend: Online (Port 9090)';
    } catch (err) {
      statusDot.className = 'status-dot offline';
      statusText.textContent = 'Backend: Offline (Port 9090)';
    }
  }
  checkBackendHealth();
  setInterval(checkBackendHealth, 5000);

  // ==========================================
  // Form Submission via Spring Boot Backend
  // ==========================================
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    let hasError = false;

    const identifierVal = inputEmail.value.trim();
    const passwordVal = inputPassword.value;

    if (currentAuthMode === 'login') {
      if (!identifierVal) {
        document.getElementById('errEmail').textContent = 'Please enter your username or email';
        hasError = true;
      }
      if (!passwordVal) {
        document.getElementById('errPassword').textContent = 'Please enter your password';
        hasError = true;
      }

      if (hasError) {
        audio.error();
        return;
      }

      audio.click();
      submitBtn.disabled = true;
      submitBtnText.classList.add('hidden');
      submitBtnLoader.classList.remove('hidden');

      try {
        const resp = await fetch(API_ENDPOINTS.login, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include', // receives and sends authToken cookie
          body: JSON.stringify({
            username: identifierVal,
            password: passwordVal
          })
        });

        const data = await resp.json().catch(() => ({}));

        if (resp.ok) {
          audio.success();
          localStorage.setItem('nexus_user', JSON.stringify(data));
          showToast(data.message || `Welcome back, ${data.username}! Opening dashboard...`, 'success');
          showLoggedInView(data);
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 800);
        } else {
          audio.error();
          const errorMsg = data.error || data.message || 'Invalid username or password';
          document.getElementById('errPassword').textContent = errorMsg;
          showToast(errorMsg, 'error');
        }
      } catch (err) {
        audio.error();
        if (window.location.protocol === 'file:') {
          showToast('CORS Alert: Browsers block credentials from file:// URLs. Please open http://localhost:5500 instead.', 'error');
        } else {
          showToast('Cannot reach Spring Boot server at http://localhost:9090. Please ensure the backend is running.', 'error');
        }
        document.getElementById('errEmail').textContent = 'Backend connection issue';
      } finally {
        submitBtn.disabled = false;
        submitBtnText.classList.remove('hidden');
        submitBtnLoader.classList.add('hidden');
      }

    } else {
      // SIGN UP / REGISTER
      const userVal = inputUsername.value.trim();
      const emailVal = inputEmail.value.trim();
      const repeatVal = inputRepeatPassword.value;
      const roleVal = selectRole ? selectRole.value : 'CUSTOMER';

      if (!userVal) {
        document.getElementById('errUsername').textContent = 'Please choose a username';
        hasError = true;
      }
      if (!emailVal) {
        document.getElementById('errEmail').textContent = 'Please enter your email address';
        hasError = true;
      } else if (!validateEmail(emailVal)) {
        document.getElementById('errEmail').textContent = 'Enter a valid email address';
        hasError = true;
      }
      if (!passwordVal) {
        document.getElementById('errPassword').textContent = 'Please enter a password';
        hasError = true;
      } else if (passwordVal.length < 6) {
        document.getElementById('errPassword').textContent = 'Password must be at least 6 characters';
        hasError = true;
      }
      if (repeatVal !== passwordVal) {
        document.getElementById('errRepeatPassword').textContent = 'Passwords do not match';
        hasError = true;
      }

      if (hasError) {
        audio.error();
        return;
      }

      audio.click();
      submitBtn.disabled = true;
      submitBtnText.classList.add('hidden');
      submitBtnLoader.classList.remove('hidden');

      try {
        const resp = await fetch(API_ENDPOINTS.register, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            username: userVal,
            email: emailVal,
            password: passwordVal,
            role: roleVal
          })
        });

        const data = await resp.json().catch(() => ({}));

        if (resp.ok) {
          audio.success();
          showToast(data.message || 'User registered successfully! Please sign in.', 'success');
          setAuthMode('login');
          inputEmail.value = userVal;
          inputPassword.value = '';
        } else {
          audio.error();
          const errorMsg = data.error || data.message || 'Registration failed';
          showToast(errorMsg, 'error');
          if (errorMsg.toLowerCase().includes('username')) {
            document.getElementById('errUsername').textContent = errorMsg;
          } else if (errorMsg.toLowerCase().includes('email')) {
            document.getElementById('errEmail').textContent = errorMsg;
          } else {
            document.getElementById('errPassword').textContent = errorMsg;
          }
        }
      } catch (err) {
        audio.error();
        if (window.location.protocol === 'file:') {
          showToast('CORS Alert: Browsers block credentials from file:// URLs. Please open http://localhost:5500 instead.', 'error');
        } else {
          showToast('Cannot reach Spring Boot server at http://localhost:9090. Please ensure the backend is running.', 'error');
        }
      } finally {
        submitBtn.disabled = false;
        submitBtnText.classList.remove('hidden');
        submitBtnLoader.classList.add('hidden');
      }
    }
  });

  // ==========================================
  // Session Display Management (Top Navbar Profile Chip)
  // ==========================================
  function showLoggedInView(userData) {
    if (!userData || !userData.username) return;

    if (userNavChip) {
      if (navAvatar) navAvatar.textContent = (userData.username || 'U').charAt(0).toUpperCase();
      if (navUsername) navUsername.textContent = userData.username;
      if (navRole) navRole.textContent = userData.role || 'CUSTOMER';
      userNavChip.classList.remove('hidden');
      userNavChip.style.cursor = 'pointer';
      userNavChip.title = 'Click to open Shopping Dashboard';
      userNavChip.onclick = (e) => {
        if (!e.target.closest('#navLogoutBtn')) {
          window.location.href = 'dashboard.html';
        }
      };
    }

    if (submitBtnText) {
      submitBtnText.textContent = `Go to Shopping Dashboard (${userData.username})`;
      submitBtn.onclick = (e) => {
        e.preventDefault();
        window.location.href = 'dashboard.html';
      };
    }
  }

  function showLoggedOutView() {
    audio.click();
    localStorage.removeItem('nexus_user');
    if (userNavChip) userNavChip.classList.add('hidden');

    submitBtnText.textContent = currentAuthMode === 'login' ? 'Sign In' : (currentThemeMode === 'shop' ? 'CREATE ACCOUNT & START SHOPPING' : 'Create Account');
    inputPassword.value = '';
    showToast('Signed out of NEXUS session.', 'info');
  }

  if (navLogoutBtn) navLogoutBtn.addEventListener('click', showLoggedOutView);

  // Restore existing session on page load
  try {
    const saved = localStorage.getItem('nexus_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.username) {
        showLoggedInView(parsed);
      }
    }
  } catch (e) {}

  // ==========================================
  // Social Logins Simulation
  // ==========================================
  ['btnGoogle', 'btnGithub', 'btnApple'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', () => {
      audio.click();
      const provider = id.replace('btn', '');
      showToast(`Connecting to ${provider} OAuth...`, 'info');
      setTimeout(() => {
        audio.success();
        showToast(`Signed in with ${provider}! Welcome to NEXUS.`, 'success');
      }, 1000);
    });
  });

  // ==========================================
  // Forgot Password Modal
  // ==========================================
  function openModal() {
    audio.click();
    modalResetEmail.value = inputEmail.value.trim();
    forgotModal.classList.remove('hidden');
  }

  function closeModal() {
    audio.click();
    forgotModal.classList.add('hidden');
  }

  forgotPasswordLink.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  });

  modalCloseBtn.addEventListener('click', closeModal);
  modalCancelBtn.addEventListener('click', closeModal);

  modalSendBtn.addEventListener('click', () => {
    const val = modalResetEmail.value.trim();
    if (!val || !validateEmail(val)) {
      audio.error();
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    audio.success();
    closeModal();
    showToast(`Password recovery link dispatched to ${val}`, 'success');
  });

  // ==========================================
  // Toast Notification System
  // ==========================================
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconSvg = type === 'success' 
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f2fe" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>'
      : (type === 'error' 
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>');

    toast.innerHTML = `
      <span class="toast-icon">${iconSvg}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastSlideOut 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards';
      setTimeout(() => toast.remove(), 400);
    }, 3800);
  }

  // ==========================================
  // 3D Parallax Tilt on Auth Card
  // ==========================================
  const authCard = document.getElementById('authCard');
  if (authCard && window.innerWidth > 1024) {
    authCard.addEventListener('mousemove', (e) => {
      const rect = authCard.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const tiltX = (y / (rect.height / 2)) * -6;
      const tiltY = (x / (rect.width / 2)) * 6;
      authCard.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    });

    authCard.addEventListener('mouseleave', () => {
      authCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    });
  }

  // Sound feedback on input typing
  [inputUsername, inputEmail, inputPassword, inputRepeatPassword].forEach(inp => {
    if (!inp) return;
    inp.addEventListener('input', () => {
      audio.click();
    });
  });
});
