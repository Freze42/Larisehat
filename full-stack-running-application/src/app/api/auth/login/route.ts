import { authenticateUser } from "@/lib/auth";
import { readJson, requiredString } from "@/lib/api";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoData } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJson(request);

  try {
    if (body.demo === true) {
      await ensureDemoData();
      const user = await authenticateUser(DEMO_EMAIL, DEMO_PASSWORD);
      return Response.json({ ok: true, user });
    }

    const email = requiredString(body.email, "Email");
    const password = requiredString(body.password, "Password");
    const user = await authenticateUser(email, password);

    if (!user) {
      return Response.json({ ok: false, message: "Invalid email or password." }, { status: 401 });
    }

    return Response.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to sign in.";
    return Response.json({ ok: false, message }, { status: 400 });
  }
}
