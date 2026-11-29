"use client";

import { Picture } from "@/shared/ui/storefront";
import { useState } from "react";
import type { GalleryImage } from "@/lib/types";

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const image = images[active];
  return <div className="gallery">
    {image ? <Picture className="gallery-stage" src={image.image} alt={image.alt_text || title} sizes="(max-width: 760px) 100vw, 55vw" priority/> : <div className="gallery-stage absent">تصویری ثبت نشده است.</div>}
    {images.length > 1 && <div className="thumbnails">{images.map(({ id, image, alt_text }, index) => <button type="button" key={id} aria-pressed={index === active} aria-label={"نمایش تصویر " + (index + 1)} onClick={() => setActive(index)}><Picture src={image} alt={alt_text || ""} sizes="(max-width: 760px) 25vw, 14vw"/></button>)}</div>}
  </div>;
}
