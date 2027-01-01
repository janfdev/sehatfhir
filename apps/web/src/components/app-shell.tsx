"use client";

import * as React from "react";
import { Icon } from "./app-icons";
import { TextMorph } from "./text-morph";
import {
  EASE_OUT,
  createSpring,
  releaseVelocity,
  samplePointer,
  useInteractionReducedMotion,
  type PointerSample,
  type Spring,
} from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * APP SHELL: the frame every screen of an app stands in
 *
 *   tone      surfaces are told apart by tone alone: no ring, no
 *             shadow. "full" and "rail" are how much of the ground
 *             the page leaves open; "floating" makes the ground
 *             white and the sidebar grey. On a phone the page
 *             slides aside under your finger
 *   still     icons never move sideways between the styles, and no
 *             row changes height while it works
 *   ink       a busy row's title fills with ink as the work gets
 *             on, beside the logo of what it is reading
 *   in place  nothing pops over. Switching workspace and account
 *             open the row you pressed into a tray; a chat's
 *             actions, renaming and undo happen inside its row; a
 *             slim icon opens into its own labelled row
 *   look      accent, corners, density and sidebar style are set
 *             once, on the shell, and every screen reads them
 *
 * Colours are the --as-* variables below; override any of them
 * on the shell's className or style.
 * ───────────────────────────────────────────────────────── */

export type AppShellIcon = React.ReactNode | ((active: boolean) => React.ReactNode);
export type AppShellSidebar = "full" | "rail" | "floating";

export interface AppShellLook {
  sidebar: AppShellSidebar;
  /** Live work, unread marks and highlights. Any CSS colour. */
  accent: string;
  /** Text on the accent. */
  onAccent: string;
  corners: "sharp" | "soft" | "round";
  density: "compact" | "comfortable";
}

export interface AppShellWork {
  state: "running" | "waiting" | "unread" | "failed";
  /** 0 to 1. Leave it out when the end isn't known and the pie turns instead. */
  progress?: number;
  /** Two or three words at the right of the row: "3 of 7", "Writing". */
  note?: string;
  /** What it is reading right now, as a 16px logo. */
  icon?: React.ReactNode;
}

export interface AppShellItem {
  id: string;
  label: string;
  /** A node, or a function of whether this is the current page (to fill the icon in). */
  icon?: AppShellIcon;
  /** Rendered with linkAs when set, else as a button. */
  href?: string;
  /** At the right: a count, a time. */
  meta?: string | number;
  work?: AppShellWork;
  pinned?: boolean;
}

export interface AppShellGroup {
  id: string;
  label: string;
  icon: AppShellIcon;
  items: AppShellItem[];
  /** Shown when there are no items. */
  empty?: string;
  /** Each of these adds an action to the group's rows. */
  onRename?: (id: string, label: string) => void;
  onPin?: (id: string) => void;
  /** Called once the row's Undo has run out. */
  onDelete?: (id: string) => void;
}

export interface AppShellWorkspace {
  id: string;
  name: string;
  detail?: string;
  /** A square logo, about 24px. */
  logo: React.ReactNode;
}

export interface AppShellMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  meta?: string;
  onSelect: () => void;
}

export interface AppShellUser {
  name: string;
  detail?: string;
  avatar?: string;
}

export interface AppShellProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  nav: AppShellItem[];
  groups?: AppShellGroup[];
  /** The id of the page, or of the group row, that's open. */
  current: string;
  onNavigate: (id: string) => void;
  look?: Partial<AppShellLook>;
  /** Pass it to let people choose their sidebar in the account menu. */
  onLookChange?: (look: Partial<AppShellLook>) => void;
  folded?: boolean;
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  workspaces: AppShellWorkspace[];
  workspace: string;
  onWorkspaceChange?: (id: string) => void;
  user: AppShellUser;
  userMenu?: AppShellMenuItem[];
  /** The one thing people start most. `shortcut` is a single letter, ignored while typing. Give it the id of the page it opens, if it opens one. */
  primary?: { id?: string; label: string; shortcut?: string; onSelect: () => void };
  /** Open your search here. ⌘K and Ctrl+K call it too. */
  onSearch?: () => void;
  linkAs?: React.ElementType;
  children: React.ReactNode;
}

export const APP_SHELL_LOOK: AppShellLook = {
  sidebar: "full",
  accent: "#00a862",
  onAccent: "#ffffff",
  corners: "soft",
  density: "compact",
};

const FULL = 256;
const RAIL = 56;
const PANEL = 248;
const FLOAT_GAP = 10;
const NARROW = 760;
const MOVE = { stiffness: 380, damping: 39 };

const CSS = `
.as-root{--as-ground:#eeeeee;--as-sheet:#ffffff;--as-ink:#171717;--as-ink-2:#454545;--as-ink-3:#676767;--as-line:rgb(0 0 0/.14);--as-hover:rgb(0 0 0/.045);--as-fill:rgb(0 0 0/.085);--as-peek:#dcdcdc;--as-well:#f3f3f3;--as-well-2:#e8e8e8;--as-menu:#ffffff;--as-warn:#d97706;--as-bad:#dc2626;--as-dim:.6}
.dark .as-root{--as-ground:#0b0b0b;--as-sheet:#181818;--as-ink:#f2f2f2;--as-ink-2:#bebebe;--as-ink-3:#949494;--as-line:rgb(255 255 255/.17);--as-hover:rgb(255 255 255/.06);--as-fill:rgb(255 255 255/.11);--as-peek:#2a2a2a;--as-well:#232323;--as-well-2:#303030;--as-menu:#262626;--as-warn:#f59e0b;--as-bad:#f87171;--as-dim:.55}
.as-root[data-corners=sharp]{--as-r:4px;--as-r-lg:6px;--as-r-sheet:6px}
.as-root[data-corners=soft]{--as-r:9px;--as-r-lg:14px;--as-r-sheet:16px}
.as-root[data-corners=round]{--as-r:16px;--as-r-lg:20px;--as-r-sheet:26px}
.as-root[data-density=compact]{--as-row:32px}
.as-root[data-density=comfortable]{--as-row:36px}
/* The springs write these on every frame. They don't inherit, so a fold never restyles your page: only the shell's own parts ask for them. */
@property --as-side{syntax:"*";inherits:false}@property --as-panel{syntax:"*";inherits:false}@property --as-gone{syntax:"*";inherits:false}@property --as-drawer{syntax:"*";inherits:false}@property --as-raise{syntax:"*";inherits:false}@property --as-margin{syntax:"*";inherits:false}@property --as-open{syntax:"*";inherits:false}
@property --as-inked{syntax:"<number>";inherits:false;initial-value:1}
.as-body>*{--as-side:inherit;--as-panel:inherit;--as-gone:inherit;--as-drawer:inherit;--as-raise:inherit;--as-margin:inherit;--as-open:inherit}
.as-root{background:color-mix(in oklab,var(--as-sheet) calc(var(--as-raise,0)*100%),var(--as-ground));color:var(--as-ink)}
/* so a swipe that starts on a list or in a text box still reaches the page */
.as-page :is(.as-scroll,textarea):not([data-scroll-x]){touch-action:pan-y}
.as-scroll{scrollbar-width:thin;scrollbar-color:var(--as-line) transparent}
.as-root ::selection{background:color-mix(in oklab,var(--as-ink) 16%,transparent);color:inherit}
.as-row:last-child .as-line-end{display:none}
.as-focus:focus-visible{outline:2px solid color-mix(in oklab,var(--as-ink) 45%,transparent);outline-offset:1px}
@container as (max-width:${NARROW - 1}px){.as-body{--as-side:0px!important;--as-margin:0px!important}.as-body:not([data-ready])>.as-aside{visibility:hidden}.as-body:not([data-ready])>.as-page{border-radius:0!important}}
@keyframes as-turn{to{rotate:360deg}}
@keyframes as-row-in{from{height:0;opacity:0}}
@keyframes as-hop{from{opacity:0;translate:0 7px;scale:.7}}
@keyframes as-drain{to{stroke-dashoffset:44}}
/* The title is the progress bar: ink reaches as far as the work has. */
.as-title{mask-image:linear-gradient(90deg,#000 calc(var(--as-inked)*114% - 14%),rgb(0 0 0/var(--as-dim)) calc(var(--as-inked)*114%));transition:--as-inked 900ms cubic-bezier(.3,.6,.3,1)}
.as-more{opacity:0}
@media (hover:hover){.as-row:hover .as-more{opacity:1}.as-row:hover .as-meta{opacity:0}}
.as-row:focus-within .as-more{opacity:1}.as-row:focus-within .as-meta{opacity:0}
@media (hover:none){.as-row[data-on] .as-more{opacity:1}.as-row[data-on] .as-meta{opacity:0}}
@keyframes as-rise{from{opacity:0;translate:0 5px}}
@media (prefers-reduced-motion:reduce){.as-root *{animation-duration:1ms!important;transition-duration:1ms!important}}
`;

