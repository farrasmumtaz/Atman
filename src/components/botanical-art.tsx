import Image from 'next/image';

type BotanicalKind = 'citrus' | 'flower' | 'wood';
const descriptions: Record<BotanicalKind, string> = {
  citrus: 'Visual konsep bernuansa citrus cerah dan ringan',
  flower: 'Visual konsep berkarakter bersih, rapi, dan airy',
  wood: 'Visual konsep bernuansa kayu lembut dan hangat',
};

export function BotanicalArt({ kind }: { kind: BotanicalKind }) {
  return <Image src={`/images/renders/${kind}.webp`} width={1200} height={1000} alt={descriptions[kind]} sizes="(max-width: 767px) 100vw, 50vw" />;
}
