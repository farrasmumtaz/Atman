export type Note = {
  layer: string;
  title: string;
  ingredients: string;
  description: string;
  art: 'citrus' | 'flower' | 'wood';
  model?: string;
};

export type ProductLiquid = {
  color: string;
  baseHex: string;
  midHex: string;
  topHex: string;
};

export type Product = {
  slug: string;
  name: string;
  badge: string;
  labelSubtitle: string;
  mood: string;
  moment: string;
  description: string;
  story: string;
  color: string;
  liquid: ProductLiquid;
  surface: string;
  image: string;
  detailImage: string;
  size: string;
  priceLabel: string;
  samplePriceLabel: string;
  notes: Note[];
  status: 'concept' | 'published';
};

// Konten konsep diizinkan pemilik untuk pratinjau; warna cairan, label, dan harga bersumber tunggal di file ini.
export const products: Product[] = [
  {
    slug: 'atman',
    name: 'ATMAN',
    badge: 'Signature',
    labelSubtitle: 'CITRUS WOODY',
    mood: 'Citrus woody. Clean. Quiet.',
    moment: 'For clear mornings through quiet afternoons at your desk.',
    description: 'A clean, quiet citrus woody character. Bright at the opening, softly spiced at the heart, and warm with dry woods at the base.',
    story: 'As our signature edition, ATMAN presents a citrus woody composition crafted in house in Bandung: crisp citrus and cool mint at the opening, warm spice and white jasmine at the heart, settled over dry woods and amber resin.',
    color: '#C98328',
    liquid: {
      color: '#C98328',
      baseHex: '#7A380E',
      midHex: '#BD6B19',
      topHex: '#E0A442',
    },
    surface: '#DDD3C4',
    image: '/images/renders/atman-preview-bottle.webp',
    detailImage: '/images/renders/atman.webp',
    size: '50 ml',
    priceLabel: 'Rp225.000',
    samplePriceLabel: 'Rp35.000',
    status: 'concept',
    notes: [
      {
        layer: 'Top notes',
        title: 'Freshly peeled citrus zest.',
        ingredients: 'Bergamot · Lemon · Mint · Pink pepper',
        description: 'Crisp bergamot and bright lemon lifted by cool mint and a gentle spark of pink pepper.',
        art: 'citrus',
        model: '/models/note-top.glb',
      },
      {
        layer: 'Middle notes',
        title: 'Warmth settles in.',
        ingredients: 'Ginger · Nutmeg · Jasmine · Dry cedar',
        description: 'Subtle ginger and nutmeg warmth wrapped around clean white jasmine over dry cedarwood.',
        art: 'flower',
        model: '/models/note-heart.glb',
      },
      {
        layer: 'Base notes',
        title: 'What lingers on your collar.',
        ingredients: 'Sandalwood · Cedar · Amber · Labdanum · Vetiver',
        description: 'Dry sandalwood, cedar, and vetiver grounded by warm amber resin and quiet labdanum.',
        art: 'wood',
        model: '/models/note-base.glb',
      },
    ],
  },
  {
    slug: 'fajar',
    name: 'Fajar',
    badge: 'Study 02',
    labelSubtitle: 'FRESH DEW',
    mood: 'Fresh. Dewy. Airy.',
    moment: 'For the first steps out while dawn air is still cool and clear.',
    description: 'Crisp bergamot, morning dew, and a sheer touch of white cedar.',
    story: 'An airy morning study opening with bright citrus, unfolding into soft white petals, and resting on a transparent woody base.',
    color: '#D9C89A',
    liquid: {
      color: '#D9C89A',
      baseHex: '#8E7D54',
      midHex: '#C5B382',
      topHex: '#E8DCB6',
    },
    surface: '#E2DDD0',
    image: '/images/renders/fajar-preview-bottle.webp',
    detailImage: '/images/renders/fajar-preview-bottle.webp',
    size: '50 ml',
    priceLabel: 'Rp210.000',
    samplePriceLabel: 'Rp35.000',
    status: 'concept',
    notes: [
      {
        layer: 'Top notes',
        title: 'Morning air.',
        ingredients: 'Bergamot · Green accord',
        description: 'Bright green bergamot and cool morning mist opening cleanly on skin.',
        art: 'citrus',
      },
      {
        layer: 'Middle notes',
        title: 'White petals in quiet light.',
        ingredients: 'Jasmine · Lily accord',
        description: 'Airy white floral heart keeping the composition light and transparent.',
        art: 'flower',
      },
      {
        layer: 'Base notes',
        title: 'Soft space to breathe.',
        ingredients: 'White cedar · Soft musk',
        description: 'Sheer dry cedar and subtle skin musk lingering gently past midday.',
        art: 'wood',
      },
    ],
  },
  {
    slug: 'teduh',
    name: 'Teduh',
    badge: 'Study 03',
    labelSubtitle: 'WOODY EARTHY',
    mood: 'Earthy. Woody. Grounded.',
    moment: 'For long evenings and unhurried conversations.',
    description: 'Smooth vetiver, dark earthy woods, and slow warm resin.',
    story: 'A deep earthy woody study shaped for dusk through late evening, balancing dark timber, quiet tea, and warm amber resin.',
    color: '#5C3318',
    liquid: {
      color: '#5C3318',
      baseHex: '#241106',
      midHex: '#4E2912',
      topHex: '#7A4726',
    },
    surface: '#D4C3B2',
    image: '/images/renders/teduh-preview-bottle.webp',
    detailImage: '/images/renders/teduh-preview-bottle.webp',
    size: '50 ml',
    priceLabel: 'Rp240.000',
    samplePriceLabel: 'Rp35.000',
    status: 'concept',
    notes: [
      {
        layer: 'Top notes',
        title: 'Warm twilight spice.',
        ingredients: 'Mandarin · Cardamom',
        description: 'Spiced cardamom paired with muted peel oils for a calm entry.',
        art: 'citrus',
      },
      {
        layer: 'Middle notes',
        title: 'Quiet dry woods.',
        ingredients: 'Orris root · Black tea',
        description: 'Smoked black tea leaves over dry powdery orris and warm timber.',
        art: 'flower',
      },
      {
        layer: 'Base notes',
        title: 'Deep earth and resin.',
        ingredients: 'Vetiver · Dark cedar · Amber resin',
        description: 'Dark soil vetiver, roasted cedar, and resin settling close to warm fabric.',
        art: 'wood',
      },
    ],
  },
];

export const signature = products[0];

export function findProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}
