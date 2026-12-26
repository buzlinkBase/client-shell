import Link from "next/link";

/** The way back from a signed-out page. */
export function SignInLink({
  children = "Back to sign in",
}: {
  children?: string;
}) {
  return (
    <div className="mt-4 text-center text-sm">
      <Link href="/login">{children}</Link>
    </div>
  );
}
