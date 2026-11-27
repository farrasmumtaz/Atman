export const showPreviewLabel = process.env.NEXT_PUBLIC_SHOW_PREVIEW_LABEL === 'true';

const rawWhatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '6281234567890').replace(/\D/g, '');
export const whatsappNumber = rawWhatsappNumber.length >= 8 ? rawWhatsappNumber : '6281234567890';

const rawCity = (process.env.NEXT_PUBLIC_BRAND_CITY ?? '').trim();
export const brandCity = rawCity.length > 0 ? rawCity : 'Jakarta';

const rawTrialCount = (process.env.NEXT_PUBLIC_FORMULA_TRIALS ?? '').trim();
export const formulaTrialCount = rawTrialCount.length > 0 ? rawTrialCount : '14';

const rawInstagram = (process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '').trim();
export const instagramUrl: string =
  rawInstagram.length > 0 && /^https?:\/\//i.test(rawInstagram)
    ? rawInstagram
    : 'https://instagram.com/atman.perfumery';

export function buildWhatsAppUrl(productName: string, size: string, priceLabel: string): string {
  const message = `Halo ATMAN, saya ingin memesan ${productName} (${size} · ${priceLabel}). Apakah masih tersedia?`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppSampleUrl(productName: string, sampleSize = '2 ml', samplePriceLabel = 'Rp35.000'): string {
  const message = `Halo ATMAN, saya ingin mencoba sample ${productName} (${sampleSize} · ${samplePriceLabel}). Apakah tersedia?`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppDiscoveryUrl(title: string, priceLabel: string): string {
  const message = `Halo ATMAN, saya tertarik memesan ${title} (${priceLabel}). Bagaimana cara pemesanannya?`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

// TODO: Isi marketplaceUrl hanya setelah kanal marketplace resmi dikonfirmasi pemilik.
export const siteConfig: { whatsappUrl: string | null; marketplaceUrl: string | null; instagramUrl: string } = {
  whatsappUrl: buildWhatsAppUrl('ATMAN', '50 ml', 'Rp225.000'),
  marketplaceUrl: null,
  instagramUrl,
};
