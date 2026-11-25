import Image from 'next/image';

type BotanicalKind = 'citrus' | 'flower' | 'wood';
const descriptions: Record<BotanicalKind, string> = {
  citrus: 'Render ilustratif citrus, irisan buah, dan daun untuk komposisi konsep',
  flower: 'Render ilustratif bunga putih dan daun teh untuk komposisi konsep',
  wood: 'Render ilustratif potongan kayu untuk komposisi konsep',
};

export function BotanicalArt({ kind }: { kind: BotanicalKind }) {
  return <Image src={`/images/renders/${kind}.webp`} width={1200} height={1000} alt={descriptions[kind]} sizes="(max-width: 767px) 100vw, 50vw" />;
}
