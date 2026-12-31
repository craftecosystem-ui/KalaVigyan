"use client";

import { useState } from "react";

import { SiteLink, type SiteLinkProps } from "@/components/ui/SiteLink";

export function ApproachLink({ waits = true, ...link }: Omit<SiteLinkProps, "ahead"> & { waits?: boolean }) {
  const [near, setNear] = useState(false);
  const approach = () => setNear(true);
  return <SiteLink {...link} ahead={near || !waits} onPointerEnter={approach} onTouchStart={approach} onFocus={approach} />;
}
