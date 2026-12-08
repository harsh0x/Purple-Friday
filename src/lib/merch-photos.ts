import metaJson from "./merch-photos-meta.json";

export interface MerchPhotoMeta {
  width: number;
  height: number;
  bgColor: string;
  isNearWhite: boolean;
  isLifestyle: boolean;
  hasPrintArea: boolean;
  thumb: string;
  gallery: string;
}

const META = metaJson as Record<string, MerchPhotoMeta>;

export function isRealMerchPhoto(src?: string | null): boolean {
  if (!src) return false;
  return (
    src.startsWith("/products/tshirts/") ||
    src.startsWith("/products/hoodies/") ||
    src.startsWith("/products/caps/") ||
    src.startsWith("/products/badges/")
  );
}

export function getMerchPhotoMeta(src?: string | null): MerchPhotoMeta | null {
  if (!src) return null;
  return META[src] ?? null;
}
