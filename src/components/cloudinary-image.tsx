"use client";

import Image, { type ImageProps } from "next/image";
import {
  cloudinaryImageLoader,
  isCloudinaryImageUrl,
} from "@/lib/cloudinary-image";

type CloudinaryImageProps = Omit<ImageProps, "loader" | "src"> & {
  src: string;
};

/** Use Cloudinary's responsive CDN for product assets and leave other hosts untouched. */
export function CloudinaryImage({ src, alt, ...props }: CloudinaryImageProps) {
  if (!isCloudinaryImageUrl(src)) {
    return <Image src={src} alt={alt} unoptimized {...props} />;
  }

  return <Image src={src} alt={alt} loader={cloudinaryImageLoader} {...props} />;
}
