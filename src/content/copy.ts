const rawWhatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '6281234567890').replace(/\D/g, '');
const whatsappNumber = rawWhatsappNumber.length >= 8 ? rawWhatsappNumber : '6281234567890';
const rawCity = (process.env.NEXT_PUBLIC_BRAND_CITY ?? '').trim();
const brandCity = rawCity.length > 0 ? rawCity : 'Jakarta';
const rawTrialCount = (process.env.NEXT_PUBLIC_FORMULA_TRIALS ?? '').trim();
const formulaTrialCount = rawTrialCount.length > 0 ? rawTrialCount : '14';
const rawInstagram = (process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '').trim();
const instagramUrl =
  rawInstagram.length > 0 && /^https?:\/\//i.test(rawInstagram)
    ? rawInstagram
    : 'https://instagram.com/atman.perfumery';

export const brandConstants = {
  brandName: 'ATMAN',
  city: brandCity,
  formulaTrials: formulaTrialCount,
  defaultSize: '50 ml',
  defaultPrice: 'Rp225.000',
  sampleSize: '2 ml',
  samplePrice: 'Rp35.000',
  discoveryPrice: 'Rp95.000',
  whatsappNumber,
  instagramUrl,
} as const;

export const noteModelsConfig = {
  urls: {
    top: '/models/note-top.glb',
    heart: '/models/note-heart.glb',
    base: '/models/note-base.glb',
  },
} as const;

export const heroCopy = {
  brand: brandConstants.brandName,
  headline: 'Wangi yang tidak berisik.',
  left: 'Diracik sendiri. Satu botol, satu cerita tentang diri.',
  right: `${brandConstants.defaultSize} · Citrus-woody · Unisex`,
  bottom: `Dari ${brandConstants.city}, untuk yang suka wangi yang tertinggal, bukan yang mendahului.`,
  specs: `${brandConstants.defaultSize} · ${brandConstants.defaultPrice}`,
  chips: ['Bergamot', 'Jahe', 'Cendana & Amber'] as const,
  cta: 'Jelajahi Koleksi',
  scrollCue: 'Gulir',
} as const;

export const aboutCopy = {
  label: 'Tentang ATMAN',
  heading: 'Tentang ATMAN',
  lines: [
    'Dalam bahasa Sanskerta, Atman berarti diri ruang tenang untuk kembali hadir sebelum hari dimulai.',
    'Kami meraciknya sendiri agar setiap botol hadir jujur, meninggalkan jejak yang menemani tanpa mendahului.',
    `Setelah ${brandConstants.formulaTrials} percobaan di meja kerja, hanya satu komposisi yang tersisa.`,
  ] as readonly string[],
} as const;

