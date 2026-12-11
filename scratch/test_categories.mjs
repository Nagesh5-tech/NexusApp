import { execSync } from 'child_process'

function getProductCategory(raw) {
  const id = Number(raw.product_id || raw.productId || 0)
  const name = String(raw.name || raw.itemName || '').trim()
  const lowerName = name.toLowerCase()
  const rawCat = String(raw.category || raw.categoryType || raw.category_name || '').toLowerCase()
  const rawCatId = Number(raw.category_id || raw.categoryId || 0)

  // 1. Mobile Accessories
  if (
    rawCatId === 5 ||
    rawCat.includes('mobile acc') ||
    lowerName.includes('accessory') ||
    lowerName.includes('charger') ||
    lowerName.includes('cable') ||
    lowerName.includes('power bank') ||
    lowerName.includes('adapter') ||
    lowerName.includes('case') ||
    lowerName.includes('cover') ||
    lowerName.includes('airpod') ||
    lowerName.includes('earphone') ||
    (id >= 61 && id <= 71)
  ) {
    return 'Mobile Accessories'
  }

  // 2. Mobiles
  if (
    rawCatId === 4 ||
    (rawCat.includes('mobile') && !rawCat.includes('acc')) ||
    (lowerName.startsWith('mobile') && !lowerName.includes('accessory')) ||
    lowerName.includes('phone') ||
    lowerName.includes('iphone') ||
    lowerName.includes('samsung') ||
    lowerName.includes('pixel') ||
    lowerName.includes('oneplus') ||
    lowerName.includes('nokia') ||
    lowerName.includes('realme') ||
    (id >= 46 && id <= 60)
  ) {
    return 'Mobiles'
  }

  // 3. Shirts
  if (
    rawCatId === 1 ||
    rawCat.includes('shirt') ||
    lowerName.includes('shirt') ||
    lowerName.includes('plaid') ||
    lowerName.includes('polo') ||
    lowerName.includes('cotton') ||
    (id >= 1 && id <= 15) ||
    (id >= 27 && id <= 29) ||
    id === 162 ||
    id === 163
  ) {
    return 'Shirts'
  }

  // 4. Pants
  if (
    rawCatId === 2 ||
    rawCat.includes('pant') ||
    rawCat.includes('jean') ||
    rawCat.includes('trouser') ||
    lowerName.includes('pant') ||
    lowerName.includes('jean') ||
    lowerName.includes('trouser') ||
    lowerName.includes('chino') ||
    (id >= 16 && id <= 26) ||
    id === 30
  ) {
    return 'Pants'
  }

  // 5. Tech Accessories (TVs, Cameras, Audio, Laptops)
  if (
    rawCatId === 3 ||
    (rawCat.includes('accessories') && !rawCat.includes('mobile')) ||
    lowerName.startsWith('tv') ||
    lowerName.includes('dslr') ||
    lowerName.includes('nikon') ||
    lowerName.includes('speaker') ||
    lowerName.includes('laptop') ||
    lowerName.includes('smartwatch') ||
    lowerName.includes('camera') ||
    (id >= 31 && id <= 45)
  ) {
    return 'Accessories'
  }

  // 6. Vegetables
  if (
    rawCatId === 7 ||
    rawCat.includes('veg') ||
    (id >= 96 && id <= 138)
  ) {
    return 'Vegetables'
  }

  // 7. Fruits
  if (
    rawCatId === 8 ||
    rawCat.includes('fruit') ||
    (id >= 139 && id <= 159)
  ) {
    return 'Fruits'
  }

  // 8. General Grocery
  if (rawCatId === 6 || rawCat.includes('grocer')) {
    return 'Grocery'
  }

  return 'Shirts'
}

const cmd = '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pNagesh@1379 e_commerce_project -e "SELECT p.product_id, p.name, p.category_id, pi.image_url FROM products p LEFT JOIN productimages pi ON p.product_id = pi.product_id ORDER BY p.product_id;"'
const out = execSync(cmd, { encoding: 'utf8' })
const lines = out.trim().split('\n').slice(1)

const byCat = {}
lines.forEach(l => {
  const parts = l.split('\t')
  if (parts.length < 2) return
  const pid = Number(parts[0].trim())
  const name = parts[1].trim()
  const cid = parts[2] ? parts[2].trim() : ''
  const img = parts[3] ? parts[3].trim() : ''
  const cat = getProductCategory({ product_id: pid, name, category_id: cid, images: [img] })
  if (!byCat[cat]) byCat[cat] = []
  byCat[cat].push({ id: pid, name, cat })
})

for (const [k, v] of Object.entries(byCat)) {
  console.log(`=== Category: ${k} (Total: ${v.length}) ===`)
  console.log('   IDs:', v.map(x => x.id).join(', '))
}
