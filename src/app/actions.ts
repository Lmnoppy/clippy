"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, getViewer } from "@/lib/auth";
import { features } from "@/lib/features";
import { parseLimits } from "@/lib/limits";
import { approveUpload, deleteUpload, deleteUser, getClip, saveLimits, setVote } from "@/lib/store";

export async function signIn() {
  if (!features.signIn()) redirect("/account");
  const { url } = await getAuth().api.signInSocial({
    body: { provider: "discord", callbackURL: "/", errorCallbackURL: "/account" },
    headers: await headers(),
  });
  redirect(url ?? "/account?error=unknown");
}

export async function signOut() {
  if (await getViewer()) await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}

export async function deleteAccount(form: FormData) {
  const viewer = await getViewer();
  if (!viewer || form.get("confirm") !== "on") redirect("/account");
  // Signs out first, because that needs the session that goes with the account.
  await getAuth().api.signOut({ headers: await headers() });
  await deleteUser(viewer.id);
  redirect("/");
}

/** Returns false when the vote wasn't saved, so the button can go back. */
export async function vote(slug: string, on: boolean): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer || typeof slug !== "string" || !(await getClip(slug))) return false;
  await setVote(viewer.id, slug, on === true);
  return true;
}

/** Every admin action checks this itself, because actions can be called without opening the page. */
async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) throw new Error("Admins only");
}

export type FormState = { ok: boolean; message: string } | null;

export async function updateLimits(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const limits = parseLimits(form.get("mb"), form.get("seconds"));
  if (typeof limits === "string") return { ok: false, message: limits };
  await saveLimits(limits);
  revalidatePath("/admin");
  return { ok: true, message: "Limits saved." };
}

export async function approveClip(slug: string) {
  await requireAdmin();
  await approveUpload(slug);
  revalidatePath("/admin");
}

export async function removeClip(slug: string) {
  await requireAdmin();
  const url = await deleteUpload(slug);
  if (url) await del(url);
  revalidatePath("/admin");
}
