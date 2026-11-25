"use client";

import { useState } from "react";
import type { GalleryImage } from "@/lib/types";

export function Gallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const [active, setActive] = useState(0);
  const image = images[active];
  return <div className="gallery">
    {image ? <img className="picture gallery-stage" src={image.image} alt={image.alt_text || title}/> : <div className="gallery-stage absent">تصویری ثبت نشده است.</div>}
    {images.length > 1 && <div className="thumbnails">{images.map(({ image, alt_text }, index) => <button type="button" key={index} aria-pressed={index === active} aria-label={"نمایش تصویر " + (index + 1)} onClick={() => setActive(index)}><img className="picture" src={image} alt={alt_text || ""}/></button>)}</div>}
  </div>;
}
