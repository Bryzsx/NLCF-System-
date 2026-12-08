import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

const googleConfigured =
  !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const providers = [];

if (googleConfigured) {
  providers.push(
    Google({
      // Auth.js would otherwise look for AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
    })
  );
}

// Dev-only fallback login so you can test before Google OAuth is configured.
// Never active in production, never active once GOOGLE_CLIENT_ID is set.
if (!googleConfigured && process.env.NODE_ENV !== "production") {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev Login",
      credentials: {
        email: { label: "Email", type: "email" },
        name: { label: "Name", type: "text" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();
        if (!email || !email.includes("@")) return null;
        const name =
          String(credentials?.name ?? "").trim() || email.split("@")[0];
        const user = await prisma.user.upsert({
          where: { email },
          update: {},
          create: { email, name, emailVerified: new Date() },
        });
        return { id: user.id, email: user.email, name: user.name };
      },
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma as never),
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/login" },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      const userId = token.id as string | undefined;
      if (!userId) return session;

      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, role: true, leaderTitle: true },
      });
      if (!dbUser) return session;

      // Auto-promote: any account listed in ADMIN_EMAILS becomes an admin
      if (dbUser.role !== "ADMIN" && adminEmails.includes(dbUser.email.toLowerCase())) {
        await prisma.user.update({
          where: { id: dbUser.id },
          data: { role: "ADMIN" },
        });
        dbUser.role = "ADMIN";
      }

      session.user.id = dbUser.id;
      session.user.name = dbUser.name;
      session.user.email = dbUser.email;
      session.user.role = dbUser.role as "USER" | "ADMIN";
      session.user.leaderTitle = dbUser.leaderTitle;
      return session;
    },
  },
});

export const isGoogleConfigured = googleConfigured;
export const isDevLoginEnabled = !googleConfigured && process.env.NODE_ENV !== "production";
