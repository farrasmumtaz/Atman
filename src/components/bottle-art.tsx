export function BottleArt({ color = '#b8965b', name = 'ATMAN', className = '' }: { color?: string; name?: string; className?: string }) {
  return (
    <svg viewBox="0 0 360 450" className={className} role="img" aria-label={`Concept bottle illustration for ${name}, not final packaging`}>
      <ellipse cx="180" cy="416" rx="97" ry="12" fill="#000" opacity=".08" />
      <path d="M101 150 Q101 135 120 132 L240 132 Q259 135 259 150 L259 387 Q259 408 239 410 L121 410 Q101 408 101 387Z" fill="#f6efe4" fillOpacity=".6" />
      <path d="M111 190 L249 190 L249 385 Q249 397 237 398 L123 398 Q111 397 111 385Z" fill={color} fillOpacity=".65" />
      <path d="M102 150 L116 143 L116 386 Q116 402 132 409 L120 409 Q101 407 101 388Z" fill="#fff" fillOpacity=".45" />
      <path d="M247 142 L258 150 L258 389 Q258 403 242 408 L232 409 Q245 400 245 383Z" fill="#423929" fillOpacity=".14" />
      <rect x="151" y="107" width="58" height="27" rx="4" fill="#b39a6a" />
      <rect x="137" y="40" width="86" height="73" rx="8" fill="#171713" />
      <path d="M145 46 L155 44 L155 106 L145 107Z" fill="#fff" fillOpacity=".07" />
      <rect x="125" y="236" width="110" height="112" fill="#f2e9de" />
      <text x="180" y="278" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontSize={name.length > 5 ? 16 : 21} fontWeight="600" letterSpacing="1">{name}</text>
      <text x="180" y="304" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontSize="9">Concept fragrance</text>
      <text x="180" y="332" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontSize="9">ATMAN</text>
    </svg>
  );
}
