import LoginScreen from "@/components/LoginScreen";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  return <LoginScreen callbackUrl={callbackUrl} error={error} />;
}