export const notesCopy = {
  label: 'Preview • Concept',
  title: 'Three layers.',
  timelineStops: ['0', '15 min', '3 hrs', '8 hrs'] as const,
  panels: [
    {
      numeral: '01',
      marker: '01 / 03 · Opening · Top notes',
      timeRange: '0–15 min / Freshly peeled citrus zest.',
      title: 'Bright',
      ingredients: ['Bergamot', 'Lemon', 'Mint', 'Pink Pepper'] as const,
      description: 'Crisp bergamot and bright lemon lifted by cool mint and a light spark of pink pepper.',
      model: noteModelsConfig.urls.top,
      paths: [
        'M145 60 A95 95 0 1 0 227 108 M145 70 A85 85 0 1 0 218 113',
        'M140 145 Q130 112 138 81 Q111 82 94 99 Q109 128 140 145 Z M136 151 Q104 139 85 108 Q71 126 70 148 Q101 158 136 151 Z M136 160 Q101 158 70 159 Q73 182 88 199 Q113 183 136 160 Z M142 164 Q117 191 96 207 Q112 225 137 229 Q147 196 142 164 Z M150 164 Q146 198 148 230 Q172 229 191 215 Q177 184 150 164 Z M157 160 Q181 184 199 208 Q217 192 223 168 Q190 159 157 160 Z M158 151 Q190 160 225 157 Q226 135 214 118 Q185 130 158 151 Z',
        'M158 138 Q155 96 158 53 A98 98 0 0 1 241 101 Q201 120 158 138 Z M165 123 Q166 92 166 68 Q198 70 225 98 Q197 109 165 123 Z',
      ],
    },
    {
      numeral: '02',
      marker: '02 / 03 · Heart · Middle notes',
      timeRange: '1–3 hrs / Warmth settles in.',
      title: 'Clean',
      ingredients: ['Ginger', 'Nutmeg', 'Jasmine', 'Dry Cedar'] as const,
      description: 'Subtle ginger and nutmeg warmth wrapped around clean white jasmine over dry cedarwood.',
      model: noteModelsConfig.urls.heart,
      paths: [
        'M150 150 C116 118 118 62 150 48 C182 62 184 118 150 150 Z M150 150 C184 182 182 238 150 252 C118 238 116 182 150 150 Z',
        'M150 150 C137 105 175 64 204 70 C225 98 200 148 150 150 Z M150 150 C163 195 125 236 96 230 C75 202 100 152 150 150 Z',
        'M150 150 C100 148 75 98 96 70 C125 64 163 105 150 150 Z M150 150 C200 152 225 202 204 230 C175 236 137 195 150 150 Z',
      ],
    },
    {
      numeral: '03',
      marker: '03 / 03 · Drydown · Base notes',
      timeRange: '4–8 hrs / What lingers on your collar.',
      title: 'Elegant',
      ingredients: ['Sandalwood', 'Cedar', 'Amber', 'Labdanum', 'Vetiver'] as const,
      description: 'Dry sandalwood, cedar, and vetiver grounded by warm amber resin and quiet labdanum.',
      model: noteModelsConfig.urls.base,
      paths: [
        'M152 40 C210 42 259 84 260 145 C262 205 214 257 152 260 C88 262 41 215 39 154 C37 91 88 37 152 40 Z',
        'M155 69 C201 72 234 109 229 154 C225 201 194 232 148 229 C102 226 68 193 73 147 C77 102 111 65 155 69 Z M159 85 C197 88 219 116 216 153 C213 190 185 216 150 213 C112 210 83 183 87 146 C90 112 123 80 159 85 Z',
        'M155 102 C184 104 205 126 201 155 C198 184 177 201 148 199 C119 196 98 175 103 147 C107 119 126 98 155 102 Z M152 121 C170 119 185 134 184 151 C183 169 169 182 151 180 C133 178 120 167 122 150 C124 133 136 123 152 121 Z M228 208 L211 198 L201 201 L185 187',
      ],
    },
  ],
} as const;

export type CollectionProductCopy = {
  name: string;
  status: string;
  moment: string;
  description: string;
  color: string;
  image: string;
  size: string;
  priceLabel: string;
  samplePriceLabel: string;
  href?: string;
};

export const collectionCopy = {
  heading: 'Koleksi',
  primaryCta: 'Pesan via WhatsApp',
  sampleCta: 'Coba dulu, sample 2 ml',
  // TODO: Harga dan detail ukuran dapat diperbarui saat formula resmi dikunci.
  products: [
    {
      name: 'ATMAN',
      status: 'Signature',
      moment: 'Untuk pagi yang jernih hingga sore yang tenang di ruang kerja.',
      description: 'Citrus-woody, bersih dan elegan.',
      color: '#F3D27A',
      image: '/images/renders/atman-preview-bottle.webp',
      size: '50 ml',
      priceLabel: 'Rp225.000',
      samplePriceLabel: brandConstants.samplePrice,
      href: '/products/atman',
    },
    {
      name: 'Fajar',
      status: 'Eksplorasi 02',
      moment: 'Untuk langkah pertama saat udara subuh masih sejuk dan bersih.',
      description: 'Bergamot segar, embun pagi, dan cedar tipis.',
      color: '#E5DEC9',
      image: '/images/renders/fajar-preview-bottle.webp',
      size: '50 ml',
      priceLabel: 'Rp210.000',
      samplePriceLabel: brandConstants.samplePrice,
      href: '/products/senja',
    },
    {
      name: 'Teduh',
      status: 'Eksplorasi 03',
      moment: 'Untuk malam yang panjang dan percakapan yang tidak terburu-buru.',
      description: 'Vetiver lembut, kayu hangat, dan amber pelan.',
      color: '#C8A878',
      image: '/images/renders/teduh-preview-bottle.webp',
      size: '50 ml',
      priceLabel: 'Rp240.000',
      samplePriceLabel: brandConstants.samplePrice,
      href: '/products/hening',
    },
  ] as readonly CollectionProductCopy[],
  discoverySet: {
    title: 'Discovery set 3 × 2 ml',
    description: 'Coba ATMAN, Fajar, dan Teduh langsung di kulitmu sebelum memilih botol penuh.',
    priceLabel: brandConstants.discoveryPrice,
    cta: 'Pesan via WhatsApp',
  },
} as const;

export const footerCopy = {
  brand: brandConstants.brandName,
  craftNote: 'Diracik sendiri',
  city: brandConstants.city,
  whatsappLabel: 'WhatsApp',
  instagramLabel: 'Instagram',
  backToCollectionLabel: 'Koleksi',
} as const;
