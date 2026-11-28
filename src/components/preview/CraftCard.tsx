import Image from 'next/image';

export function CraftCard({
  image,
  alt,
  caption,
}: {
  image?: string;
  alt?: string;
  caption: string;
}) {
  const resolvedSrc = image && image.trim().length > 0 ? image : '/images/about-craft-placeholder.svg';

  return (
    <figure className="preview-story-craft">
      <Image
        src={resolvedSrc}
        alt={alt ?? caption}
        width={440}
        height={520}
        sizes="(max-width: 767px) 70vw, 300px"
        loading="lazy"
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
