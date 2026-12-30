"use client";

import { useState } from "react";

import { SiteLink, type SiteLinkProps } from "@/components/ui/SiteLink";

export function ApproachLink(link: Omit<SiteLinkProps, "ahead">) {
  const [near, setNear] = useState(false);
  const approach = () => setNear(true);
  return <SiteLink {...link} ahead={near} onPointerEnter={approach} onTouchStart={approach} onFocus={approach} />;
}