/** The colours and corners every screen shares. A page without the shell, such as signing in, renders it itself. */
export const AppShellStyles = () => <style>{CSS}</style>;

const drawIcon = (icon: AppShellIcon | undefined, active: boolean) => (typeof icon === "function" ? icon(active) : icon);
const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/* ── context, for the page ────────────────────────────────── */

interface ShellState {
  look: AppShellLook;
  /** The sidebar isn't on screen: the page's header shows the way back. */
  away: boolean;
  open: () => void;
  opener: React.RefObject<HTMLButtonElement | null>;
  logo: React.ReactNode;
  work?: AppShellWork;
  narrow: boolean;
}
const ShellContext = React.createContext<ShellState | null>(null);

export function useAppShell() {
  const shell = React.useContext(ShellContext);
  if (!shell) throw new Error("useAppShell must be used inside <AppShell>.");
  return shell;
}

/* ── the mark a busy row carries ──────────────────────────── */

export function WorkMark({ work, className = "" }: { work: AppShellWork; className?: string }) {
  const { state, progress } = work;
  const running = state === "running";
  const unknown = running && progress === undefined;
  const share = running ? (unknown ? 0.3 : Math.max(0.04, Math.min(1, progress!))) : 1;
  const turn = 2 * Math.PI * 2;
  const solid = state === "waiting" || state === "failed";
  const color = state === "waiting" ? "var(--as-warn)" : state === "failed" ? "var(--as-bad)" : running ? "var(--as-ink)" : "var(--as-accent)";
  return (
    <svg viewBox="0 0 14 14" className={`size-3.5 shrink-0 ${className}`} style={{ color }} aria-hidden="true">
      <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: running ? 0.38 : 0, scale: running ? "1" : "0.7", transformOrigin: "7px 7px", transition: `opacity 260ms ${EASE_OUT}, scale 360ms ${EASE_OUT}` }} />
      <circle cx="7" cy="7" r="6.25" fill="currentColor" style={{ scale: solid ? "1" : "0.4", opacity: solid ? 1 : 0, transformOrigin: "7px 7px", transition: `opacity 200ms ${EASE_OUT}, scale 360ms ${EASE_OUT}` }} />
      <g style={{ transformOrigin: "7px 7px", animation: unknown ? "as-turn 1.4s linear infinite" : undefined }}>
        <circle
          cx="7"
          cy="7"
          r="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          transform="rotate(-90 7 7)"
          strokeDasharray={`${share * turn} ${turn}`}
          style={{ opacity: solid ? 0 : 1, transition: `stroke-dasharray 520ms ${EASE_OUT}, opacity 200ms ${EASE_OUT}` }}
        />
      </g>
      {state === "failed" && <path d="M7 4v3.4M7 9.9v.1" stroke="var(--as-sheet)" strokeWidth="1.6" strokeLinecap="round" />}
      {state === "waiting" && <path d="M5.4 5.6a1.65 1.65 0 1 1 2.5 1.45c-.6.36-.9.66-.9 1.15M7 10.2v.1" stroke="var(--as-sheet)" strokeWidth="1.4" strokeLinecap="round" fill="none" />}
    </svg>
  );
}

const RANK = { waiting: 3, running: 2, unread: 1, failed: 0 } as const;
/** What a folded group, or the phone's opener, says for everything inside it. An old failure stays with its own row. */
function loudest(items: AppShellItem[]): AppShellWork | undefined {
  let best: AppShellWork | undefined;
  for (const { work } of items) if (work && RANK[work.state] > (best ? RANK[best.state] : 0)) best = work;
  return best;
}

/* ── one hover for a whole list ───────────────────────────── */

/** It glides from row to row instead of blinking on and off. Put it first in a `relative isolate` box and mark the rows
 *  with data-hover. */
export function HoverPlate() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const plate = ref.current!;
    const box = plate.parentElement!;
    let on: HTMLElement | null = null;
    let leaving: ReturnType<typeof setTimeout> | undefined;

    const place = (glide: boolean) => {
      if (!on?.isConnected) return hide();
      const a = box.getBoundingClientRect();
      const b = on.getBoundingClientRect();
      // Measured mid-animation, a box can be drawn smaller than it is.
      const k = a.width / box.offsetWidth || 1;
      // A row half scrolled away is only lit where you can see it.
      const view = on.closest<HTMLElement>(".as-scroll");
      const v = view && box.contains(view) ? view.getBoundingClientRect() : a;
      const top = Math.max(b.top, v.top);
      const height = Math.max(0, Math.min(b.bottom, v.bottom) - top);
      plate.style.transition = glide ? `transform 220ms ${EASE_OUT}, width 220ms ${EASE_OUT}, height 220ms ${EASE_OUT}, opacity 120ms` : "opacity 120ms";
      plate.style.transform = `translate(${(b.left - a.left) / k}px, ${(top - a.top) / k + box.scrollTop}px)`;
      plate.style.width = `${b.width / k}px`;
      plate.style.height = `${height / k}px`;
      plate.style.opacity = "1";
    };
    const hide = () => {
      on = null;
      plate.style.opacity = "0";
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const row = (e.target as Element).closest<HTMLElement>("[data-hover]");
      if (row && row === on) return clearTimeout(leaving);
      clearTimeout(leaving);
      // Crossing the gap between two rows isn't leaving.
      if (!row || !box.contains(row)) return void (leaving = setTimeout(hide, 90));
      const glide = !!on;
      on = row;
      place(glide);
    };
    const out = () => {
      clearTimeout(leaving);
      hide();
    };
    const settle = () => on && place(true);
    const scrolled = () => on && place(false);
    box.addEventListener("pointerover", over);
    box.addEventListener("pointerleave", out);
    box.addEventListener("transitionend", settle);
    box.addEventListener("animationend", settle);
    box.addEventListener("scroll", scrolled, true);
    return () => {
      clearTimeout(leaving);
      box.removeEventListener("pointerover", over);
      box.removeEventListener("pointerleave", out);
      box.removeEventListener("transitionend", settle);
      box.removeEventListener("animationend", settle);
      box.removeEventListener("scroll", scrolled, true);
    };
  }, []);
  return <span ref={ref} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 -z-10 rounded-[var(--as-r)] bg-[var(--as-hover)] opacity-0" />;
}

