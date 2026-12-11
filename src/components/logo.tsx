export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const word = tone === "light" ? "text-white" : "text-[#142c4c]";
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#f8b115" />
        <path d="M9 22.5 16 9l7 13.5" fill="none" stroke="#142c4c" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="16" cy="18.5" r="1.7" fill="#142c4c" />
      </svg>
      <span className={`text-lg font-bold tracking-tight ${word}`}>AUREVIA</span>
    </span>
  );
}
