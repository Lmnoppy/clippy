import Link from "next/link";
import { Shell } from "@/components/shell";

export default function NotFound() {
  return (
    <Shell>
      <h1 className="text-4xl font-semibold tracking-[-1.28px]">That page isn&apos;t here</h1>
      <Link href="/" className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 font-medium text-white hover:bg-[#383838]">
        Show all sounds
      </Link>
    </Shell>
  );
}
