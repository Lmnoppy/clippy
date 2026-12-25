/** Button and field looks shared across pages. */
const base = "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-medium disabled:cursor-default disabled:opacity-50";
export const primary = `${base} bg-ink text-white hover:bg-[#383838]`;
export const secondary = `${base} bg-canvas shadow-card hover:shadow-hover`;
export const danger = `${base} bg-canvas text-bad shadow-card hover:shadow-hover`;
export const field = "h-11 w-full rounded-md bg-canvas px-3 shadow-card";
export const heading = "text-2xl font-semibold tracking-[-0.96px] sm:text-[32px] sm:tracking-[-1.28px]";
export const card = "rounded-xl bg-canvas p-5 shadow-card sm:p-6";
