"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

function safeCallback(callbackUrl: unknown) {
  const url = typeof callbackUrl === "string" ? callbackUrl : "/dashboard";
  // Only allow same-site paths
  return url.startsWith("/") && !url.startsWith("//") ? url : "/dashboard";
}

export async function signInWithGoogle(formData: FormData) {
  try {
    await signIn("google", {
      redirectTo: safeCallback(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=signin");
    throw error;
  }
}

export async function devLogin(formData: FormData) {
  try {
    await signIn("dev-login", {
      email: formData.get("email"),
      name: formData.get("name"),
      redirectTo: safeCallback(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) redirect("/login?error=signin");
    throw error;
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
