// src/components/seeker/Photo.tsx — a content photo. Shown as-is (no filters); empty path shows a soft placeholder.
import Image from "next/image";

export default function Photo({ src, alt, position = "50% 50%", className }: { src: string; alt: string; position?: string; className?: string }) {
  if (!src) return <div className={`sk-photo-empty ${className ?? ""}`} role="img" aria-label={alt} />;
  return (
    <div className={`sk-photo ${className ?? ""}`}>
      <Image src={src} alt={alt} fill unoptimized sizes="(min-width: 1024px) 50vw, 100vw" style={{ objectFit: "cover", objectPosition: position }} />
    </div>
  );
}
