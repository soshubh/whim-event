import type { NextRequest } from "next/server";

export type PayloadType = "json" | "form_data" | "urlencoded";

export type KeyValueFields = Record<string, string | number | boolean | null>;

export type ParsedPayload =
  | {
      ok: true;
      fields: KeyValueFields;
      payloadType: PayloadType;
    }
  | {
      ok: false;
      error: string;
      payloadType?: PayloadType;
    };

export async function parseKeyValuePayload(request: NextRequest): Promise<ParsedPayload> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  try {
    if (contentType.includes("application/json")) {
      const body: unknown = await request.json();

      if (!isRecord(body)) {
        return {
          ok: false,
          error: "JSON payload must be a key-value object.",
          payloadType: "json",
        };
      }

      return normalizeRecord(body, "json");
    }

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await request.text();
      const params = new URLSearchParams(text);
      return normalizeRecord(Object.fromEntries(params.entries()), "urlencoded");
    }

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const fields: Record<string, string> = {};

      for (const [key, value] of formData.entries()) {
        if (typeof value === "string" && value.trim().length > 0) {
          fields[key] = value;
        }
      }

      return normalizeRecord(fields, "form_data");
    }
  } catch {
    return {
      ok: false,
      error: "Payload could not be parsed for the declared content type.",
    };
  }

  return {
    ok: false,
    error: "Unsupported payload. Send JSON, form-data, or x-www-form-urlencoded key-value data.",
  };
}

export function pickField(fields: KeyValueFields, keys: string[]) {
  const entry = Object.entries(fields).find(([key, value]) => {
    return keys.includes(key.toLowerCase()) && typeof value === "string" && value.trim().length > 0;
  });

  return typeof entry?.[1] === "string" ? entry[1].trim() : null;
}

export function humanizeFieldKey(key: string) {
  return key
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function normalizeRecord(input: Record<string, unknown>, payloadType: PayloadType): ParsedPayload {
  const fields = Object.fromEntries(
    Object.entries(input).filter(([, value]) => {
      if (value === null) return true;
      if (typeof value === "string") return value.trim().length > 0;
      return ["number", "boolean"].includes(typeof value);
    }),
  ) as KeyValueFields;

  if (Object.keys(fields).length === 0) {
    return {
      ok: false,
      error: "Payload must include at least one non-empty key-value field.",
      payloadType,
    };
  }

  return { ok: true, fields, payloadType };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
