export const departmentMenus = {
  'SKINCARE': {
    category: 'Skincare',
    arrivalsImage: 'home/uk-beauty-gallery/uk-skincare-ritual.webp',
    groups: [
      { title: 'Daily skincare', links: [['Cleansers', 'Cleanser'], ['Moisturisers', 'Moisturiser'], ['Toners', 'Toner']] },
      { title: 'Targeted care', links: [['Face masks', 'Face Mask'], ['Pimple patches', 'Pimple Patches'], ['Eye care', 'Eye Care']] }
    ],
    pictures: [
      ['Serums', 'Serum', 'products/illustrations/vitamin-c-brightening-serum.webp'],
      ['Sunscreen', 'SPF', 'products/illustrations/spf50-daily-sunscreen.webp']
    ]
  },
  'HAIRCARE': {
    category: 'Haircare',
    arrivalsImage: 'home/uk-beauty-gallery/uk-haircare-texture.webp',
    groups: [
      { title: 'Wash & condition', links: [['Shampoos', 'Shampoo'], ['Conditioners', 'Conditioner'], ['Leave-in conditioner', 'Leave-in Conditioner']] },
      { title: 'Style & finish', links: [['Hair dryers', 'Hair Dryer'], ['Hairbrushes', 'Hairbrush'], ['Hair bonnets', 'Hair Bonnet']] }
    ],
    pictures: [
      ['Hair oils', 'Hair Oil', 'products/mielle-rosemary-mint-oil.webp'],
      ['Hair masks', 'Hair Mask', 'products/shea-moisture-raw-shea-deep-treatment-masque.webp']
    ]
  },
  'MAKEUP': {
    category: 'Makeup',
    arrivalsImage: 'home/uk-beauty-gallery/uk-makeup-colour.webp',
    groups: [
      { title: 'Face', links: [['Foundation'], ['Blush'], ['Setting powder', 'Setting Powder']] },
      { title: 'Eyes & tools', links: [['Mascara'], ['Makeup brushes', 'Makeup Brush'], ['Combs', 'Comb', 'Tools & Accessories']] }
    ],
    pictures: [
      ['Lip gloss', 'Lip Gloss', 'products/illustrations/gloss-bomb-lip-gloss.webp'],
      ['Highlighter', 'Highlighter', 'products/illustrations/highlighter-palette.webp']
    ]
  },
  'NAILS & FEET': {
    category: 'Nails',
    arrivalsImage: 'home/nails-and-feet.webp',
    groups: [
      { title: 'Nail care', links: [['Press-on nails', 'Press-on Nails'], ['Nail kits', 'Nail Kit'], ['Nail clippers', 'Nail Clipper']] },
      { title: 'Hands & feet', links: [['Hand masks', 'Hand Mask'], ['Foot masks', 'Foot Mask'], ['Foot scrubs', 'Foot Scrub']] }
    ],
    pictures: [
      ['Gel polish', 'Gel Polish', 'products/illustrations/gel-nail-polish-set.webp'],
      ['Nail treatments', 'Nail Treatment', 'products/illustrations/nail-growth-serum.webp']
    ]
  },
  'LASHES': {
    category: 'Lashes',
    arrivalsImage: 'home/us-makeup-hero-mobile.webp',
    groups: [
      { title: 'Lash styles', links: [['Cluster lashes', 'Cluster Lashes'], ['Individual lashes', 'Individual Lashes']] },
      { title: 'Lash essentials', links: [['Lash adhesive', 'Lash Adhesive'], ['Lash care', 'Lash Care']] }
    ],
    pictures: [
      ['Strip lashes', 'Strip Lashes', 'products/illustrations/mink-lashes.webp'],
      ['Shop all lashes', null, 'products/illustrations/magnetic-lash-kit.webp']
    ]
  },
  'BODY CARE': {
    category: 'Body Care',
    arrivalsImage: 'editorial/community-beauty-table-small.webp',
    groups: [
      { title: 'Bath & shower', links: [['Body wash', 'Body Wash'], ['Bath bombs', 'Bath Bomb'], ['Exfoliating gloves', 'Exfoliating Gloves']] },
      { title: 'Everyday care', links: [['Deodorant'], ['Body cream', 'Body Cream'], ['Sunscreen']] }
    ],
    pictures: [
      ['Body lotions', 'Body Lotion', 'products/illustrations/collagen-body-lotion.webp'],
      ['Body scrubs', 'Body Scrub', 'products/illustrations/turmeric-body-scrub.webp']
    ]
  }
}

export function getDepartmentPath(category, productType) {
  const url = `/products?category=${encodeURIComponent(category)}`
  return productType ? `${url}&productType=${encodeURIComponent(productType)}` : url
}
