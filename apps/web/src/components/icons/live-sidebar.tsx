import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M7.78 3 L12.21 3 C17.17 3 18 3.82 18 8.84 L18 11.15 C18 16.17 17.17 17 12.21 17 L7.78 17 C2.82 17 2 16.17 2 11.15 L2 8.84 C2 3.82 2.82 3 7.78 3 Z"/><path d="M6 6.76 L6 13.23" class="lv-rail"/>';

/** Sidebar, live. Open → Closed. Pass active to play the change. */
export function LiveSidebarIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
