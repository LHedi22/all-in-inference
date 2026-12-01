import type { Metadata } from "next";
import { Suspense } from "react";
import { DecoPanel, NeonMarquee } from "@/components/casino";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Host sign-in — All-In Inference" };

async function LoginBody({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <LoginForm linkError={error === "link"} />;
}

export default function HostLoginPage({ searchParams }: PageProps<"/host/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10">
      <NeonMarquee text="PIT BOSS" size="md" subtitle="Host entrance" />
      <DecoPanel title="Sign in" kicker="Hosts only — players just scan the code." className="w-full max-w-md">
        <Suspense fallback={<LoginForm />}>
          <LoginBody searchParams={searchParams as Promise<{ error?: string }>} />
        </Suspense>
      </DecoPanel>
    </main>
  );
}
