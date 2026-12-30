import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

import { opensAsDocument } from "@/lib/builtMonographs";
import { opensExplore } from "@/lib/exploreDoors";

export type SiteLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & { href: string; ahead?: boolean };

export function SiteLink({ href, ahead = true, ...anchor }: SiteLinkProps) {
  if (opensAsDocument(href) || opensExplore(href)) return <a href={href} {...anchor} />;
  return <Link href={href} prefetch={ahead ? null : false} {...anchor} />;
}
