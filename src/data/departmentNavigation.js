export const departmentMenus = {
  'SKINCARE': {
    category: 'Skincare',
    editorialImage: 'home/uk-beauty-gallery/uk-skincare-ritual.webp',
    groups: [
      {
        title: 'Daily skincare',
        links: [
          ['Cleansers', 'Cleanser'],
          ['Moisturisers', 'Moisturiser'],
          ['Toners', 'Toner'],
          ['Exfoliants', 'Exfoliant'],
          ['Lip care', 'Lip Care']
        ]
      },
      {
        title: 'Targeted care',
        links: [
          ['Face masks', 'Face Mask'],
          ['Pimple patches', 'Pimple Patches'],
          ['Eye care', 'Eye Care'],
          ['Under-eye patches', 'Under-Eye Patches'],
          ['Face razors', 'Face Razor']
        ]
      }
    ],
    pictures: [
      ['Serums', 'Serum', 'products/illustrations/vitamin-c-brightening-serum.webp'],
      ['Sunscreen', 'SPF', 'products/illustrations/spf50-daily-sunscreen.webp']
    ]
  },
  'HAIRCARE': {
    category: 'Haircare',
    editorialImage: 'home/uk-beauty-gallery/uk-haircare-texture.webp',
    groups: [
      {
        title: 'Wash & condition',
        links: [
          ['Shampoos', 'Shampoo'],
          ['Conditioners', 'Conditioner'],
          ['Leave-in conditioner', 'Leave-in Conditioner'],
          ['Dry shampoo', 'Dry Shampoo'],
          ['Detangling cream', 'Detangling Cream']
        ]
      },
      {
        title: 'Style & finish',
        links: [
          ['Hair dryers', 'Hair Dryer'],
          ['Hairbrushes', 'Hairbrush'],
          ['Hair bonnets', 'Hair Bonnet'],
          ['Flat irons', 'Flat Iron'],
          ['Detangling brushes', 'Detangling Brush']
        ]
      }
    ],
    pictures: [
      ['Hair oils', 'Hair Oil', 'products/mielle-rosemary-mint-oil.webp'],
      ['Hair masks', 'Hair Mask', 'products/shea-moisture-raw-shea-deep-treatment-masque.webp']
    ]
  },
  'MAKEUP': {
    category: 'Makeup',
    showNewArrivals: true,
    editorialImage: 'home/uk-beauty-gallery/uk-makeup-colour.webp',
    groups: [
      {
        title: 'Face',
        links: [
          ['Foundation'],
          ['Blush'],
          ['Setting powder', 'Setting Powder'],
          ['Bronzer'],
          ['Setting spray', 'Setting Spray']
        ]
      },
      {
        title: 'Eyes & tools',
        links: [
          ['Mascara'],
          ['Makeup brushes', 'Makeup Brush'],
          ['Combs', 'Comb', 'Tools & Accessories'],
          ['Eyebrow gel', 'Eyebrow Gel'],
          ['Eyelash curlers', 'Eyelash Curler']
        ]
      }
    ],
    pictures: [
      ['Lip gloss', 'Lip Gloss', 'products/illustrations/gloss-bomb-lip-gloss.webp'],
      ['Highlighter', 'Highlighter', 'products/illustrations/highlighter-palette.webp'],
      ['Lipstick', 'Lipstick', 'products/illustrations/matte-liquid-lipstick.webp']
    ]
  },
  'NAILS & FEET': {
    category: 'Nails',
    editorialImage: 'editorial/nails-feet-spa.webp',
    groups: [
      {
        title: 'Nail care',
        links: [
          ['Press-on nails', 'Press-on Nails'],
          ['Nail kits', 'Nail Kit'],
          ['Nail clippers', 'Nail Clipper'],
          ['Nail polish', 'Nail Polish'],
          ['Nail glue', 'Nail Glue']
        ]
      },
      {
        title: 'Hands & feet',
        links: [
          ['Hand masks', 'Hand Mask'],
          ['Foot masks', 'Foot Mask'],
          ['Foot scrubs', 'Foot Scrub'],
          ['Foot cream', 'Foot Cream'],
          ['Foot files', 'Foot File']
        ]
      }
    ],
    pictures: [
      ['Gel polish', 'Gel Polish', 'products/illustrations/gel-nail-polish-set.webp'],
      ['Nail treatments', 'Nail Treatment', 'products/illustrations/nail-growth-serum.webp']
    ]
  },
  'LASHES': {
    category: 'Lashes',
    editorialImage: 'home/us-makeup-hero-mobile.webp',
    groups: [
      {
        title: 'Lash styles',
        links: [
          ['Cluster lashes', 'Cluster Lashes'],
          ['Individual lashes', 'Individual Lashes'],
          ['Lash extensions', 'Lash Extension']
        ]
      },
      { title: 'Lash essentials', links: [['Lash adhesive', 'Lash Adhesive'], ['Lash care', 'Lash Care']] }
    ],
    pictures: [
      ['Strip lashes', 'Strip Lashes', 'products/illustrations/mink-lashes.webp'],
      ['Shop all lashes', null, 'products/illustrations/magnetic-lash-kit.webp']
    ]
  },
  JEWELLERY: {
    category: 'Jewellery',
    theme: 'jewellery',
    editorialImage: 'editorial/jewellery-gold-necklaces.webp',
    groups: [
      {
        title: 'Shop by piece',
        links: [['Rings', 'Ring'], ['Necklaces', 'Necklace'], ['Chains', 'Chain'], ['Bangles', 'Bangle'], ['Bracelets', 'Bracelet']]
      },
      {
        title: 'Shop by material',
        links: [
          ['Solid gold', null, null, 'solid-gold'],
          ['Sterling silver', null, null, 'sterling-silver'],
          ['Diamonds', null, null, 'diamond'],
          ['Gemstone jewellery', null, null, 'gemstone']
        ]
      }
    ],
    pictures: [
      ['Solid gold chains', 'Chain', 'editorial/jewellery-gold-chain.webp', 'solid-gold'],
      ['Diamond rings', 'Ring', 'editorial/jewellery-diamond-ring.webp', 'diamond']
    ]
  },
  'BODY CARE': {
    category: 'Body Care',
    showNewArrivals: true,
    editorialImage: 'editorial/community-beauty-table-small.webp',
    groups: [
      {
        title: 'Bath & shower',
        links: [
          ['Body wash', 'Body Wash', 'Body Liquid'],
          ['Bath bombs', 'Bath Bomb'],
          ['Exfoliating gloves', 'Exfoliating Gloves'],
          ['Face wash', 'Face Wash'],
          ['Intimate washes', 'Intimate Wash']
        ]
      },
      {
        title: 'Everyday care',
        links: [
          ['Deodorant'],
          ['Body cream', 'Body Cream'],
          ['Sunscreen'],
          ['Body butter', 'Body Butter'],
          ['Hand care', 'Hand Care']
        ]
      }
    ],
    pictures: [
      ['Body lotions', 'Body Lotion', 'products/illustrations/collagen-body-lotion.webp'],
      ['Body scrubs', 'Body Scrub', 'products/illustrations/turmeric-body-scrub.webp']
    ]
  }
}

export function getDepartmentPath(category, productType, material) {
  const url = `/products?category=${encodeURIComponent(category)}`
  const type = productType ? `&productType=${encodeURIComponent(productType)}` : ''
  const materialFilter = material ? `&material=${encodeURIComponent(material)}` : ''
  return url + type + materialFilter
}
