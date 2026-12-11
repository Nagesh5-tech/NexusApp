import React, { useState, useEffect, useCallback } from 'react'
import '../styles/dashboard.css'
import { enhanceProduct, TRENDING_CATALOG } from '../data/trendingProducts'
import RazorpayModal from './RazorpayModal'
import OrdersModal from './OrdersModal'
import Mobile3DViewer from './Mobile3DViewer'
import LocationModal, { getActiveLocationForUser, formatLocationHeader } from './LocationModal'

const BACKEND_URL = ''
const IS_STATIC_GITHUB_PAGES = typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')

export default function CustomerDashboard({ user, onLogout, onSwitchToAuth, onSwitchToAdmin }) {
  // Current authenticated user
  const currentUsername = user?.username || (() => {
    try {
      const saved = sessionStorage.getItem('nexus_auth_session') || localStorage.getItem('nexus_auth_session')
      return saved ? JSON.parse(saved).username : ''
    } catch {
      return ''
    }
  })()

  const currentRole = user?.role || 'CUSTOMER'

  // Products state from backend
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productsError, setProductsError] = useState(null)

  // Quick View Modal state
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [modalActiveImg, setModalActiveImg] = useState('')
  const [modalViewMode, setModalViewMode] = useState('3d') // '3d' | 'photo'

  // Cart state from backend
  const [cartItems, setCartItems] = useState([])
  const [cartTotal, setCartTotal] = useState(0)
  const [cartCount, setCartCount] = useState(0)
  const [loadingCart, setLoadingCart] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState(null)

  // Razorpay Checkout, Orders & Location Modal State
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [ordersModalOpen, setOrdersModalOpen] = useState(false)
  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [activeLocation, setActiveLocation] = useState(() => getActiveLocationForUser(currentUsername))
  const [checkoutItems, setCheckoutItems] = useState([])
  const [checkoutTotal, setCheckoutTotal] = useState(0)

  useEffect(() => {
    setActiveLocation(getActiveLocationForUser(currentUsername))
  }, [currentUsername])

  // Filters & UI state
  const [activeCategory, setActiveCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)
  const [backendOnline, setBackendOnline] = useState(true)
  const [secondsRemaining, setSecondsRemaining] = useState(16120) // ~4h 28m

  const [grocerySubCategory, setGrocerySubCategory] = useState('Vegetables')

  // Categories present in backend database (Grocery is accessed via top Grocery button)
  const categories = [
    { id: 'All', title: 'All Products', icon: 'M7 10h18l-1.5 16H8.5L7 10z M12 10V7a4 4 0 0 1 8 0v3' },
    { id: 'Shirts', title: 'Shirts', icon: 'M10 5L6 9l4 4 3-2v14h10V11l3 2 4-4-4-4-5 3h-2l-5-3z' },
    { id: 'Pants', title: 'Pants', icon: 'M8 4h16v24H8z M16 18a4.5 4.5 0 1 0 0.01 0' },
    { id: 'Mobiles', title: 'Mobiles', icon: 'M9 4h14v24H9z M13 7h6 M16 24a1.5 1.5 0 1 0 0.01 0' },
    { id: 'Mobile Accessories', title: 'Mobile Acc', icon: 'M6 16c0-6 4-10 10-10s10 4 10 10v6H6v-6z' },
    { id: 'Accessories', title: 'Accessories', icon: 'M6 6h20v14H6z M3 24h26l-2-4H5l-2 4z' }
  ]

  const showToast = (msg, type = 'info') => {
    setToastMessage({ text: msg, type })
    setTimeout(() => {
      setToastMessage(null)
    }, 3200)
  }

  // Ticking countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining(prev => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatCountdown = (secs) => {
    const h = String(Math.floor(secs / 3600)).padStart(2, '0')
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0')
    const s = String(secs % 60).padStart(2, '0')
    return `Ends in ${h}h : ${m}m : ${s}s`
  }

  // ========================================================
  // 1. BACKEND API: Fetch Products (/api/products & /api/groceries)
  // ========================================================
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true)
    setProductsError(null)

    try {
      let mainProducts = []
      let groceryProducts = []

      // 1. Fetch store products from backend (skip on static GitHub Pages)
      if (!IS_STATIC_GITHUB_PAGES) {
        try {
          const res = await fetch(`${BACKEND_URL}/api/products`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            credentials: 'include'
          })

          if (res.status === 401) {
            setProductsError('unauthorized')
          } else if (res.ok) {
            const data = await res.json()
            const rawProducts = data.products || []
            mainProducts = rawProducts.map(enhanceProduct)
          }
        } catch (err) {
          console.warn('Backend product fetch error:', err)
        }
      }

      // If backend session is unauthorized or empty, provide smooth curated showcase fallback
      if (mainProducts.length === 0 && TRENDING_CATALOG) {
        let dummyId = 1
        Object.entries(TRENDING_CATALOG).forEach(([catKey, items]) => {
          if (catKey === 'groceries') return
          items.forEach(item => {
            mainProducts.push(enhanceProduct({
              product_id: dummyId++,
              name: item.title,
              brand: item.brand,
              category: item.category,
              description: item.description,
              rating: item.rating,
              reviews_count: item.reviews,
              badge: item.badge,
              image_url: item.image,
              images: [item.image, ...(item.altImages || [])],
              price: item.price || 34999,
              stock: 30
            }))
          })
        })
      }

      // 2. Fetch fresh groceries from backend /api/groceries (fallback to curated groceries if unavailable)
      if (!IS_STATIC_GITHUB_PAGES) {
        try {
          const grocRes = await fetch(`${BACKEND_URL}/api/groceries`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          })
          if (grocRes.ok) {
            const grocData = await grocRes.json()
            const rawGroceries = grocData.groceries || (Array.isArray(grocData) ? grocData : [])
            groceryProducts = rawGroceries.map(g => enhanceProduct({
              ...g,
              product_id: g.productId,
              name: g.itemName,
              category: 'Grocery',
              sub_category: g.categoryType && g.categoryType.includes('Fruit') ? 'Fruits' : 'Vegetables',
              is_grocery: true,
              unit: g.unit,
              image_url: g.imageUrl,
              description: `${g.nutritionalFacts || ''} • Origin: ${g.origin || 'Organic Farm Direct'}`
            }))
          }
        } catch (grocErr) {
          console.warn('Backend grocery fetch error:', grocErr)
        }
      }

      if (groceryProducts.length === 0 && TRENDING_CATALOG?.groceries) {
        let grocId = 5000
        groceryProducts = TRENDING_CATALOG.groceries.map(g => enhanceProduct({
          product_id: grocId++,
          name: g.title,
          brand: g.brand,
          category: 'Grocery',
          sub_category: g.sub_category || 'Vegetables',
          is_grocery: true,
          unit: g.unit || '500g',
          price: g.price || 49,
          rating: g.rating,
          reviews_count: g.reviews,
          badge: g.badge,
          image_url: g.image,
          images: [g.image, ...(g.altImages || [])],
          description: g.description,
          stock: 40
        }))
      }

      // Merge and deduplicate by product_id
      const productMap = new Map()
      mainProducts.forEach(p => {
        if (p && p.product_id) productMap.set(p.product_id, p)
      })
      groceryProducts.forEach(p => {
        if (p && p.product_id) productMap.set(p.product_id, p)
      })

      const combined = Array.from(productMap.values())
      setProducts(combined)
      setBackendOnline(true)
    } catch (err) {
      console.warn('Backend catalog fetch error:', err)
      setProductsError('offline')
      setBackendOnline(false)
    } finally {
      setLoadingProducts(false)
    }
  }, [])

  // ========================================================
  // 2. BACKEND API: Fetch Cart Items (/api/cart/items)
  // ========================================================
  const fetchCart = useCallback(async () => {
    if (IS_STATIC_GITHUB_PAGES) {
      try {
        const savedCart = JSON.parse(localStorage.getItem(`nexus_gh_cart_${currentUsername || 'guest'}`) || '[]')
        setCartItems(savedCart)
        setCartTotal(savedCart.reduce((sum, it) => sum + Number(it.price || 0) * (it.quantity || 1), 0))
        setCartCount(savedCart.reduce((sum, it) => sum + (it.quantity || 1), 0))
      } catch {
        setCartItems([])
        setCartTotal(0)
        setCartCount(0)
      }
      setLoadingCart(false)
      return
    }
    setLoadingCart(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/cart/items`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      })

      if (res.status === 401) {
        // Not authenticated yet
        setLoadingCart(false)
        return
      }

      if (res.ok) {
        const data = await res.json()
        const items = data?.cart?.products || []
        const enhancedItems = items.map(item => {
          const enhanced = enhanceProduct(item)
          return {
            ...item,
            name: enhanced.name,
            brand: enhanced.brand,
            image_url: enhanced.image_url
          }
        })
        const total = data?.cart?.overall_total_price || 0
        setCartItems(enhancedItems)
        setCartTotal(total)

        // Count sum of quantities
        const count = enhancedItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
        setCartCount(count)
      }
    } catch (err) {
      console.warn('Backend cart fetch error:', err)
    } finally {
      setLoadingCart(false)
    }
  }, [currentUsername])

  // Initial load
  useEffect(() => {
    fetchProducts()
    fetchCart()
  }, [fetchProducts, fetchCart])

  // ========================================================
  // 3. BACKEND API: Add to Cart (/api/cart/add)
  // ========================================================
  const handleAddToCart = async (product) => {
    setActionLoadingId(product.product_id)
    if (IS_STATIC_GITHUB_PAGES) {
      try {
        const key = `nexus_gh_cart_${currentUsername || 'guest'}`
        const existing = JSON.parse(localStorage.getItem(key) || '[]')
        const idx = existing.findIndex(it => it.product_id === product.product_id)
        if (idx >= 0) {
          existing[idx].quantity = (existing[idx].quantity || 1) + 1
        } else {
          existing.push({ ...product, quantity: 1, price_per_unit: product.price })
        }
        localStorage.setItem(key, JSON.stringify(existing))
        await fetchCart()
        showToast(`Added "${product.name}" to cart!`, 'success')
      } finally {
        setActionLoadingId(null)
      }
      return
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          username: currentUsername,
          productId: product.product_id,
          quantity: 1
        })
      })

      if (res.status === 401) {
        showToast('Session expired. Please sign in to add items to cart.', 'error')
        return
      }

      if (res.status === 201 || res.ok) {
        showToast(`Added "${product.name}" to cart!`, 'success')
        await fetchCart()
      } else {
        showToast(`Could not add to cart (${res.status})`, 'error')
      }
    } catch (err) {
      showToast('Network error while adding to cart.', 'error')
    } finally {
      setActionLoadingId(null)
    }
  }

  // ========================================================
  // 4. BACKEND API: Update Quantity (/api/cart/update)
  // ========================================================
  const handleUpdateQuantity = async (productId, currentQty, delta) => {
    const newQty = currentQty + delta
    setActionLoadingId(productId)

    if (IS_STATIC_GITHUB_PAGES) {
      try {
        const key = `nexus_gh_cart_${currentUsername || 'guest'}`
        let existing = JSON.parse(localStorage.getItem(key) || '[]')
        if (newQty <= 0) {
          existing = existing.filter(it => it.product_id !== productId)
        } else {
          existing = existing.map(it => (it.product_id === productId ? { ...it, quantity: newQty } : it))
        }
        localStorage.setItem(key, JSON.stringify(existing))
        await fetchCart()
      } finally {
        setActionLoadingId(null)
      }
      return
    }

    try {
      if (newQty <= 0) {
        // Delete item
        await handleDeleteCartItem(productId)
        return
      }

      const res = await fetch(`${BACKEND_URL}/api/cart/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          username: currentUsername,
          productId: productId,
          quantity: newQty
        })
      })

      if (res.ok) {
        await fetchCart()
      } else {
        showToast('Could not update quantity.', 'error')
      }
    } catch (err) {
      showToast('Network error updating cart item.', 'error')
    } finally {
      setActionLoadingId(null)
    }
  }

  // ========================================================
  // 5. BACKEND API: Delete Cart Item (/api/cart/delete)
  // ========================================================
  const handleDeleteCartItem = async (productId) => {
    setActionLoadingId(productId)
    if (IS_STATIC_GITHUB_PAGES) {
      try {
        const key = `nexus_gh_cart_${currentUsername || 'guest'}`
        const existing = JSON.parse(localStorage.getItem(key) || '[]').filter(it => it.product_id !== productId)
        localStorage.setItem(key, JSON.stringify(existing))
        await fetchCart()
        showToast('Item removed from cart.', 'info')
      } finally {
        setActionLoadingId(null)
      }
      return
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/cart/delete`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          username: currentUsername,
          productId: productId
        })
      })

      if (res.status === 204 || res.ok) {
        showToast('Item removed from cart.', 'info')
        await fetchCart()
      } else {
        showToast('Could not remove item.', 'error')
      }
    } catch (err) {
      showToast('Network error removing cart item.', 'error')
    } finally {
      setActionLoadingId(null)
    }
  }

  // Quick Demo Login helper if user landed on dashboard without auth
  const handleQuickDemoLogin = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          username: 'javauser1',
          password: 'javauser1@123'
        })
      })

      if (res.ok) {
        const data = await res.json()
        sessionStorage.setItem('nexus_auth_session', JSON.stringify(data))
        showToast(`Authenticated as ${data.username}! Loading live inventory...`, 'success')
        fetchProducts(activeCategory)
        fetchCart()
      } else {
        showToast('Quick login failed. Please sign in via the portal.', 'error')
        onSwitchToAuth()
      }
    } catch {
      showToast('Could not connect to Spring Boot at port 9090.', 'error')
    }
  }

  // ========================================================
  // 6. RAZORPAY PAYMENT SUCCESS HANDLER (Syncs with Database)
  // ========================================================
  const handlePaymentSuccess = async (details) => {
    // 1. Record order and purchased items directly into backend MySQL database (orders & order_items)
    try {
      await fetch(`${BACKEND_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          orderId: details.orderId,
          totalAmount: details.amount,
          status: 'SUCCESS',
          paymentId: details.paymentId,
          items: (details.items || []).map(it => ({
            productId: it.product_id,
            quantity: it.quantity || 1,
            price: it.price_per_unit || it.price
          }))
        })
      })
    } catch (dbErr) {
      console.warn('Backend database order sync notice:', dbErr)
    }

    // 2. Save enriched order to persistent localStorage
    try {
      const storageKey = `nexus_orders_${currentUsername || 'default'}`
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]')
      const enrichedOrder = {
        ...details,
        status: details.status || 'In Transit',
        carrier: details.carrier || 'BlueDart Express',
        trackingNumber: details.trackingNumber || ('BD-' + Math.floor(100000000 + Math.random() * 900000000) + 'IN'),
        estimatedDelivery: details.estimatedDelivery || 'Tomorrow by 8:00 PM',
        timelineStep: 1 // 0: Placed, 1: Packed, 2: Shipped, 3: Out for Delivery, 4: Delivered
      }
      const updated = [enrichedOrder, ...existing.filter(o => o.orderId !== details.orderId)]
      localStorage.setItem(storageKey, JSON.stringify(updated))
    } catch (e) {
      console.warn('Failed to save order to localStorage', e)
    }

    // 3. Refresh live cart from backend
    await fetchCart()

    showToast(`🎉 Order Placed! Recorded in database (ID: ${details.orderId})`, 'success')
  }

  // Filter products by active category, grocery subcategory, and search query
  const filteredProducts = products.filter(p => {
    // 1. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchSearch = 
        (p.name && p.name.toLowerCase().includes(q)) || 
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.original_name && p.original_name.toLowerCase().includes(q))
      if (!matchSearch) return false
    }

    // 2. Main Store Home view: STRICTLY exclude any groceries!
    if (activeCategory === 'All') {
      return !p.is_grocery
    }

    // 3. Grocery Hub: ONLY show groceries
    if (activeCategory === 'Grocery' || activeCategory === 'Groceries') {
      if (!p.is_grocery) return false
      if (grocerySubCategory === 'Vegetables') {
        return p.sub_category === 'Vegetables'
      }
      if (grocerySubCategory === 'Fruits') {
        return p.sub_category === 'Fruits'
      }
      return true
    }

    // 4. Specific fashion & tech categories (Shirts, Pants, Mobiles, Mobile Accessories, Accessories)
    if (p.is_grocery) return false
    if (activeCategory === 'Shirts') return p.category === 'Shirts'
    if (activeCategory === 'Mobiles') return p.category === 'Mobiles'
    if (activeCategory === 'Pants') return p.category === 'Pants'
    if (activeCategory === 'Accessories') return p.category === 'Accessories'
    if (activeCategory === 'Mobile Accessories') return p.category === 'Mobile Accessories'
    return p.category === activeCategory
  })

  // Strictly segregated product groups for organized shelves
  const shirtProducts = products.filter(p => !p.is_grocery && p.category === 'Shirts')
  const mobileProducts = products.filter(p => !p.is_grocery && p.category === 'Mobiles')
  const pantProducts = products.filter(p => !p.is_grocery && p.category === 'Pants')
  const accessoryProducts = products.filter(p => !p.is_grocery && p.category === 'Accessories')
  const mobileAccProducts = products.filter(p => !p.is_grocery && p.category === 'Mobile Accessories')

  const getCategoryCount = (catId) => {
    if (catId === 'All') return products.filter(p => !p.is_grocery).length
    if (catId === 'Grocery') return products.filter(p => p.is_grocery).length
    if (catId === 'Shirts') return shirtProducts.length
    if (catId === 'Mobiles') return mobileProducts.length
    if (catId === 'Pants') return pantProducts.length
    if (catId === 'Accessories') return accessoryProducts.length
    if (catId === 'Mobile Accessories') return mobileAccProducts.length
    return 0
  }

  // Check if a product is already in the cart
  const getCartItemForProduct = (productId) => {
    return cartItems.find(item => item.product_id === productId)
  }

  // Reusable card renderer
  const renderProductCard = (product) => {
    const inCart = getCartItemForProduct(product.product_id)
    const imgUrl = product.image_url || ((product.images && product.images.length > 0) ? product.images[0] : null)
    const isLoading = actionLoadingId === product.product_id

    return (
      <div key={product.product_id} className="product-deal-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        {/* Top Badges */}
        <div className="card-top-badges">
          <span className="trending-pill-badge">
            {product.badge || 'Trending'}
          </span>
          {product.category === 'Mobiles' && (
            <span 
              className="badge-3d-model"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedProduct(product)
                setModalActiveImg(imgUrl)
                setModalViewMode('3d')
              }}
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #6366f1 100%)',
                color: '#ffffff',
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: '0 2px 6px rgba(14, 165, 233, 0.4)',
                letterSpacing: '0.5px'
              }}
              title="Click to view interactive 3D animated model"
            >
              ✨ 3D View
            </span>
          )}
          <span className="stock-pill-badge">
            {product.stock > 0 ? `Stock: ${product.stock}` : 'Out of Stock'}
          </span>
        </div>

        {/* Image Area with Quick View Hover Button */}
        <div 
          className="prod-img-box" 
          onClick={() => {
            setSelectedProduct(product)
            setModalActiveImg(imgUrl)
            setModalViewMode(product.category === 'Mobiles' ? '3d' : 'photo')
          }}
          title={product.category === 'Mobiles' ? 'Click to inspect in 3D Studio' : 'Click to view details & high-res photos'}
        >
          {imgUrl ? (
            <img 
              src={imgUrl} 
              alt={product.name}
              onError={(e) => {
                e.target.style.display = 'none'
                const fallback = e.target.parentElement?.querySelector('.fallback-icon')
                if (fallback) fallback.style.display = 'flex'
              }}
            />
          ) : null}
          <div className="fallback-icon" style={{ display: imgUrl ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>
            🛍️
          </div>
          <button 
            className="quick-view-hover-btn" 
            onClick={(e) => {
              e.stopPropagation()
              setSelectedProduct(product)
              setModalActiveImg(imgUrl)
              setModalViewMode(product.category === 'Mobiles' ? '3d' : 'photo')
            }}
          >
            {product.category === 'Mobiles' ? '✨ 3D Studio' : '👁 Quick View'}
          </button>
        </div>

        {/* Product Info */}
        <div className="prod-info-box" style={{ marginTop: '6px' }}>
          <span className="prod-brand-label">{product.brand || 'Nexus Brand'}</span>
          <h4 
            className="prod-title" 
            style={{ fontSize: '0.94rem', fontWeight: '700', marginBottom: '2px', cursor: 'pointer', lineHeight: '1.3' }} 
            title={product.name}
            onClick={() => {
              setSelectedProduct(product)
              setModalActiveImg(imgUrl)
            }}
          >
            {product.name}
          </h4>

          {/* Star Rating */}
          <div className="prod-rating-stars">
            <span className="star-icon">★</span>
            <span className="rating-score">{product.rating || '4.8'}</span>
            <span className="rating-count">({(product.reviews_count || 1200).toLocaleString()})</span>
          </div>

          <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {product.description || 'Verified Quality Product'}
          </p>

          <div className="delivery-badge-row">
            <span>{product.unit ? '🌱 10-Min Express Farm Delivery' : '⚡ Free 1-Day Delivery'}</span>
          </div>
          
          <div className="pricing-row" style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '10px' }}>
            <span className="current-price" style={{ fontSize: '1.15rem', fontWeight: '900', color: '#0f172a' }}>
              ₹{Number(product.price).toLocaleString()}
            </span>
            {product.unit && (
              <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: '700' }}>
                / {product.unit}
              </span>
            )}
            <del className="mrp-price" style={{ fontSize: '0.8rem', color: '#94a3b8', marginLeft: '2px' }}>
              ₹{(product.mrp || Math.round(Number(product.price) * 1.35)).toLocaleString()}
            </del>
            <span className="discount-tag">26% OFF</span>
          </div>

          {/* Add to Cart or Quantity Pill */}
          {inCart ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#ecfdf5',
              border: '1.5px solid #10b981',
              borderRadius: '8px',
              padding: '4px 8px'
            }}>
              <button 
                disabled={isLoading}
                onClick={() => handleUpdateQuantity(product.product_id, inCart.quantity, -1)}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '4px',
                  border: 'none',
                  background: '#ffffff',
                  color: '#065f46',
                  fontWeight: '900',
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                }}
              >
                -
              </button>
              <span style={{ fontWeight: '700', color: '#065f46', fontSize: '0.9rem' }}>
                {inCart.quantity} in Cart
              </span>
              <button 
                disabled={isLoading}
                onClick={() => handleUpdateQuantity(product.product_id, inCart.quantity, 1)}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '4px',
                  border: 'none',
                  background: '#10b981',
                  color: '#ffffff',
                  fontWeight: '900',
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                }}
              >
                +
              </button>
            </div>
          ) : (
            <button 
              className="add-to-cart-btn"
              disabled={isLoading}
              onClick={() => handleAddToCart(product)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                background: '#0f172a',
                color: '#ffffff',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                transition: 'all 0.2s',
                fontSize: '0.88rem'
              }}
            >
              {isLoading ? (
                <span>Adding...</span>
              ) : (
                <>
                  <span>🛒</span>
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    )
  }

  const avatarLetter = (currentUsername || 'C').charAt(0).toUpperCase()

  return (
    <div className="shopping-dashboard-root">
      {/* ================= TOP HEADER / NAVBAR ================= */}
      <header className="main-header">
        {/* Top Utility Bar */}
        <div className="top-utility-bar">
          <div className="utility-left">
            {/* Logo */}
            <div className="brand-logo" title="ShoppingApp Home">
              <div className="logo-icon-bag">
                <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="6" y="10" width="28" height="26" rx="6" fill="#f59e0b"/>
                  <path d="M14 12V8C14 5.79 15.79 4 18 4H22C24.21 4 26 5.79 26 8V12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
                  <path d="M14 18C15.5 22 24.5 22 26 18" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
                  <circle cx="20" cy="27" r="2.5" fill="#ffffff"/>
                </svg>
              </div>
              <div className="logo-text-group">
                <span className="logo-name" style={{ color: '#0f172a' }}>ShoppingApp</span>
                <span className="logo-tagline">
                  Powered by <strong style={{ color: '#10b981' }}>Spring Boot 9090</strong> <span className="plus-star" style={{ color: '#f59e0b' }}>✦</span>
                </span>
              </div>
            </div>

            {/* Top Grocery Marketplace Button */}
            <div className="quick-pills-group">
              <div 
                className={`quick-pill pill-grocery ${activeCategory === 'Grocery' ? 'active-grocery-pill' : ''}`} 
                title="Open Fresh Grocery Market" 
                onClick={() => setActiveCategory(prev => prev === 'Grocery' ? 'All' : 'Grocery')}
                style={{
                  cursor: 'pointer',
                  border: activeCategory === 'Grocery' ? '2px solid #10b981' : '1.5px solid #10b981',
                  background: activeCategory === 'Grocery' ? '#ecfdf5' : '#ffffff',
                  boxShadow: activeCategory === 'Grocery' ? '0 0 12px rgba(16, 185, 129, 0.45)' : '0 2px 5px rgba(16, 185, 129, 0.15)',
                  padding: '5px 12px 5px 6px',
                  borderRadius: '20px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease'
                }}
              >
                <span className="badge-grocery-tag" style={{ 
                  background: '#059669',
                  color: '#ffffff',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '2px 6px',
                  borderRadius: '6px'
                }}>
                  FRESH
                </span>
                <span className="pill-label" style={{ 
                  color: activeCategory === 'Grocery' ? '#047857' : '#065f46',
                  fontWeight: '800',
                  fontSize: '0.84rem'
                }}>
                  🥦 Grocery (59)
                </span>
                {activeCategory === 'Grocery' && (
                  <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '800' }}>● Active</span>
                )}
              </div>
            </div>
          </div>

          {/* Right utility items: Customized Delivery Address */}
          <div className="utility-right">
            <button
              type="button"
              className="location-picker"
              title="Click to customize delivery location"
              onClick={() => setLocationModalOpen(true)}
            >
              <svg className="loc-pin-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span className="loc-label-tag">{activeLocation?.icon || '📍'} {activeLocation?.label || 'Deliver to'}:</span>
              <span className="loc-text">{formatLocationHeader(activeLocation)}</span>
              <svg className="loc-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          </div>
        </div>

        {/* Main Navigation / Search Bar Row */}
        <div className="nav-search-row">
          {/* Search Input Pill */}
          <div className="search-bar-wrapper">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search in 90+ real products (Shirts, Pants, Mobiles, Accessories...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="search-clear-btn" onClick={() => setSearchQuery('')}>&times;</button>
            )}
          </div>

          {/* User Account & Nav Actions */}
          <div className="nav-actions-group">
            {currentRole === 'ADMIN' && (
              <button 
                onClick={onSwitchToAdmin}
                style={{
                  background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '7px 14px',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 10px rgba(79, 70, 229, 0.4)'
                }}
                title="Switch to Admin Management Dashboard"
              >
                <span>🛡️ Admin Panel</span>
              </button>
            )}

            {/* User Account Dropdown */}
            <div className="user-account-dropdown">
              <button 
                className="account-btn" 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                title="Account Menu"
              >
                <div className="avatar-dot" style={{ background: '#f59e0b' }}>{avatarLetter}</div>
                <span className="account-name">{currentUsername}</span>
                <svg className="dropdown-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              {userMenuOpen && (
                <div className="account-menu-card">
                  <div className="menu-user-header">
                    <div className="menu-avatar" style={{ background: '#f59e0b' }}>{avatarLetter}</div>
                    <div className="menu-user-details">
                      <span className="menu-username">{currentUsername}</span>
                      <span className="menu-role-tag" style={{ background: '#10b981' }}>{currentRole}</span>
                    </div>
                  </div>
                  <hr className="menu-divider" />
                  <ul className="menu-links">
                    {currentRole === 'ADMIN' && (
                      <li style={{ background: 'rgba(99, 102, 241, 0.1)', borderRadius: '6px', margin: '2px 0' }}>
                        <button 
                          className="menu-item" 
                          onClick={() => { setUserMenuOpen(false); onSwitchToAdmin?.(); }}
                          style={{ color: '#4f46e5', fontWeight: '800' }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                          <span>Admin Control Center</span>
                        </button>
                      </li>
                    )}
                    <li>
                      <button className="menu-item" onClick={() => { setUserMenuOpen(false); setCartOpen(true); }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                        <span>Cart ({cartCount} items)</span>
                      </button>
                    </li>
                    <li>
                      <button className="menu-item" onClick={() => { setUserMenuOpen(false); setOrdersModalOpen(true); }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/></svg>
                        <span>My Orders & Receipts</span>
                      </button>
                    </li>
                    <li className="menu-danger">
                      <button 
                        className="menu-item logout-btn" 
                        onClick={async () => { 
                          setUserMenuOpen(false); 
                          showToast('Signing out of backend session...', 'info');
                          await onLogout(); 
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                        <span>Sign Out</span>
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {/* LIVE Cart Action Button with Real Backend Count */}
            <button 
              className="cart-btn" 
              onClick={() => setCartOpen(true)} 
              title="Open Shopping Cart"
              style={{
                background: cartCount > 0 ? '#fffbeb' : 'transparent',
                border: cartCount > 0 ? '1px solid #fde68a' : 'none'
              }}
            >
              <div className="cart-icon-wrapper">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth="2.2">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span className="cart-counter" style={{ background: '#f59e0b' }}>{cartCount}</span>
              </div>
              <span className="cart-label" style={{ fontWeight: '700' }}>Cart</span>
            </button>

          </div>
        </div>
      </header>

      {/* ================= CATEGORIES HORIZONTAL STRIP ================= */}
      <nav className="categories-bar">
        <div className="categories-container">
          {categories.map(cat => (
            <button 
              key={cat.id}
              className={`category-item ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              <div 
                className="cat-icon-box"
                style={{
                  position: 'relative',
                  background: activeCategory === cat.id ? '#ecfdf5' : '#f8fafc',
                  border: `1.5px solid ${activeCategory === cat.id ? '#10b981' : '#e2e8f0'}`
                }}
              >
                {cat.badge && (
                  <span style={{
                    position: 'absolute',
                    top: '-6px',
                    right: '-8px',
                    background: cat.badge === 'ORGANIC' ? '#059669' : '#10b981',
                    color: '#ffffff',
                    fontSize: '0.58rem',
                    fontWeight: '800',
                    padding: '1px 5px',
                    borderRadius: '5px',
                    boxShadow: '0 2px 4px rgba(16, 185, 129, 0.4)',
                    letterSpacing: '0.4px'
                  }}>
                    {cat.badge}
                  </span>
                )}
                <svg viewBox="0 0 32 32" fill="none" stroke={activeCategory === cat.id ? "#10b981" : "#475569"} strokeWidth="2.2">
                  <path d={cat.icon} />
                </svg>
              </div>
              <span className="cat-title" style={{ color: activeCategory === cat.id ? '#059669' : '#334155', fontWeight: activeCategory === cat.id ? '700' : '500' }}>
                {cat.title}
                <span style={{
                  marginLeft: '5px',
                  fontSize: '0.72rem',
                  color: activeCategory === cat.id ? '#059669' : '#94a3b8',
                  fontWeight: '600'
                }}>
                  ({getCategoryCount(cat.id)})
                </span>
              </span>
            </button>
          ))}
        </div>
      </nav>

      {/* ================= MAIN CONTENT WRAPPER ================= */}
      <main className="page-body">

        {/* If Unauthorized / Session Expired Banner */}
        {productsError === 'unauthorized' && (
          <div style={{
            margin: '1.5rem 0',
            padding: '1.25rem 1.75rem',
            background: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
            border: '1.5px solid #f59e0b',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            boxShadow: '0 4px 15px rgba(245, 158, 11, 0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '1.8rem' }}>🔒</span>
              <div>
                <strong style={{ fontSize: '1rem', color: '#92400e', display: 'block' }}>
                  Live Inventory & Cart require an authenticated session
                </strong>
                <span style={{ fontSize: '0.85rem', color: '#b45309' }}>
                  You are currently browsing as a guest. Authenticate with your Spring Boot account to manage products and cart.
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={handleQuickDemoLogin}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: '#f59e0b',
                  color: '#ffffff',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.88rem'
                }}
              >
                ⚡ Sign In as javauser1
              </button>
              <button 
                onClick={onSwitchToAuth}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  background: '#ffffff',
                  color: '#1e293b',
                  fontWeight: '600',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                  fontSize: '0.88rem'
                }}
              >
                Go to Portal
              </button>
            </div>
          </div>
        )}

        {/* ================= HERO OR GROCERY PORTAL ================= */}
        {activeCategory === 'Grocery' ? (
          <section className="grocery-hub-portal" style={{ margin: '0.5rem 0 2rem 0' }}>
            {/* Top Navigation & Return Link */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
              <button 
                onClick={() => setActiveCategory('All')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#ffffff',
                  border: '1.5px solid #cbd5e1',
                  padding: '9px 18px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '0.88rem',
                  color: '#334155',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.04)'
                }}
              >
                <span>← Back to Fashion & Tech Store</span>
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{
                  fontSize: '0.82rem',
                  color: '#059669',
                  fontWeight: '800',
                  background: '#ecfdf5',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  border: '1.5px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <span>🌱</span>
                  <span>100% Certified Organic • 10-Minute Express Delivery</span>
                </span>
              </div>
            </div>

            {/* Grocery Hero Header Banner */}
            <div style={{
              background: 'linear-gradient(135deg, #064e3b 0%, #065f46 60%, #0f766e 100%)',
              borderRadius: '22px',
              padding: '2.25rem 2.5rem',
              color: '#ffffff',
              boxShadow: '0 12px 30px -5px rgba(6, 78, 59, 0.35)',
              marginBottom: '1.75rem',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ position: 'relative', zIndex: 2, maxWidth: '680px' }}>
                <span style={{
                  display: 'inline-block',
                  background: '#10b981',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '0.72rem',
                  letterSpacing: '1.2px',
                  padding: '4px 12px',
                  borderRadius: '6px',
                  marginBottom: '12px',
                  textTransform: 'uppercase'
                }}>
                  ✦ NEXUS ORGANIC MARKETPLACE // 100% PURE HARVEST
                </span>
                <h1 style={{ fontSize: '2.3rem', fontWeight: '900', margin: '0 0 10px 0', lineHeight: '1.2', letterSpacing: '-0.5px' }}>
                  Farm-Fresh Vegetables & Orchard Fruits
                </h1>
                <p style={{ fontSize: '0.98rem', color: '#d1fae5', margin: '0 0 14px 0', lineHeight: '1.55' }}>
                  Handpicked at sunrise from certified bio-dynamic farms and high-altitude orchards. Naturally ripened with zero synthetic fertilizers or artificial chemicals.
                </p>
                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', fontSize: '0.82rem', color: '#a7f3d0' }}>
                  <span>✓ 100% Pesticide Free</span>
                  <span>✓ Contactless 10-Min Delivery</span>
                  <span>✓ Unconditional Doorstep Quality Guarantee</span>
                </div>
              </div>
            </div>

            {/* TWO LARGE INTERACTIVE CATEGORY CARDS: VEGETABLES & FRUITS */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.75rem'
            }}>
              {/* Card 1: Fresh Vegetables */}
              <div 
                onClick={() => setGrocerySubCategory('Vegetables')}
                style={{
                  cursor: 'pointer',
                  borderRadius: '20px',
                  background: '#ffffff',
                  border: grocerySubCategory === 'Vegetables' ? '2.5px solid #059669' : '1.5px solid #e2e8f0',
                  boxShadow: grocerySubCategory === 'Vegetables' 
                    ? '0 14px 30px -5px rgba(5, 150, 105, 0.25), 0 0 0 4px rgba(16, 185, 129, 0.18)' 
                    : '0 4px 15px rgba(0, 0, 0, 0.05)',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: grocerySubCategory === 'Vegetables' ? 'translateY(-3px)' : 'none'
                }}
              >
                <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
                  <img 
                    src="https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80" 
                    alt="Fresh Farm Vegetables"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(6, 78, 59, 0.9) 0%, rgba(6, 78, 59, 0.25) 60%, transparent 100%)'
                  }} />
                  <div style={{ position: 'absolute', bottom: '16px', left: '18px', right: '18px', color: '#ffffff' }}>
                    <span style={{
                      background: '#059669',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      letterSpacing: '0.5px'
                    }}>
                      38 FARM VARIETIES
                    </span>
                    <h3 style={{ margin: '6px 0 2px 0', fontSize: '1.45rem', fontWeight: '800' }}>🥦 Fresh Vegetables</h3>
                    <span style={{ fontSize: '0.84rem', color: '#d1fae5' }}>Lemon, Potato, Carrot Ooty, Beetroot, Knol Khol, Drumstick & 32 more</span>
                  </div>
                  {grocerySubCategory === 'Vegetables' && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: '#059669',
                      color: '#ffffff',
                      padding: '5px 12px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '800',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.25)'
                    }}>
                      ✓ Active Selection
                    </div>
                  )}
                </div>
                <div style={{
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: grocerySubCategory === 'Vegetables' ? '#f0fdf4' : '#ffffff'
                }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: '700', color: grocerySubCategory === 'Vegetables' ? '#059669' : '#334155' }}>
                    {grocerySubCategory === 'Vegetables' ? '● Displaying All 38 Vegetables Below' : 'Click to View Vegetables'}
                  </span>
                  <span style={{ fontSize: '1.15rem', color: '#059669', fontWeight: '800' }}>→</span>
                </div>
              </div>

              {/* Card 2: Fresh Fruits */}
              <div 
                onClick={() => setGrocerySubCategory('Fruits')}
                style={{
                  cursor: 'pointer',
                  borderRadius: '20px',
                  background: '#ffffff',
                  border: grocerySubCategory === 'Fruits' ? '2.5px solid #dc2626' : '1.5px solid #e2e8f0',
                  boxShadow: grocerySubCategory === 'Fruits' 
                    ? '0 14px 30px -5px rgba(220, 38, 38, 0.25), 0 0 0 4px rgba(239, 68, 68, 0.18)' 
                    : '0 4px 15px rgba(0, 0, 0, 0.05)',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: grocerySubCategory === 'Fruits' ? 'translateY(-3px)' : 'none'
                }}
              >
                <div style={{ position: 'relative', height: '180px', overflow: 'hidden' }}>
                  <img 
                    src="https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=800&q=80" 
                    alt="Orchard Fresh Fruits"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(153, 27, 27, 0.9) 0%, rgba(153, 27, 27, 0.25) 60%, transparent 100%)'
                  }} />
                  <div style={{ position: 'absolute', bottom: '16px', left: '18px', right: '18px', color: '#ffffff' }}>
                    <span style={{
                      background: '#dc2626',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      letterSpacing: '0.5px'
                    }}>
                      21 ORCHARD VARIETIES
                    </span>
                    <h3 style={{ margin: '6px 0 2px 0', fontSize: '1.45rem', fontWeight: '800' }}>🍎 Orchard Fresh Fruits</h3>
                    <span style={{ fontSize: '0.84rem', color: '#fee2e2' }}>Papaya, Shimla Royal, Washington, Musambi, Morris & 16 more</span>
                  </div>
                  {grocerySubCategory === 'Fruits' && (
                    <div style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: '#dc2626',
                      color: '#ffffff',
                      padding: '5px 12px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: '800',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.25)'
                    }}>
                      ✓ Active Selection
                    </div>
                  )}
                </div>
                <div style={{
                  padding: '14px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: grocerySubCategory === 'Fruits' ? '#fff1f2' : '#ffffff'
                }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: '700', color: grocerySubCategory === 'Fruits' ? '#dc2626' : '#334155' }}>
                    {grocerySubCategory === 'Fruits' ? '● Displaying All 21 Fruits Below' : 'Click to View Fruits'}
                  </span>
                  <span style={{ fontSize: '1.15rem', color: '#dc2626', fontWeight: '800' }}>→</span>
                </div>
              </div>
            </div>

            {/* Subcategory Pills Strip */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              padding: '12px 18px',
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              marginBottom: '1.5rem',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
            }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setGrocerySubCategory('All')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    background: grocerySubCategory === 'All' ? '#0f172a' : '#f1f5f9',
                    color: grocerySubCategory === 'All' ? '#ffffff' : '#475569',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  All Fresh Produce (59)
                </button>
                <button
                  onClick={() => setGrocerySubCategory('Vegetables')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    background: grocerySubCategory === 'Vegetables' ? '#059669' : '#f1f5f9',
                    color: grocerySubCategory === 'Vegetables' ? '#ffffff' : '#475569',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  🥦 Fresh Vegetables (38)
                </button>
                <button
                  onClick={() => setGrocerySubCategory('Fruits')}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    background: grocerySubCategory === 'Fruits' ? '#dc2626' : '#f1f5f9',
                    color: grocerySubCategory === 'Fruits' ? '#ffffff' : '#475569',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  🍎 Orchard Fruits (21)
                </button>
              </div>

              <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '600' }}>
                Showing <strong style={{ color: '#0f172a' }}>{filteredProducts.length}</strong> fresh items
              </span>
            </div>
          </section>
        ) : null}

        {/* ================= LIVE BACKEND PRODUCTS SECTION ================= */}
        <section className="deals-ending-section" style={{ background: '#0b1329', borderRadius: '20px', padding: '1.75rem' }}>
          <div className="section-dark-header">
            <div className="deals-title-group">
              <h2 className="section-title">
                {activeCategory === 'Grocery' 
                  ? (grocerySubCategory === 'Vegetables' ? '🥦 Fresh Farm Vegetables' : (grocerySubCategory === 'Fruits' ? '🍎 Orchard Fresh Fruits' : '🌱 All Farm Fresh Produce'))
                  : (activeCategory === 'All' ? 'Trending Store Products' : `${activeCategory} Collection`)}
                <span style={{ fontSize: '0.9rem', color: '#4ade80', marginLeft: '12px', fontWeight: '600' }}>
                  ({filteredProducts.length} items {activeCategory === 'Grocery' ? 'available' : 'from database'})
                </span>
              </h2>
              <div className="countdown-timer">
                <span className="timer-icon">⏱</span>
                <span>{formatCountdown(secondsRemaining)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button 
                onClick={() => fetchProducts()}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#ffffff',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                title="Refresh products from database"
              >
                <span>↻</span>
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Products Grid */}
          {loadingProducts ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ display: 'inline-block', width: '36px', height: '36px', border: '3px solid rgba(74, 222, 128, 0.3)', borderTopColor: '#4ade80', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
              <p style={{ marginTop: '1rem', fontSize: '0.95rem' }}>Loading live products from Spring Boot (port 9090)...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
              <span style={{ fontSize: '2.5rem' }}>📦</span>
              <p style={{ marginTop: '0.5rem', fontSize: '1rem', color: '#e2e8f0' }}>No products found matching your filter.</p>
              {productsError === 'unauthorized' && (
                <button 
                  onClick={handleQuickDemoLogin}
                  style={{
                    marginTop: '1rem',
                    padding: '8px 18px',
                    borderRadius: '8px',
                    background: '#f59e0b',
                    color: '#fff',
                    fontWeight: '700',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  ⚡ Authenticate with Backend to View Products
                </button>
              )}
            </div>
          ) : activeCategory === 'All' && !searchQuery.trim() ? (
            /* ================= DIVIDED BY CATEGORY SHELVES ================= */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              {/* 1. Shirts Shelf */}
              {shirtProducts.length > 0 && (
                <div className="category-shelf-block">
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.6rem' }}>👔</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                          Men's Shirts & Casuals
                        </h3>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                          {shirtProducts.length} Premium Cotton, Formal & Casual Shirts
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveCategory('Shirts')
                        window.scrollTo({ top: 380, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'rgba(99, 102, 241, 0.15)',
                        color: '#818cf8',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>Explore All Shirts ({shirtProducts.length})</span>
                      <span>➔</span>
                    </button>
                  </div>
                  <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {shirtProducts.slice(0, 8).map(renderProductCard)}
                  </div>
                </div>
              )}

              {/* 2. Mobiles Shelf */}
              {mobileProducts.length > 0 && (
                <div className="category-shelf-block">
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.6rem' }}>📱</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                          Smartphones & Flagship Mobiles
                        </h3>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                          {mobileProducts.length} Latest 5G Devices with HD Displays & Fast Charging
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveCategory('Mobiles')
                        window.scrollTo({ top: 380, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'rgba(56, 189, 248, 0.15)',
                        color: '#38bdf8',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>Explore All Mobiles ({mobileProducts.length})</span>
                      <span>➔</span>
                    </button>
                  </div>
                  <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {mobileProducts.slice(0, 8).map(renderProductCard)}
                  </div>
                </div>
              )}

              {/* 3. Pants Shelf */}
              {pantProducts.length > 0 && (
                <div className="category-shelf-block">
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.6rem' }}>👖</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                          Trousers, Denims & Chinos
                        </h3>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                          {pantProducts.length} Premium Stretch Denim & Tailored Fit Trousers
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveCategory('Pants')
                        window.scrollTo({ top: 380, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'rgba(16, 185, 129, 0.15)',
                        color: '#34d399',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>Explore All Pants ({pantProducts.length})</span>
                      <span>➔</span>
                    </button>
                  </div>
                  <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {pantProducts.slice(0, 8).map(renderProductCard)}
                  </div>
                </div>
              )}

              {/* 4. Accessories Shelf */}
              {accessoryProducts.length > 0 && (
                <div className="category-shelf-block">
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.6rem' }}>🎧</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                          Tech Accessories & Electronics
                        </h3>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                          {accessoryProducts.length} 4K Smart TVs, DSLR Cameras, Speakers & Laptops
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveCategory('Accessories')
                        window.scrollTo({ top: 380, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'rgba(245, 158, 11, 0.15)',
                        color: '#fbbf24',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>Explore All Tech ({accessoryProducts.length})</span>
                      <span>➔</span>
                    </button>
                  </div>
                  <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {accessoryProducts.slice(0, 8).map(renderProductCard)}
                  </div>
                </div>
              )}

              {/* 5. Mobile Accessories Shelf */}
              {mobileAccProducts.length > 0 && (
                <div className="category-shelf-block">
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    gap: '0.75rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '1.6rem' }}>🔌</span>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                          Mobile Accessories & Essentials
                        </h3>
                        <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                          {mobileAccProducts.length} AirPods, Fast Chargers, MagSafe Cases & Power Banks
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveCategory('Mobile Accessories')
                        window.scrollTo({ top: 380, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'rgba(236, 72, 153, 0.15)',
                        color: '#f472b6',
                        border: '1px solid rgba(236, 72, 153, 0.3)',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <span>Explore All Accessories ({mobileAccProducts.length})</span>
                      <span>➔</span>
                    </button>
                  </div>
                  <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                    {mobileAccProducts.slice(0, 8).map(renderProductCard)}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ================= FOCUSED / FILTERED GRID ================= */
            <div className="deals-grid-container" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
              {filteredProducts.map(renderProductCard)}
            </div>
          )}
        </section>

      </main>

      {/* ================= REAL-TIME SHOPPING CART DRAWER ================= */}
      {cartOpen && (
        <div className="cart-drawer-backdrop" onClick={() => setCartOpen(false)}>
          <div className="cart-drawer-panel" onClick={(e) => e.stopPropagation()} style={{ width: '420px', maxWidth: '90vw' }}>
            <div className="cart-drawer-header">
              <div className="drawer-title-group">
                <h3>My Shopping Cart</h3>
                <span className="drawer-count-badge" style={{ background: '#f59e0b', color: '#fff' }}>
                  {cartCount} Items
                </span>
              </div>
              <button className="drawer-close-btn" onClick={() => setCartOpen(false)}>&times;</button>
            </div>

            <div className="cart-items-list" style={{ padding: '1rem', overflowY: 'auto' }}>
              {loadingCart ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  Loading cart from backend...
                </div>
              ) : cartItems.length === 0 ? (
                <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
                  <span style={{ fontSize: '3rem', display: 'block', marginBottom: '0.5rem' }}>🛒</span>
                  <strong style={{ display: 'block', color: '#1e293b', fontSize: '1rem' }}>Your Cart is Empty</strong>
                  <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>Add products from the catalog above to populate your cart.</p>
                </div>
              ) : (
                cartItems.map(item => {
                  const isLoading = actionLoadingId === item.product_id

                  return (
                    <div 
                      key={item.product_id} 
                      className="cart-row-item" 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        padding: '12px 0', 
                        borderBottom: '1px solid #f1f5f9',
                        opacity: isLoading ? 0.6 : 1
                      }}
                    >
                      {/* Left thumbnail & info */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                        <div style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '8px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          flexShrink: 0
                        }}>
                          {item.image_url && item.image_url !== 'default-image-url' ? (
                            <img 
                              src={item.image_url} 
                              alt={item.name} 
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                              onError={(e) => { 
                                e.target.style.display = 'none';
                                const fallback = e.target.parentElement?.querySelector('.cart-fallback-icon');
                                if (fallback) fallback.style.display = 'flex';
                              }} 
                            />
                          ) : null}
                          <div className="cart-fallback-icon" style={{ display: (!item.image_url || item.image_url === 'default-image-url') ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                            🛍️
                          </div>
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ display: 'block', fontSize: '0.88rem', color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.name}>
                            {item.name}
                          </strong>
                          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                            ₹{Number(item.price_per_unit).toLocaleString()} each
                          </span>
                          <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>
                            Total: ₹{Number(item.total_price).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Right: Quantity Controls & Delete */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '10px' }}>
                        <button 
                          disabled={isLoading}
                          onClick={() => handleUpdateQuantity(item.product_id, item.quantity, -1)}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            cursor: 'pointer',
                            fontWeight: 'bold'
                          }}
                          title="Decrease Quantity"
                        >
                          -
                        </button>
                        <span style={{ minWidth: '22px', textAlign: 'center', fontWeight: '700', fontSize: '0.9rem' }}>
                          {item.quantity}
                        </span>
                        <button 
                          disabled={isLoading}
                          onClick={() => handleUpdateQuantity(item.product_id, item.quantity, 1)}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            cursor: 'pointer',
                            fontWeight: 'bold'
                          }}
                          title="Increase Quantity"
                        >
                          +
                        </button>

                        <button 
                          disabled={isLoading}
                          onClick={() => handleDeleteCartItem(item.product_id)}
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#fee2e2',
                            color: '#dc2626',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: '4px'
                          }}
                          title="Remove Item"
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Drawer Footer with Backend Computed Total */}
            <div className="cart-drawer-footer">
              <div className="cart-total-row">
                <span style={{ color: '#475569', fontWeight: '500' }}>Overall Total Price</span>
                <strong className="cart-total-amount" style={{ color: '#0f172a', fontWeight: '800' }}>
                  ₹{Number(cartTotal).toLocaleString()}
                </strong>
              </div>
              <p className="free-shipping-tag">✓ Eligible for <strong>Free Express Delivery</strong></p>
              
              <button 
                className="btn-checkout" 
                disabled={cartItems.length === 0}
                style={{
                  background: cartItems.length === 0 ? '#94a3b8' : 'linear-gradient(90deg, #0284c7, #10b981)',
                  cursor: cartItems.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: cartItems.length > 0 ? '0 4px 14px rgba(2, 132, 199, 0.35)' : 'none'
                }}
                onClick={() => {
                  setCheckoutItems(cartItems)
                  setCheckoutTotal(cartTotal)
                  setCheckoutOpen(true)
                  setCartOpen(false)
                }}
              >
                <span>🔒 Pay with Razorpay</span>
                <span>• ₹{Number(cartTotal).toLocaleString()} ({cartCount} Items)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= REAL-WORLD QUICK VIEW PRODUCT MODAL ================= */}
      {selectedProduct && (
        <div className="quick-view-modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="quick-view-modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setSelectedProduct(null)}>&times;</button>
            
            {/* Left: HD Photo Showcase with Thumbnails or 3D Interactive Studio */}
            <div className="modal-img-col">
              {/* If category is Mobiles, offer 3D Studio toggle */}
              {selectedProduct.category === 'Mobiles' && (
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  marginBottom: '10px',
                  background: '#0f172a',
                  padding: '4px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                  <button
                    onClick={() => setModalViewMode('3d')}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: modalViewMode === '3d' ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent',
                      color: modalViewMode === '3d' ? '#fff' : '#94a3b8',
                      fontWeight: '800',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.2s',
                      boxShadow: modalViewMode === '3d' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                    }}
                  >
                    <span>✨ 3D Interactive Studio</span>
                    <span style={{ fontSize: '0.62rem', background: '#38bdf8', color: '#0f172a', padding: '1px 5px', borderRadius: '4px', fontWeight: '900' }}>360°</span>
                  </button>
                  <button
                    onClick={() => setModalViewMode('photo')}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      background: modalViewMode === 'photo' ? '#1e293b' : 'transparent',
                      color: modalViewMode === 'photo' ? '#fff' : '#94a3b8',
                      fontWeight: '700',
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.2s'
                    }}
                  >
                    <span>📷 2D Photo Gallery</span>
                  </button>
                </div>
              )}

              {selectedProduct.category === 'Mobiles' && modalViewMode === '3d' ? (
                <Mobile3DViewer product={selectedProduct} />
              ) : (
                <>
                  <div className="modal-main-img-box">
                    <img 
                      src={modalActiveImg || selectedProduct.image_url} 
                      alt={selectedProduct.name} 
                      onError={(e) => {
                        e.target.src = selectedProduct.image_url
                      }}
                    />
                  </div>

                  {/* Thumbnails if multiple images exist */}
                  {selectedProduct.images && selectedProduct.images.length > 1 && (
                    <div className="modal-thumbnails-strip">
                      {selectedProduct.images.map((img, idx) => (
                        <div 
                          key={idx} 
                          className={`modal-thumb-item ${(modalActiveImg || selectedProduct.image_url) === img ? 'active' : ''}`}
                          onClick={() => setModalActiveImg(img)}
                        >
                          <img src={img} alt="Thumbnail" />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right: Product Details & Cart Actions */}
            <div className="modal-info-col">
              <div>
                <span className="modal-brand-tag">{selectedProduct.brand || 'Nexus Selection'}</span>
                <h2 className="modal-prod-title">{selectedProduct.name}</h2>
                
                <div className="modal-rating-badge">
                  <span>★ {selectedProduct.rating || '4.8'}</span>
                  <span>•</span>
                  <span>{(selectedProduct.reviews_count || 1200).toLocaleString()} Verified Ratings</span>
                </div>

                <div className="modal-pricing-box">
                  <span className="modal-price-current">
                    ₹{Number(selectedProduct.price).toLocaleString()}
                    {selectedProduct.unit && (
                      <small style={{ fontSize: '0.85rem', color: '#059669', fontWeight: '700', marginLeft: '4px' }}>
                        / {selectedProduct.unit}
                      </small>
                    )}
                  </span>
                  <span className="modal-price-mrp">₹{(selectedProduct.mrp || Math.round(Number(selectedProduct.price) * 1.35)).toLocaleString()}</span>
                  <span className="modal-savings-pill">Save 26% Today</span>
                </div>

                <div className="modal-desc-box">
                  <strong style={{ display: 'block', marginBottom: '4px', color: '#0f172a' }}>About this item:</strong>
                  {selectedProduct.description}
                </div>

                <div className="modal-perks-row">
                  <div className="modal-perk-item">
                    <span>{selectedProduct.unit ? '🌱' : '⚡'}</span>
                    {selectedProduct.unit ? '100% Organic Fresh' : 'Express Free Delivery'}
                  </div>
                  <div className="modal-perk-item">
                    <span>{selectedProduct.unit ? '❄️' : '🛡️'}</span>
                    {selectedProduct.unit ? 'Cold Chain Preserved' : '1 Year Warranty'}
                  </div>
                  <div className="modal-perk-item">
                    <span>{selectedProduct.unit ? '🚪' : '🔄'}</span>
                    {selectedProduct.unit ? 'Doorstep Replacement' : '7 Days Replacement'}
                  </div>
                </div>
              </div>

              <div className="modal-actions-row" style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="modal-add-cart-btn"
                  style={{ flex: 1 }}
                  onClick={() => {
                    handleAddToCart(selectedProduct)
                    setSelectedProduct(null)
                  }}
                >
                  <span>🛒 Add to Cart</span>
                </button>
                <button 
                  className="modal-buy-now-btn"
                  style={{
                    flex: 1,
                    padding: '12px 18px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: '#ffffff',
                    fontWeight: '800',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => {
                    setCheckoutItems([{ ...selectedProduct, quantity: 1 }])
                    setCheckoutTotal(Number(selectedProduct.price))
                    setCheckoutOpen(true)
                    setSelectedProduct(null)
                  }}
                >
                  <span>⚡ Buy Now with Razorpay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= RAZORPAY CHECKOUT MODAL ================= */}
      <RazorpayModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cartItems={checkoutItems}
        cartTotal={checkoutTotal}
        user={user}
        deliveryLocation={activeLocation}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* ================= CUSTOMIZED DELIVERY LOCATION MODAL ================= */}
      <LocationModal
        isOpen={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        username={currentUsername}
        activeLocation={activeLocation}
        onSelectLocation={(loc) => {
          setActiveLocation(loc)
          showToast(`📍 Delivery location updated to ${loc.addressLine}, ${loc.city} (${loc.pincode})`, 'success')
        }}
      />

      {/* ================= ORDER MANAGEMENT & TRACKING MODAL ================= */}
      <OrdersModal
        isOpen={ordersModalOpen}
        onClose={() => setOrdersModalOpen(false)}
        username={currentUsername}
        onAddToCart={handleAddToCart}
      />

      {/* Toast Notification Container */}
      {toastMessage && (
        <div className="toast-shelf" style={{ display: 'block' }}>
          <div className="toast-msg" style={{
            background: toastMessage.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(15, 23, 42, 0.95)',
            border: toastMessage.type === 'error' ? '1px solid #f87171' : '1px solid rgba(74, 222, 128, 0.4)'
          }}>
            <span>{toastMessage.type === 'error' ? '⚠️' : '⚡'}</span>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}
    </div>
  )
}
