"use client";

import { usePathname } from "next/navigation";

import type { BarLink } from "@/components/nav/Appbar";
import { ApproachLink } from "@/components/ui/ApproachLink";
import { SiteLink } from "@/components/ui/SiteLink";
import { EXPLORE_PATH, withinExplore } from "@/lib/exploreDoors";

export const ATLAS_CATEGORIES_HREF = "/crafts#atlas-index";

export const PUBLIC_LINKS = [
  { key: "explore", href: EXPLORE_PATH, label: "Explore", section: EXPLORE_PATH },
  { key: "atlas", href: "/crafts", label: "Atlas", section: "/crafts" },
  { key: "map", href: "/map", label: "Map", section: "/map" },
  { key: "categories", href: ATLAS_CATEGORIES_HREF, label: "Categories", section: "/categories" },
  { key: "compare", href: "/compare", label: "Compare", section: "/compare" }
] as const;

function within(pathname: string, section: string): boolean {
  return pathname === section || pathname.startsWith(`${section}/`);
}

export function publicLinks(pathname: string, categoriesHref: string = ATLAS_CATEGORIES_HREF): BarLink[] {
  const exploring = withinExplore(pathname);
  return PUBLIC_LINKS.map((link) => ({
    href: link.key === "categories" ? categoriesHref : link.href,
    label: link.label,
    current: link.key === "explore" ? exploring : !exploring && within(pathname, link.section)
  }));
}

export function PublicNavLinks({ links, atlasAhead = true }: { links: readonly BarLink[]; atlasAhead?: boolean }) {
  return (
    <nav className="kv-pnav" aria-label="Reading" data-testid="public-nav">
      {links.map((link) => {
        const NavLink = atlasAhead || !link.href.startsWith("/crafts") ? SiteLink : ApproachLink;
        return (
          <NavLink key={link.label} href={link.href} className="kv-pnav-link" aria-current={link.current ? "page" : undefined}>
            {link.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function PublicNav({ categoriesHref }: { categoriesHref?: string }) {
  const pathname = usePathname() ?? "/";
  return <PublicNavLinks links={publicLinks(pathname, categoriesHref)} />;
}
