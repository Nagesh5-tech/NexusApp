import React, { useState, useEffect, useCallback } from 'react'
import { enhanceProduct } from '../data/trendingProducts'
import '../styles/admin.css'

const BACKEND_URL = ''

export default function AdminDashboard({ user, onLogout, onSwitchToStore }) {
  const currentUsername = user?.username || (() => {
    try {
      const saved = sessionStorage.getItem('nexus_auth_session') || localStorage.getItem('nexus_auth_session')
      return saved ? JSON.parse(saved).username : ''
    } catch {
      return ''
    }
  })()

  // Navigation tab
  const [activeTab, setActiveTab] = useState('business') // 'business' | 'products' | 'users'

  // Toast notifications
  const [toast, setToast] = useState(null)
  const showToast = (message, type = 'info') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3800)
  }

  // ========================================================
  // 1. BUSINESS INTELLIGENCE STATE & HANDLERS
  // ========================================================
  const [timeframeMode, setTimeframeMode] = useState('overall') // 'overall' | 'daily' | 'monthly' | 'yearly'
  const [loadingBusiness, setLoadingBusiness] = useState(false)
  const [businessData, setBusinessData] = useState({
    totalRevenue: 0,
    categorySales: {}
  })

  // Date/Time controls
  const todayStr = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(todayStr)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const fetchBusinessReport = useCallback(async (mode = timeframeMode) => {
    setLoadingBusiness(true)
    try {
      let endpoint = `${BACKEND_URL}/admin/business/overall`

      if (mode === 'daily') {
        endpoint = `${BACKEND_URL}/admin/business/daily?date=${selectedDate}`
      } else if (mode === 'monthly') {
        endpoint = `${BACKEND_URL}/admin/business/monthly?month=${selectedMonth}&year=${selectedYear}`
      } else if (mode === 'yearly') {
        endpoint = `${BACKEND_URL}/admin/business/yearly?year=${selectedYear}`
      }

      const res = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      })

      if (res.ok) {
        const data = await res.json()
        setBusinessData({
          totalRevenue: Number(data.totalRevenue || 0),
          categorySales: data.categorySales || {}
        })
      } else if (res.status === 401) {
        showToast('Your admin session has expired. Please sign in again.', 'error')
        setTimeout(() => onLogout?.(), 1600)
      } else if (res.status === 403) {
        showToast('Forbidden: Admin access required. Please login with role ADMIN.', 'error')
      } else {
        const errorText = await res.text()
        showToast(`Failed to load business report (${res.status}): ${errorText}`, 'error')
      }
    } catch (err) {
      showToast('Network error connecting to http://localhost:9090', 'error')
    } finally {
      setLoadingBusiness(false)
    }
  }, [timeframeMode, selectedDate, selectedMonth, selectedYear])

  useEffect(() => {
    if (activeTab === 'business') {
      fetchBusinessReport(timeframeMode)
    }
  }, [activeTab, timeframeMode, fetchBusinessReport])

  // Calculated metrics
  const totalUnitsSold = Object.values(businessData.categorySales).reduce((acc, qty) => acc + qty, 0)
  const sortedCategories = Object.entries(businessData.categorySales).sort((a, b) => b[1] - a[1])
  const topCategory = sortedCategories.length > 0 ? sortedCategories[0][0] : 'N/A'

  // ========================================================
  // 2. PRODUCT MANAGEMENT STATE & HANDLERS
  // ========================================================
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '1',
    imageUrl: ''
  })
  const [submittingProduct, setSubmittingProduct] = useState(false)

  // Live Database Catalog State
  const [catalogProducts, setCatalogProducts] = useState([])
  const [loadingCatalog, setLoadingCatalog] = useState(false)
  const [catalogSearch, setCatalogSearch] = useState('')
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('All')
  const [catalogSortOrder, setCatalogSortOrder] = useState('newest') // 'newest' | 'oldest' | 'price-asc' | 'price-desc'

  // Delete product state
  const [deleteProductId, setDeleteProductId] = useState('')
  const [submittingDelete, setSubmittingDelete] = useState(false)

  const fetchCatalogProducts = useCallback(async () => {
    setLoadingCatalog(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/products`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      })
      if (res.ok) {
        const data = await res.json()
        const rawList = data.products || []
        const enhanced = rawList.map(enhanceProduct).filter(Boolean)
        setCatalogProducts(enhanced)
      } else if (res.status === 401) {
        showToast('Your admin session has expired. Please sign in again.', 'error')
      }
    } catch (err) {
      console.warn('Failed to fetch admin product catalog:', err)
    } finally {
      setLoadingCatalog(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'products') {
      fetchCatalogProducts()
    }
  }, [activeTab, fetchCatalogProducts])

  const handleProductInputChange = (e) => {
    const { name, value } = e.target
    setProductForm(prev => ({ ...prev, [name]: value }))
  }

  const handleAddProduct = async (e) => {
    e.preventDefault()

    if (!productForm.name.trim()) {
      showToast('Product name is required', 'error')
      return
    }
    if (!productForm.price || Number(productForm.price) <= 0) {
      showToast('Please enter a valid price', 'error')
      return
    }
    if (!productForm.stock || Number(productForm.stock) < 0) {
      showToast('Please enter valid stock units', 'error')
      return
    }
    if (!productForm.imageUrl.trim()) {
      showToast('Product image URL cannot be empty', 'error')
      return
    }

    setSubmittingProduct(true)
    try {
      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim() || 'High quality item from Spring Boot store.',
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock, 10),
        categoryId: parseInt(productForm.categoryId, 10),
        imageUrl: productForm.imageUrl.trim()
      }

      const res = await fetch(`${BACKEND_URL}/admin/products/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      })

      if (res.status === 201 || res.ok) {
        const addedProduct = await res.json()
        showToast(`Product "${addedProduct.name}" (ID #${addedProduct.productId}) added successfully!`, 'success')
        // Automatically refresh database catalog and sort by newest so it appears at top
        setCatalogSortOrder('newest')
        fetchCatalogProducts()

        // Reset form
        setProductForm({
          name: '',
          description: '',
          price: '',
          stock: '',
          categoryId: '1',
          imageUrl: ''
        })
      } else if (res.status === 401) {
        showToast('Your admin session has expired (401). Redirecting to sign in...', 'error')
        setTimeout(() => onLogout?.(), 1600)
      } else {
        const errText = await res.text()
        showToast(`Add Product failed (${res.status}): ${errText}`, 'error')
      }
    } catch (err) {
      showToast('Network error while adding product', 'error')
    } finally {
      setSubmittingProduct(false)
    }
  }

  const executeDeleteProduct = async (idToDelete) => {
    const idVal = parseInt(idToDelete, 10)
    if (isNaN(idVal) || idVal <= 0) {
      showToast('Please enter a valid numeric Product ID', 'error')
      return
    }

    if (!window.confirm(`Are you sure you want to permanently delete Product #${idVal}?`)) {
      return
    }

    setSubmittingDelete(true)
    try {
      const res = await fetch(`${BACKEND_URL}/admin/products/delete`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ productId: idVal })
      })

      if (res.ok) {
        showToast(`Product #${idVal} deleted successfully!`, 'success')
        if (String(deleteProductId) === String(idVal)) {
          setDeleteProductId('')
        }
        fetchCatalogProducts()
      } else if (res.status === 401) {
        showToast('Your admin session has expired (401). Redirecting to sign in...', 'error')
        setTimeout(() => onLogout?.(), 1600)
      } else {
        const errText = await res.text()
        showToast(`Delete failed (${res.status}): ${errText}`, 'error')
      }
    } catch (err) {
      showToast('Network error while deleting product', 'error')
    } finally {
      setSubmittingDelete(false)
    }
  }

  const handleDeleteProduct = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    executeDeleteProduct(deleteProductId)
  }

  // ========================================================
  // 3. USER MANAGEMENT STATE & HANDLERS
  // ========================================================
  const [searchUserId, setSearchUserId] = useState('')
  const [fetchingUser, setFetchingUser] = useState(false)
  const [inspectedUser, setInspectedUser] = useState(null)

  const [modifyUserForm, setModifyUserForm] = useState({
    userId: '',
    username: '',
    email: '',
    role: 'CUSTOMER'
  })
  const [submittingUserModify, setSubmittingUserModify] = useState(false)

  const handleLookupUser = async (e) => {
    if (e) e.preventDefault()
    const uid = parseInt(searchUserId, 10)
    if (isNaN(uid) || uid <= 0) {
      showToast('Enter a valid User ID', 'error')
      return
    }

    setFetchingUser(true)
    try {
      const res = await fetch(`${BACKEND_URL}/admin/user/${uid}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      })

      if (res.ok) {
        const userData = await res.json()
        setInspectedUser(userData)
        // Pre-fill modify form
        setModifyUserForm({
          userId: userData.userId,
          username: userData.username || '',
          email: userData.email || '',
          role: userData.role || 'CUSTOMER'
        })
        showToast(`Loaded user: ${userData.username}`, 'success')
      } else if (res.status === 401) {
        showToast('Your admin session has expired (401). Redirecting to sign in...', 'error')
        setTimeout(() => onLogout?.(), 1600)
      } else if (res.status === 404) {
        showToast(`User ID #${uid} not found`, 'error')
        setInspectedUser(null)
      } else {
        const errText = await res.text()
        showToast(`User lookup failed: ${errText}`, 'error')
      }
    } catch (err) {
      showToast('Network error during user lookup', 'error')
    } finally {
      setFetchingUser(false)
    }
  }

  const handleModifyUser = async (e) => {
    e.preventDefault()
    const uid = parseInt(modifyUserForm.userId, 10)
    if (isNaN(uid) || uid <= 0) {
      showToast('User ID is required for modification', 'error')
      return
    }

    setSubmittingUserModify(true)
    try {
      const payload = {
        userId: uid,
        username: modifyUserForm.username.trim(),
        email: modifyUserForm.email.trim(),
        role: modifyUserForm.role
      }

      const res = await fetch(`${BACKEND_URL}/admin/user/modify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        const updated = await res.json()
        showToast(`User #${updated.userId} (${updated.username}) modified successfully!`, 'success')
        setInspectedUser(updated)
      } else if (res.status === 401) {
        showToast('Your admin session has expired (401). Redirecting to sign in...', 'error')
        setTimeout(() => onLogout?.(), 1600)
      } else {
        const errText = await res.text()
        showToast(`User modification failed: ${errText}`, 'error')
      }
    } catch (err) {
      showToast('Network error modifying user', 'error')
    } finally {
      setSubmittingUserModify(false)
    }
  }

  // Filtered & Sorted Catalog for Live Table
  const filteredCatalog = catalogProducts.filter(p => {
    const term = catalogSearch.toLowerCase().trim()
    const matchesSearch = !term || 
      String(p.product_id).includes(term) || 
      (p.name && p.name.toLowerCase().includes(term)) ||
      (p.description && p.description.toLowerCase().includes(term)) ||
      (p.category && p.category.toLowerCase().includes(term))

    if (!matchesSearch) return false

    if (catalogCategoryFilter === 'All') return true
    if (catalogCategoryFilter === 'Shirts') return p.category === 'Shirts'
    if (catalogCategoryFilter === 'Mobiles') return p.category === 'Mobiles'
    if (catalogCategoryFilter === 'Pants') return p.category === 'Pants'
    if (catalogCategoryFilter === 'Accessories') return p.category === 'Accessories'
    if (catalogCategoryFilter === 'Mobile Accessories') return p.category === 'Mobile Accessories'
    if (catalogCategoryFilter === 'Grocery') return p.is_grocery || p.category === 'Grocery'
    return p.category === catalogCategoryFilter
  }).sort((a, b) => {
    if (catalogSortOrder === 'newest') return (b.product_id || 0) - (a.product_id || 0)
    if (catalogSortOrder === 'oldest') return (a.product_id || 0) - (b.product_id || 0)
    if (catalogSortOrder === 'price-asc') return (Number(a.price) || 0) - (Number(b.price) || 0)
    if (catalogSortOrder === 'price-desc') return (Number(b.price) || 0) - (Number(a.price) || 0)
    return (b.product_id || 0) - (a.product_id || 0)
  })

  return (
    <div className="admin-portal-wrapper">
      {/* Toast Alert */}
      {toast && (
        <div className={`admin-toast-float ${toast.type}`}>
          <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '✕' : 'ℹ'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* ================= TOP ADMIN NAVBAR ================= */}
      <nav className="admin-navbar">
        <div className="admin-nav-brand">
          <div className="admin-brand-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="admin-brand-text">
            <h1>
              Nexus Admin Center <span className="admin-badge-pill">ADMIN</span>
            </h1>
            <span className="admin-sub-tag">
              <span className="status-dot-pulse"></span>
              Backend 9090 Connected &bull; Spring Boot 3
            </span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="admin-nav-tabs">
          <button 
            className={`admin-tab-btn ${activeTab === 'business' ? 'active' : ''}`}
            onClick={() => setActiveTab('business')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>Business Intelligence</span>
          </button>

          <button 
            className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <span>Products Hub</span>
          </button>

          <button 
            className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>User Controls</span>
          </button>
        </div>

        {/* User Actions */}
        <div className="admin-nav-actions">
          <button 
            className="btn-store-switch" 
            onClick={onSwitchToStore}
            title="Open customer-facing shopping store"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <span>Customer Store</span>
          </button>

          <div className="admin-user-chip">
            <div className="admin-avatar-mini">{currentUsername.charAt(0).toUpperCase()}</div>
            <span className="admin-name-text">{currentUsername}</span>
          </div>

          <button 
            className="btn-admin-logout"
            onClick={onLogout}
            title="Sign out of Admin Session"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* ================= MAIN CONTENT ================= */}
      <main className="admin-main-container">
        
        {/* ========================================================
            TAB 1: BUSINESS INTELLIGENCE
            ======================================================== */}
        {activeTab === 'business' && (
          <div className="admin-tab-view">
            <div className="section-header-row">
              <div className="section-title-box">
                <h2>Business Intelligence & Sales Reporting</h2>
                <p>Real-time analytics computed directly from MySQL successful orders and product category items.</p>
              </div>

              <button 
                className="btn-fetch-data" 
                onClick={() => fetchBusinessReport(timeframeMode)}
                disabled={loadingBusiness}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={loadingBusiness ? 'spin-icon' : ''}>
                  <polyline points="23 4 23 10 17 10" />
                  <polyline points="1 20 1 14 7 14" />
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                </svg>
                <span>{loadingBusiness ? 'Refreshing...' : 'Refresh Metrics'}</span>
              </button>
            </div>

            {/* Timeframe Controls Bar */}
            <div className="timeframe-controls-bar">
              <div className="timeframe-mode-buttons">
                <button 
                  className={`mode-pill-btn ${timeframeMode === 'overall' ? 'active' : ''}`}
                  onClick={() => setTimeframeMode('overall')}
                >
                  All-Time Overall
                </button>
                <button 
                  className={`mode-pill-btn ${timeframeMode === 'daily' ? 'active' : ''}`}
                  onClick={() => setTimeframeMode('daily')}
                >
                  Daily
                </button>
                <button 
                  className={`mode-pill-btn ${timeframeMode === 'monthly' ? 'active' : ''}`}
                  onClick={() => setTimeframeMode('monthly')}
                >
                  Monthly
                </button>
                <button 
                  className={`mode-pill-btn ${timeframeMode === 'yearly' ? 'active' : ''}`}
                  onClick={() => setTimeframeMode('yearly')}
                >
                  Yearly
                </button>
              </div>

              {/* Timeframe Specific Pickers */}
              <div className="timeframe-filter-inputs">
                {timeframeMode === 'daily' && (
                  <div className="admin-input-group">
                    <label>Select Date:</label>
                    <input 
                      type="date" 
                      className="admin-date-input"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                    />
                    <button 
                      className="btn-fetch-data"
                      style={{ padding: '0.45rem 0.85rem' }}
                      onClick={() => fetchBusinessReport('daily')}
                    >
                      Apply
                    </button>
                  </div>
                )}

                {timeframeMode === 'monthly' && (
                  <div className="admin-input-group">
                    <label>Month:</label>
                    <select 
                      className="admin-select"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                    >
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, idx) => (
                        <option key={idx + 1} value={idx + 1}>{m}</option>
                      ))}
                    </select>

                    <label>Year:</label>
                    <input 
                      type="number" 
                      className="admin-text-input" 
                      style={{ width: '85px' }}
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                    />

                    <button 
                      className="btn-fetch-data"
                      style={{ padding: '0.45rem 0.85rem' }}
                      onClick={() => fetchBusinessReport('monthly')}
                    >
                      Apply
                    </button>
                  </div>
                )}

                {timeframeMode === 'yearly' && (
                  <div className="admin-input-group">
                    <label>Year:</label>
                    <input 
                      type="number" 
                      className="admin-text-input" 
                      style={{ width: '90px' }}
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                    />
                    <button 
                      className="btn-fetch-data"
                      style={{ padding: '0.45rem 0.85rem' }}
                      onClick={() => fetchBusinessReport('yearly')}
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* KPI Cards Grid */}
            <div className="kpi-cards-grid">
              <div className="kpi-stat-card revenue-card">
                <div className="kpi-card-header">
                  <span className="kpi-title">Total Revenue</span>
                  <div className="kpi-icon-pill" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
                    ₹
                  </div>
                </div>
                <div className="kpi-amount-display">
                  ₹{businessData.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="kpi-meta-hint">
                  {timeframeMode === 'overall' && 'Cumulative revenue from all SUCCESS orders'}
                  {timeframeMode === 'daily' && `Revenue on ${selectedDate}`}
                  {timeframeMode === 'monthly' && `Revenue for ${selectedMonth}/${selectedYear}`}
                  {timeframeMode === 'yearly' && `Revenue for year ${selectedYear}`}
                </div>
              </div>

              <div className="kpi-stat-card orders-card">
                <div className="kpi-card-header">
                  <span className="kpi-title">Items Sold</span>
                  <div className="kpi-icon-pill" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
                    📦
                  </div>
                </div>
                <div className="kpi-amount-display">{totalUnitsSold} <span style={{ fontSize: '1.2rem', color: '#94a3b8' }}>units</span></div>
                <div className="kpi-meta-hint">Sum of all order items in selected period</div>
              </div>

              <div className="kpi-stat-card top-category-card">
                <div className="kpi-card-header">
                  <span className="kpi-title">Top Category</span>
                  <div className="kpi-icon-pill" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>
                    ★
                  </div>
                </div>
                <div className="kpi-amount-display">{topCategory}</div>
                <div className="kpi-meta-hint">
                  {sortedCategories.length > 0 ? `${sortedCategories[0][1]} units sold in this category` : 'No category data recorded'}
                </div>
              </div>
            </div>

            {/* Category Sales Breakdown */}
            <div className="analytics-details-card">
              <div className="details-card-header">
                <h3>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.2">
                    <path d="M12 20V10M18 20V4M6 20v-4" />
                  </svg>
                  Category Sales Breakdown
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                  {sortedCategories.length} Categories recorded
                </span>
              </div>

              {sortedCategories.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                  No order item records found for this timeframe.
                </div>
              ) : (
                <div className="category-breakdown-list">
                  {sortedCategories.map(([category, count]) => {
                    const percentage = totalUnitsSold > 0 ? Math.round((count / totalUnitsSold) * 100) : 0
                    return (
                      <div key={category} className="category-row-item">
                        <div className="cat-row-info">
                          <span className="cat-name-tag">
                            <span>🏷️</span>
                            <span>{category}</span>
                          </span>
                          <span className="cat-units-badge">
                            {count} units ({percentage}%)
                          </span>
                        </div>
                        <div className="cat-progress-track">
                          <div 
                            className="cat-progress-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: PRODUCTS HUB (ADD & DELETE)
            ======================================================== */}
        {activeTab === 'products' && (
          <div className="admin-tab-view">
            <div className="section-header-row">
              <div className="section-title-box">
                <h2>Product Catalog Management</h2>
                <p>Add new products with real-time image validation or delete discontinued items via Spring Boot API.</p>
              </div>
            </div>

            <div className="products-management-layout">
              {/* Add Product Card */}
              <div className="admin-form-card">
                <h3>
                  <span>➕</span> Add New Product
                </h3>
                <p className="card-desc">Publishes product to the MySQL database via <code>POST /admin/products/add</code>.</p>

                <form onSubmit={handleAddProduct}>
                  <div className="form-field-group">
                    <label>Product Name *</label>
                    <input 
                      type="text"
                      name="name"
                      placeholder="e.g. Premium Cotton Slim Fit Shirt"
                      value={productForm.name}
                      onChange={handleProductInputChange}
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Description</label>
                    <textarea 
                      name="description"
                      placeholder="High quality material, breathable fabric, machine washable..."
                      value={productForm.description}
                      onChange={handleProductInputChange}
                      rows={3}
                    />
                  </div>

                  <div className="form-grid-2col">
                    <div className="form-field-group">
                      <label>Price (₹) *</label>
                      <input 
                        type="number"
                        name="price"
                        step="0.01"
                        placeholder="999.00"
                        value={productForm.price}
                        onChange={handleProductInputChange}
                        required
                      />
                    </div>

                    <div className="form-field-group">
                      <label>Stock Units *</label>
                      <input 
                        type="number"
                        name="stock"
                        placeholder="50"
                        value={productForm.stock}
                        onChange={handleProductInputChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-grid-2col">
                    <div className="form-field-group">
                      <label>Category *</label>
                      <select 
                        name="categoryId"
                        value={productForm.categoryId}
                        onChange={handleProductInputChange}
                      >
                        <option value="1">Shirts (ID 1)</option>
                        <option value="2">Pants (ID 2)</option>
                        <option value="3">Accessories (ID 3)</option>
                        <option value="4">Mobiles (ID 4)</option>
                        <option value="5">Mobile Accessories (ID 5)</option>
                        <option value="6">Groceries (ID 6)</option>
                        <option value="7">Vegetables (ID 7)</option>
                        <option value="8">Fruits (ID 8)</option>
                      </select>
                    </div>

                    <div className="form-field-group">
                      <label>Image URL *</label>
                      <input 
                        type="url"
                        name="imageUrl"
                        placeholder="https://images.unsplash.com/..."
                        value={productForm.imageUrl}
                        onChange={handleProductInputChange}
                        required
                      />
                    </div>
                  </div>

                  {/* Live Preview of Product */}
                  <div className="product-preview-box">
                    <div className="preview-thumb">
                      {productForm.imageUrl ? (
                        <img 
                          src={productForm.imageUrl} 
                          alt="Preview" 
                          onError={(e) => { e.target.style.display = 'none' }}
                        />
                      ) : (
                        <span style={{ fontSize: '1.8rem', color: '#64748b' }}>📷</span>
                      )}
                    </div>
                    <div className="preview-info">
                      <div className="preview-cat">
                        Category #{productForm.categoryId} Preview
                      </div>
                      <div className="preview-name">
                        {productForm.name || 'Sample Product Name'}
                      </div>
                      <div className="preview-price">
                        ₹{productForm.price ? parseFloat(productForm.price).toFixed(2) : '0.00'}
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-submit-action"
                    disabled={submittingProduct}
                  >
                    {submittingProduct ? (
                      <span>Adding to Spring Boot...</span>
                    ) : (
                      <>
                        <span>Add Product to Catalog</span>
                        <span>➔</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Delete Product Card */}
              <div className="admin-form-card">
                <h3>
                  <span>🗑️</span> Delete Product
                </h3>
                <p className="card-desc">Permanently removes product and image associations via <code>DELETE /admin/products/delete</code>.</p>

                <form onSubmit={handleDeleteProduct}>
                  <div className="form-field-group">
                    <label>Target Product ID *</label>
                    <input 
                      type="number"
                      placeholder="Enter numeric Product ID (e.g. 15)"
                      value={deleteProductId}
                      onChange={(e) => setDeleteProductId(e.target.value)}
                      required
                    />
                  </div>

                  <div className="caution-callout-box">
                    <span>⚠️</span>
                    <span>
                      Deleting a product removes its record from <code>products</code> and <code>product_images</code>. If existing orders reference this product, MySQL foreign keys may prevent deletion unless handled.
                    </span>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-delete-action"
                    disabled={submittingDelete || !deleteProductId}
                  >
                    {submittingDelete ? 'Deleting...' : 'Delete Product'}
                  </button>
                </form>
              </div>
            </div>

            {/* ========================================================
                LIVE STORE CATALOG & INVENTORY BROWSER (PERSISTENT FROM MYSQL)
                ======================================================== */}
            <div className="admin-catalog-section" style={{ marginTop: '2.5rem' }}>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                marginBottom: '1.25rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid var(--admin-border)'
              }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#ffffff', margin: '0 0 0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span>📦</span> Live Store Catalog & Inventory
                    <span style={{
                      fontSize: '0.75rem',
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontWeight: '700'
                    }}>
                      {catalogProducts.length} Total Items
                    </span>
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)', margin: 0 }}>
                    Direct persistent view of products stored in MySQL. You can search, inspect, or delete any product below.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={fetchCatalogProducts}
                    disabled={loadingCatalog}
                    className="btn-fetch-data"
                    style={{ padding: '0.5rem 1rem' }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={loadingCatalog ? 'spin-icon' : ''}>
                      <polyline points="23 4 23 10 17 10" />
                      <polyline points="1 20 1 14 7 14" />
                      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                    </svg>
                    <span>{loadingCatalog ? 'Refreshing...' : 'Refresh Catalog'}</span>
                  </button>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.85rem',
                marginBottom: '1.25rem',
                background: 'var(--admin-bg-card)',
                padding: '1rem',
                borderRadius: '12px',
                border: '1px solid var(--admin-border)',
                alignItems: 'center'
              }}>
                <div style={{ flex: '1 1 240px', position: 'relative' }}>
                  <input 
                    type="text"
                    className="admin-text-input"
                    style={{ width: '100%', paddingLeft: '2.2rem' }}
                    placeholder="Search products by name, ID (#162), or category..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                  />
                  <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>
                    🔍
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.82rem', color: 'var(--admin-text-muted)', fontWeight: '700' }}>Category:</label>
                  <select 
                    className="admin-select"
                    style={{ padding: '0.55rem 0.85rem' }}
                    value={catalogCategoryFilter}
                    onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                  >
                    <option value="All">All Categories ({catalogProducts.length})</option>
                    <option value="Shirts">Shirts</option>
                    <option value="Pants">Pants</option>
                    <option value="Mobiles">Mobiles</option>
                    <option value="Mobile Accessories">Mobile Accessories</option>
                    <option value="Accessories">Accessories</option>
                    <option value="Grocery">Groceries</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.82rem', color: 'var(--admin-text-muted)', fontWeight: '700' }}>Sort:</label>
                  <select 
                    className="admin-select"
                    style={{ padding: '0.55rem 0.85rem' }}
                    value={catalogSortOrder}
                    onChange={(e) => setCatalogSortOrder(e.target.value)}
                  >
                    <option value="newest">Newest First (Highest ID)</option>
                    <option value="oldest">Oldest First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {/* Table / Grid */}
              {loadingCatalog && catalogProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                  Loading products from MySQL database...
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', background: 'var(--admin-bg-card)', borderRadius: '12px', border: '1px solid var(--admin-border)' }}>
                  No products match the filter criteria.
                </div>
              ) : (
                <div style={{
                  background: 'var(--admin-bg-card)',
                  borderRadius: '12px',
                  border: '1px solid var(--admin-border)',
                  overflow: 'hidden',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.25)'
                }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                      <thead>
                        <tr style={{ background: 'rgba(15, 23, 42, 0.95)', borderBottom: '1px solid var(--admin-border)', color: '#94a3b8', textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.05em' }}>
                          <th style={{ padding: '0.9rem 1.1rem' }}>ID</th>
                          <th style={{ padding: '0.9rem 1.1rem' }}>Image</th>
                          <th style={{ padding: '0.9rem 1.1rem' }}>Product Details</th>
                          <th style={{ padding: '0.9rem 1.1rem' }}>Category</th>
                          <th style={{ padding: '0.9rem 1.1rem' }}>Price</th>
                          <th style={{ padding: '0.9rem 1.1rem' }}>Stock</th>
                          <th style={{ padding: '0.9rem 1.1rem', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCatalog.map(p => (
                          <tr key={p.product_id} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.1)', transition: 'background 0.15s ease' }}>
                            <td style={{ padding: '0.9rem 1.1rem' }}>
                              <span style={{
                                fontWeight: '800',
                                color: '#38bdf8',
                                background: 'rgba(56, 189, 248, 0.1)',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                border: '1px solid rgba(56, 189, 248, 0.25)',
                                fontFamily: 'monospace'
                              }}>
                                #{p.product_id}
                              </span>
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem' }}>
                              <div style={{ width: '48px', height: '48px', borderRadius: '8px', overflow: 'hidden', background: '#1e293b', border: '1px solid rgba(148,163,184,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {p.image_url ? (
                                  <img 
                                    src={p.image_url} 
                                    alt={p.name} 
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    onError={(e) => { e.target.style.display = 'none' }}
                                  />
                                ) : (
                                  <span style={{ fontSize: '1.2rem' }}>📦</span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem', maxWidth: '320px' }}>
                              <div style={{ fontWeight: '700', color: '#ffffff', marginBottom: '0.2rem' }}>
                                {p.name}
                              </div>
                              {p.description && (
                                <div style={{ fontSize: '0.78rem', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }}>
                                  {p.description}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem' }}>
                              <span style={{
                                fontSize: '0.75rem',
                                fontWeight: '700',
                                padding: '3px 9px',
                                borderRadius: '999px',
                                background: p.category === 'Shirts' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                                color: p.category === 'Shirts' ? '#818cf8' : '#34d399',
                                border: `1px solid ${p.category === 'Shirts' ? 'rgba(99, 102, 241, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                              }}>
                                {p.category || 'Product'}
                              </span>
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem', fontWeight: '800', color: '#34d399' }}>
                              ₹{Number(p.price || 0).toFixed(2)}
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem' }}>
                              <span style={{
                                fontSize: '0.78rem',
                                fontWeight: '700',
                                color: p.stock > 10 ? '#94a3b8' : '#f59e0b'
                              }}>
                                {p.stock !== undefined ? `${p.stock} units` : 'N/A'}
                              </span>
                            </td>
                            <td style={{ padding: '0.9rem 1.1rem', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteProductId(String(p.product_id))
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                  }}
                                  style={{
                                    background: 'rgba(56, 189, 248, 0.12)',
                                    color: '#38bdf8',
                                    border: '1px solid rgba(56, 189, 248, 0.3)',
                                    padding: '0.35rem 0.65rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '0.76rem',
                                    fontWeight: '700'
                                  }}
                                  title="Load this ID into the Delete Product form above"
                                >
                                  Select ID
                                </button>
                                <button
                                  type="button"
                                  onClick={() => executeDeleteProduct(p.product_id)}
                                  disabled={submittingDelete}
                                  style={{
                                    background: 'rgba(244, 63, 94, 0.15)',
                                    color: '#f43f5e',
                                    border: '1px solid rgba(244, 63, 94, 0.35)',
                                    padding: '0.35rem 0.65rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '0.76rem',
                                    fontWeight: '700',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}
                                  title="Permanently delete this product"
                                >
                                  🗑️ Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: USER CONTROLS (SEARCH & MODIFY)
            ======================================================== */}
        {activeTab === 'users' && (
          <div className="admin-tab-view">
            <div className="section-header-row">
              <div className="section-title-box">
                <h2>User Access & Role Management</h2>
                <p>Inspect registered user accounts and modify permissions (CUSTOMER / ADMIN) via Spring Boot admin endpoints.</p>
              </div>
            </div>

            <div className="user-management-grid">
              {/* Lookup Card */}
              <div className="admin-form-card">
                <h3>
                  <span>🔍</span> Inspect User by ID
                </h3>
                <p className="card-desc">Queries database via <code>GET /admin/user/{'{userId}'}</code>.</p>

                <form onSubmit={handleLookupUser} className="user-lookup-bar">
                  <input 
                    type="number"
                    className="admin-text-input"
                    style={{ flex: 1 }}
                    placeholder="Enter User ID (e.g. 1, 2, 3, 5)..."
                    value={searchUserId}
                    onChange={(e) => setSearchUserId(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn-fetch-data" disabled={fetchingUser}>
                    {fetchingUser ? 'Fetching...' : 'Lookup User'}
                  </button>
                </form>

                {inspectedUser && (
                  <div className="user-profile-display-card">
                    <div className="user-card-header">
                      <div className="user-avatar-large">
                        {inspectedUser.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div>
                        <div className="user-name-title">{inspectedUser.username}</div>
                        <div className="user-email-text">{inspectedUser.email}</div>
                      </div>
                    </div>

                    <div className="user-info-row">
                      <span className="user-info-label">User ID:</span>
                      <span className="user-info-val">#{inspectedUser.userId}</span>
                    </div>

                    <div className="user-info-row">
                      <span className="user-info-label">Current Role:</span>
                      <span className={`role-badge ${inspectedUser.role === 'ADMIN' ? 'role-admin' : 'role-customer'}`}>
                        {inspectedUser.role}
                      </span>
                    </div>

                    <div className="user-info-row">
                      <span className="user-info-label">Created At:</span>
                      <span className="user-info-val" style={{ fontSize: '0.8rem' }}>
                        {inspectedUser.createdAt ? new Date(inspectedUser.createdAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>

                    <div className="user-info-row">
                      <span className="user-info-label">Updated At:</span>
                      <span className="user-info-val" style={{ fontSize: '0.8rem' }}>
                        {inspectedUser.updatedAt ? new Date(inspectedUser.updatedAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Modify User Form Card */}
              <div className="admin-form-card">
                <h3>
                  <span>✏️</span> Modify User Account
                </h3>
                <p className="card-desc">Updates user credentials or elevates role via <code>PUT /admin/user/modify</code>.</p>

                <div className="caution-callout-box">
                  <span>ℹ️</span>
                  <span>
                    <strong>Security Notice:</strong> Modifying a user's role automatically clears their active JWT tokens in <code>jwt_tokens</code> table to enforce re-authentication under the new security level.
                  </span>
                </div>

                <form onSubmit={handleModifyUser}>
                  <div className="form-field-group">
                    <label>Target User ID *</label>
                    <input 
                      type="number"
                      placeholder="e.g. 2"
                      value={modifyUserForm.userId}
                      onChange={(e) => setModifyUserForm(prev => ({ ...prev, userId: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Username</label>
                    <input 
                      type="text"
                      placeholder="New username"
                      value={modifyUserForm.username}
                      onChange={(e) => setModifyUserForm(prev => ({ ...prev, username: e.target.value }))}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Email Address</label>
                    <input 
                      type="email"
                      placeholder="user@example.com"
                      value={modifyUserForm.email}
                      onChange={(e) => setModifyUserForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>

                  <div className="form-field-group">
                    <label>Assign Role *</label>
                    <select 
                      value={modifyUserForm.role}
                      onChange={(e) => setModifyUserForm(prev => ({ ...prev, role: e.target.value }))}
                    >
                      <option value="CUSTOMER">CUSTOMER (Standard Shopper)</option>
                      <option value="ADMIN">ADMIN (Full Control Center)</option>
                    </select>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-submit-action"
                    disabled={submittingUserModify || !modifyUserForm.userId}
                  >
                    {submittingUserModify ? 'Updating User in MySQL...' : 'Save User Changes'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
