import React, { useState, useEffect } from 'react'

export const DEFAULT_LOCATIONS = [
  {
    id: 'loc_default_svn',
    label: 'Hostel / PG',
    icon: '🏨',
    addressLine: 'SVN GENTS, KEB Colony',
    area: 'BTM Layout 2nd Stage',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560029',
    instructions: 'Call on arrival at main gate'
  }
]

const QUICK_PRESETS = [
  { label: 'Indiranagar, Bengaluru', addressLine: '100 Feet Road, HAL 2nd Stage', area: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038' },
  { label: 'Koramangala, Bengaluru', addressLine: '80 Feet Road, 4th Block', area: 'Koramangala', city: 'Bengaluru', state: 'Karnataka', pincode: '560034' },
  { label: 'HSR Layout, Bengaluru', addressLine: '27th Main Road, Sector 1', area: 'HSR Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560102' },
  { label: 'Whitefield, Bengaluru', addressLine: 'ITPL Main Road, Brookefield', area: 'Whitefield', city: 'Bengaluru', state: 'Karnataka', pincode: '560066' }
]

const LABEL_OPTIONS = [
  { value: 'Home', icon: '🏠' },
  { value: 'Work', icon: '💼' },
  { value: 'Hostel / PG', icon: '🏨' },
  { value: 'Other', icon: '📍' }
]

export function formatLocationHeader(loc) {
  if (!loc) return 'Choose delivery location'
  const parts = [loc.addressLine, loc.area || loc.city, loc.state].filter(Boolean)
  const pinSuffix = loc.pincode ? ` - ${loc.pincode}` : ''
  return `${parts.join(', ')}${pinSuffix}`
}

export function getSavedLocationsForUser(username) {
  const key = `nexus_locations_${username || 'guest'}`
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed) && parsed.length > 0) return parsed
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCATIONS
}

export function getActiveLocationForUser(username) {
  const savedList = getSavedLocationsForUser(username)
  const activeKey = `nexus_active_location_id_${username || 'guest'}`
  try {
    const activeId = localStorage.getItem(activeKey)
    const found = savedList.find(l => l.id === activeId)
    if (found) return found
  } catch {
    // ignore storage errors
  }
  return savedList[0] || DEFAULT_LOCATIONS[0]
}

