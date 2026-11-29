export type Note = {
  stage: string;
  title: string;
  tags: string;
  description: string;
  art: 'citrus' | 'flower' | 'wood';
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
  subtitle: string;
  labelSubtitle: string;
  mood: string;
  description: string;
  storyLines: readonly string[];
  developmentStatus: string;
  color: string;
  liquid: ProductLiquid;
  surface: string;
  image: string;
  detailImage: string;
  notes: Note[];
  status: 'concept';
};

// Simpan referensi visual varian eksplorasi lain di disk agar tetap bisa dipakai apabila dibutuhkan nanti.
export const archivedVisualAssets = [
  '/images/renders/fajar-preview-bottle.webp',
  '/images/renders/teduh-preview-bottle.webp',
] as const;

export const products: Product[] = [
  {
    slug: 'atman',
    name: 'ATMAN',
    subtitle: 'Signature 01',
    labelSubtitle: 'Signature 01',
    mood: 'Fresh · Clean · Soft woody',
    description: 'Sebuah eksplorasi tentang kesegaran yang bersih, musk yang lembut, dan sentuhan kayu untuk keseharian.',
    developmentStatus: 'Sedang dikembangkan',
    storyLines: [
      'Berawal dari parfum yang ingin kami pakai setiap hari.',
      'Bersih, segar, dan terasa nyaman. Itulah titik awal ATMAN: keinginan untuk menciptakan wewangian yang mudah menjadi bagian dari keseharian.',
      'Kami membayangkannya hadir di pagi sebelum berangkat, di sela aktivitas, hingga saat hari mulai melambat. Aroma yang terasa akrab, dengan karakter yang tetap milik sendiri.',
      'Dari rutinitas kecil, menjadi sesuatu yang personal.',
    ],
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
    status: 'concept',
    notes: [
      {
        stage: '01 / Kesegaran',
        title: 'Segar.',
        tags: 'Citrus · Cerah · Ringan',
        description: 'Nuansa citrus yang cerah dan ringan, seperti awal hari setelah mandi.',
        art: 'citrus',
      },
      {
        stage: '02 / Karakter',
        title: 'Bersih.',
        tags: 'Clean · Lembut · Airy',
        description: 'Sentuhan lembut yang memberi kesan rapi dan nyaman untuk keseharian.',
        art: 'flower',
      },
      {
        stage: '03 / Kesan',
        title: 'Lembut.',
        tags: 'Soft woody · Musk',
        description: 'Nuansa kayu dan musk yang menjadi arah karakter tenang dan personal.',
        art: 'wood',
      },
    ],
  },
];

export const signature = products[0];

export function findProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}
