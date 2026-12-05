export const categoryProductTypes = Object.freeze({
  'Skincare': [
    'Cleanser', 'Toner', 'Serum', 'Face Oil', 'Spot Treatment', 'Moisturiser', 'Face Mask', 'SPF', 'Exfoliant', 'Eye Care',
    'Lip Care', 'Under-Eye Patches', 'Pimple Patches', 'Face Razor', 'Other Skincare'
  ],
  'Haircare': [
    'Shampoo', 'Conditioner', 'Leave-in Conditioner', 'Hair Oil', 'Hair Mask',
    'Scalp Treatment', 'Growth Serum', 'Styling Product', 'Heat Protectant', 'Hair Colour',
    'Wig', 'Hair Extensions', 'Dry Shampoo', 'Detangling Cream', 'Hair Serum', 'Hair Gel',
    'Hair Glue', 'Hairbrush', 'Detangling Brush', 'Hair Dryer', 'Flat Iron', 'Microfibre Towel',
    'Satin Pillowcase', 'Hair Bonnet', 'Satin Hair Scarf', 'Silk Hair Bonnet', 'Silk Scarf',
    'Other Haircare'
  ],
  'Makeup': [
    'Foundation', 'Concealer', 'Powder', 'Blush', 'Bronzer', 'Highlighter', 'Eyeshadow',
    'Eyeliner', 'Mascara', 'Lipstick', 'Lip Gloss', 'Setting Spray', 'Tinted Sunscreen',
    'Primer', 'Contour', 'Compact Powder', 'Translucent Loose Powder', 'Setting Powder',
    'Finishing Spray', 'Eyebrow Pencil', 'Eyebrow Gel', 'Eyeshadow Primer', 'Lip Liner',
    'Lip Oil', 'Lip Balm', 'Eyelash Curler', 'Makeup Brush', 'Makeup Sponge', 'Other Makeup'
  ],
  'Nails': [
    'Nail Polish', 'Gel Polish', 'Nail Treatment', 'Press-on Nails', 'Nail Extension',
    'Nail Care Tool', 'Nail Glue', 'Nail Clipper', 'UV/LED Nail Lamp', 'Electric Nail Drill',
    'Nail Kit', 'Hand Mask', 'Foot Mask', 'Foot Scrub', 'Foot Cream', 'Foot File',
    'Other Foot Care', 'Other Nails'
  ],
  'Lashes': [
    'Strip Lashes', 'Individual Lashes', 'Lash Extension', 'Lash Adhesive', 'Lash Care',
    'Cluster Lashes', 'Magnetic Lashes', 'Other Lashes'
  ],
  'Body Care': [
    'Body Wash', 'Body Lotion', 'Body Butter', 'Body Cream', 'Body Scrub', 'Deodorant',
    'Hand Care', 'Face Wash', 'Intimate Wash', 'Bath Bomb', 'Exfoliating Gloves', 'Sunscreen',
    'Other Body Care'
  ],
  'Body Liquid': [
    'Body Wash', 'Shower Gel', 'Body Oil', 'Body Mist', 'Bath Oil', 'Shower Oil', 'Other Body Liquid'
  ],
  'Fragrance': [
    'Perfume', 'Eau de Parfum', 'Eau de Toilette', 'Perfume Oil', 'Fragrance Mist', 'Gift Set',
    'Other Fragrance'
  ],
  Jewellery: ['Ring', 'Necklace', 'Chain', 'Bangle', 'Bracelet', 'Earring', 'Pendant', 'Anklet'],
  'Tools & Accessories': [
    'Brush', 'Comb', 'Applicator', 'Beauty Device', 'Gua Sha & Face Rollers', 'Storage', 'Hair Tool', 'Other Tool'
  ]
})

export const productTypesForCategory = (category) => categoryProductTypes[category] || []

const nonCosmeticTypes = {
  'Skincare': [
    'Face Razor'
  ],
  'Haircare': [
    'Hairbrush',
    'Detangling Brush',
    'Hair Dryer',
    'Flat Iron',
    'Microfibre Towel',
    'Satin Pillowcase',
    'Hair Bonnet',
    'Satin Hair Scarf',
    'Silk Hair Bonnet',
    'Silk Scarf'
  ],
  'Makeup': [
    'Eyelash Curler',
    'Makeup Brush',
    'Makeup Sponge'
  ],
  'Nails': [
    'Nail Clipper',
    'UV/LED Nail Lamp',
    'Electric Nail Drill',
    'Foot File'
  ],
  'Body Care': [
    'Exfoliating Gloves'
  ]
}

export const isCosmeticProduct = (category, productType) => (
  !['Scented Candles', 'Tools & Accessories', 'Jewellery'].includes(category)
  && !nonCosmeticTypes[category]?.includes(productType)
)

export const jewelleryMaterials = {
  'solid-gold': 'Solid gold',
  'gold-plated': 'Gold plated',
  'sterling-silver': 'Sterling silver',
  'silver-plated': 'Silver plated',
  'natural-diamond': 'Natural diamond',
  'lab-grown-diamond': 'Lab-grown diamond',
  gemstone: 'Precious or semi-precious gemstone',
  other: 'Other material'
}

export const jewelleryMaterialFilters = { diamond: 'Diamonds', ...jewelleryMaterials }
