import "server-only";
import { getViewer } from "./auth";
import { features } from "./features";
import { getVotedSlugs } from "./store";

/** What the vote buttons need, or null when sign-in isn't set up. */
export async function getVoting() {
  if (!features.signIn()) return null;
  const viewer = await getViewer();
  return { signedIn: Boolean(viewer), voted: viewer ? await getVotedSlugs(viewer.id) : new Set<string>() };
}