export default function LocationModal({
  isOpen,
  onClose,
  username,
  activeLocation,
  onSelectLocation
}) {
  const storageListKey = `nexus_locations_${username || 'guest'}`
  const storageActiveKey = `nexus_active_location_id_${username || 'guest'}`

  const [locations, setLocations] = useState(() => getSavedLocationsForUser(username))
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)

  // Form fields
  const [label, setLabel] = useState('Home')
  const [customTag, setCustomTag] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [area, setArea] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')
  const [pincode, setPincode] = useState('')
  const [instructions, setInstructions] = useState('')
  const [formError, setFormError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [detectingGps, setDetectingGps] = useState(false)
  const [lookingUpPin, setLookingUpPin] = useState(false)
  const [quickPin, setQuickPin] = useState('')

  useEffect(() => {
    if (isOpen) {
      setLocations(getSavedLocationsForUser(username))
      setFormError('')
      setStatusNotice('')
    }
  }, [isOpen, username])

  if (!isOpen) return null

  const persistLocations = (nextList) => {
    setLocations(nextList)
    try {
      localStorage.setItem(storageListKey, JSON.stringify(nextList))
    } catch {
      // ignore storage quota errors
    }
  }

  const handleChoose = (loc) => {
    try {
      localStorage.setItem(storageActiveKey, loc.id)
    } catch {
      // ignore
    }
    onSelectLocation(loc)
    onClose()
  }

  const resetForm = () => {
    setEditingId(null)
    setLabel('Home')
    setCustomTag('')
    setAddressLine('')
    setArea('')
    setCity('')
    setStateName('')
    setPincode('')
    setInstructions('')
    setFormError('')
    setStatusNotice('')
  }

  const openAddForm = () => {
    resetForm()
    setShowForm(true)
  }

  const openEditForm = (loc, e) => {
    e.stopPropagation()
    setEditingId(loc.id)
    const isPresetLabel = LABEL_OPTIONS.some(o => o.value === loc.label)
    setLabel(isPresetLabel ? loc.label : 'Other')
    setCustomTag(isPresetLabel ? '' : loc.label)
    setAddressLine(loc.addressLine || '')
    setArea(loc.area || '')
    setCity(loc.city || '')
    setStateName(loc.state || '')
    setPincode(loc.pincode || '')
    setInstructions(loc.instructions || '')
    setFormError('')
    setStatusNotice('')
    setShowForm(true)
  }

  const handleDelete = (id, e) => {
    e.stopPropagation()
    if (locations.length <= 1) {
      setStatusNotice('At least one saved delivery address is required. Edit it or add a new one first.')
      return
    }
    const nextList = locations.filter(l => l.id !== id)
    persistLocations(nextList)
    if (activeLocation?.id === id && nextList[0]) {
      try {
        localStorage.setItem(storageActiveKey, nextList[0].id)
      } catch {
        // ignore
      }
      onSelectLocation(nextList[0])
    }
    setStatusNotice('Address removed.')
  }

  const lookupPincodeDetails = async (pinValue, applyDirectly = false) => {
    const cleanPin = pinValue.trim()
    if (!/^\d{6}$/.test(cleanPin)) {
      setFormError('Please enter a valid 6-digit pincode (e.g. 560029).')
      return
    }
    setFormError('')
    setLookingUpPin(true)
    setStatusNotice('Checking pincode serviceability...')

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`)
      const json = await res.json()
      const postOffice = json?.[0]?.PostOffice?.[0]
      if (postOffice) {
        const resolvedCity = postOffice.District || postOffice.Block || ''
        const resolvedState = postOffice.State || ''
        const resolvedArea = postOffice.Name || ''

        if (applyDirectly) {
          const quickLoc = {
            id: `loc_${Date.now()}`,
            label: 'Pincode Delivery',
            icon: '📮',
            addressLine: `${resolvedArea}, ${resolvedCity}`,
            area: resolvedArea,
            city: resolvedCity,
            state: resolvedState,
            pincode: cleanPin,
            instructions: ''
          }
          const nextList = [quickLoc, ...locations]
          persistLocations(nextList)
          handleChoose(quickLoc)
          return
        }

        setArea(prev => prev || resolvedArea)
        setCity(resolvedCity)
        setStateName(resolvedState)
        setPincode(cleanPin)
        setStatusNotice(`Serviceable: ${resolvedArea}, ${resolvedCity}, ${resolvedState} (${cleanPin}) — Express Delivery available!`)
      } else {
        setStatusNotice('Could not auto-detect city for that pincode. You can type your City & State manually.')
      }
    } catch {
      setStatusNotice('Offline pincode lookup unavailable — please enter your City & State below.')
    } finally {
      setLookingUpPin(false)
    }
  }

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setFormError('Geolocation is not supported by this browser. Please enter your address manually.')
      return
    }

    setFormError('')
    setDetectingGps(true)
    setStatusNotice('Requesting your current GPS location...')

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          )
          const data = await res.json()
          const addr = data?.address || {}

          const detectedArea = addr.suburb || addr.neighbourhood || addr.residential || addr.road || ''
          const detectedCity = addr.city || addr.town || addr.village || addr.state_district || ''
          const detectedState = addr.state || ''
          const detectedPin = (addr.postcode || '').replace(/\D/g, '').slice(0, 6)
          const streetLine = [addr.house_number, addr.road, detectedArea].filter(Boolean).join(', ')

          setShowForm(true)
          setAddressLine(streetLine || data?.display_name?.split(',').slice(0, 2).join(', ') || '')
          setArea(detectedArea)
          setCity(detectedCity)
          setStateName(detectedState)
          setPincode(detectedPin)
          setStatusNotice('GPS location detected! Review or customize your flat/building details below and save.')
        } catch {
          setShowForm(true)
          setStatusNotice(`GPS coordinates captured (${latitude.toFixed(4)}, ${longitude.toFixed(4)}). Please fill in street & city details.`)
        } finally {
          setDetectingGps(false)
        }
      },
      (err) => {
        setDetectingGps(false)
        setFormError(
          err.code === 1
            ? 'Location permission was denied. Please allow browser location access or enter your address manually.'
            : 'Unable to detect GPS location right now. Please enter your address manually.'
        )
        setStatusNotice('')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handlePresetFill = (preset) => {
    setShowForm(true)
    setAddressLine(preset.addressLine)
    setArea(preset.area)
    setCity(preset.city)
    setStateName(preset.state)
    setPincode(preset.pincode)
    setFormError('')
    setStatusNotice(`Pre-filled ${preset.label}. Customize flat/house number and save!`)
  }

  const handleSaveAddress = (e) => {
    e.preventDefault()
    setFormError('')

    const cleanLine = addressLine.trim()
    const cleanArea = area.trim()
    const cleanCity = city.trim()
    const cleanState = stateName.trim()
    const cleanPin = pincode.trim()
    const resolvedLabel = label === 'Other' && customTag.trim() ? customTag.trim() : label
    const matchedOpt = LABEL_OPTIONS.find(o => o.value === label)

    if (!cleanLine) {
      setFormError('Please enter your House / Flat / Building / Landmark.')
      return
    }
    if (!cleanCity || !cleanState) {
      setFormError('Please enter both City and State.')
      return
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      setFormError('Please enter a valid 6-digit Pincode.')
      return
    }

    const newLoc = {
      id: editingId || `loc_${Date.now()}`,
      label: resolvedLabel,
      icon: matchedOpt ? matchedOpt.icon : '📍',
      addressLine: cleanLine,
      area: cleanArea,
      city: cleanCity,
      state: cleanState,
      pincode: cleanPin,
      instructions: instructions.trim()
    }

    let nextList
    if (editingId) {
      nextList = locations.map(l => (l.id === editingId ? newLoc : l))
    } else {
      nextList = [newLoc, ...locations]
    }

    persistLocations(nextList)
    setShowForm(false)
    handleChoose(newLoc)
  }

  return (
    <div className="loc-modal-backdrop" onClick={onClose}>
      <div className="loc-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="loc-modal-header">
          <div>
            <h3>📍 Choose Your Delivery Location</h3>
            <p>Delivery speeds, stock availability & checkout address update to match your location.</p>
          </div>
          <button type="button" className="loc-modal-close" onClick={onClose} aria-label="Close location picker">
            &times;
          </button>
        </div>

        {/* GPS & Quick Pincode Bar */}
        <div className="loc-quick-tools">
          <button
            type="button"
            className="loc-gps-btn"
            onClick={handleDetectGPS}
            disabled={detectingGps}
          >
            <span>{detectingGps ? '🛰️' : '🎯'}</span>
            <span>{detectingGps ? 'Detecting GPS...' : 'Use Current GPS Location'}</span>
          </button>

          <div className="loc-pin-apply-group">
            <input
              type="text"
              maxLength={6}
              value={quickPin}
              onChange={(e) => setQuickPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter 6-digit Pincode"
              className="loc-pin-input"
            />
            <button
              type="button"
              className="loc-pin-apply-btn"
              onClick={() => lookupPincodeDetails(quickPin, true)}
              disabled={lookingUpPin}
            >
              {lookingUpPin ? '...' : 'Apply'}
            </button>
          </div>
        </div>

        {statusNotice && <div className="loc-status-banner">{statusNotice}</div>}
        {formError && !showForm && <div className="loc-error-banner">{formError}</div>}

        {/* Toggle between Saved Locations and Custom Form */}
        {!showForm ? (
          <div className="loc-modal-body">
            <div className="loc-section-title-row">
              <span>Saved Addresses ({locations.length})</span>
              <button type="button" className="loc-add-new-btn" onClick={openAddForm}>
                + Add Custom Location
              </button>
            </div>

            <div className="loc-saved-list">
              {locations.map((loc) => {
                const isSelected = activeLocation?.id === loc.id
                return (
                  <div
                    key={loc.id}
                    className={`loc-saved-card ${isSelected ? 'active' : ''}`}
                    onClick={() => handleChoose(loc)}
                  >
                    <div className="loc-saved-main">
                      <div className="loc-saved-top">
                        <span className="loc-label-badge">
                          {loc.icon || '📍'} {loc.label}
                        </span>
                        {isSelected && <span className="loc-active-pill">Selected</span>}
                      </div>
                      <div className="loc-saved-address">
                        <strong>{loc.addressLine}</strong>
                        <span>
                          {[loc.area, loc.city, loc.state].filter(Boolean).join(', ')} — <b>{loc.pincode}</b>
                        </span>
                        {loc.instructions && (
                          <small className="loc-saved-note">Note: {loc.instructions}</small>
                        )}
                      </div>
                    </div>

                    <div className="loc-saved-actions">
                      <button
                        type="button"
                        className="loc-action-edit"
                        onClick={(e) => openEditForm(loc, e)}
                        title="Edit address"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="loc-action-del"
                        onClick={(e) => handleDelete(loc.id, e)}
                        title="Delete address"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="loc-presets-block">
              <span className="loc-presets-title">Quick Popular Hubs (click to customize):</span>
              <div className="loc-presets-row">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.pincode}
                    type="button"
                    className="loc-preset-chip"
                    onClick={() => handlePresetFill(preset)}
                  >
                    + {preset.label} ({preset.pincode})
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <form className="loc-custom-form" onSubmit={handleSaveAddress}>
            <div className="loc-section-title-row">
              <span>{editingId ? 'Edit Delivery Location' : 'Add Custom Delivery Location'}</span>
              <button
                type="button"
                className="loc-back-btn"
                onClick={() => {
                  setShowForm(false)
                  setFormError('')
                }}
              >
                ← Back to Saved
              </button>
            </div>

            {formError && <div className="loc-error-banner">{formError}</div>}

            <div className="loc-tags-row">
              {LABEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`loc-tag-chip ${label === opt.value ? 'active' : ''}`}
                  onClick={() => setLabel(opt.value)}
                >
                  <span>{opt.icon}</span>
                  <span>{opt.value}</span>
                </button>
              ))}
            </div>

            {label === 'Other' && (
              <div className="loc-field">
                <label>Custom Location Tag (optional)</label>
                <input
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  placeholder="e.g. Friend's Place, Library, Gym"
                />
              </div>
            )}

            <div className="loc-field">
              <label>Flat / House / Hostel / Building & Street *</label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="e.g. Room 204, SVN GENTS, KEB Colony"
                required
              />
            </div>

            <div className="loc-form-grid">
              <div className="loc-field">
                <label>Area / Colony / Landmark</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. BTM Layout 2nd Stage"
                />
              </div>

              <div className="loc-field">
                <label>Pincode (6 digits) *</label>
                <div className="loc-pin-inline">
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="560029"
                    required
                  />
                  <button
                    type="button"
                    className="loc-check-pin-btn"
                    onClick={() => lookupPincodeDetails(pincode, false)}
                    disabled={lookingUpPin}
                  >
                    {lookingUpPin ? '...' : 'Auto-fill'}
                  </button>
                </div>
              </div>

              <div className="loc-field">
                <label>City *</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru"
                  required
                />
              </div>

              <div className="loc-field">
                <label>State *</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g. Karnataka"
                  required
                />
              </div>
            </div>

            <div className="loc-field">
              <label>Delivery Instructions (optional)</label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Leave with security guard / Call before arriving"
              />
            </div>

            <div className="loc-form-actions">
              <button
                type="button"
                className="loc-cancel-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="loc-save-btn">
                {editingId ? 'Save & Deliver Here' : 'Save & Use This Location'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
