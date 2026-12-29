const PATHS: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5V21h-6v-6H9v6H3Z',
  draft: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
  builder: 'M4 4h16v16H4zM4 12h16M12 4v16M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  players: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 15.3c2 .6 3.5 2.2 4 4.7',
  compare: 'M8 3v18M8 3 4.5 6.5M8 3l3.5 3.5M16 21V3M16 21l3.5-3.5M16 21l-3.5-3.5',
  sim: 'M6 4.5v15l13-7.5Z',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0ZM7 5H4a3 3 0 0 0 3.2 5M17 5h3a3 3 0 0 1-3.2 5M12 14v3M8.5 20h7M12 17c-1.4 0-2 .8-2 3h4c0-2.2-.6-3-2-3Z',
  history: 'M4 5v5h5M4.5 10a8 8 0 1 1-.6 4M12 8v4l3 2',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1',
  dice: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM20 20l-3.8-3.8',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  share: 'M12 3v12M8 6.5 12 2.5l4 4M5 12v8h14v-8',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  download: 'M12 4v11M7.5 11 12 15.5 16.5 11M4.5 20h15',
  upload: 'M12 15V4M7.5 8 12 3.5 16.5 8M4.5 20h15',
  trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.6M20 3.5V8h-4.5',
  swap: 'M7 4v13M7 4 4 7M7 4l3 3M17 20V7M17 20l3-3M17 20l-3-3',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4.5v15l12-7.5Z',
  skip: 'M5 5v14l9-7ZM16 5v14',
  star: 'm12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z',
  shield: 'M12 3 19 5.5V11c0 4.8-3 8.2-7 10-4-1.8-7-5.2-7-10V5.5Z',
  bolt: 'M13 2.5 4.5 13.5H11L9.5 21.5 19 10h-6.5Z',
  info: 'M12 11v6M12 7.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M8.5 6H21M8.5 12H21M8.5 18H21M4 6h.01M4 12h.01M4 18h.01',
  eye: 'M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  crown: 'M3.5 18h17M4 18 3 8l6 4 3-7 3 7 6-4-1 10Z',
};

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
