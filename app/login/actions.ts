"use server";

import { redirect } from "next/navigation";
import { ensureUserBootstrap } from "@/lib/authz";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function sendOtp(formData: FormData) {
  const email = normalizeEmail(formData.get("email"));
  const next = normalizeNext(formData.get("next"));

  if (!email) {
    redirect(`/login?error=${encodeURIComponent("Enter a valid email address.")}&next=${encodeURIComponent(next)}`);
  }

  await ensureConfirmedAuthUser(email);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/confirm?next=${encodeURIComponent(next)}`,
      shouldCreateUser: false,
    },
  });

  if (error) {
    redirect(
      `/login?email=${encodeURIComponent(email)}&error=${encodeURIComponent(
        formatAuthError(error.message),
      )}&next=${encodeURIComponent(next)}`,
    );
  }

  redirect(`/login?sent=1&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`);
}

export async function verifyOtp(formData: FormData) {
  const email = normalizeEmail(formData.get("email"));
  const token = String(formData.get("token") || "").replace(/\s+/g, "");
  const next = normalizeNext(formData.get("next"));

  if (!email || token.length < 6) {
    redirect(
      `/login?sent=1&email=${encodeURIComponent(email)}&error=${encodeURIComponent(
        "Enter the OTP code from your email.",
      )}&next=${encodeURIComponent(next)}`,
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error || !user) {
    redirect(
      `/login?sent=1&email=${encodeURIComponent(email)}&error=${encodeURIComponent(
        error?.message || "OTP verification failed.",
      )}&next=${encodeURIComponent(next)}`,
    );
  }

  await ensureUserBootstrap(user);
  redirect(next);
}

function normalizeEmail(value: FormDataEntryValue | null) {
  const email = String(value || "")
    .trim()
    .toLowerCase();

  return email.includes("@") ? email : "";
}

function normalizeNext(value: FormDataEntryValue | null) {
  const next = String(value || "/");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

async function ensureConfirmedAuthUser(email: string) {
  const admin = createAdminClient();
  const existingUser = await findAuthUserByEmail(email);

  if (existingUser) {
    if (!existingUser.email_confirmed_at) {
      await admin.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true,
      });
    }

    return;
  }

  const { error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
  });

  if (error && !error.message.toLowerCase().includes("already")) {
    throw new Error(error.message);
  }
}

async function findAuthUserByEmail(email: string) {
  const admin = createAdminClient();
  let page = 1;

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 100,
    });

    if (error) {
      throw new Error(error.message);
    }

    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === email);

    if (user) {
      return user;
    }

    if (data.users.length < 100) {
      return null;
    }

    page += 1;
  }

  return null;
}

function formatAuthError(message: string) {
  if (message.toLowerCase().includes("security purposes")) {
    return `${message} Supabase has already accepted your previous request, so check Gmail spam/promotions or wait before resending.`;
  }

  return message;
}
