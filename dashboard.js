/**
 * ShoppingApp // Customer Homepage Dashboard Logic
 * Handles:
 * - Session restoration from localStorage (username, role)
 * - Sign Out & Redirect to Login
 * - Interactive Cart Drawer with live item calculation (starting at 17 items as in screenshot)
 * - Deals Ending Countdown Timer
 * - Carousel dot pagination
 * - Category filter tabs
 * - Search bar filtering
 */

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. Session & User State
  // ==========================================
  const headerUsername = document.getElementById('headerUsername');
  const headerAvatar = document.getElementById('headerAvatar');
  const menuUsername = document.getElementById('menuUsername');
  const menuAvatar = document.getElementById('menuAvatar');
  const menuRoleBadge = document.getElementById('menuRoleBadge');
  const accountMenuBtn = document.getElementById('accountMenuBtn');
  const accountMenuDropdown = document.getElementById('accountMenuDropdown');
  const logoutBtn = document.getElementById('logoutBtn');

  // Retrieve user session
  try {
    const sessionRaw = localStorage.getItem('nexus_user');
    if (sessionRaw) {
      const user = JSON.parse(sessionRaw);
      const name = user.username || 'Customer';
      const role = user.role || 'CUSTOMER';
      const initial = name.charAt(0).toUpperCase();

      if (headerUsername) headerUsername.textContent = name;
      if (headerAvatar) headerAvatar.textContent = initial;
      if (menuUsername) menuUsername.textContent = name;
      if (menuAvatar) menuAvatar.textContent = initial;
      if (menuRoleBadge) menuRoleBadge.textContent = role;
    }
  } catch (e) {
    console.error('Session load error', e);
  }

  // Account Menu Toggle
  if (accountMenuBtn && accountMenuDropdown) {
    accountMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      accountMenuDropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!accountMenuDropdown.contains(e.target) && !accountMenuBtn.contains(e.target)) {
        accountMenuDropdown.classList.add('hidden');
      }
    });
  }

  // Logout Functionality
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('nexus_user');
      showToast('Signed out successfully! Returning to portal...');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 700);
    });
  }

  // ==========================================
  // 2. Shopping Cart System (Starts with 17 items as per screenshot)
  // ==========================================
  let cart = [
    { id: 'poco-m6', name: 'POCO M6 Pro 5G (Mint)', price: 9999, qty: 1, img: '📱' },
    { id: 'boat-headset', name: 'boAt Rockerz 110 Wireless', price: 699, qty: 2, img: '🎧' },
    { id: 'wildcraft-bag', name: 'Wildcraft 45L Trailhead', price: 1499, qty: 1, img: '🎒' },
    { id: 'nivea-wash', name: 'Nivea Men Face Wash', price: 189, qty: 3, img: '🧴' },
    { id: 'magsafe-case', name: 'Magnetic Shockproof Case', price: 249, qty: 2, img: '🛡️' },
    { id: 'coke-pack', name: 'Diet Coke 6 x 200ml', price: 299, qty: 3, img: '🥫' },
    { id: 'apple-watch', name: 'Apple Watch Series 10', price: 46900, qty: 1, img: '⌚' },
    { id: 'gopro-13', name: 'GoPro HERO 13 Black', price: 39990, qty: 1, img: '📷' },
    { id: 'sony-xm5', name: 'Sony WH-1000XM5 ANC', price: 26990, qty: 3, img: '🎧' }
  ];

  const cartBadgeCount = document.getElementById('cartBadgeCount');
  const cartOpenBtn = document.getElementById('cartOpenBtn');
  const cartCloseBtn = document.getElementById('cartCloseBtn');
  const cartBackdrop = document.getElementById('cartBackdrop');
  const cartItemsList = document.getElementById('cartItemsList');
  const drawerItemCount = document.getElementById('drawerItemCount');
  const cartTotalSum = document.getElementById('cartTotalSum');
  const checkoutBtn = document.getElementById('checkoutBtn');

  function updateCartUI() {
    const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
    const totalPrice = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

    if (cartBadgeCount) cartBadgeCount.textContent = totalQty;
    if (drawerItemCount) drawerItemCount.textContent = `${totalQty} Items`;
    if (cartTotalSum) cartTotalSum.textContent = `₹${totalPrice.toLocaleString('en-IN')}`;

    if (cartItemsList) {
      if (cart.length === 0) {
        cartItemsList.innerHTML = `<p style="text-align:center; padding:2rem; color:#94a3b8;">Your shopping cart is empty.</p>`;
        return;
      }

      cartItemsList.innerHTML = cart.map(item => `
        <div class="cart-row-item">
          <div class="cart-item-info">
            <span class="cart-item-emoji">${item.img}</span>
            <div>
              <h5 class="cart-item-title">${item.name}</h5>
              <span class="cart-item-price">₹${(item.price * item.qty).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div class="cart-item-actions">
            <button class="qty-btn" onclick="modifyItemQty('${item.id}', -1)">-</button>
            <span><strong>${item.qty}</strong></span>
            <button class="qty-btn" onclick="modifyItemQty('${item.id}', 1)">+</button>
          </div>
        </div>
      `).join('');
    }
  }

  window.modifyItemQty = function(id, delta) {
    const item = cart.find(i => i.id === id);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.id !== id);
    }
    updateCartUI();
  };

  // Add to cart buttons
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const name = btn.getAttribute('data-name');
      const price = parseInt(btn.getAttribute('data-price') || '0', 10);
      const img = btn.getAttribute('data-img') || '🛍️';

      const existing = cart.find(i => i.id === id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({ id, name, price, qty: 1, img });
      }

      updateCartUI();
      showToast(`Added "${name}" to your cart!`);
    });
  });

  // Drawer Open / Close
  if (cartOpenBtn && cartBackdrop) {
    cartOpenBtn.addEventListener('click', () => {
      updateCartUI();
      cartBackdrop.classList.remove('hidden');
    });
  }

  if (cartCloseBtn && cartBackdrop) {
    cartCloseBtn.addEventListener('click', () => {
      cartBackdrop.classList.add('hidden');
    });
  }

  if (cartBackdrop) {
    cartBackdrop.addEventListener('click', (e) => {
      if (e.target === cartBackdrop) {
        cartBackdrop.classList.add('hidden');
      }
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      const totalPrice = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
      showToast(`🎉 Order Placed! Total: ₹${totalPrice.toLocaleString('en-IN')}. Thank you!`);
      cart = [];
      updateCartUI();
      setTimeout(() => {
        cartBackdrop.classList.add('hidden');
      }, 1200);
    });
  }

  // Initial cart render
  updateCartUI();

  // ==========================================
  // 3. Deals Countdown Timer
  // ==========================================
  const countdownDisplay = document.getElementById('countdownDisplay');
  let totalSeconds = 4 * 3600 + 28 * 60 + 15; // 04h : 28m : 15s

  function updateCountdown() {
    if (totalSeconds <= 0) {
      if (countdownDisplay) countdownDisplay.textContent = 'Deals Ended';
      return;
    }
    totalSeconds--;
    const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    if (countdownDisplay) {
      countdownDisplay.textContent = `Ends in ${hrs}h : ${mins}m : ${secs}s`;
    }
  }
  setInterval(updateCountdown, 1000);

  // ==========================================
  // 4. Carousel Dots Pagination
  // ==========================================
  const dots = document.querySelectorAll('.carousel-dots-nav .dot');
  const track = document.getElementById('carouselTrack');

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      dots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      const idx = parseInt(dot.getAttribute('data-index') || '0', 10);
      // scroll into view
      if (track && track.children[idx]) {
        track.children[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  });

  // ==========================================
  // 5. Category Tabs Switching
  // ==========================================
  const catItems = document.querySelectorAll('.category-item');
  catItems.forEach(item => {
    item.addEventListener('click', () => {
      catItems.forEach(ci => ci.classList.remove('active'));
      item.classList.add('active');
      const cat = item.getAttribute('data-category');
      showToast(`Browsing category: ${item.querySelector('.cat-title')?.textContent || cat}`);
    });
  });

  // ==========================================
  // 6. Live Search Bar
  // ==========================================
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.toLowerCase().trim();
      if (searchClearBtn) {
        searchClearBtn.classList.toggle('hidden', q.length === 0);
      }

      // Filter product cards in deals
      document.querySelectorAll('.product-deal-card, .product-mini-card').forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(q) ? '' : 'none';
      });
    });

    if (searchClearBtn) {
      searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchClearBtn.classList.add('hidden');
        document.querySelectorAll('.product-deal-card, .product-mini-card').forEach(card => {
          card.style.display = '';
        });
      });
    }
  }

  // ==========================================
  // 7. Toast Notification Utility
  // ==========================================
  function showToast(message) {
    const shelf = document.getElementById('toastShelf');
    if (!shelf) return;

    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.innerHTML = `<span>🛍️</span> <span>${message}</span>`;
    shelf.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
});
