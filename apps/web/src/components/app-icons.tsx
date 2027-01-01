"use client";

import * as React from "react";
import { ArrowDownIcon } from "@/components/icons/arrow-down";
import { ArrowUpIcon } from "@/components/icons/arrow-up";
import { ArrowUpRightIcon } from "@/components/icons/arrow-up-right";
import { BookmarkIcon } from "@/components/icons/bookmark";
import { CheckIcon } from "@/components/icons/check";
import { ChevronDownIcon } from "@/components/icons/chevron-down";
import { ChevronLeftIcon } from "@/components/icons/chevron-left";
import { ChevronRightIcon } from "@/components/icons/chevron-right";
import { ChevronsUpDownIcon } from "@/components/icons/chevrons-up-down";
import { CopyIcon } from "@/components/icons/copy";
import { CornerDownRightIcon } from "@/components/icons/corner-down-right";
import { EyeIcon } from "@/components/icons/eye";
import { EyeOffIcon } from "@/components/icons/eye-off";
import { FingerprintIcon } from "@/components/icons/fingerprint";
import { FolderIcon } from "@/components/icons/folder";
import { GlobeIcon } from "@/components/icons/globe";
import { HomeIcon } from "@/components/icons/home";
import { LiveSidebarIcon } from "@/components/icons/live-sidebar";
import { MessagesIcon } from "@/components/icons/messages";
import { MicIcon } from "@/components/icons/mic";
import { MoonIcon } from "@/components/icons/moon";
import { MoreIcon } from "@/components/icons/more";
import { PencilLineIcon } from "@/components/icons/pencil-line";
import { PinIcon } from "@/components/icons/pin";
import { PinOffIcon } from "@/components/icons/pin-off";
import { PlusIcon } from "@/components/icons/plus";
import { ReceiptIcon } from "@/components/icons/receipt";
import { RefreshCcwIcon } from "@/components/icons/refresh-ccw";
import { SearchIcon } from "@/components/icons/search";
import { SettingsIcon } from "@/components/icons/settings";
import { SquareIcon } from "@/components/icons/square";
import { SunIcon } from "@/components/icons/sun";
import { ThumbsDownIcon } from "@/components/icons/thumbs-down";
import { ThumbsUpIcon } from "@/components/icons/thumbs-up";
import { TrashIcon } from "@/components/icons/trash";
import { UsersIcon } from "@/components/icons/users";
import { XIcon } from "@/components/icons/x";

/* ─────────────────────────────────────────────────────────
 * Every icon in the app, by what it's for. The screens only
 * ever ask for a name, so this file is the one place to
 * change:
 *
 *   one icon       put another component beside its name
 *   the whole set  <AppIcons icons={yours}> around the app,
 *                  at any time, even while it's running
 *   a new one      add a name here, then <Icon name="…" />
 *
 * Any component that takes `size` works. `active` fills an
 * icon in; for a set that can't do that, wrap it in plain().
 * ───────────────────────────────────────────────────────── */

export type AppIcon = React.ComponentType<{ size?: number; active?: boolean; className?: string; style?: React.CSSProperties }>;

export const APP_ICONS = {
  /* your pages */
  home: HomeIcon,
  chats: MessagesIcon,
  project: FolderIcon,
  views: BookmarkIcon,
  people: UsersIcon,
  invoices: ReceiptIcon,
  settings: SettingsIcon,
  /* the sidebar */
  add: PlusIcon,
  search: SearchIcon,
  fold: LiveSidebarIcon,
  switch: ChevronsUpDownIcon,
  more: MoreIcon,
  rename: PencilLineIcon,
  pin: PinIcon,
  unpin: PinOffIcon,
  remove: TrashIcon,
  light: SunIcon,
  dark: MoonIcon,
  /* the chat */
  send: ArrowUpIcon,
  stop: SquareIcon,
  speak: MicIcon,
  follow: CornerDownRightIcon,
  web: GlobeIcon,
  leave: ArrowUpRightIcon,
  retry: RefreshCcwIcon,
  good: ThumbsUpIcon,
  bad: ThumbsDownIcon,
  copy: CopyIcon,
  /* signing in */
  show: EyeIcon,
  hide: EyeOffIcon,
  passkey: FingerprintIcon,
  /* everywhere */
  done: CheckIcon,
  close: XIcon,
  open: ChevronDownIcon,
  down: ArrowDownIcon,
  before: ChevronLeftIcon,
  after: ChevronRightIcon,
} satisfies Record<string, AppIcon>;

export type AppIconName = keyof typeof APP_ICONS;
export type AppIconSet = Record<AppIconName, AppIcon>;

const IconSet = React.createContext<AppIconSet>(APP_ICONS);

/** Swaps icons for everything inside it. Names you leave out keep the icon they had. */
export function AppIcons({ icons, children }: { icons?: Partial<AppIconSet>; children: React.ReactNode }) {
  const outer = React.useContext(IconSet);
  const set = React.useMemo(() => ({ ...outer, ...icons }), [outer, icons]);
  return <IconSet.Provider value={set}>{children}</IconSet.Provider>;
}

export function Icon({ name, size = 16, ...props }: { name: AppIconName } & React.ComponentProps<AppIcon>) {
  const Drawn = React.useContext(IconSet)[name];
  return <Drawn size={size} aria-hidden="true" {...props} />;
}

/** For line-only sets such as Lucide: a selected icon gets a heavier line, because it has nothing to fill in. */
export function plain(Drawn: React.ElementType, line = 1.75): AppIcon {
  return function PlainIcon({ active, ...props }) {
    return <Drawn strokeWidth={active ? line + 0.5 : line} {...props} />;
  };
}
