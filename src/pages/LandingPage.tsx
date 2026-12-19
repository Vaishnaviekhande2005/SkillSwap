import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeftRight,
  BarChart3,
  Compass,
  Handshake,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Badge, ButtonLink } from '@/components/ui';
import { categoryIcon } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';

const FEATURES = [
  {
    icon: Compass,
    title: 'Discover skills',
    description: 'Browse a community of teachers and learners across design, code, music, cooking and more.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Trade, not pay',
    description: 'Exchange what you know for what you want to learn. No money, just mutual growth.',
  },
  {
    icon: Handshake,
    title: 'Match and connect',
    description: 'Send exchange requests, accept the ones that fit and start learning together.',
  },
  {
    icon: BarChart3,
    title: 'Track your journey',
    description: 'Keep your skills organized and watch your dashboard fill with activity and progress.',
  },
];

const EXAMPLE_SWAPS = [
  {
    quote: 'Trade beginner guitar guidance for conversational Spanish practice.',
    name: 'Example exchange',
    detail: 'Teach guitar · Learn Spanish',
  },
  {
    quote: 'Share React mentoring in exchange for help building a photography portfolio.',
    name: 'Example exchange',
    detail: 'Teach development · Learn photography',
  },
  {
    quote: 'Swap cooking lessons for feedback on a design project.',
    name: 'Example exchange',
    detail: 'Teach cooking · Learn design',
  },
];

export default function LandingPage() {
  const { currentUser } = useAuth();
  const { skills, users, siteStats, loading, loadError, refresh } = useData();
  const dashboardLink = currentUser ? '/dashboard' : '/register';
  const recentSkills = skills.slice(0, 3);
  const communitySkills = skills.slice(0, 8);

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-gray-600 md:flex">
            <a href="#features" className="transition-colors hover:text-gray-900">Features</a>
            <a href="#popular" className="transition-colors hover:text-gray-900">Popular skills</a>
            <a href="#stories" className="transition-colors hover:text-gray-900">Stories</a>
          </nav>
          <div className="flex items-center gap-2">
            {currentUser ? (
              <ButtonLink to="/dashboard" variant="secondary">Dashboard</ButtonLink>
            ) : (
              <ButtonLink to="/login" variant="ghost" className="hidden sm:inline-flex">Sign in</ButtonLink>
            )}
            <ButtonLink to={dashboardLink}>Get started</ButtonLink>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 right-0 h-96 w-96 rounded-full bg-indigo-100 blur-3xl" />
        <div className="pointer-events-none absolute top-20 -left-20 h-72 w-72 rounded-full bg-violet-100 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          <div>
            <Badge tone="indigo">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Learn together, grow together
            </Badge>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              Trade the skills you have for the ones you want
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600">
              SkillSwap connects people who teach with people who want to learn. Teach what you know,
              learn what you love, and grow together, one exchange at a time.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to={dashboardLink} className="w-full px-6 py-3 text-base sm:w-auto">
                Start exchanging
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink to="/explore" variant="secondary" className="w-full px-6 py-3 text-base sm:w-auto">
                <Search className="h-4 w-4" />
                Browse skills
              </ButtonLink>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-gray-500">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                {loading ? '…' : siteStats.memberCount.toLocaleString()} members
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                {loading ? '…' : siteStats.skillCount.toLocaleString()} skills shared
              </span>
              <span className="inline-flex items-center gap-2">
                <Handshake className="h-4 w-4 text-indigo-600" />
                {loading ? '…' : siteStats.activeExchanges.toLocaleString()} active exchanges
              </span>
            </div>
            {loadError && (
              <p className="mt-3 text-sm text-red-600" role="alert">
                {loadError}{' '}
                <button className="font-semibold underline" onClick={() => void refresh().catch(() => undefined)}>Try again</button>
              </p>
            )}
          </div>

          <div className="mt-14 lg:mt-0">
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-xl shadow-gray-900/5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Recent community skills</h3>
                <Badge tone="emerald">Recently shared</Badge>
              </div>
              <div className="mt-4 space-y-3">
                {recentSkills.map((skill) => {
                  const teacher = users.find((u) => u.id === skill.userId);
                  return (
                    <div key={skill.id} className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 p-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                        <ArrowLeftRight className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">{skill.title}</p>
                        <p className="truncate text-xs text-gray-500">{teacher?.name} · {skill.category}</p>
                      </div>
                      <Badge tone={skill.level === 'Advanced' ? 'red' : skill.level === 'Intermediate' ? 'amber' : 'emerald'}>
                        {skill.level}
                      </Badge>
                    </div>
                  );
                })}
                {!loading && recentSkills.length === 0 && (
                  <p className="py-5 text-center text-sm text-gray-500">No skills have been shared yet.</p>
                )}
              </div>
              <p className="mt-4 text-center text-xs text-gray-500">Find a skill to learn and share one of your own.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-gray-100 bg-gray-50/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Everything you need to grow</h2>
            <p className="mt-4 text-lg text-gray-600">A complete toolkit for teaching, learning and connecting with your community.</p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular skills */}
      <section id="popular" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Skills from the community</h2>
              <p className="mt-3 text-lg text-gray-600">Explore skills members have added to SkillSwap.</p>
            </div>
            <ButtonLink to="/explore" variant="secondary">
              View all
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {communitySkills.map((skill) => (
              <Link key={skill.id} to="/explore" className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-gray-900 group-hover:text-indigo-600">{skill.title}</h3>
                <p className="mt-1 text-xs text-gray-500">{skill.category} · {skill.level}</p>
              </Link>
            ))}
            {!loading && communitySkills.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-gray-500">No skills are available yet.</p>
            )}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="stories" className="border-t border-gray-100 bg-gray-50/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">What a skill swap can look like</h2>
            <p className="mt-4 text-lg text-gray-600">A few examples of ways members could teach and learn together.</p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {EXAMPLE_SWAPS.map((t, index) => (
              <figure key={index} className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="flex gap-0.5 text-indigo-600">
                  <ArrowLeftRight className="h-4 w-4" />
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-gray-700">“{t.quote}”</blockquote>
                <figcaption className="mt-5">
                  <p className="text-sm font-semibold text-gray-900">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.detail}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-indigo-600 px-6 py-16 text-center sm:px-16">
            <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to make your first swap?</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white">
              Teach what you know and find a skill you would like to learn next.
            </p>
            <ButtonLink to={dashboardLink} className="mt-8 !bg-[#2563EB] !px-[30px] !py-[10px] text-base !text-white border-2 border-solid border-white rounded-xl !shadow-none transition-colors !duration-200 hover:!bg-[#1D4ED8] hover:!text-white">
              Create your free account
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:px-6 sm:flex-row">
          <Logo />
          <p className="text-sm text-gray-500">© {new Date().getFullYear()} SkillSwap. Learn together, grow together.</p>
        </div>
      </footer>
    </div>
  );
}

