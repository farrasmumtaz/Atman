export const showPreviewLabel = process.env.NEXT_PUBLIC_SHOW_PREVIEW_LABEL === 'true';

const PLACEHOLDER_WHATSAPP_NUMBERS = new Set(['6281234567890']);
const PLACEHOLDER_INSTAGRAM_URLS = new Set([
  'https://instagram.com/atman.perfumery',
  'https://www.instagram.com/atman.perfumery',
]);

const rawWhatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
export const whatsappNumber: string | null =
  rawWhatsappNumber.length >= 8 && !PLACEHOLDER_WHATSAPP_NUMBERS.has(rawWhatsappNumber)
    ? rawWhatsappNumber
    : null;

const rawInstagram = (process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '').trim().replace(/\/+$/, '');
export const instagramUrl: string | null =
  rawInstagram.length > 0 &&
  /^https?:\/\//i.test(rawInstagram) &&
  !PLACEHOLDER_INSTAGRAM_URLS.has(rawInstagram.toLowerCase())
    ? rawInstagram
    : null;

export const contactWhatsappUrl: string | null = whatsappNumber
  ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      'Halo ATMAN, saya ingin mengenal lebih lanjut tentang pengembangan aroma pertama ATMAN.',
    )}`
  : null;

export const siteConfig: {
  contactWhatsappUrl: string | null;
  instagramUrl: string | null;
} = {
  contactWhatsappUrl,
  instagramUrl,
};
