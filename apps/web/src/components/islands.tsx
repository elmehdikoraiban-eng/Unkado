import type { ComponentProps } from "react";
import { AccountLink } from "@/components/AccountLink";
import { AppSidebar, TopBar } from "@/components/AppSidebar";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { WithUrl, type PageUrl } from "@/lib/router";

/** Îlots qui ont besoin de l'adresse de la page : Astro la leur donne pour que le rendu serveur soit juste. */

export const SidebarIsland = ({ url, ...p }: ComponentProps<typeof AppSidebar> & { url: PageUrl }) => (
  <WithUrl url={url}><AppSidebar {...p} /></WithUrl>
);
export const TopBarIsland = ({ url, ...p }: ComponentProps<typeof TopBar> & { url: PageUrl }) => (
  <WithUrl url={url}><TopBar {...p} /></WithUrl>
);
export const AccountLinkIsland = ({ url, ...p }: ComponentProps<typeof AccountLink> & { url: PageUrl }) => (
  <WithUrl url={url}><AccountLink {...p} /></WithUrl>
);
export const LanguageSwitchIsland = ({ url, ...p }: ComponentProps<typeof LanguageSwitch> & { url: PageUrl }) => (
  <WithUrl url={url}><LanguageSwitch {...p} /></WithUrl>
);