/* ── rows ─────────────────────────────────────────────────── */

const ROW =
  "as-focus group/row relative flex w-full cursor-pointer items-center rounded-[var(--as-r)] text-left text-[13px] font-medium tracking-[-0.005em] outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] touch-manipulation";
// Labels fade with a plain transition: driven by a spring, 40 of them would be restyled on every frame.
const LABEL_FADE = "opacity var(--as-label-ms, 200ms) ease-out";
const LABEL: React.CSSProperties = { opacity: "var(--as-label, 1)", transition: LABEL_FADE };

/** The page's button for the sidebar. On a phone it is the only one: it opens the drawer, and closes it from the same place. */
const TOGGLE =
  "as-focus relative flex shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[var(--as-r)] text-[var(--as-ink-2)] outline-none transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-[var(--as-hover)] hover:text-[var(--as-ink)] active:bg-[var(--as-fill)]";

/** The current page's fill. It lies under every row, so it passes beneath the labels as it glides. */
const Fill = () => <span data-fill="" aria-hidden="true" className="absolute inset-0 -z-10 rounded-[var(--as-r)] bg-[var(--as-fill)]" />;

function useGlide(root: React.RefObject<HTMLElement | null>, current: string, reduced: boolean) {
  const last = React.useRef(current);
  React.useLayoutEffect(() => {
    const before = last.current;
    last.current = current;
    if (before === current || reduced || !root.current) return;
    const row = (id: string) => root.current!.querySelector<HTMLElement>(`[data-row="${CSS_escape(id)}"]`);
    const from = row(before)?.getBoundingClientRect();
    const to = row(current)!;
    const fill = to?.querySelector<HTMLElement>("[data-fill]");
    if (!from?.height || !fill) return;
    const box = to.getBoundingClientRect();
    const far = Math.abs(from.top - box.top) > 420;
    if (far) return;
    fill.animate([{ transform: `translateY(${from.top - box.top}px)` }, { transform: "none" }], { duration: 300, easing: EASE_OUT });
  }, [current, reduced, root]);
}
const CSS_escape = (id: string) => (typeof window !== "undefined" && window.CSS?.escape ? window.CSS.escape(id) : id);

interface RowProps {
  item: AppShellItem;
  active: boolean;
  onPick: (id: string) => void;
  linkAs: React.ElementType;
}

function pressable(item: AppShellItem, linkAs: React.ElementType, pick: () => void) {
  const Tag = (item.href ? linkAs : "button") as React.ElementType;
  const props = item.href
    ? { href: item.href, onClick: (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button) && pick() }
    : { type: "button", onClick: pick };
  return { Tag, props };
}

function NavRow({ item, active, onPick, linkAs, tip }: RowProps & { tip: TipHandlers }) {
  const { Tag, props } = pressable(item, linkAs, () => onPick(item.id));
  return (
    <Tag
      {...props}
      {...tip(item.label)}
      data-row={item.id}
      data-hover=""
      aria-current={active ? "page" : undefined}
      className={`${ROW} h-[var(--as-row)] shrink-0 pr-2.5 ${active ? "text-[var(--as-ink)]" : "text-[var(--as-ink-2)] hover:text-[var(--as-ink)]"}`}
    >
      {active && <Fill />}
      <span className="relative flex w-8 shrink-0 justify-center">
        {drawIcon(item.icon, active)}
        {item.work && <WorkMark work={item.work} className="absolute -right-0.5 -top-1 rounded-full bg-[var(--as-ground)]" />}
      </span>
      <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>
        {item.label}
      </span>
      {item.meta !== undefined && (
        <span className={`pl-2 text-[12px] tabular-nums ${active ? "text-[var(--as-ink-2)]" : "text-[var(--as-ink-3)]"}`} style={LABEL}>
          {item.meta}
        </span>
      )}
    </Tag>
  );
}

/** Close on Escape or on a press anywhere else. */
function useAway(box: React.RefObject<HTMLElement | null>, on: boolean, close: () => void) {
  const latest = React.useRef(close);
  React.useEffect(() => {
    latest.current = close;
  });
  React.useEffect(() => {
    if (!on) return;
    const down = (e: PointerEvent) => !box.current?.contains(e.target as Node) && latest.current();
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      latest.current();
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key, true);
    };
  }, [box, on]);
}

const UNDO_MS = 5000;
const ACT = "as-focus flex size-[26px] cursor-pointer items-center justify-center rounded-[calc(var(--as-r)-2px)] text-[var(--as-ink-3)] outline-none transition-colors duration-100 hover:bg-[var(--as-fill)] hover:text-[var(--as-ink)]";

