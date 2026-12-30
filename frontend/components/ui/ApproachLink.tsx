"use client";

import Link from "next/link";
import { useState, type ComponentPropsWithoutRef } from "react";

export function ApproachLink({ href, ...anchor }: Omit<ComponentPropsWithoutRef<"a">, "href"> & { href: string }) {
  const [near, setNear] = useState(false);
  const approach = () => setNear(true);
  return <Link href={href} {...anchor} prefetch={near ? null : false} onPointerEnter={approach} onTouchStart={approach} onFocus={approach} />;
}
