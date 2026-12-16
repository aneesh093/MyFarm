"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { step: "phone" | "code"; phone?: string; error?: string; message?: string };

function tenDigits(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function safeNext(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function sendCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = tenDigits(String(formData.get("phone") ?? ""));
  if (!phone) return { step: "phone", error: "Please enter a valid 10-digit mobile number." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ phone: `+91${phone}` });
  if (error) return { step: "phone", error: `We couldn't send the code: ${error.message}` };
  return { step: "code", phone, message: `We sent a 6-digit code to +91 ${phone}.` };
}

export async function verifyCode(prev: LoginState, formData: FormData): Promise<LoginState> {
  const phone = prev.phone;
  const token = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (!phone) return { step: "phone", error: "Please enter your mobile number again." };
  if (token.length !== 6) return { ...prev, error: "Please enter the 6-digit code.", message: undefined };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ phone: `91${phone}`, token, type: "sms" });
  if (error) return { ...prev, error: "That code didn't work. Check it and try again, or request a new one.", message: undefined };

  redirect(safeNext(String(formData.get("next") ?? "/")));
}

export async function signOutCustomer() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
