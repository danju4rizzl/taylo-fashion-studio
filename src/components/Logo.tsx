import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 text-lg font-semibold tracking-tight ${className}`}>
      <img src="/talor-logo.png" alt="Taylo logo" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
      Taylo
    </Link>
  );
}
