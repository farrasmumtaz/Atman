export const brandConstants = {
  brandName: 'ATMAN',
  signatureLabel: 'Signature 01',
  conceptVisualLabel: 'Visual konsep',
} as const;

export const noteModelsConfig = {
  urls: {
    top: '/models/note-top.glb',
    heart: '/models/note-heart.glb',
    base: '/models/note-base.glb',
  },
} as const;

export const navCopy = {
  primaryLabel: 'Aroma Pertama',
  primaryHref: '#aroma-pertama',
} as const;

export const heroCopy = {
  brand: brandConstants.brandName,
  leftLines: [
    'Wewangian untuk keseharian.',
    'Berawal dari kesegaran yang sederhana.',
  ] as const,
  right: 'Signature 01 · Konsep aroma',
  headline: 'Segar, dengan caramu sendiri.',
  description:
    'Kami sedang merangkai aroma bersih dengan sentuhan kayu yang lembut. Untuk mengawali pagi dan menemani apa pun yang menanti hari ini.',
  chips: ['Fresh', 'Clean', 'Soft woody'] as const,
  status: 'Aroma pertama sedang dikembangkan',
  cta: 'Kenali Aroma Pertama',
  scrollCue: 'Gulir',
} as const;

export const aboutCopy = {
  label: 'Tentang ATMAN',
  heading: 'Tentang ATMAN',
  lines: [
    'Berawal dari parfum yang ingin kami pakai setiap hari.',
    'Bersih, segar, dan terasa nyaman. Itulah titik awal ATMAN: keinginan untuk menciptakan wewangian yang mudah menjadi bagian dari keseharian.',
    'Kami membayangkannya hadir di pagi sebelum berangkat, di sela aktivitas, hingga saat hari mulai melambat. Aroma yang terasa akrab, dengan karakter yang tetap milik sendiri.',
    'Dari rutinitas kecil, menjadi sesuatu yang personal.',
  ] as readonly string[],
  // Isi `image` dengan path foto konsep asli kapan saja; jika kosong akan menampilkan ilustrasi garis bawaan.
  craftVisual: {
    image: undefined as string | undefined,
    alt: 'Ilustrasi garis minimalis visual konsep pengembangan aroma ATMAN',
    caption: 'Visual konsep · Signature 01',
  },
} as const;

export const notesCopy = {
  label: 'Visual konsep',
  title: 'Kenali karakternya.',
  subtitle: 'Tiga karakter yang menjadi arah pengembangan aroma pertama ATMAN.',
  panels: [
    {
      numeral: '01',
      marker: '01 / Kesegaran',
      title: 'Segar.',
      description: 'Nuansa citrus yang cerah dan ringan, seperti awal hari setelah mandi.',
      tags: 'Citrus · Cerah · Ringan',
      paths: [
        'M150 54 A96 96 0 1 0 246 150',
        'M150 82 A68 68 0 1 1 82 150',
        'M150 118 A32 32 0 1 0 182 150',
      ],
    },
    {
      numeral: '02',
      marker: '02 / Karakter',
      title: 'Bersih.',
      description: 'Sentuhan lembut yang memberi kesan rapi dan nyaman untuk keseharian.',
      tags: 'Clean · Lembut · Airy',
      paths: [
        'M70 112 Q110 84 150 112 T230 112',
        'M70 150 Q110 122 150 150 T230 150',
        'M70 188 Q110 160 150 188 T230 188',
      ],
    },
    {
      numeral: '03',
      marker: '03 / Kesan',
      title: 'Lembut.',
      description: 'Nuansa kayu dan musk yang menjadi arah karakter tenang dan personal.',
      tags: 'Soft woody · Musk',
      paths: [
        'M64 214 L150 76 L236 214 Z',
        'M96 214 L150 124 L204 214',
        'M126 214 L150 172 L174 214',
      ],
    },
  ] as const,
} as const;

export const collectionCopy = {
  heading: 'Aroma pertama kami.',
  contactCta: 'Hubungi ATMAN',
  conceptCaption: 'Visual konsep',
} as const;

export const footerCopy = {
  brand: brandConstants.brandName,
  tagline: 'Segar, dengan caramu sendiri.',
  contactLabel: 'Hubungi ATMAN',
  instagramLabel: 'Instagram',
  backToProductLabel: 'Aroma Pertama',
} as const;
