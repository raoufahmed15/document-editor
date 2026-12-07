import LoginForm from "@/components/auth/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialError = error === "confirmation"
    ? "That confirmation link is invalid or expired. Request a new one and try again."
    : undefined;
  return <LoginForm initialError={initialError}/>;
}
