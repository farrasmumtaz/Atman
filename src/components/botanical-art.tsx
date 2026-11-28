import Image from 'next/image';

type BotanicalKind = 'citrus' | 'flower' | 'wood';
const descriptions: Record<BotanicalKind, string> = {
  citrus: 'Illustrative render of citrus, fruit slices, and leaves for concept composition',
  flower: 'Illustrative render of white flowers and tea leaves for concept composition',
  wood: 'Illustrative render of wood pieces for concept composition',
};

export function BotanicalArt({ kind }: { kind: BotanicalKind }) {
  return <Image src={`/images/renders/${kind}.webp`} width={1200} height={1000} alt={descriptions[kind]} sizes="(max-width: 767px) 100vw, 50vw" />;
}
