import { useState } from 'react';
import { PlusCircle, Search, Wrench } from 'lucide-react';
import { CATEGORIES, LEVELS, type Category, type Level, type Skill } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  useForm,
} from '@/components/ui';
import { categoryIcon, timeAgo } from '@/lib/format';

interface SkillFormValues {
  title: string;
  category: Category;
  level: Level;
  description: string;
}

function validateSkill(v: SkillFormValues): Partial<Record<keyof SkillFormValues, string>> {
  const errs: Partial<Record<keyof SkillFormValues, string>> = {};
  if (!v.title.trim()) errs.title = 'Skill title is required.';
  else if (v.title.trim().length < 3) errs.title = 'Title must be at least 3 characters.';
  if (!v.description.trim()) errs.description = 'Description is required.';
  else if (v.description.trim().length < 20) errs.description = 'Describe your skill in at least 20 characters.';
  return errs;
}

export default function MySkillsPage() {
  const { currentUser } = useAuth();
  const { mySkills, loading, loadError, refresh, addSkill, editSkill, removeSkill } = useData();
  const { success, error } = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Category>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Skill | null>(null);
  const [deleting, setDeleting] = useState<Skill | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingSkill, setDeletingSkill] = useState(false);

  const { values, errors, handleChange, handleSubmit, reset } = useForm<SkillFormValues>(
    { title: '', category: 'Design', level: 'Beginner', description: '' },
    validateSkill
  );

  if (!currentUser) return null;

  const filteredSkills = mySkills.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    });

  const openAdd = () => {
    setEditing(null);
    reset({ title: '', category: 'Design', level: 'Beginner', description: '' });
    setModalOpen(true);
  };

  const openEdit = (skill: Skill) => {
    setEditing(skill);
    reset({
      title: skill.title,
      category: skill.category,
      level: skill.level,
      description: skill.description,
    });
    setModalOpen(true);
  };

  const submit = async (v: SkillFormValues) => {
    const data = { ...v, title: v.title.trim(), description: v.description.trim() };
    setSubmitting(true);
    try {
      if (editing) {
        await editSkill(editing.id, data);
        success(`Your skill "${data.title}" was updated.`);
      } else {
        await addSkill(data);
        success(`Your skill "${data.title}" was added.`);
      }
      setModalOpen(false);
    } catch (submitError) {
      error(submitError instanceof Error ? submitError.message : 'Unable to save this skill.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingSkill(true);
    try {
      const { pendingRequestsClosed } = await removeSkill(deleting.id);
      const pendingLabel = pendingRequestsClosed === 1 ? 'request was' : 'requests were';
      success(`Your skill "${deleting.title}" was archived. ${pendingRequestsClosed} pending ${pendingLabel} rejected; exchange history was preserved.`);
      setDeleting(null);
    } catch (deleteError) {
      error(deleteError instanceof Error ? deleteError.message : 'Unable to delete this skill.');
    } finally {
      setDeletingSkill(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">My Skills</h1>
          <p className="mt-1 text-sm text-gray-500">Manage what you can teach to the community.</p>
        </div>
        <Button onClick={openAdd}>
          <PlusCircle className="h-4 w-4" />
          Add skill
        </Button>
      </div>

      {mySkills.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              aria-label="Search your skills"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your skills..."
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <Select aria-label="Filter your skills by category" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="sm:w-48">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-gray-500" role="status">Loading your skills…</p>
      ) : loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          {loadError}{' '}
          <button className="font-semibold underline" onClick={() => void refresh().catch(() => undefined)}>Try again</button>
        </div>
      ) : mySkills.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="You have no skills yet"
          description="Add the first skill you can teach. It is how every exchange begins."
          action={
            <Button onClick={openAdd}>
              <PlusCircle className="h-4 w-4" />
              Add your first skill
            </Button>
          }
        />
      ) : filteredSkills.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching skills"
          description="None of your skills match the current search or category filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredSkills.map((skill) => (
            <article key={skill.id} className="flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                  <Wrench className="h-5 w-5" />
                </div>
                <Badge tone={skill.level === 'Advanced' ? 'red' : skill.level === 'Intermediate' ? 'amber' : 'emerald'}>
                  {skill.level}
                </Badge>
              </div>
              <h3 className="mt-3 text-base font-semibold text-gray-900">{skill.title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-gray-600 line-clamp-3">{skill.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">{skill.category} · added {timeAgo(skill.createdAt)}</p>
                <div className="flex gap-2">
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => openEdit(skill)}>
                    Edit
                  </Button>
                  <Button variant="danger" className="px-3 py-1.5 text-xs" onClick={() => setDeleting(skill)}>
                    Archive
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit skill' : 'Add a new skill'}>
        <form className="space-y-4" onSubmit={(e) => handleSubmit(e, submit)} noValidate>
          <Field label="Skill title" error={errors.title}>
            <Input
              name="title"
              value={values.title}
              onChange={handleChange}
              placeholder="e.g. Watercolor Painting Basics"
              error={!!errors.title}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.category}>
              <Select name="category" value={values.category} onChange={handleChange}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Level" error={errors.level}>
              <Select name="level" value={values.level} onChange={handleChange}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Description" error={errors.description}>
            <Textarea
              name="description"
              rows={4}
              value={values.description}
              onChange={handleChange}
              placeholder="What will you teach? What can a learner expect from a session with you?"
              error={!!errors.description}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add skill'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Archive skill"
        description={`Archive "${deleting?.title}" and remove it from Explore? Pending requests will be rejected. Accepted and rejected exchange history will be preserved.`}
        confirmLabel={deletingSkill ? 'Archiving…' : 'Archive'}
        confirmDisabled={deletingSkill}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
