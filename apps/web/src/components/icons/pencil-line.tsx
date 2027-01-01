import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.67 14.53 L4.34 11.24 A0.74 0.74 0 0 1 4.54 10.86 L10.91 4.49 A1.88 1.88 0 0 1 13.57 4.49 L14.38 5.30 A1.88 1.88 0 0 1 14.38 7.96 L8.01 14.33 A0.74 0.74 0 0 1 7.63 14.53 L4.34 15.20 A0.57 0.57 0 0 1 3.67 14.53 Z"/><path d="M11.31 5.11 L14.73 8.53"/><path d="M10.57 18 L18.55 18"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M11.31 5.11 L14.73 8.53" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.67 14.53 L4.34 11.24 A0.74 0.74 0 0 1 4.54 10.86 L10.91 4.49 A1.88 1.88 0 0 1 13.57 4.49 L14.38 5.30 A1.88 1.88 0 0 1 14.38 7.96 L8.01 14.33 A0.74 0.74 0 0 1 7.63 14.53 L4.34 15.20 A0.57 0.57 0 0 1 3.67 14.53 Z" fill="currentColor"/></g><path d="M10.57 18 L18.55 18"/>';
const o16 = '<path d="M2.93 11.47 L3.47 8.84 A0.59 0.59 0 0 1 3.63 8.54 L8.73 3.44 A1.50 1.50 0 0 1 10.86 3.44 L11.50 4.09 A1.50 1.50 0 0 1 11.50 6.21 L6.41 11.31 A0.59 0.59 0 0 1 6.10 11.47 L3.47 12.01 A0.45 0.45 0 0 1 2.93 11.47 Z"/><path d="M9.04 3.94 L11.78 6.68"/><path d="M8.45 14.25 L14.84 14.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M9.04 3.94 L11.78 6.68" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.93 11.47 L3.47 8.84 A0.59 0.59 0 0 1 3.63 8.54 L8.73 3.44 A1.50 1.50 0 0 1 10.86 3.44 L11.50 4.09 A1.50 1.50 0 0 1 11.50 6.21 L6.41 11.31 A0.59 0.59 0 0 1 6.10 11.47 L3.47 12.01 A0.45 0.45 0 0 1 2.93 11.47 Z" fill="currentColor"/></g><path d="M8.45 14.25 L14.84 14.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Pencil line (Actions). Outline and Solid, drawn at 20 px and fitted to 16. */
export function PencilLineIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
