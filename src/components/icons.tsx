const paths = {
  play: "M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z",
  stop: "M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
  download: "M11 3h2v9.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3V3ZM4 19h16v2H4v-2Z",
  share: "M12 2.6l5.2 5.2-1.4 1.4L13 6.4V15h-2V6.4L8.2 9.2 6.8 7.8 12 2.6ZM5 12h3v2H6v6h12v-6h-2v-2h4v10H4V12h1Z",
  check: "M9.5 18.4 3.6 12.5 5 11.1l4.5 4.5L19 6l1.4 1.4-10.9 11Z",
  vote: "M12 4.6 20.4 14H15.5v5.5h-7V14H3.6L12 4.6Z",
  search: "M10.5 3a7.5 7.5 0 1 1-4.7 13.3A7.5 7.5 0 0 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Zm5.3 9.4 5.2 5.2-1.4 1.4-5.2-5.2 1.4-1.4Z",
};

export function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d={paths[name]} />
    </svg>
  );
}
