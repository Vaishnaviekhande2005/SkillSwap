import { useEffect, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { CATEGORIES, type Category, type Skill } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Avatar, Badge, Button, EmptyState, Modal, Select, Textarea } from '@/components/ui';
import { categoryIcon, timeAgo } from '@/lib/format';

export default function ExplorePage() {
  const { currentUser } = useAuth();
  const { users, browseSkills, sendRequest } = useData();
  const { success } = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [level, setLevel] = useState<'all' | Skill['level']>('all');
  const [filtered, setFiltered] = useState<Skill[]>([]);
  const [searching, setSearching] = useState(true);
  const [searchError, setSearchError] = useState('');
  const [selected, setSelected] = useState<Skill | null>(null);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setSearching(true);
    setSearchError('');
    const timer = window.setTimeout(() => {
      void browseSkills({
        search: query,
        category: category === 'all' ? undefined : category,
        level: level === 'all' ? undefined : level,
      })
        .then((results) => {
          if (active) setFiltered(results.filter((skill) => skill.userId !== currentUser?.id));
        })
        .catch((searchFailure) => {
          if (active) {
            setSearchError(searchFailure instanceof Error ? searchFailure.message : 'Unable to search skills.');
          }
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [browseSkills, category, currentUser, level, query]);

  const openRequest = (skill: Skill) => {
    setSelected(skill);
    setMessage('');
    setMessageError('');
  };

  const submitRequest = async () => {
    if (!selected) return;
    if (!message.trim()) {
      setMessageError('Please write a short message describing your exchange.');
      return;
    }
    if (message.trim().length < 10) {
      setMessageError('Your message should be at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await sendRequest(selected, message.trim());
      success(`Exchange request sent for ${selected.title}.`);
      setSelected(null);
    } catch (requestError) {
      setMessageError(requestError instanceof Error ? requestError.message : 'Unable to send the request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Explore Skills</h1>
        <p className="mt-1 text-sm text-gray-500">Find something new to learn and offer your own skills in return.</p>
      </div>

      <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            aria-label="Search skills, descriptions or teachers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search skills, descriptions or teachers..."
            className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-wrap gap-2">
            <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>All categories</FilterChip>
            {CATEGORIES.map((c) => (
              <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</FilterChip>
            ))}
          </div>
          <Select aria-label="Filter by skill level" value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className="sm:w-44">
            <option value="all">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </Select>
        </div>
      </div>

      {searching ? (
        <p className="py-8 text-center text-sm text-gray-500" role="status">Loading skills…</p>
      ) : searchError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {searchError}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No skills found"
          description="Try a different search term, or clear the category and level filters."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((skill) => {
            const owner = users.find((u) => u.id === skill.userId);
            return (
              <article key={skill.id} className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <Badge tone={skill.level === 'Advanced' ? 'red' : skill.level === 'Intermediate' ? 'amber' : 'emerald'}>
                    {skill.level}
                  </Badge>
                </div>
                <h3 className="mt-3 text-base font-semibold text-gray-900">{skill.title}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-gray-600 line-clamp-3">{skill.description}</p>
                {owner && (
                  <div className="mt-4 flex items-center gap-2.5 border-t border-gray-100 pt-4">
                    <Avatar name={owner.name} color={owner.avatarColor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{owner.name}</p>
                      <p className="truncate text-xs text-gray-500">{owner.location || skill.category} · {timeAgo(skill.createdAt)}</p>
                    </div>
                    <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => openRequest(skill)}>
                      Request
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Request an exchange">
        {selected && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitRequest();
            }}
          >
            <div className="rounded-xl bg-indigo-50 p-4">
              <p className="text-sm font-semibold text-indigo-900">{selected.title}</p>
              <p className="mt-0.5 text-xs text-indigo-700">{selected.category} · {selected.level}</p>
            </div>
            <div>
              <label htmlFor="exchange-message" className="mb-1.5 block text-sm font-medium text-gray-700">Your message</label>
              <Textarea
                id="exchange-message"
                rows={4}
                value={message}
                aria-invalid={!!messageError}
                aria-describedby={messageError ? 'exchange-message-error' : undefined}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (messageError) setMessageError('');
                }}
                placeholder="Introduce yourself and describe what you can teach in return..."
                error={!!messageError}
              />
              {messageError && <p id="exchange-message-error" className="mt-1.5 text-xs font-medium text-red-600" role="alert">{messageError}</p>}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send request'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
        active
          ? 'bg-indigo-600 text-white'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
      }`}
    >
      {children}
    </button>
  );
}
