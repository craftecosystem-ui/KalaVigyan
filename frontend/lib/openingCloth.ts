import type { Picture } from "@/lib/componentSpecsPlates";

type OpeningCloth = { src: string; width: number; height: number; alt: string; note: string };

const LAID_FLAT: Readonly<Record<string, OpeningCloth>> = {
  "/monographs/kutch-ajrakh/img/ajrakh-cloth-field-and-borders.jpg": {
    src: "/monographs/kutch-ajrakh/img/ajrakh-cloth-laid-flat-2560.jpg",
    width: 2560,
    height: 1668,
    alt: "A whole ajrakh seen flat: a dark blue and red central field of small repeated motifs, framed on every side by bands of border print.",
    note: "Cropped to the cloth and straightened for this page"
  }
};

export function openingCloth(picture: Picture): OpeningCloth | null {
  return LAID_FLAT[picture.src] ?? null;
}

export function openingPicture(picture: Picture): Picture {
  const cloth = openingCloth(picture);
  if (!cloth) return picture;
  return { ...picture, src: cloth.src, width: cloth.width, height: cloth.height, alt: cloth.alt };
}
