import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Pencil } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Avatar, Badge, Button, Field, Input, Modal, Textarea, useForm } from '@/components/ui';
import { categoryIcon, formatDate, timeAgo } from '@/lib/format';

const AVATAR_COLORS = ['bg-indigo-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600', 'bg-sky-600', 'bg-orange-600'];

interface ProfileValues {
  name: string;
  location: string;
  bio: string;
}

function validateProfile(v: ProfileValues): Partial<Record<keyof ProfileValues, string>> {
  const errs: Partial<Record<keyof ProfileValues, string>> = {};
  if (!v.name.trim()) errs.name = 'Name is required.';
  else if (v.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
  if (v.bio.length > 300) errs.bio = 'Bio must be 300 characters or fewer.';
  return errs;
}

export default function ProfilePage() {
  const { currentUser, updateProfile } = useAuth();
  const { mySkills, memberCount, getRequestsWithContext, loading, loadError, refresh } = useData();
  const { success, error } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedAvatarColor, setSelectedAvatarColor] = useState(currentUser?.avatarColor ?? AVATAR_COLORS[0]);

  const { values, errors, handleChange, handleSubmit, reset } = useForm<ProfileValues>(
    { name: '', location: '', bio: '' },
    validateProfile
  );

  if (!currentUser) return null;

  const myRequests = getRequestsWithContext();
  const accepted = myRequests.filter((r) => r.request.status === 'accepted').length;
  const teachingCategories = Array.from(new Set(mySkills.map((s) => s.category)));

  const openEdit = () => {
    reset({ name: currentUser.name, location: currentUser.location, bio: currentUser.bio });
    setSelectedAvatarColor(currentUser.avatarColor);
    setModalOpen(true);
  };

  const submit = async (v: ProfileValues) => {
    setSaving(true);
    try {
      await updateProfile({
        name: v.name.trim(),
        location: v.location.trim(),
        bio: v.bio.trim(),
        avatarColor: selectedAvatarColor,
      });
      success('Your profile was updated.');
      setModalOpen(false);
    } catch (updateError) {
      error(updateError instanceof Error ? updateError.message : 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="py-8 text-center text-sm text-gray-500" role="status">Loading your profile…</p>;
  if (loadError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        {loadError}{' '}
        <button className="font-semibold underline" onClick={() => void refresh().catch(() => undefined)}>Try again</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="h-24 bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 sm:h-28" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="rounded-full border-4 border-white">
                <Avatar name={currentUser.name} color={currentUser.avatarColor} size="lg" />
              </div>
              <div className="pb-1">
                <h1 className="text-xl font-bold tracking-tight text-gray-900">{currentUser.name}</h1>
                <p className="flex items-center gap-1.5 text-sm text-gray-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {currentUser.location || 'Location not set'}
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={openEdit}>
              <Pencil className="h-4 w-4" />
              Edit profile
            </Button>
          </div>

          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-gray-600">
            {currentUser.bio || 'No bio yet. Tell the community what you love to teach and learn.'}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {teachingCategories.length > 0 ? (
              teachingCategories.map((c) => <Badge key={c} tone="indigo">{c}</Badge>)
            ) : (
              <p className="text-sm text-gray-500">No teaching categories yet.</p>
            )}
          </div>

          <p className="mt-4 text-xs text-gray-500">Member since {formatDate(currentUser.joinedAt)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Skills taught', value: mySkills.length },
          { label: 'Active exchanges', value: accepted },
          { label: 'Community members', value: memberCount },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm">
            <p className="text-3xl font-bold tracking-tight text-gray-900">{value}</p>
            <p className="mt-1 text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Skills I teach</h2>
          <Link to="/my-skills" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Manage
          </Link>
        </div>
        {mySkills.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            You have not added any skills yet.{' '}
            <Link to="/my-skills" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Add one now
            </Link>
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {mySkills.map((skill) => (
              <li key={skill.id} className="flex items-start gap-3 rounded-xl border border-gray-100 p-4">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${categoryIcon(skill.category)}`}>
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">{skill.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{skill.description}</p>
                  <p className="mt-1 text-xs text-gray-500">Added {timeAgo(skill.createdAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Edit profile">
        <form className="space-y-4" onSubmit={(e) => handleSubmit(e, submit)} noValidate>
          <Field label="Full name" error={errors.name}>
            <Input name="name" value={values.name} onChange={handleChange} error={!!errors.name} />
          </Field>
          <Field label="Location" error={errors.location}>
            <Input name="location" value={values.location} onChange={handleChange} placeholder="City, Country" />
          </Field>
          <Field label="Bio" error={errors.bio}>
            <Textarea
              name="bio"
              rows={4}
              value={values.bio}
              onChange={handleChange}
              placeholder="What do you love to teach and learn?"
              error={!!errors.bio}
            />
          </Field>
          <fieldset className="space-y-1.5">
            <legend className="block text-sm font-medium text-gray-700">Avatar color</legend>
            <div role="group" aria-label="Avatar color choices" className="flex gap-2">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedAvatarColor(color)}
                  aria-pressed={selectedAvatarColor === color}
                  className={`h-8 w-8 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${color} ${
                    selectedAvatarColor === color ? 'ring-2 ring-gray-900 ring-offset-2' : ''
                  }`}
                  aria-label={`Choose ${color.replace('bg-', '').replace('-600', '')} avatar`}
                />
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