/** A row in a group. Its state, its actions, its new name and its undo all happen inside it, at one height. */
function GroupRow({ item, active, onPick, linkAs, group }: RowProps & { group: AppShellGroup }) {
  const { Tag, props } = pressable(item, linkAs, () => onPick(item.id));
  const { work } = item;
  const box = React.useRef<HTMLDivElement>(null);
  const [mode, setMode] = React.useState<"rest" | "more" | "name" | "gone">("rest");
  const acts = !!(group.onRename || group.onPin || group.onDelete);
  useAway(box, mode === "more", () => setMode("rest"));

  const pending = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const remove = React.useRef(() => {});
  React.useEffect(() => {
    remove.current = () => group.onDelete?.(item.id);
  });
  React.useEffect(
    () => () => {
      if (!pending.current) return;
      clearTimeout(pending.current);
      remove.current();
    },
    [],
  );
  const bin = () => {
    setMode("gone");
    pending.current = setTimeout(() => {
      pending.current = undefined;
      remove.current();
    }, UNDO_MS);
  };
  const undo = () => {
    clearTimeout(pending.current);
    pending.current = undefined;
    setMode("rest");
  };
  const name = (label: string) => {
    setMode("rest");
    if (label.trim() && label.trim() !== item.label) group.onRename?.(item.id, label.trim());
  };

  const share = work?.state === "running" ? (work.progress ?? 0.3) : 1;
  const mark = work && (work.state === "running" && work.icon ? work.icon : <WorkMark work={work} className={work.state === "unread" ? "!size-3" : ""} />);
  const leading = mark ?? (item.icon ? drawIcon(item.icon, active) : null);
  const note = work && work.state !== "unread" ? work.note : undefined;
  return (
    <div ref={box} data-hover="" data-on={active ? "" : undefined} className="as-row relative h-[var(--as-row)]" style={{ animation: `as-row-in 300ms ${EASE_OUT}` }}>
      {active && <Fill />}
      {mode === "name" ? (
        <input
          autoFocus
          aria-label="Chat name"
          defaultValue={item.label}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => name(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
            if (e.key === "Escape") {
              e.stopPropagation();
              setMode("rest");
            }
          }}
          className="h-full w-full rounded-[var(--as-r)] bg-[var(--as-fill)] pl-[38px] pr-2.5 text-[13px] font-medium tracking-[-0.005em] text-[var(--as-ink)] outline-none"
        />
      ) : mode === "gone" ? (
        <div role="status" className="flex h-full items-center pl-[38px] pr-1 text-[13px] text-[var(--as-ink-3)]">
          <svg viewBox="0 0 16 16" className="absolute left-2 size-4 -rotate-90" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <circle cx="8" cy="8" r="7" strokeDasharray="44" style={{ animation: `as-drain ${UNDO_MS}ms linear forwards` }} />
          </svg>
          <span className="min-w-0 flex-1 truncate">Deleted</span>
          <button type="button" autoFocus onClick={undo} className="as-focus h-[26px] cursor-pointer rounded-[calc(var(--as-r)-2px)] px-2 font-medium text-[var(--as-ink)] outline-none hover:bg-[var(--as-fill)]">Undo</button>
        </div>
      ) : (
        <>
          <Tag
            {...props}
            data-row={item.id}
            aria-current={active ? "page" : undefined}
            onDoubleClick={group.onRename ? () => setMode("name") : undefined}
            className={`${ROW} h-full pl-[38px] ${mode === "more" ? "pr-[88px] [@media(hover:none)]:bg-[var(--as-hover)]" : "pr-2.5"} ${active || work ? "text-[var(--as-ink)]" : "text-[var(--as-ink-2)] hover:text-[var(--as-ink)]"}`}
          >
            {leading && (
              <span
                key={work ? (work.state === "running" ? work.note : work.state) : "icon"}
                aria-hidden="true"
                className="absolute left-0 flex w-8 justify-center"
                style={work ? { animation: `as-hop 320ms ${EASE_OUT}` } : undefined}
              >
                {leading}
              </span>
            )}
            <span className="flex min-w-0 flex-1">
              <TextMorph truncate animateWidth={false} className={`leading-[18px] ${work ? "as-title" : ""}`} style={{ "--as-inked": share } as React.CSSProperties}>
                {item.label}
              </TextMorph>
            </span>
            {(note || item.meta !== undefined) && mode === "rest" && (
              <span className={`${acts ? "as-meta" : ""} shrink-0 pl-2 text-[11.5px] font-normal tabular-nums ${active ? "text-[var(--as-ink-2)]" : "text-[var(--as-ink-3)]"} transition-opacity duration-100`}>
                <TextMorph>{String(note ?? item.meta)}</TextMorph>
              </span>
            )}
            {work && <span className="sr-only">{{ running: "In progress", waiting: "Waiting for you", unread: "New answer", failed: "Failed" }[work.state]}</span>}
          </Tag>
          {acts && (
            <span className="absolute right-[3px] top-1/2 flex -translate-y-1/2">
              {mode === "more" ? (
                <>
                  {group.onRename && <button type="button" autoFocus aria-label="Rename" title="Rename" onClick={() => setMode("name")} className={ACT}><Icon name="rename" size={15} /></button>}
                  {group.onPin && <button type="button" aria-label={item.pinned ? "Unpin" : "Pin"} title={item.pinned ? "Unpin" : "Pin"} onClick={() => { setMode("rest"); group.onPin!(item.id); }} className={ACT}><Icon name={item.pinned ? "unpin" : "pin"} size={15} /></button>}
                  {group.onDelete && <button type="button" aria-label="Delete" title="Delete" onClick={bin} className={ACT}><Icon name="remove" size={15} /></button>}
                </>
              ) : (
                <button type="button" aria-label={`Rename, pin or delete ${item.label}`} aria-expanded={false} onClick={() => setMode("more")} className={`as-more ${ACT}`}><Icon name="more" /></button>
              )}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function GroupRows({ group, current, onPick, linkAs }: { group: AppShellGroup; current: string; onPick: (id: string) => void; linkAs: React.ElementType }) {
  if (!group.items.length) return <p className="py-1.5 pl-[38px] pr-3 text-[12.5px] leading-[18px] text-[var(--as-ink-3)]">{group.empty ?? "Nothing here yet."}</p>;
  return group.items.map((item) => <GroupRow key={item.id} item={item} active={item.id === current} onPick={onPick} linkAs={linkAs} group={group} />);
}

/* ── the slim sidebar's labels, and trays ─────────────────── */

type TipHandlers = (label: string) => {
  onPointerEnter: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  onFocus: (e: React.FocusEvent<HTMLElement>) => void;
  onBlur: () => void;
};

/** A row that opens into a tray: the choices come out of it, on the same surface, and go back in. */
function Tray({ open, from, onClose, row, children }: { open: boolean; from: "above" | "below"; onClose: () => void; row: React.ReactNode; children: React.ReactNode }) {
  const box = React.useRef<HTMLDivElement>(null);
  useAway(box, open, () => {
    if (box.current?.querySelector("[data-tray]")?.contains(document.activeElement)) box.current.querySelector<HTMLElement>("[aria-expanded]")?.focus({ preventScroll: true });
    onClose();
  });
  const inside = (
    <div data-tray="" inert={!open} className="grid" style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0, transition: `grid-template-rows 340ms ${EASE_OUT}, opacity ${open ? 260 : 120}ms ${EASE_OUT}` }}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
  return (
    <div ref={box} className="rounded-[calc(var(--as-r)+2px)]" style={{ background: open ? "var(--as-hover)" : "transparent", transition: "background-color 200ms" }}>
      {from === "above" && inside}
      {row}
      {from === "below" && inside}
    </div>
  );
}

/** The three sidebars, drawn small: a choice you can see before you make it. */
export function SidebarPicture({ kind }: { kind: AppShellSidebar }) {
  return (
    <svg viewBox="0 0 64 42" className="block w-full" aria-hidden="true">
      <rect width="64" height="42" rx="5" fill="var(--as-peek)" />
      {kind === "floating" ? (
        <>
          <rect x=".25" y=".25" width="63.5" height="41.5" rx="4.75" fill="var(--as-sheet)" stroke="var(--as-line)" strokeWidth=".5" />
          <rect x="4" y="4" width="19" height="34" rx="3.5" fill="var(--as-peek)" />
        </>
      ) : (
        <rect x={kind === "full" ? 23 : 11} y="3" width={kind === "full" ? 38 : 50} height="36" rx="3.5" fill="var(--as-sheet)" />
      )}
      <g fill="var(--as-ink-3)">
        {[10, 17, 24].map((y, i) => (
          <React.Fragment key={y}>
            <circle cx={kind === "floating" ? 9 : kind === "full" ? 6 : 5.5} cy={y} r="1.5" />
            {kind !== "rail" && <rect x={kind === "floating" ? 12.5 : 9.5} y={y - 1} width={[7, 5, 8][i]} height="2" rx="1" opacity=".55" />}
          </React.Fragment>
        ))}
      </g>
    </svg>
  );
}

/* ── the shell ────────────────────────────────────────────── */

type Springs = Record<"side" | "open" | "panel" | "lift" | "gone" | "drawer", Spring>;

export function AppShell({
  nav,
  groups = [],
  current,
  onNavigate,
  look: given,
  onLookChange,
  folded: foldedProp,
  defaultFolded = false,
  onFoldedChange,
  workspaces,
  workspace,
  onWorkspaceChange,
  user,
  userMenu = [],
  primary,
  onSearch,
  linkAs = "a",
  className = "",
  style,
  children,
  ...rest
}: AppShellProps) {
  const look: AppShellLook = { ...APP_SHELL_LOOK, ...given };
  const reduced = useInteractionReducedMotion();
  const [foldedState, setFoldedState] = React.useState(defaultFolded);
  const folded = foldedProp ?? foldedState;
  const setFolded = React.useCallback(
    (next: boolean) => {
      setFoldedState(next);
      onFoldedChange?.(next);
    },
    [onFoldedChange],
  );

  const [size, setSize] = React.useState({ width: 1200, ready: false });
  const [drawer, setDrawer] = React.useState(false);
  const [peek, setPeek] = React.useState(false);
  const [menu, setMenu] = React.useState<"workspace" | "user" | null>(null);
  const [closed, setClosed] = React.useState<Record<string, boolean>>({});
  // The panel beside the rail: which group it shows, and (when "full" is folded) whether it's out.
  const [shown, setShown] = React.useState<string | null>(null);
  const [flyout, setFlyout] = React.useState(false);

  const narrow = size.width < NARROW;
  const rail = !narrow && (look.sidebar === "rail" || (look.sidebar === "full" && folded));
  const floating = !narrow && look.sidebar === "floating";
  const gone = floating && folded;
  const panelGroup = groups.find((g) => g.id === shown) ?? groups[0];
  const panelOpen = rail && !!panelGroup && (look.sidebar === "rail" ? !folded : flyout);
  // Enough of the page stays in view to hold its toggle.
  const drawerWidth = Math.min(300, size.width - 72);

  const root = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const aside = React.useRef<HTMLElement>(null);
  const opener = React.useRef<HTMLButtonElement>(null);
  const closer = React.useRef<HTMLButtonElement>(null);
  const sheet = React.useRef<HTMLElement>(null);
  const springs = React.useRef<Springs | null>(null);
  // The slim sidebar's one label: the icon under the mouse, opened into its own row.
  const [tip, setTip] = React.useState({ label: "", y: 0, h: 32, on: false });
  const hideTip = () => setTip((t) => (t.on ? { ...t, on: false } : t));

  React.useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setSize((s) => (s.ready && s.width === el.clientWidth ? s : { width: el.clientWidth, ready: true }));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Every moving measure of the shell is one spring, written as a variable on one element.
  const goal = {
    side: narrow ? 0 : floating ? (gone ? 0 : FULL + FLOAT_GAP) : rail ? RAIL + (panelOpen ? PANEL : 0) : FULL,
    open: rail ? 0 : 1,
    panel: panelOpen ? 1 : 0,
    lift: floating ? 1 : 0,
    gone: gone && !peek ? 1 : 0,
    drawer: narrow && drawer ? 1 : 0,
  };
  // React writes them once, for the server's page. After that only the springs do, or a change would flash its end first.
  const [first] = React.useState(goal);
  const goalKey = JSON.stringify(goal);
  const wasNarrow = React.useRef(narrow);
  React.useLayoutEffect(() => {
    const next = JSON.parse(goalKey) as typeof goal;
    if (!springs.current) {
      const paint = () => {
        const s = springs.current;
        const el = body.current;
        if (!s || !el) return;
        const lift = s.lift.get();
        el.style.setProperty("--as-side", `${s.side.get().toFixed(2)}px`);
        el.style.setProperty("--as-open", s.open.get().toFixed(4));
        el.style.setProperty("--as-panel", s.panel.get().toFixed(4));
        el.style.setProperty("--as-gone", s.gone.get().toFixed(4));
        el.style.setProperty("--as-drawer", s.drawer.get().toFixed(4));
        el.style.setProperty("--as-raise", lift.toFixed(4));
        root.current?.style.setProperty("--as-raise", lift.toFixed(4));
      };
      const make = (from: number, precision: number) => createSpring(from, MOVE, paint, precision);
      springs.current = {
        side: make(next.side, 0.2),
        open: make(next.open, 0.002),
        panel: make(next.panel, 0.002),
        lift: make(next.lift, 0.002),
        gone: make(next.gone, 0.002),
        drawer: make(next.drawer, 0.002),
      };
      paint();
    }
    const jump = reduced || wasNarrow.current !== narrow || body.current?.dataset.ready === undefined;
    wasNarrow.current = narrow;
    for (const name of Object.keys(next) as (keyof Springs)[]) springs.current[name][jump ? "jump" : "set"](next[name]);
  }, [goalKey, narrow, reduced]);
  React.useEffect(() => () => Object.values(springs.current ?? {}).forEach((s) => s.stop()), []);

  useGlide(aside, current, reduced);

  // The page is inert while the drawer is out, so its toggle is drawn once more on top, in the very same place.
  const seat = () => {
    const button = closer.current;
    const own = opener.current;
    const page = sheet.current?.getBoundingClientRect();
    if (!button || !own?.offsetWidth || !page) return;
    // From its middle and its full size: it may still be pressed in when this runs.
    const at = own.getBoundingClientRect();
    button.style.left = `${at.left + (at.width - own.offsetWidth) / 2 - page.left}px`;
    button.style.top = `${at.top + (at.height - own.offsetHeight) / 2 - page.top}px`;
    button.style.width = `${own.offsetWidth}px`;
    button.style.height = `${own.offsetHeight}px`;
  };
  React.useLayoutEffect(() => {
    if (narrow && drawer) seat();
  }, [narrow, drawer, size.width]);

  // The keyboard goes with the toggle: to the one on top, and back to the page's own.
  const wasOut = React.useRef(false);
  React.useEffect(() => {
    const out = narrow && drawer;
    const at = document.activeElement;
    if (out && !aside.current?.contains(at)) closer.current?.focus({ preventScroll: true });
    else if (wasOut.current && !out && (at === document.body || at === closer.current || aside.current?.contains(at))) opener.current?.focus({ preventScroll: true });
    wasOut.current = out;
  }, [narrow, drawer]);

  const pick = (id: string) => {
    onNavigate(id);
    setDrawer(false);
    setPeek(false);
  };
  const toggle = () => {
    hideTip();
    if (narrow) setDrawer((d) => !d);
    else if (look.sidebar === "full" && folded && flyout) setFlyout(false);
    else {
      setFolded(!folded);
      setFlyout(false);
      setPeek(false);
    }
  };
  // The tucked sidebar stays out while the mouse is on it, or on the edge that called it.
  const endPeek = (e: React.PointerEvent) => {
    const to = e.relatedTarget;
    if (!gone || e.pointerType !== "mouse" || menu || (to instanceof Element && to.closest(".as-aside, [data-edge]"))) return;
    setPeek(false);
  };
  const openGroup = (id: string) => {
    hideTip();
    const same = panelOpen && panelGroup?.id === id;
    setShown(id);
    if (look.sidebar === "rail") setFolded(same);
    else setFlyout(!same);
  };

  const keys = React.useRef<(e: KeyboardEvent) => void>(() => {});
  React.useEffect(() => {
    keys.current = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "b" && !(e.target as HTMLElement).isContentEditable) {
        e.preventDefault();
        toggle();
      } else if (mod && key === "k" && onSearch) {
        e.preventDefault();
        onSearch();
      } else if (!mod && !e.altKey && primary?.shortcut && key === primary.shortcut.toLowerCase() && !isTyping(e.target) && !menu) {
        e.preventDefault();
        primary.onSelect();
      } else if (key === "escape" && !menu) {
        setDrawer(false);
        setPeek(false);
      }
    };
  });
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  const showTip = (label: string, el: HTMLElement) => {
    if (!rail) return;
    const box = el.getBoundingClientRect();
    setTip({ label, y: box.top - el.closest(".as-aside")!.getBoundingClientRect().top, h: box.height, on: true });
  };
  const tips: TipHandlers = (label) => ({
    onPointerEnter: (e) => e.pointerType === "mouse" && showTip(label, e.currentTarget),
    onPointerLeave: hideTip,
    onFocus: (e) => e.currentTarget.matches(":focus-visible") && showTip(label, e.currentTarget),
    onBlur: hideTip,
  });

  /* phone: the sheet follows the finger */
  const drag = React.useRef<{ x: number; y: number; from: number; locked: boolean; samples: PointerSample[] } | null>(null);
  const swiped = React.useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    swiped.current = false;
    if (!narrow || e.pointerType === "mouse" || (e.target as HTMLElement).closest("[data-scroll-x], input[type=range]")) return;
    drag.current = { x: e.clientX, y: e.clientY, from: springs.current!.drawer.get(), locked: false, samples: [{ x: e.clientX, time: e.timeStamp }] };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) drag.current = null;
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      d.locked = true;
      d.x = e.clientX;
      swiped.current = e.currentTarget === closer.current;
      if (!drawer) seat();
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    samplePointer(d.samples, e.clientX, e.timeStamp);
    springs.current!.drawer.jump(Math.max(0, Math.min(1, d.from + (e.clientX - d.x) / drawerWidth)));
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.locked) return;
    // A swipe that began on the toggle isn't a press of it.
    setTimeout(() => (swiped.current = false), 50);
    const speed = releaseVelocity(d.samples, e.timeStamp);
    const spring = springs.current!.drawer;
    const next = spring.get() + (speed * 140) / drawerWidth > 0.5;
    spring.push((speed * 1000) / drawerWidth);
    spring.set(next ? 1 : 0);
    setDrawer(next);
  };

  const place = workspaces.find((w) => w.id === workspace) ?? workspaces[0];
  const everything = [...nav, ...groups.flatMap((g) => g.items)];
  const away = narrow || (gone && !peek);
  const state: ShellState = { look, away, narrow, opener, logo: place?.logo, work: loudest(everything), open: () => (narrow ? setDrawer(true) : setFolded(false)) };
  const hidden = (narrow && !drawer) || (gone && !peek);
  const foldLabel = floating ? "Tuck away" : look.sidebar === "rail" ? (folded ? "Open the panel" : "Close the panel") : folded ? "Open the sidebar" : "Fold the sidebar";
  const shape = "color-mix(in oklab, var(--as-ground) calc(var(--as-raise) * 100%), transparent)";
  const closeMenu = () => setMenu(null);

  return (
    <div
      ref={root}
      data-corners={look.corners}
      data-density={look.density}
      className={`as-root relative isolate overflow-hidden antialiased [container:as/inline-size] ${/(^|\s)h-/.test(className) ? "" : "h-dvh"} ${className}`}
      style={{ "--as-accent": look.accent, "--as-on-accent": look.onAccent, ...style } as React.CSSProperties}
      {...rest}
    >
      <AppShellStyles />
      <div
        ref={body}
        data-ready={size.ready ? "" : undefined}
        className="as-body absolute inset-0"
        style={{ "--as-side": `${first.side}px`, "--as-open": first.open, "--as-panel": first.panel, "--as-raise": first.lift, "--as-gone": first.gone, "--as-drawer": 0, "--as-margin": narrow ? "0px" : "calc((1 - var(--as-raise)) * 8px)" } as React.CSSProperties}
      >
        {gone && <div aria-hidden="true" data-edge="" className="absolute inset-y-0 left-0 z-20 w-3" onPointerEnter={(e) => e.pointerType === "mouse" && setPeek(true)} onPointerLeave={endPeek} />}

        {narrow && (
          <button
            ref={closer}
            type="button"
            inert={!drawer}
            aria-label="Close the sidebar"
            aria-expanded={true}
            onClick={() => !swiped.current && setDrawer(false)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            className={`${TOGGLE} !absolute z-20`}
            style={{ left: 6, top: 4, width: 44, height: 44, touchAction: "pan-y", opacity: "var(--as-drawer)", transform: `translateX(calc(var(--as-drawer) * ${drawerWidth}px))` }}
          >
            <Icon name="fold" size={20} />
          </button>
        )}

        <aside
          ref={aside}
          inert={hidden}
          onPointerLeave={endPeek}
          className={`as-aside absolute flex rounded-[var(--as-r-sheet)] ${narrow ? "z-0" : "z-20"}`}
          style={
            {
              left: "calc(var(--as-raise) * 10px)",
              top: "calc(var(--as-raise) * 10px)",
              bottom: "calc(var(--as-raise) * 10px)",
              width: narrow ? drawerWidth : `calc(${RAIL}px + var(--as-open) * ${FULL - RAIL}px)`,
              transform: narrow ? "translateX(calc((var(--as-drawer) - 1) * 28px))" : "translateX(calc(var(--as-gone) * -290px))",
              background: shape,
              "--as-label": rail ? 0 : 1,
              "--as-label-ms": rail ? "110ms" : "260ms",
              "--as-under": "var(--as-ground)",
            } as React.CSSProperties
          }
        >
          {narrow && drawer && <h1 className="sr-only">Navigation</h1>}
          {/* It starts as the icon's own square and opens to the right, over whatever is there. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-0 flex items-center whitespace-nowrap rounded-[var(--as-r)] bg-[var(--as-peek)] pl-[38px] pr-3 text-[13px] font-medium tracking-[-0.005em] text-[var(--as-ink)]"
            style={{ height: tip.h, transform: `translateY(${tip.y}px)`, clipPath: tip.on && rail ? "inset(0 0 0 0 round var(--as-r))" : "inset(0 calc(100% - 32px) 0 0 round var(--as-r))", opacity: tip.on && rail ? 1 : 0, transition: tip.on ? `clip-path 280ms ${EASE_OUT}, opacity 60ms` : `clip-path 160ms ease-in, opacity 60ms 110ms` }}
          >
            {tip.label}
          </span>
          <div className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden px-3">
            <HoverPlate />
            <div className="mt-2 shrink-0">
            <Tray open={menu === "workspace"} from="below" onClose={closeMenu} row={
            <button
              type="button"
              aria-expanded={menu === "workspace"}
              aria-label={`${[place?.name, place?.detail].filter(Boolean).join(" ")}: switch workspace`}
              onClick={() => setMenu(menu === "workspace" ? null : "workspace")}
              {...tips(place?.name ?? "")}
              data-hover=""
              className={`${ROW} h-11 pr-2`}
            >
              <span className="flex w-8 shrink-0 justify-center">{place?.logo}</span>
              <span className="min-w-0 flex-1 pl-1.5" style={LABEL}>
                <TextMorph truncate animateWidth={false} className="w-full text-[13.5px] font-semibold leading-[17px] tracking-[-0.01em]">{place?.name ?? ""}</TextMorph>
                {place?.detail && <span className="block truncate text-[11.5px] font-normal leading-[15px] text-[var(--as-ink-2)]">{" "}{place.detail}</span>}
              </span>
              <Icon name="switch" size={14} className="shrink-0 text-[var(--as-ink-3)]" style={LABEL} />
            </button>
            }>
              {workspaces.filter((w) => w.id !== place?.id).map((w) => (
                <button key={w.id} type="button" {...tips(w.name)} aria-label={`Switch to ${[w.name, w.detail].filter(Boolean).join(" ")}`} onClick={() => { hideTip(); onWorkspaceChange?.(w.id); closeMenu(); }} data-hover="" className={`${ROW} h-11 pr-2`}>
                  <span className="flex w-8 shrink-0 justify-center">{w.logo}</span>
                  <span className="min-w-0 flex-1 pl-1.5" style={LABEL}>
                    <span className="block truncate text-[13.5px] font-semibold leading-[17px] tracking-[-0.01em]">{w.name}</span>
                    <span className="block truncate text-[11.5px] font-normal leading-[15px] text-[var(--as-ink-2)]">{" "}{w.detail}</span>
                  </span>
                </button>
              ))}
            </Tray>
            </div>

            <div className="mt-1.5 shrink-0">
              {primary && (
                <button type="button" onClick={() => { primary.onSelect(); setDrawer(false); }} {...tips(primary.label)} data-row={primary.id} aria-current={primary.id && primary.id === current ? "page" : undefined} data-hover="" className={`${ROW} isolate h-[var(--as-row)] pr-2.5`}>
                  {primary.id && primary.id === current && <Fill />}
                  <span className="flex w-8 shrink-0 justify-center">
                    <Icon name="add" />
                  </span>
                  <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>{primary.label}</span>
                  {primary.shortcut && !narrow && <kbd className="font-[inherit] text-[11.5px] font-normal text-[var(--as-ink-3)]" style={LABEL}>{primary.shortcut}</kbd>}
                </button>
              )}
              {onSearch && (
                <button type="button" onClick={onSearch} {...tips("Search")} data-hover="" className={`${ROW} h-[var(--as-row)] pr-2.5 text-[var(--as-ink-2)] hover:text-[var(--as-ink)]`}>
                  <span className="flex w-8 shrink-0 justify-center"><Icon name="search" /></span>
                  <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>Search</span>
                  {!narrow && <kbd className="font-[inherit] text-[11.5px] font-normal text-[var(--as-ink-3)]" style={LABEL}>⌘K</kbd>}
                </button>
              )}
            </div>

            <nav aria-label="Main" className="as-scroll isolate -mx-3 mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-3">
              {nav.map((item) => (
                <NavRow key={item.id} item={item} active={item.id === current} onPick={pick} linkAs={linkAs} tip={tips} />
              ))}
              {groups.map((group) => {
                const isOpen = !rail && !closed[group.id];
                const inside = group.items.some((i) => i.id === current);
                const raised = !isOpen ? loudest(group.items) : undefined;
                const lit = rail && ((panelOpen && panelGroup?.id === group.id) || inside);
                return (
                  <div key={group.id} className="mt-3">
                    <button
                      type="button"
                      aria-expanded={rail ? panelOpen && panelGroup?.id === group.id : isOpen}
                      onClick={() => (rail ? openGroup(group.id) : setClosed((c) => ({ ...c, [group.id]: !c[group.id] })))}
                      {...tips(group.label)}
                      data-hover=""
                      className={`${ROW} h-[var(--as-row)] pr-2.5 ${lit && !(rail && inside) ? "bg-[var(--as-hover)]" : ""} ${lit ? "text-[var(--as-ink)]" : "text-[var(--as-ink-3)] hover:text-[var(--as-ink)]"}`}
                    >
                      {rail && inside && <Fill />}
                      <span className="relative flex w-8 shrink-0 justify-center">
                        {drawIcon(group.icon, lit)}
                        <span className="absolute -right-0.5 -top-1 rounded-full bg-[var(--as-under)] p-px" style={{ scale: raised ? "1" : "0", transition: `scale 300ms ${EASE_OUT}` }}>
                          {raised && <WorkMark work={raised} className="!size-3" />}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>{group.label}</span>
                      <Icon name="open" size={14} className="shrink-0 text-[var(--as-ink-3)]" style={{ ...LABEL, rotate: isOpen ? "0deg" : "-90deg", transition: `rotate 300ms ${EASE_OUT}, ${LABEL_FADE}` }} />
                    </button>
                    <div inert={!isOpen} className="grid grid-cols-[minmax(0,1fr)]" style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0, transition: `grid-template-rows 340ms ${EASE_OUT}, opacity 200ms ${EASE_OUT}` }}>
                      <div className={isOpen ? "min-h-0" : "min-h-0 overflow-hidden"}>
                        <GroupRows group={group} current={current} onPick={pick} linkAs={linkAs} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="shrink-0 pb-2">
              {!narrow && (
                <button type="button" onClick={toggle} {...tips(foldLabel)} data-hover="" className={`${ROW} h-[var(--as-row)] pr-2.5 text-[var(--as-ink-3)] hover:text-[var(--as-ink)]`}>
                  <span className="flex w-8 shrink-0 justify-center"><Icon name="fold" active={folded} /></span>
                  <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>{foldLabel}</span>
                  <kbd className="font-[inherit] text-[11.5px]" style={LABEL}>⌘B</kbd>
                </button>
              )}
              <Tray open={menu === "user"} from="above" onClose={closeMenu} row={
              <button type="button" aria-expanded={menu === "user"} aria-label={`${[user.name, user.detail].filter(Boolean).join(" ")}: account`} onClick={() => setMenu(menu === "user" ? null : "user")} {...tips(user.name)} data-hover="" className={`${ROW} h-11 pr-2`}>
                <UserFace user={user} />
                <span className="min-w-0 flex-1 pl-1.5" style={LABEL}>
                  <span className="block truncate leading-[17px]">{user.name}</span>
                  {user.detail && <span className="block truncate text-[11.5px] font-normal leading-[15px] text-[var(--as-ink-2)]">{" "}{user.detail}</span>}
                </span>
              </button>
              }>
                {onLookChange && !narrow && (
                  <div role="group" aria-label="Sidebar" className={`grid gap-0.5 p-1 ${rail ? "grid-cols-1" : "grid-cols-3"}`}>
                    {(["full", "rail", "floating"] as const).map((kind) => (
                      <button key={kind} type="button" aria-pressed={look.sidebar === kind} aria-label={`${STYLE_NAMES[kind]} sidebar`} onClick={() => { onLookChange({ sidebar: kind }); setFolded(false); setFlyout(false); closeMenu(); }} className={`as-focus cursor-pointer rounded-[calc(var(--as-r)-1px)] text-center text-[11.5px] font-medium outline-none transition-colors hover:bg-[var(--as-hover)] ${rail ? "p-0.5" : "p-1.5 pb-1"} ${look.sidebar === kind ? "bg-[var(--as-fill)] text-[var(--as-ink)]" : "text-[var(--as-ink-3)]"}`}>
                        <SidebarPicture kind={kind} />
                        {!rail && <span className="mt-1 block leading-[16px]">{STYLE_NAMES[kind]}</span>}
                      </button>
                    ))}
                  </div>
                )}
                {userMenu.map((item) => (
                  <button key={item.id} type="button" {...tips(item.label)} data-hover="" className={`${ROW} h-[var(--as-row)] pr-2.5 text-[var(--as-ink-2)] hover:text-[var(--as-ink)]`} onClick={() => { hideTip(); item.onSelect(); closeMenu(); setDrawer(false); }}>
                    <span className="flex w-8 shrink-0 justify-center">{item.icon}</span>
                    <span className="min-w-0 flex-1 truncate pl-1.5" style={LABEL}>{item.label}</span>
                    {item.meta && <span className="text-[12px] font-normal text-[var(--as-ink-3)]" style={LABEL}>{item.meta}</span>}
                  </button>
                ))}
              </Tray>
            </div>
          </div>
        </aside>

        {/* the rail's panel: the same group, opened beside its icon */}
        <div inert={!panelOpen} className="absolute inset-y-0 z-0 overflow-hidden" style={{ left: RAIL, width: `calc(var(--as-panel) * ${PANEL}px)`, opacity: "var(--as-panel)", "--as-under": "var(--as-ground)" } as React.CSSProperties}>
          {rail && panelGroup && (
            <nav aria-label={panelGroup.label} className="as-scroll relative isolate h-full overflow-y-auto px-2 pb-3" style={{ width: PANEL }}>
              <HoverPlate />
              <div key={panelGroup.id} style={{ animation: `as-rise 260ms ${EASE_OUT}` }}>
                <h2 className="mt-2 flex h-11 items-center text-[13.5px] font-semibold tracking-[-0.01em]">
                  <span className="flex w-8 shrink-0 justify-center">{drawIcon(panelGroup.icon, true)}</span>
                  <span className="truncate pl-1.5">{panelGroup.label}</span>
                </h2>
                <GroupRows group={panelGroup} current={current} onPick={pick} linkAs={linkAs} />
              </div>
            </nav>
          )}
        </div>

        <ShellContext.Provider value={state}>
          <main
            ref={sheet}
            className="as-page absolute z-10 overflow-hidden bg-[var(--as-sheet)] [container:page/inline-size]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            style={{
              left: "var(--as-side)",
              top: "var(--as-margin)",
              right: "var(--as-margin)",
              bottom: "var(--as-margin)",
              contain: "layout paint",
              touchAction: narrow ? "pan-y" : undefined,
              borderRadius: narrow ? "calc(min(1, var(--as-drawer) * 8) * 24px)" : "calc((1 - var(--as-raise)) * var(--as-r-sheet))",
              transform: narrow ? `translateX(calc(var(--as-drawer) * ${drawerWidth}px))` : undefined,
            }}
          >
            <div className="h-full" inert={narrow && drawer}>{children}</div>
            {narrow && (
              <div aria-hidden="true" onClick={() => setDrawer(false)} className="absolute inset-0 z-50 bg-[var(--as-ground)]" style={{ "--as-drawer": "inherit", opacity: "calc(var(--as-drawer) * 0.55)", pointerEvents: drawer ? "auto" : "none" } as React.CSSProperties} />
            )}
          </main>
        </ShellContext.Provider>
      </div>
    </div>
  );
}

