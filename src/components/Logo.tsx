import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[58%] w-[58%]"
        aria-hidden="true"
      >
        <path d="M6 9.5h11" />
        <path d="M13.5 6 17 9.5 13.5 13" />
        <path d="M18 15.5H7" />
        <path d="M10.5 12 7 15.5l3.5 3.5" />
      </svg>
    </div>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className={`text-xl font-bold tracking-tight ${dark ? 'text-white' : 'text-gray-900'}`}>
        SkillSwap
      </span>
    </Link>
  );
}
