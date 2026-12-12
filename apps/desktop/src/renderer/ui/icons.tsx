// Local artwork. Stroke icons use the surrounding text colour.
const paths = {
  side: "M8 4v16 M4 4h16q1 0 1 2v12q0 2-1 2H4q-1 0-1-2V6q0-2 1-2Z",
  down: "m6 9 6 6 6-6",
  next: "m9 6 6 6-6 6",
  back: "m11 5-7 7 7 7M4 12h16",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.4 15.4 21 21",
  folder: "M2 18V6a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20",
  file: "M6 2.5h8L19.5 8v12q0 1.5-1.5 1.5H6q-1.5 0-1.5-1.5V4Q4.5 2.5 6 2.5ZM14 3v5h5M8.5 12h7m-7 4h5",
  files: "M8 16V4q0-2 2-2h6l5 5v9q0 2-2 2h-9q-2 0-2-2ZM16 2v5h5M4 6H3v13q0 3 2 3h11",
  term: "M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM7 9l3 3-3 3m6 0h4",
  edit: "M19 13v5a2 2 0 0 1-2 2H6q-2 0-2-2V7q0-2 2-2h5m-2 10 1-4 8-8q1-1 2 0l1 1q1 1 0 2l-8 8Z",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M18 6 6 18",
  check: "m4 12 5 5 11-11",
  gear: "M9.5 3.2 10 2h4l.8 2.6 2 .9 2.6-1 2 3.5-2 2 .1 2.7 2 2-2 3.6-2.6-.8-2.2 1.3L14 22h-4l-.8-3-2-1.2-2.8.9-2-3.6 2-2v-2.6l-2-2L4.6 5l2.5.8 2.1-1.1ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z",
  arrow: "M12 20V4m-7 7 7-7 7 7",
  enter: "M4 12h16m-7-7 7 7-7 7",
  stop: "M6 6h12v12H6z",
  tools: "M4 4h6v6H4ZM14 14h6v6h-6ZM4 14h6v6H4ZM17 3l4 4-4 4-4-4Z",
  chat: "M21 11a9 8 0 0 1-9 8 11 11 0 0 1-4-.9L3 20l1.4-4.5A8 8 0 0 1 3 11a9 8 0 0 1 18 0Z",
  sun: "M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M20.7 14.5A9 9 0 0 1 9.5 3.3a9 9 0 1 0 11.2 11.2Z",
  branch:
    "M8 5a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0ZM8 19a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0ZM20 6a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0ZM5.7 7.3v9.4M17.7 8.3c0 7-12 1.5-12 8",
  box: "m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5",
  shield: "m12 2 8 3v6q0 7-8 11-8-4-8-11V5ZM8 11l3 3 5-5",
  clip: "M20 11 11 20a6 6 0 0 1-8-8L13 2a4 4 0 0 1 6 6l-10 10a2 2 0 1 1-3-3l9-9",
  image:
    "M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 17l5-5 4 4 4-5 5 5M11 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  play: "M6 4v16l14-8Z",
  copy: "M8 8h13v13H8ZM16 4V3H3v13h1",
  spark: "M10 4q0 8-8 9 8 0 8 9 0-9 9-9-9-1-9-9ZM18 1v6m-3-3h6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2",
  sliders:
    "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  plug: "m8 13 8-8 4 4a6 6 0 0 1-8 8Zm5-5 4-4m0 8 4-4m-11 7-6 6",
  refresh: "M20 11a8 8 0 1 0-2 7M20 4v7h-7",
  book: "M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5Q16 3 12 6ZM12 6v14",
  more: "M5 12h.02M12 12h.02M19 12h.02",
  monitor: "M3 4h18v13H3ZM8 21h8m-4-4v4",
  key: "M12 8a5 5 0 1 0-4 5l1-1 9 9h3v-4l-9-9Z",
  split: "M2 4h20v16H2Zm13 0v16",
  pin: "m8 3 13 13m-9-9-6 6H3l8 8v-3l6-6M3 21l4-4",
  warn: "M12 3 1.8 21h20.4ZM12 9v5m0 3v.3",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z",
};

export type Glyph = keyof typeof paths;
export const glyphs = Object.keys(paths) as Glyph[];

export function Icon({ name, size = 17 }: { name: Glyph; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden="true" className="hd-mark" width={size} height={size} viewBox="0 0 32 32">
      <path fill="currentColor" d="M2 10Q2 3 11 2v10L2 19ZM30 22q0 7-9 8V20l9-7Z" />
      <path fill="currentColor" d="M2 22 23 5q3-2.6 7-2.6V10L9 27q-3 2.5-7 2.5Z" />
    </svg>
  );
}