function UserFace({ user }: { user: AppShellUser }) {
  return (
    <span className="flex w-8 shrink-0 justify-center">
      {user.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatar} alt="" width={24} height={24} className="size-6 rounded-full object-cover" />
      ) : (
        <span className="flex size-6 items-center justify-center rounded-full bg-[var(--as-ink)] text-[10.5px] font-semibold text-[var(--as-sheet)]">{user.name[0]}</span>
      )}
    </span>
  );
}

const STYLE_NAMES: Record<AppShellSidebar, string> = { full: "Full", rail: "Slim", floating: "Floating" };

/* ── a page on the sheet ──────────────────────────────────── */

export interface AppShellPageProps {
  title: React.ReactNode;
  /** At the right of the header. */
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Set to false when the page scrolls its own parts. */
  scroll?: boolean;
  className?: string;
}

export function AppShellPage({ title, actions, children, scroll = true, className = "" }: AppShellPageProps) {
  const { away, narrow, open, opener, work } = useAppShell();
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-[52px] shrink-0 items-center pl-5 pr-3 @max-[759px]/as:pl-3">
        <button
          ref={opener}
          type="button"
          onClick={open}
          aria-label="Open the sidebar"
          aria-expanded={false}
          inert={!away}
          className={`${TOGGLE} overflow-hidden ${narrow ? "h-11" : "h-9"}`}
          style={{ width: !away ? 0 : narrow ? 44 : 36, marginLeft: !away ? 0 : narrow ? -6 : -10, marginRight: !away ? 0 : narrow ? 2 : 6, opacity: away ? 1 : 0, transition: `width 300ms ${EASE_OUT}, margin 300ms ${EASE_OUT}, opacity 200ms, background-color 150ms` }}
        >
          <Icon name="fold" size={narrow ? 20 : 18} />
          {work && away && <WorkMark work={work} className="absolute right-1.5 top-1.5 rounded-full bg-[var(--as-sheet)] ring-2 ring-[var(--as-sheet)]" />}
        </button>
        <h1 className="min-w-0 flex-1 truncate text-[14px] font-semibold tracking-[-0.01em]">{title}</h1>
        {actions}
      </header>
      <div className={`min-h-0 flex-1 ${scroll ? "as-scroll overflow-y-auto overscroll-contain" : ""} ${className}`}>{children}</div>
    </div>
  );
}
