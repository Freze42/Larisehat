import { getCurrentUser } from "@/lib/auth";

export async function readJson(request: Request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function jsonError(message: string, status = 400) {
  return Response.json({ ok: false, message }, { status });
}

export async function requireApiUser() {
  const user = await getCurrentUser();

  if (!user) {
    return { user: null, response: jsonError("Authentication required.", 401) };
  }

  return { user, response: null };
}

export function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

export function requiredString(value: unknown, label: string) {
  const text = stringValue(value);

  if (!text) {
    throw new Error(`${label} is required.`);
  }

  return text;
}

export function numberValue(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

export function integerValue(value: unknown, fallback = 0) {
  return Math.round(numberValue(value, fallback));
}

export function dateValue(value: unknown, label: string) {
  const text = requiredString(value, label);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`${label} must be a valid date.`);
  }

  return text;
}

export function nullableString(value: unknown) {
  const text = stringValue(value);
  return text ? text : null;
}

export function numericString(value: unknown, fallback = 0) {
  return numberValue(value, fallback).toFixed(2);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
