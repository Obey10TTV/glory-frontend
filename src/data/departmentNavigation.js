// The category values match the catalogue and seller listing forms.
export const departmentCategories = {
  'SKINCARE': 'Skincare',
  'HAIRCARE': 'Haircare',
  'MAKEUP': 'Makeup',
  'NAILS & FEET': 'Nails',
  'LASHES': 'Lashes',
  'BODY CARE': 'Body Care'
}

export const departmentGroups = {
  'SKINCARE': [
    {
      title: 'Daily skincare',
      types: [
        ['Cleansers', 'Cleanser'],
        ['Toners', 'Toner'],
        ['Serums', 'Serum'],
        ['Moisturisers', 'Moisturiser'],
        ['Sunscreen', 'SPF'],
        'Exfoliant'
      ]
    },
    {
      title: 'Masks & targeted care',
      types: [
        ['Face Masks', 'Face Mask'],
        'Under-Eye Patches',
        'Pimple Patches',
        'Eye Care',
        'Lip Care'
      ]
    },
    {
      title: 'Tools',
      types: [
        ['Face Razors', 'Face Razor']
      ]
    }
  ],
  'HAIRCARE': [
    {
      title: 'Wash & condition',
      types: [
        ['Shampoos', 'Shampoo'],
        ['Conditioners', 'Conditioner'],
        'Dry Shampoo',
        'Leave-in Conditioner',
        'Hair Mask',
        'Detangling Cream',
        'Scalp Treatment'
      ]
    },
    {
      title: 'Treat & style',
      types: [
        'Hair Oil',
        'Hair Serum',
        'Growth Serum',
        'Hair Gel',
        'Hair Glue',
        'Styling Product',
        'Heat Protectant',
        'Hair Colour',
        'Wig',
        'Hair Extensions'
      ]
    },
    {
      title: 'Brushes & heat tools',
      types: [
        'Hairbrush',
        'Detangling Brush',
        ['Hair Dryers', 'Hair Dryer'],
        ['Flat Irons', 'Flat Iron']
      ]
    },
    {
      title: 'Hair wraps & accessories',
      types: [
        ['Microfibre Towels', 'Microfibre Towel'],
        ['Satin Pillowcases', 'Satin Pillowcase'],
        ['Hair Bonnets', 'Hair Bonnet'],
        ['Satin Hair Scarves', 'Satin Hair Scarf'],
        ['Silk Hair Bonnets', 'Silk Hair Bonnet'],
        ['Silk Scarves', 'Silk Scarf']
      ]
    }
  ],
  'MAKEUP': [
    {
      title: 'Face',
      types: [
        'Tinted Sunscreen',
        'Primer',
        'Foundation',
        'Concealer',
        'Contour',
        'Highlighter',
        'Blush',
        'Bronzer',
        'Powder',
        'Compact Powder',
        'Translucent Loose Powder',
        'Setting Powder',
        'Setting Spray',
        'Finishing Spray'
      ]
    },
    {
      title: 'Eyes & brows',
      types: [
        'Eyebrow Pencil',
        'Eyebrow Gel',
        'Eyeshadow',
        'Eyeshadow Primer',
        'Eyeliner',
        'Mascara'
      ]
    },
    {
      title: 'Lips',
      types: [
        'Lip Liner',
        'Lip Oil',
        'Lip Balm',
        'Lipstick',
        'Lip Gloss'
      ]
    },
    {
      title: 'Lashes & tools',
      types: [
        ['Strip Lashes', 'Strip Lashes', 'Lashes'],
        ['Cluster Lashes', 'Cluster Lashes', 'Lashes'],
        'Eyelash Curler',
        ['Makeup Brushes', 'Makeup Brush'],
        ['Brushes', 'Brush', 'Tools & Accessories'],
        ['Combs', 'Comb', 'Tools & Accessories'],
        'Makeup Sponge'
      ]
    }
  ],
  'NAILS & FEET': [
    {
      title: 'Colour & enhancements',
      types: [
        'Nail Polish',
        'Gel Polish',
        'Press-on Nails',
        'Nail Glue',
        'Nail Extension'
      ]
    },
    {
      title: 'Nail care & tools',
      types: [
        'Nail Treatment',
        ['Nail Clippers', 'Nail Clipper'],
        'Nail Care Tool',
        ['UV/LED Nail Lamps', 'UV/LED Nail Lamp'],
        ['Electric Nail Drills', 'Electric Nail Drill'],
        ['Nail Kits', 'Nail Kit']
      ]
    },
    {
      title: 'Hands & feet',
      types: [
        ['Hand Masks', 'Hand Mask'],
        ['Foot Masks', 'Foot Mask'],
        ['Foot Scrubs', 'Foot Scrub'],
        'Foot Cream',
        'Foot File',
        'Other Foot Care'
      ]
    }
  ],
  'LASHES': [
    {
      title: 'Lashes',
      types: [
        'Strip Lashes',
        'Cluster Lashes',
        'Individual Lashes',
        'Lash Extension',
        'Lash Adhesive',
        'Lash Care'
      ]
    }
  ],
  'BODY CARE': [
    {
      title: 'Cleansing & bathing',
      types: [
        'Body Wash',
        ['Face Wash', 'Face Wash'],
        ['Intimate Washes', 'Intimate Wash'],
        ['Bath Bombs', 'Bath Bomb']
      ]
    },
    {
      title: 'Care & protection',
      types: [
        'Exfoliating Gloves',
        'Body Scrub',
        'Body Lotion',
        'Body Butter',
        'Body Cream',
        'Deodorant',
        ['Sunscreen', 'Sunscreen'],
        'Hand Care'
      ]
    }
  ]
}

export function getDepartmentItems(department, group) {
  return group.types.map(item => {
    const [label, productType = label, category = departmentCategories[department]] = Array.isArray(item) ? item : [item]
    return {
      label,
      path: `/products?category=${encodeURIComponent(category)}&productType=${encodeURIComponent(productType)}`
    }
  })
}
