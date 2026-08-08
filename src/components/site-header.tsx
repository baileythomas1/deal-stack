import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

export function SiteHeader() {
  return (
    <header className="border-b border-navy-200/60 bg-navy-950 text-navy-50">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight">
          DealStack
        </Link>

        <nav className="flex items-center gap-4">
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="text-sm font-medium text-navy-50/80 hover:text-navy-50">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600">
                Sign up
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/billing"
              className="text-sm font-medium text-navy-50/80 hover:text-navy-50"
            >
              Billing
            </Link>
            <Link
              href="/dashboard"
              className="text-sm font-medium text-navy-50/80 hover:text-navy-50"
            >
              Dashboard
            </Link>
            <Link
              href="/notifications"
              className="text-sm font-medium text-navy-50/80 hover:text-navy-50"
            >
              Notifications
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium text-navy-50/80 hover:text-navy-50"
            >
              Settings
            </Link>
            <Link
              href="/profile"
              className="text-sm font-medium text-navy-50/80 hover:text-navy-50"
            >
              Profile
            </Link>
            <UserButton />
          </Show>
        </nav>
      </div>
    </header>
  );
}
