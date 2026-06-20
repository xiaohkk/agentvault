import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center animate-fade-in">
      <p className="font-mono text-5xl font-bold text-accent">404</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted text-sm max-w-sm">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/"
        className="mt-2 bg-accent text-black font-semibold px-6 py-2.5 rounded-xl hover:bg-accent-dim transition-colors text-sm"
      >
        Back to home
      </Link>
    </div>
  );
}
