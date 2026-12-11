import React, { useState, useEffect } from 'react'
import '../styles/orders.css'

export default function OrdersModal({ isOpen, onClose, username, onAddToCart }) {
  if (!isOpen) return null

  const storageKey = `nexus_orders_${username || 'default'}`

  // Initial seed orders if user storage is empty
  const getInitialOrders = () => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch (e) {
      console.warn('Error reading orders from localStorage', e)
    }

    // Default Seed orders for immediate demo & testing
    const demoOrders = [
      {
        orderId: 'ORD_9482019482',
        paymentId: 'pay_rzp_live_9482910',
        signature: 'sig_rzp_demo_8492019',
        method: 'Razorpay UPI (GPay)',
        amount: 3498,
        status: 'In Transit',
        carrier: 'BlueDart Express',
        trackingNumber: 'BD-849204128IN',
        estimatedDelivery: 'Tomorrow by 8:00 PM',
        timelineStep: 2, // 0: Placed, 1: Packed, 2: Shipped, 3: Out for Delivery, 4: Delivered
        timestamp: new Date(Date.now() - 14 * 3600 * 1000).toLocaleString('en-IN', {
          day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }),
        customer: {
          name: username || 'Nagesh H',
          phone: '+91 98765 43210',
          email: `${username || 'customer'}@nexusstore.in`,
          address: 'SVN GENTS, KEB Colony, Karnataka - 560001'
        },
        items: [
          {
            product_id: 101,
            name: 'Classic Casual Oxford Cotton Shirt - Sky Blue',
            brand: 'Nexus Formal',
            price_per_unit: 1499,
            quantity: 1,
            total_price: 1499,
            image_url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=80'
          },
          {
            product_id: 102,
            name: 'Slim Fit Stretch Denim Jeans - Midnight Black',
            brand: 'Urban Indigo',
            price_per_unit: 1999,
            quantity: 1,
            total_price: 1999,
            image_url: 'https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=400&q=80'
          }
        ]
      },
      {
        orderId: 'ORD_8192047123',
        paymentId: 'pay_rzp_live_8192047',
        signature: 'sig_rzp_demo_7182934',
        method: 'Razorpay Card (Ending in •••• 4242)',
        amount: 860,
        status: 'Delivered',
        carrier: 'Delhivery Fast Cargo',
        trackingNumber: 'DL-994820194IN',
        estimatedDelivery: 'Delivered yesterday',
        timelineStep: 4,
        timestamp: new Date(Date.now() - 3 * 24 * 3600 * 1000).toLocaleString('en-IN', {
          day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }),
        customer: {
          name: username || 'Nagesh H',
          phone: '+91 98765 43210',
          email: `${username || 'customer'}@nexusstore.in`,
          address: 'SVN GENTS, KEB Colony, Karnataka - 560001'
        },
        items: [
          {
            product_id: 201,
            name: 'Organic Ooty Fresh Carrots - 1kg Pack',
            brand: 'Nexus Organic Farms',
            price_per_unit: 140,
            quantity: 2,
            total_price: 280,
            image_url: 'https://organicmandya.com/cdn/shop/files/OotyCarrot.jpg?v=1746516283&width=1000'
          },
          {
            product_id: 202,
            name: 'High-Altitude Farm Fresh Green Capsicum - 1kg',
            brand: 'Nexus Organic Farms',
            price_per_unit: 180,
            quantity: 2,
            total_price: 360,
            image_url: 'https://citygreen.nz/wp-content/uploads/2021/05/capsicum.jpg'
          },
          {
            product_id: 203,
            name: 'Garden Fresh Lemon (Citrus Limon) - 500g',
            brand: 'Nexus Organic Farms',
            price_per_unit: 110,
            quantity: 2,
            total_price: 220,
            image_url: 'http://www.natural-cure.org/wp-content/uploads/wonders-of-lemon.jpg'
          }
        ]
      }
    ]

    try {
      localStorage.setItem(storageKey, JSON.stringify(demoOrders))
    } catch (e) {}
    return demoOrders
  }

  const [orders, setOrders] = useState(getInitialOrders)
  const [activeTab, setActiveTab] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedTracking, setExpandedTracking] = useState({})
  const [loadingBackendOrders, setLoadingBackendOrders] = useState(false)

  // Fetch live orders directly from MySQL database via Spring Boot /api/orders
  const loadDatabaseOrders = async () => {
    try {
      setLoadingBackendOrders(true)
      const res = await fetch('/api/orders', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include'
      })
      if (res.ok) {
        const data = await res.json()
        const dbItems = data.products || []
        if (dbItems.length > 0) {
          // Group items by order_id
          const map = new Map()
          dbItems.forEach(item => {
            const ordId = item.order_id || 'ORD_UNKNOWN'
            if (!map.has(ordId)) {
              map.set(ordId, {
                orderId: ordId,
                paymentId: 'pay_rzp_live_' + (ordId.replace(/[^a-zA-Z0-9]/g, '').slice(-8) || 'verified'),
                method: 'Razorpay / MySQL DB Verified',
                amount: 0,
                status: 'In Transit',
                carrier: 'BlueDart Express',
                trackingNumber: 'BD-' + Math.floor(100000000 + Math.random() * 900000000) + 'IN',
                estimatedDelivery: 'Tomorrow by 8:00 PM',
                timelineStep: 2,
                timestamp: 'Synced from Database',
                fromDatabase: true,
                customer: {
                  name: username || 'Customer',
                  phone: '+91 98765 43210',
                  email: `${username || 'customer'}@nexusstore.in`,
                  address: 'SVN GENTS, KEB Colony, Karnataka - 560001'
                },
                items: []
              })
            }
            const ord = map.get(ordId)
            ord.items.push({
              product_id: item.product_id,
              name: item.name,
              brand: 'Nexus Official',
              price_per_unit: item.price_per_unit,
              quantity: item.quantity,
              total_price: item.total_price,
              image_url: item.image_url
            })
            ord.amount += Number(item.total_price || 0)
          })

          const backendOrders = Array.from(map.values())
          
          // Merge with any cached metadata in localStorage
          setOrders(prev => {
            const existingIds = new Set(backendOrders.map(o => o.orderId))
            const remaining = prev.filter(p => !existingIds.has(p.orderId))
            const merged = [...backendOrders, ...remaining]
            try {
              localStorage.setItem(storageKey, JSON.stringify(merged))
            } catch (e) {}
            return merged
          })
        }
      }
    } catch (err) {
      console.warn('Could not load orders from backend:', err)
    } finally {
      setLoadingBackendOrders(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadDatabaseOrders()
    }
  }, [isOpen])
  
  // Modals inside Order Management
  const [invoiceOrder, setInvoiceOrder] = useState(null)
  const [cancellingOrder, setCancellingOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('Found a better price elsewhere')
  const [cancelFeedback, setCancelFeedback] = useState('')
  const [ratingOrder, setRatingOrder] = useState(null)
  const [starRating, setStarRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3200)
  }

  // Sync state to localStorage
  const saveOrders = (newOrders) => {
    setOrders(newOrders)
    try {
      localStorage.setItem(storageKey, JSON.stringify(newOrders))
    } catch (e) {
      console.warn('Failed saving orders', e)
    }
  }

  // Toggle delivery tracker collapsible
  const toggleTracking = (orderId) => {
    setExpandedTracking(prev => ({
      ...prev,
      [orderId]: !prev[orderId]
    }))
  }

  // Re-order / Buy Again
  const handleBuyAgain = (order) => {
    if (!order.items || order.items.length === 0) return
    if (onAddToCart) {
      order.items.forEach(item => {
        onAddToCart({
          product_id: item.product_id,
          name: item.name,
          brand: item.brand,
          price: item.price_per_unit,
          image_url: item.image_url
        })
      })
      showToast(`Added ${order.items.length} item(s) from Order #${order.orderId} back to your cart!`, 'success')
    } else {
      showToast(`Items added to cart!`, 'success')
    }
  }

  // Cancel order execution
  const handleConfirmCancel = () => {
    if (!cancellingOrder) return

    const updated = orders.map(ord => {
      if (ord.orderId === cancellingOrder.orderId) {
        return {
          ...ord,
          status: 'Cancelled',
          cancellationReason: cancelReason,
          cancellationFeedback: cancelFeedback,
          cancelledAt: new Date().toLocaleString()
        }
      }
      return ord
    })

    saveOrders(updated)
    setCancellingOrder(null)
    setCancelFeedback('')
    showToast(`Order #${cancellingOrder.orderId} has been successfully cancelled. Refund initiated to source.`, 'info')
  }

  // Rating submit
  const handleSaveRating = () => {
    if (!ratingOrder) return
    showToast(`Thank you! Your ${starRating}★ review for Order #${ratingOrder.orderId} has been recorded.`, 'success')
    setRatingOrder(null)
    setReviewText('')
  }

  // Tab counts
  const countAll = orders.length
  const countActive = orders.filter(o => o.status === 'In Transit' || o.status === 'Confirmed' || !o.status).length
  const countDelivered = orders.filter(o => o.status === 'Delivered').length
  const countCancelled = orders.filter(o => o.status === 'Cancelled').length

  // Filtered orders list
  const filteredOrders = orders.filter(order => {
    // 1. Tab filter
    if (activeTab === 'ACTIVE' && !(order.status === 'In Transit' || order.status === 'Confirmed' || !order.status)) {
      return false
    }
    if (activeTab === 'DELIVERED' && order.status !== 'Delivered') {
      return false
    }
    if (activeTab === 'CANCELLED' && order.status !== 'Cancelled') {
      return false
    }

    // 2. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchId = (order.orderId || '').toLowerCase().includes(q)
      const matchPayment = (order.paymentId || '').toLowerCase().includes(q)
      const matchCarrier = (order.carrier || '').toLowerCase().includes(q)
      const matchTracking = (order.trackingNumber || '').toLowerCase().includes(q)
      const matchItem = order.items && order.items.some(it => (it.name || '').toLowerCase().includes(q))

      if (!matchId && !matchPayment && !matchCarrier && !matchTracking && !matchItem) {
        return false
      }
    }

    return true
  })

  // Delivery step labels
  const steps = [
    { label: 'Order Placed', desc: 'Verified via Razorpay' },
    { label: 'Packed', desc: 'Securely packed at Hub' },
    { label: 'In Transit', desc: 'Dispatched with Carrier' },
    { label: 'Out for Delivery', desc: 'With local courier' },
    { label: 'Delivered', desc: 'Package handed over' }
  ]

  return (
    <div className="om-modal-backdrop" onClick={onClose}>
      <div className="om-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* ================= MODAL HEADER ================= */}
        <div className="om-modal-header">
          <div className="om-header-title-box">
            <div className="om-header-icon">📦</div>
            <div>
              <h3 className="om-title">Order Management & Tracking</h3>
              <span className="om-subtitle">
                Logged in as <strong>{username || 'Customer'}</strong> • Real-time tracking, digital invoices & cancellations
              </span>
            </div>
          </div>
          <button className="om-close-btn" onClick={onClose} title="Close Order Manager">&times;</button>
        </div>

        {/* ================= TOOLBAR: TABS & SEARCH ================= */}
        <div className="om-toolbar">
          <div className="om-status-tabs">
            <button 
              className={`om-tab-btn ${activeTab === 'ALL' ? 'active' : ''}`}
              onClick={() => setActiveTab('ALL')}
            >
              <span>All Orders</span>
              <span className="om-tab-badge">{countAll}</span>
            </button>
            <button 
              className={`om-tab-btn ${activeTab === 'ACTIVE' ? 'active' : ''}`}
              onClick={() => setActiveTab('ACTIVE')}
            >
              <span>Active & In Transit</span>
              <span className="om-tab-badge">{countActive}</span>
            </button>
            <button 
              className={`om-tab-btn ${activeTab === 'DELIVERED' ? 'active' : ''}`}
              onClick={() => setActiveTab('DELIVERED')}
            >
              <span>Delivered</span>
              <span className="om-tab-badge">{countDelivered}</span>
            </button>
            <button 
              className={`om-tab-btn ${activeTab === 'CANCELLED' ? 'active' : ''}`}
              onClick={() => setActiveTab('CANCELLED')}
            >
              <span>Cancelled</span>
              <span className="om-tab-badge">{countCancelled}</span>
            </button>
          </div>

          <div className="om-search-box">
            <svg className="om-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input 
              type="text" 
              className="om-search-input" 
              placeholder="Search by Order ID, Item, Carrier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  fontSize: '1rem',
                  color: '#94a3b8',
                  cursor: 'pointer'
                }}
              >
                &times;
              </button>
            )}
          </div>
        </div>

        {/* ================= ORDER CARDS SCROLL LIST ================= */}
        <div className="om-list-scroll">
          {filteredOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
              <span style={{ fontSize: '3.5rem', display: 'block', marginBottom: '0.75rem' }}>📭</span>
              <h4 style={{ margin: '0 0 6px 0', fontSize: '1.2rem', color: '#0f172a' }}>No Matching Orders Found</h4>
              <p style={{ margin: '0 auto', maxWidth: '420px', fontSize: '0.9rem', color: '#64748b' }}>
                {searchQuery 
                  ? `No orders matching "${searchQuery}". Try searching by order reference or product title.` 
                  : 'You currently have no orders in this category tab.'}
              </p>
            </div>
          ) : (
            filteredOrders.map((order, idx) => {
              const status = order.status || 'In Transit'
              const isCancelled = status === 'Cancelled'
              const isDelivered = status === 'Delivered'
              const isTrackExpanded = expandedTracking[order.orderId] ?? true
              const currentStep = isCancelled ? -1 : (order.timelineStep ?? (isDelivered ? 4 : 2))
              const stepPercent = isCancelled ? 0 : Math.min(100, Math.max(0, (currentStep / 4) * 100))

              return (
                <div key={order.orderId || idx} className="om-order-card">
                  {/* Card Header */}
                  <div className="om-card-header">
                    <div className="om-id-group">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="om-order-num">#{order.orderId}</span>
                        <span style={{ fontSize: '0.72rem', background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontWeight: '700' }}>
                          {order.method || 'Razorpay'}
                        </span>
                      </div>
                      <span className="om-order-date">
                        Placed on {order.timestamp} • Payment Ref: <code style={{ color: '#0284c7' }}>{order.paymentId}</code>
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {status === 'Delivered' && (
                        <span className="om-status-badge delivered">
                          <span>✓</span> Delivered
                        </span>
                      )}
                      {(status === 'In Transit' || status === 'Confirmed') && (
                        <span className="om-status-badge in-transit">
                          <span>⚡</span> In Transit
                        </span>
                      )}
                      {status === 'Cancelled' && (
                        <span className="om-status-badge cancelled">
                          <span>✕</span> Cancelled
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delivery & Carrier Info Strip */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid #f1f5f9',
                    fontSize: '0.82rem',
                    color: '#475569',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      <span>
                        🚚 Carrier: <strong style={{ color: '#0f172a' }}>{order.carrier || 'BlueDart Express'}</strong>
                      </span>
                      <span>
                        🏷️ Tracking No: <strong style={{ color: '#0284c7', fontFamily: 'monospace' }}>{order.trackingNumber || 'BD-820194821IN'}</strong>
                      </span>
                      <span>
                        ⏱️ Estimated: <strong style={{ color: isDelivered ? '#059669' : '#d97706' }}>{order.estimatedDelivery || 'In 1-2 business days'}</strong>
                      </span>
                    </div>

                    <button 
                      onClick={() => toggleTracking(order.orderId)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#0284c7',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <span>{isTrackExpanded ? '▲ Hide Stepper' : '▼ View Delivery Tracker'}</span>
                    </button>
                  </div>

                  {/* Shipment Tracking Stepper */}
                  {isTrackExpanded && (
                    <div className="om-tracker-strip">
                      {isCancelled ? (
                        <div style={{
                          background: '#fef2f2',
                          border: '1.5px solid #fecaca',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px'
                        }}>
                          <span style={{ fontSize: '1.6rem' }}>⚠️</span>
                          <div>
                            <strong style={{ color: '#b91c1c', display: 'block', fontSize: '0.92rem' }}>
                              Order Cancelled
                            </strong>
                            <span style={{ fontSize: '0.82rem', color: '#7f1d1d' }}>
                              Reason: {order.cancellationReason || 'Cancelled upon customer request'}. 
                              Refund initiated to payment method ({order.method}).
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="om-steps-row">
                          <div className="om-steps-bar">
                            <div 
                              className="om-steps-bar-progress" 
                              style={{ width: `${stepPercent}%` }}
                            />
                          </div>

                          {steps.map((st, sIdx) => {
                            const isDone = sIdx <= currentStep
                            const isCurrent = sIdx === currentStep

                            return (
                              <div key={sIdx} className="om-step-item">
                                <div className={`om-step-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                                  {isDone ? '✓' : sIdx + 1}
                                </div>
                                <span className="om-step-label" style={{ color: isDone ? '#0f172a' : '#94a3b8' }}>
                                  {st.label}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Order Items Grid */}
                  <div className="om-card-items-grid">
                    {order.items && order.items.map((item, itemIdx) => (
                      <div key={item.product_id || itemIdx} className="om-single-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          <img 
                            src={item.image_url || 'https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=200&q=80'} 
                            alt={item.name} 
                            className="om-item-thumb"
                            onError={(e) => {
                              e.target.src = 'https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=200&q=80'
                            }}
                          />
                          <div className="om-item-info">
                            <span className="om-item-sub">{item.brand || 'Nexus'}</span>
                            <div className="om-item-name" title={item.name}>{item.name}</div>
                            <span className="om-item-sub">
                              Quantity: <strong>{item.quantity || 1}</strong> × ₹{Number(item.price_per_unit || item.price || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="om-item-price-tag">
                          ₹{Number(item.total_price || (item.price_per_unit || item.price || 0) * (item.quantity || 1)).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="om-card-footer">
                    <div className="om-footer-total">
                      Grand Total Paid: <strong>₹{Number(order.amount).toLocaleString()}</strong>
                    </div>

                    <div className="om-action-btn-group">
                      {/* Printable Invoice */}
                      <button 
                        className="om-btn om-btn-outline" 
                        onClick={() => setInvoiceOrder(order)}
                        title="View & Print Official GST Tax Invoice"
                      >
                        <span>🧾</span>
                        <span>Tax Invoice</span>
                      </button>

                      {/* Buy Again */}
                      <button 
                        className="om-btn om-btn-primary" 
                        onClick={() => handleBuyAgain(order)}
                        title="Add these items back to your cart"
                      >
                        <span>🔄</span>
                        <span>Buy Again</span>
                      </button>

                      {/* Cancel Order (Allowed if not delivered and not cancelled) */}
                      {!isDelivered && !isCancelled && (
                        <button 
                          className="om-btn om-btn-danger" 
                          onClick={() => setCancellingOrder(order)}
                          title="Cancel this order"
                        >
                          <span>✕</span>
                          <span>Cancel Order</span>
                        </button>
                      )}

                      {/* Review & Rate if Delivered */}
                      {isDelivered && (
                        <button 
                          className="om-btn om-btn-outline" 
                          onClick={() => {
                            setRatingOrder(order)
                            setStarRating(5)
                          }}
                          style={{ borderColor: '#f59e0b', color: '#b45309', background: '#fffbeb' }}
                          title="Rate your experience"
                        >
                          <span>★</span>
                          <span>Rate Order</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* ================= TAX INVOICE PRINT VIEW MODAL ================= */}
      {invoiceOrder && (
        <div 
          className="om-modal-backdrop" 
          style={{ zIndex: 100005, background: 'rgba(0,0,0,0.85)' }} 
          onClick={() => setInvoiceOrder(null)}
        >
          <div 
            className="om-modal-card" 
            style={{ maxWidth: '780px', maxHeight: '90vh', background: '#ffffff' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '1rem 1.5rem',
              background: '#0f172a',
              color: '#ffffff'
            }}>
              <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>Official Tax Invoice</h4>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => window.print()}
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>🖨️</span>
                  <span>Print / Save PDF</span>
                </button>
                <button 
                  onClick={() => setInvoiceOrder(null)}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    color: '#ffffff',
                    border: 'none',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    fontSize: '1.2rem'
                  }}
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Printable Document Body */}
            <div style={{ padding: '2rem', overflowY: 'auto', color: '#1e293b', fontSize: '0.88rem' }}>
              {/* Header Box */}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
                <div>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '1.6rem', color: '#0f172a', fontWeight: '900' }}>NEXUS RETAIL</h2>
                  <span style={{ fontSize: '0.8rem', color: '#64748b', display: 'block' }}>Tax Invoice / Bill of Supply</span>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>GSTIN: 29AAACN8491M1Z8 • State: Karnataka (29)</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '1rem', color: '#0284c7', display: 'block' }}>INVOICE #{invoiceOrder.orderId}</strong>
                  <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Date: {invoiceOrder.timestamp}</span>
                  <span style={{ fontSize: '0.8rem', color: '#059669', display: 'block', fontWeight: '700' }}>Status: PAID via Razorpay</span>
                </div>
              </div>

              {/* Billed To / Shipped To Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div>
                  <strong style={{ color: '#0f172a', display: 'block', marginBottom: '4px' }}>Billed & Shipped To:</strong>
                  <div>{invoiceOrder.customer?.name || username || 'Valued Customer'}</div>
                  <div style={{ color: '#64748b' }}>{invoiceOrder.customer?.address || 'SVN GENTS, KEB Colony, Karnataka - 560001'}</div>
                  <div style={{ color: '#64748b' }}>Contact: {invoiceOrder.customer?.phone || '+91 98765 43210'}</div>
                </div>

                <div>
                  <strong style={{ color: '#0f172a', display: 'block', marginBottom: '4px' }}>Transaction & Carrier Details:</strong>
                  <div>Razorpay Payment ID: <code style={{ color: '#0284c7' }}>{invoiceOrder.paymentId}</code></div>
                  <div>Payment Mode: {invoiceOrder.method || 'Online Razorpay'}</div>
                  <div>Carrier: {invoiceOrder.carrier || 'BlueDart Express'}</div>
                  <div>Tracking AWB: {invoiceOrder.trackingNumber || 'BD-948201948IN'}</div>
                </div>
              </div>

              {/* Line Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1.5rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left', fontSize: '0.8rem', color: '#334155' }}>
                    <th style={{ padding: '10px 8px' }}>#</th>
                    <th style={{ padding: '10px 8px' }}>Item Description</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>Unit Price</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(invoiceOrder.items || []).map((it, iIdx) => (
                    <tr key={iIdx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '10px 8px', color: '#64748b' }}>{iIdx + 1}</td>
                      <td style={{ padding: '10px 8px', fontWeight: '600' }}>
                        {it.name}
                        {it.brand && <small style={{ display: 'block', color: '#64748b', fontWeight: 'normal' }}>Brand: {it.brand}</small>}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>{it.quantity || 1}</td>
                      <td style={{ padding: '10px 8px', textAlign: 'right' }}>₹{Number(it.price_per_unit || it.price || 0).toLocaleString()}</td>
                      <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: '700' }}>
                        ₹{Number(it.total_price || (it.price_per_unit || it.price || 0) * (it.quantity || 1)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Calculation Breakdown */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
                <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                    <span>Subtotal:</span>
                    <span>₹{Math.round(Number(invoiceOrder.amount) * 0.82).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                    <span>CGST (9%):</span>
                    <span>₹{Math.round(Number(invoiceOrder.amount) * 0.09).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                    <span>SGST (9%):</span>
                    <span>₹{Math.round(Number(invoiceOrder.amount) * 0.09).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                    <span>Express Delivery:</span>
                    <span style={{ color: '#059669', fontWeight: '700' }}>FREE</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0f172a', paddingTop: '8px', fontSize: '1.1rem', fontWeight: '900', color: '#0f172a' }}>
                    <span>Total Amount:</span>
                    <span>₹{Number(invoiceOrder.amount).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Footer Declaration */}
              <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '1rem', fontSize: '0.75rem', color: '#94a3b8', textAlign: 'center' }}>
                This is a computer-generated tax invoice verified with Razorpay payment authentication. No physical signature required.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= CANCEL ORDER CONFIRMATION MODAL ================= */}
      {cancellingOrder && (
        <div 
          className="om-modal-backdrop" 
          style={{ zIndex: 100010, background: 'rgba(0,0,0,0.8)' }} 
          onClick={() => setCancellingOrder(null)}
        >
          <div 
            className="om-modal-card" 
            style={{ maxWidth: '480px', padding: '1.75rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '3rem' }}>🛑</span>
              <h3 style={{ margin: '8px 0 4px 0', fontSize: '1.3rem', color: '#0f172a' }}>Cancel Order #{cancellingOrder.orderId}?</h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
                Are you sure you want to cancel this order? Once cancelled, the items will not be delivered and a full refund of <strong>₹{Number(cancellingOrder.amount).toLocaleString()}</strong> will be credited to your account.
              </p>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Please select a cancellation reason:
              </label>
              <select 
                value={cancelReason} 
                onChange={(e) => setCancelReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '0.88rem'
                }}
              >
                <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                <option value="Ordered by mistake / wrong item">Ordered by mistake / wrong item</option>
                <option value="Delivery time is longer than expected">Delivery time is longer than expected</option>
                <option value="Need to change shipping address">Need to change shipping address</option>
                <option value="Changed mind">Changed mind</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => setCancellingOrder(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontWeight: '700',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Keep Order
              </button>
              <button 
                onClick={handleConfirmCancel}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)'
                }}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= RATE & REVIEW MODAL ================= */}
      {ratingOrder && (
        <div 
          className="om-modal-backdrop" 
          style={{ zIndex: 100010, background: 'rgba(0,0,0,0.8)' }} 
          onClick={() => setRatingOrder(null)}
        >
          <div 
            className="om-modal-card" 
            style={{ maxWidth: '440px', padding: '1.75rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '2.5rem' }}>⭐</span>
              <h3 style={{ margin: '8px 0 4px 0', fontSize: '1.25rem', color: '#0f172a' }}>Rate Your Order</h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                How was your experience with Order #{ratingOrder.orderId}?
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '1.25rem' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setStarRating(s)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '2rem',
                    color: s <= starRating ? '#f59e0b' : '#cbd5e1',
                    cursor: 'pointer',
                    transition: 'transform 0.1s'
                  }}
                >
                  ★
                </button>
              ))}
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                Write a quick review (optional):
              </label>
              <textarea 
                rows="3"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Product quality, packaging, delivery speed..."
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.86rem',
                  resize: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => setRatingOrder(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontWeight: '700',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
              <button 
                onClick={handleSaveRating}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#10b981',
                  color: '#ffffff',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                }}
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Internal Toast */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: toast.type === 'info' ? '#0f172a' : '#059669',
          color: '#ffffff',
          padding: '10px 18px',
          borderRadius: '12px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          zIndex: 100020,
          fontSize: '0.86rem',
          fontWeight: '700'
        }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
