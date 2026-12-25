import { getAuth } from "@/lib/auth";
import { features } from "@/lib/features";

const handle = (request: Request) =>
  features.signIn() ? getAuth().handler(request) : new Response("Sign-in isn't set up", { status: 404 });

export { handle as GET, handle as POST };
