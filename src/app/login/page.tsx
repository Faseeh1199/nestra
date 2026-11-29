import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/photo";
import { img } from "@/lib/img";
import { LoginForm } from "./login-form";
import type { SP } from "@/lib/params";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const next = String((await searchParams).next ?? "/dashboard");
  return (
    <div className="grid min-h-[calc(100vh-120px)] lg:grid-cols-2">
      <Photo src={img("photo-1541339907198-e08756dedf3f", 1600)} alt="University campus" kind="stay" className="hidden lg:block" />
      <div className="flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <p className="eyebrow text-brass">Welcome back</p>
          <h1 className="display mt-2 text-5xl">Sign in to NESTRA</h1>
          <p className="mt-2 text-sm text-stone">Use the NUST e-mail you registered with.</p>
          <LoginForm next={next} />
          <p className="mt-8 text-sm text-stone">New here? <Link href="/register" className="font-semibold text-forest underline underline-offset-4">Create your student account</Link></p>
        </div>
      </div>
    </div>
  );
}
