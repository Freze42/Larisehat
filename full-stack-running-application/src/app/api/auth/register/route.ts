import { registerUser } from "@/lib/auth";
import { readJson, requiredString } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJson(request);

  try {
    const name = requiredString(body.name, "Name");
    const email = requiredString(body.email, "Email");
    const password = requiredString(body.password, "Password");

    if (!email.includes("@")) {
      return Response.json({ ok: false, message: "Enter a valid email address." }, { status: 400 });
    }

    if (password.length < 8) {
      return Response.json({ ok: false, message: "Password must be at least 8 characters." }, { status: 400 });
    }

    const user = await registerUser(name, email, password);
    return Response.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create account.";
    return Response.json({ ok: false, message }, { status: 400 });
  }
}
