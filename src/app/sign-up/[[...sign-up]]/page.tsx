import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <main className="flex flex-1 items-center justify-center bg-navy-50 py-16">
      <SignUp />
    </main>
  );
}
