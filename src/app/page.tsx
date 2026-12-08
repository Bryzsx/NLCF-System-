import LoginScreen from "@/components/LoginScreen";

// Home page IS the login page — renders at request time (reads callback/error)
export const instant = false;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  return <LoginScreen callbackUrl={callbackUrl} error={error} />;
}
