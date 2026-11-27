export type Note = { layer: string; title: string; ingredients: string; description: string; art: 'citrus' | 'flower' | 'wood'; model?: string };
export type Product = {
  slug: string;
  name: string;
  mood: string;
  description: string;
  story: string;
  color: string;
  surface: string;
  size: string;
  priceLabel: string;
  notes: Note[];
  status: 'concept' | 'published';
};

// Konten dummy diizinkan pemilik untuk preview; bukan formula atau produk terverifikasi.
export const products: Product[] = [
  {
    slug: 'atman', name: 'ATMAN', mood: 'Citrus-woody. Clean. Elegant.',
    description: 'Karakter citrus-woody yang bersih dan elegan. Segar di awal, berempah lembut di tengah, dan hangat berkayu pada akhirnya.',
    story: 'Dalam konsep ini, ATMAN menjadi signature dengan karakter citrus-woody yang bersih dan elegan: kesegaran sitrus dan mint yang jernih di pembuka, rempah hangat dan melati di tengah, serta struktur kayu dan resin yang tenang pada penutup.',
    color: '#b8965b', surface: '#ddd3c4', size: '50 ml', priceLabel: 'Rp225.000', status: 'concept',
    notes: [
      { layer: 'Top notes', title: 'Bright opening.', ingredients: 'Bergamot · Lemon · Mint · Pink pepper', description: 'Crisp bergamot and bright lemon lifted by cool mint and a light spark of pink pepper.', art: 'citrus', model: '/models/note-top.glb' },
      { layer: 'Middle notes', title: 'Clean heart.', ingredients: 'Ginger · Nutmeg · Jasmine · Dry cedar', description: 'Subtle ginger and nutmeg warmth wrapped around clean white jasmine over dry cedarwood.', art: 'flower', model: '/models/note-heart.glb' },
      { layer: 'Base notes', title: 'Elegant trail.', ingredients: 'Sandalwood · Cedar · Amber · Labdanum · Vetiver', description: 'Dry sandalwood, cedar, and vetiver grounded by warm amber resin and quiet labdanum.', art: 'wood', model: '/models/note-base.glb' },
    ],
  },
  {
    slug: 'senja', name: 'Senja', mood: 'Warm. Woody. Quiet.', color: '#a0653f', surface: '#d9c5b3', size: '50 ml', priceLabel: 'Rp210.000', status: 'concept',
    description: 'Interpretasi hangat tentang cahaya terakhir dan waktu yang melambat.',
    story: 'Konsep pendamping signature dengan suasana kayu dan kehangatan yang lebih dalam. Nama dan komposisi ini masih ilustratif.',
    notes: [
      { layer: 'Top notes', title: 'Cahaya terakhir.', ingredients: 'Mandarin · Cardamom', description: 'Gagasan pembuka citrus dengan sentuhan rempah.', art: 'citrus' },
      { layer: 'Middle notes', title: 'Ruang yang tenang.', ingredients: 'Iris · Tea', description: 'Gagasan lapisan tengah yang lembut dan tenang.', art: 'flower' },
      { layer: 'Base notes', title: 'Hangat yang tinggal.', ingredients: 'Cedarwood · Amber accord', description: 'Gagasan penutup bernuansa kayu dan kehangatan.', art: 'wood' },
    ],
  },
  {
    slug: 'hening', name: 'Hening', mood: 'Fresh. Floral. Airy.', color: '#aab294', surface: '#d9ddcf', size: '50 ml', priceLabel: 'Rp240.000', status: 'concept',
    description: 'Interpretasi segar tentang ruang kosong dan pagi yang perlahan terbuka.',
    story: 'Konsep pendamping signature dengan suasana bunga dan kesegaran yang lapang. Nama dan komposisi ini masih ilustratif.',
    notes: [
      { layer: 'Top notes', title: 'Udara pagi.', ingredients: 'Bergamot · Green accord', description: 'Gagasan pembuka yang segar dan hijau.', art: 'citrus' },
      { layer: 'Middle notes', title: 'Bunga dalam sunyi.', ingredients: 'Jasmine · Lily accord', description: 'Gagasan lapisan bunga putih yang ringan.', art: 'flower' },
      { layer: 'Base notes', title: 'Ruang untuk bernapas.', ingredients: 'Soft woods · Musk', description: 'Gagasan penutup bernuansa kayu lembut.', art: 'wood' },
    ],
  },
];

export const signature = products[0];
export function findProduct(slug: string) { return products.find((product) => product.slug === slug); }
