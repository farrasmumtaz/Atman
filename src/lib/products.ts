export type Note = { layer: string; title: string; ingredients: string; description: string; art: 'citrus' | 'flower' | 'wood'; model?: string };
export type Product = {
  slug: string;
  name: string;
  mood: string;
  description: string;
  story: string;
  color: string;
  surface: string;
  notes: Note[];
  status: 'concept' | 'published';
};

// Konten dummy diizinkan pemilik untuk preview; bukan formula atau produk terverifikasi.
export const products: Product[] = [
  {
    slug: 'atman', name: 'ATMAN', mood: 'Citrus-woody. Clean. Elegant.',
    description: 'Karakter citrus-woody yang bersih dan elegan. Segar di awal, berempah lembut di tengah, dan hangat berkayu pada akhirnya.',
    story: 'Dalam konsep ini, ATMAN menjadi signature dengan karakter citrus-woody yang bersih dan elegan: kesegaran sitrus dan mint yang jernih di pembuka, rempah hangat dan melati di tengah, serta struktur kayu dan resin yang tenang pada penutup.',
    color: '#b8965b', surface: '#ddd3c4', status: 'concept',
    notes: [
      { layer: 'Top notes', title: 'Awal yang terang.', ingredients: 'Bergamot · Lemon · Mint · Pink pepper', description: 'Kesegaran bergamot dan lemon yang jernih, berpadu sentuhan mint sejuk dan aksen pink pepper yang ringan.', art: 'citrus', model: '/models/notes-top.glb' },
      { layer: 'Middle notes', title: 'Hati yang bersih.', ingredients: 'Ginger · Nutmeg · Jasmine · Dry cedar', description: 'Jahe dan pala memberi kehangatan halus di sekitar melati putih yang tenang dan karakter dry cedar.', art: 'flower', model: '/models/notes-middle.glb' },
      { layer: 'Base notes', title: 'Jejak kayu elegan.', ingredients: 'Sandalwood · Cedar · Amber · Labdanum · Vetiver', description: 'Sandalwood, cedar, dan vetiver membentuk struktur kayu yang kering dan elegan, diperdalam amber dan labdanum.', art: 'wood', model: '/models/notes-base.glb' },
    ],
  },
  {
    slug: 'senja', name: 'Senja', mood: 'Warm. Woody. Quiet.', color: '#a0653f', surface: '#d9c5b3', status: 'concept',
    description: 'Interpretasi hangat tentang cahaya terakhir dan waktu yang melambat.',
    story: 'Konsep pendamping signature dengan suasana kayu dan kehangatan yang lebih dalam. Nama dan komposisi ini masih ilustratif.',
    notes: [
      { layer: 'Top notes', title: 'Cahaya terakhir.', ingredients: 'Mandarin · Cardamom', description: 'Gagasan pembuka citrus dengan sentuhan rempah.', art: 'citrus' },
      { layer: 'Middle notes', title: 'Ruang yang tenang.', ingredients: 'Iris · Tea', description: 'Gagasan lapisan tengah yang lembut dan tenang.', art: 'flower' },
      { layer: 'Base notes', title: 'Hangat yang tinggal.', ingredients: 'Cedarwood · Amber accord', description: 'Gagasan penutup bernuansa kayu dan kehangatan.', art: 'wood' },
    ],
  },
  {
    slug: 'hening', name: 'Hening', mood: 'Fresh. Floral. Airy.', color: '#aab294', surface: '#d9ddcf', status: 'concept',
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
