const paths={
  gem:'<circle cx="12" cy="10" r="7"/><path d="M7.5 16v4h9v-4M7.5 8a4.9 4.9 0 0 1 4.3-3.1"/>',
  shake:'<path d="M12 2.5 13.8 9l6.7 3-6.7 2.4L12 21l-2.1-6.6-6.4-2.5 6.4-2.8L12 2.5Z"/>',
  key:'<circle cx="8" cy="8" r="4.3"/><path d="m11 11 8.5 8.5m-2.7-2.7 2.6-2.6m-5.3-.1 2.1-2.1"/>',
  mute:'<circle cx="8" cy="8" r="4.3"/><path d="m11 11 8.5 8.5m-2.7-2.7 2.6-2.6m-5.3-.1 2.1-2.1M3 21 21 3"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14m-7-7v14"/>',
  reset:'<path d="M4.6 9a7.8 7.8 0 1 1 .8 8m-1-12v4h4"/>',
  postcard:'<rect x="3.5" y="5" width="17" height="14" rx="1"/><path d="M4 13.5h8m-4-3v6m7-7h4m-4 3h4m-4 3h4"/>',
  hide:'<path d="M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4m3-4h12"/>',
  restore:'<path d="M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4m3-4h12m-6-4v8"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  down:'<path d="M12 4v11m-4-4 4 4 4-4M5 17v3h14v-3"/>',
} as const;
export type Icon=keyof typeof paths;
export const icon=(name:Icon)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
