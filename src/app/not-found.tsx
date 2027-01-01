import Link from "next/link";
import { LuminoLogo } from "@/components/layout/lumino-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="lumino-bg-mesh flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <LuminoLogo className="mb-6" />
      <h1 className="text-4xl font-bold text-white">404</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The page you are looking for could not be found.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
