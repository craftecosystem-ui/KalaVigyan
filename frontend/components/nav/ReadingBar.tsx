"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { SignInLink } from "@/components/auth/SignInLink";
import { Appbar, type BarLink } from "@/components/nav/Appbar";
import { PublicNavLinks, publicLinks } from "@/components/nav/PublicNav";
import { EXPLORE_PATH } from "@/lib/exploreDoors";

export function ReadingBarView({ links, account, atlasAhead = true }: { links: readonly BarLink[]; account: ReactNode; atlasAhead?: boolean }) {
  return (
    <Appbar brandHref="/" brandAhead={atlasAhead}>
      <PublicNavLinks links={links} atlasAhead={atlasAhead} />
      <div className="kv-bar-end" data-testid="reading-bar">
        {account}
      </div>
    </Appbar>
  );
}

export function ReadingBar({ signIn }: { signIn: boolean }) {
  const pathname = usePathname() ?? "/";
  return <ReadingBarView links={publicLinks(pathname)} atlasAhead={pathname !== EXPLORE_PATH} account={signIn ? <SignInLink variant="quiet" /> : null} />;
}
