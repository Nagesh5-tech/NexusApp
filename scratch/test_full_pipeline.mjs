import { execSync } from 'child_process'
import { TRENDING_CATALOG } from '../src/data/trendingProducts.js'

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

function enhanceProductFull(raw) {
  if (!raw) return null
  const id = Number(raw.product_id || raw.productId || 0)
  const rawName = String(raw.name || raw.itemName || '').trim()
  const rawDesc = String(raw.description || raw.nutritionalFacts || '').trim()
  const cat = getProductCategory(raw)

  // Grocery handling
  if (cat === 'Vegetables' || cat === 'Fruits' || cat === 'Grocery') {
    const isFruit = cat === 'Fruits' || rawName.toLowerCase().includes('fruit')
    const subCategory = isFruit ? 'Fruits' : 'Vegetables'
    const groceryList = TRENDING_CATALOG.groceries
    const matched = groceryList.find(g => g.title.toLowerCase() === rawName.toLowerCase())
    const index = Math.abs(id - 101) % groceryList.length
    const gData = matched || groceryList[index]
    const rawImg = raw.imageUrl || raw.image_url || (raw.images && raw.images[0]) || (gData ? gData.image : '')

    return {
      ...raw,
      product_id: id,
      name: rawName || (gData ? gData.title : 'Organic Fresh Item'),
      original_name: rawName,
      brand: isFruit ? 'Nexus Orchard Fresh' : 'Nexus Fresh Farms',
      category: 'Grocery',
      category_name: 'Grocery',
      sub_category: subCategory,
      is_grocery: true,
      unit: raw.unit || (gData ? gData.unit : (isFruit ? 'Pack' : '500g')),
      description: rawDesc && rawDesc.length > 15 ? rawDesc : (gData ? gData.description : 'Certified organic produce.'),
      rating: (gData && gData.rating) || 4.8,
      reviews_count: (gData && gData.reviews) || 1200,
      badge: isFruit ? 'Orchard Fresh' : 'Farm Fresh',
      image_url: rawImg,
      images: [rawImg],
      price: Number(raw.price || (gData ? gData.price : 40)),
      mrp: Math.round(Number(raw.price || (gData ? gData.price : 40)) * 1.35),
      stock: raw.stock !== undefined ? Number(raw.stock) : 50
    }
  }

  // Fashion & Tech
  let catKey = 'shirts'
  if (cat === 'Pants') catKey = 'pants'
  else if (cat === 'Mobiles') catKey = 'mobiles'
  else if (cat === 'Mobile Accessories') catKey = 'mobileAccessories'
  else if (cat === 'Accessories') catKey = 'accessories'
  else catKey = 'shirts'

  const catalogList = TRENDING_CATALOG[catKey] || TRENDING_CATALOG.shirts
  const index = Math.abs(id - 1) % catalogList.length
  const trending = catalogList[index]

  const rawImg = raw.imageUrl || raw.image_url || (raw.images && raw.images[0])
  const isCustomUpload = rawImg && (rawImg.includes('cloudinary.com') || (!rawImg.includes('salessavvy/COSTOMER+IMAGES') && !rawImg.includes('unsplash.com')))
  const isGenericName = !rawName || /^(shirt|pant|mobile|tv|accessory|product)\s*\d+$/i.test(rawName.trim())
  const finalTitle = isGenericName ? trending.title : rawName
  const finalImage = isCustomUpload ? rawImg : trending.image

  return {
    ...raw,
    product_id: id,
    name: finalTitle,
    original_name: rawName,
    brand: isGenericName ? trending.brand : (raw.brand || 'Nexus Premium'),
    category: cat,
    category_name: cat,
    is_grocery: false,
    description: (rawDesc && rawDesc.length > 15 && !rawDesc.toLowerCase().startsWith('stylish men\'s shirt-'))
      ? rawDesc 
      : (isGenericName ? trending.description : (rawDesc || trending.description)),
    rating: Number(raw.rating) || trending.rating || 4.7,
    reviews_count: Number(raw.reviews_count) || trending.reviews || 850,
    badge: isGenericName ? trending.badge : 'Top Rated',
    image_url: finalImage,
    images: isCustomUpload ? [rawImg, ...(trending.altImages || [])] : [trending.image, ...(trending.altImages || [])],
    price: Number(raw.price || 999),
    mrp: Math.round(Number(raw.price || 999) * 1.35),
    stock: raw.stock !== undefined ? Number(raw.stock) : 50
  }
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
  const prod = enhanceProductFull({ product_id: pid, name, category_id: cid, images: [img] })
  if (!byCat[prod.category]) byCat[prod.category] = []
  byCat[prod.category].push(prod)
})

for (const [k, v] of Object.entries(byCat)) {
  console.log(`=== Category: ${k} (Total: ${v.length}) ===`)
  console.log('   Sample items:')
  v.slice(0, 3).forEach(x => console.log(`     - [ID ${x.product_id}] ${x.name} | Cat: ${x.category} | Img: ${x.image_url.slice(0, 50)}...`))
}
