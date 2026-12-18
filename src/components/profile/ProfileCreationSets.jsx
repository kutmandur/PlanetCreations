import React, { useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getGameDisplayName } from '../../utils/gamesRegistry';
import { ICONS } from '../../utils/helpers';
import { TEXT_LIMITS, textLengthError } from '../../utils/textLimits';
import useSetCreations from '../../hooks/useSetCreations';
import Icon from '../ui/Icon';
import LimitedTextField from '../ui/LimitedTextField';
import CreationSetCard, { CreationSetPopover, SetArtwork } from './CreationSetCard';
import { coverUrlError, creationThumbnail } from '../../utils/creationSetCover';

const MAX_MEMBERS = 500;
const fieldClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-900';
const primaryClass = 'game-bg game-bg-hover inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-50';

function Thumbnail({ creation }) {
    const url = creationThumbnail(creation);
    return url ? <img loading="lazy" src={url} alt="" className="h-10 w-16 shrink-0 rounded object-cover" /> : null;
}

function SetEditor({ initial, index, onClose }) {
    const [name, setName] = useState(initial.name);
    const [coverUrl, setCoverUrl] = useState(initial.coverUrl || '');
    const [coverSource, setCoverSource] = useState(initial.coverUrl ? 'url' : initial.coverCreationId ? 'member' : 'auto');
    const [coverId, setCoverId] = useState(initial.coverCreationId || '');
    // Keep original IDs when an index is unavailable or moderation temporarily hides a member.
    const [selected, setSelected] = useState(() => new Set(initial.members.map(member => member.id)));
    const [search, setSearch] = useState('');
    const [selectedOnly, setSelectedOnly] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const term = search.trim().toLowerCase();
    const choices = [...index.byId.values()].filter(creation =>
        (!selectedOnly || selected.has(creation.id)) &&
        (!term || creation.title.toLowerCase().includes(term) || getGameDisplayName(creation.game).toLowerCase().includes(term))
    ).sort((a, b) => a.title.localeCompare(b.title));
    const members = [...selected].map(id => index.byId.get(id)).filter(Boolean);
    const withImage = members.filter(creationThumbnail);
    const cover = {
        coverUrl: coverSource === 'url' ? coverUrl : '',
        coverCreationId: coverSource === 'member' ? coverId : '',
    };
    const unavailable = [...selected].filter(id => !index.byId.has(id)).length;

    function toggle(id) {
        const next = new Set(selected);
        if (next.has(id)) {
            next.delete(id);
            if (coverSource === 'member' && coverId === id) setCoverSource('auto');
        } else next.add(id);
        setSelected(next);
    }

    async function save(action) {
        if (busy) return;
        const payload = { action };
        if (initial.id) {
            payload.setId = initial.id;
            payload.revision = initial.revision;
        }
        if (action !== 'delete') {
            const invalid = textLengthError(name, TEXT_LIMITS.creationSetName, 'Set name');
            if (invalid || !name.trim()) return setError(invalid || 'Enter a set name.');
            if (selected.size > MAX_MEMBERS) return setError(`Select up to ${MAX_MEMBERS} creations.`);
            const invalidCover = coverUrlError(cover.coverUrl);
            if (invalidCover) return setError(invalidCover);
            if (coverSource === 'url' && !coverUrl.trim()) return setError('Enter a cover image URL or choose Automatic.');
            if (cover.coverUrl) payload.coverUrl = cover.coverUrl.trim();
            else if (cover.coverCreationId) payload.coverCreationId = cover.coverCreationId;
            else if (initial.coverUrl || initial.coverCreationId) payload.coverUrl = '';
            payload.name = name.trim();
            payload.creationIds = [...selected];
        }
        setError('');
        setBusy(true);
        try {
            await httpsCallable(getFunctions(), 'saveCreationSet')(payload);
            onClose();
        } catch (err) {
            setError(err.message || 'Could not save this set. Please try again.');
            setBusy(false);
        }
    }

    return (
        <form noValidate onChange={() => setError('')} onSubmit={event => {
            event.preventDefault();
            if (!confirmDelete) save(initial.id ? 'update' : 'create');
        }} className="pc-theme-card rounded-xl bg-white p-4 shadow-md sm:p-6 dark:bg-gray-800">
            <fieldset disabled={busy} className="min-w-0 space-y-4">
                <legend className="text-xl font-bold">{initial.id ? 'Edit set' : 'New set'}</legend>
                <label className="block text-sm font-semibold">
                    Set name
                    <LimitedTextField value={name} onChange={event => setName(event.target.value)}
                        maxLength={TEXT_LIMITS.creationSetName} minLength={1} required
                        className={`mt-1 font-normal ${fieldClass}`} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <label className="block text-sm font-semibold">
                            Cover image
                            <select className={`mt-1 w-full min-w-0 font-normal ${fieldClass}`}
                                value={coverSource === 'member' ? 'member:' + coverId : coverSource}
                                onChange={event => {
                                    const value = event.target.value;
                                    if (value.startsWith('member:')) {
                                        setCoverSource('member');
                                        setCoverId(value.slice(7));
                                    } else setCoverSource(value);
                                }}>
                                <option value="auto">Automatic</option>
                                <option value="url">Custom image URL</option>
                                {coverSource === 'member' && !withImage.some(item => item.id === coverId) && (
                                    <option value={'member:' + coverId}>Selected image unavailable</option>
                                )}
                                {withImage.length > 0 && (
                                    <optgroup label="From this set">
                                        {withImage.map(item => (
                                            <option key={item.id} value={'member:' + item.id}>{item.title}</option>
                                        ))}
                                    </optgroup>
                                )}
                            </select>
                        </label>
                        {coverSource === 'url' ? (
                            <label className="block text-sm font-semibold">
                                Cover image URL
                                <LimitedTextField type="url" inputMode="url" placeholder="https://…" required
                                    value={coverUrl} onChange={event => setCoverUrl(event.target.value)}
                                    maxLength={TEXT_LIMITS.imageUrl} className={`mt-1 font-normal ${fieldClass}`} />
                            </label>
                        ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-300">
                                {coverSource === 'auto' ? 'The first available image is used. Select creations below to choose a different cover.' :
                                    'The cover follows this creation’s preview image.'}
                            </p>
                        )}
                    </div>
                    <div role="group" aria-label="Cover preview" className="game-bg relative flex min-h-32 items-end overflow-hidden rounded-xl p-4 text-white">
                        <SetArtwork set={cover} creations={members} preview />
                        <span className="relative line-clamp-2 text-xl font-bold wrap-anywhere">{name.trim() || 'Set preview'}</span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold">Your creations</h4>
                    <button type="button" className="text-sm underline disabled:opacity-50"
                        disabled={index.refreshing} onClick={index.refresh}>Refresh list</button>
                </div>
                <input type="search" aria-label="Search your creations" placeholder="Search by title or game"
                    value={search} onChange={event => setSearch(event.target.value)} className={`w-full ${fieldClass}`} />
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span aria-live="polite">{selected.size} / {MAX_MEMBERS} selected</span>
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={selectedOnly} onChange={event => setSelectedOnly(event.target.checked)} />
                        Selected only
                    </label>
                </div>
                {index.refreshing && <p role="status">Loading creations…</p>}
                {index.failed && <p role="alert">Some games could not be loaded. Refresh the list to try again.</p>}
                {!index.refreshing && unavailable > 0 && (
                    <p className="text-sm">{unavailable} unavailable {unavailable === 1 ? 'creation will stay' : 'creations will stay'} in this set.</p>
                )}
                <div className="max-h-80 divide-y divide-gray-200 overflow-y-auto rounded-lg border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
                    {choices.map(creation => (
                        <label key={creation.id} className="flex cursor-pointer items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700">
                            <input type="checkbox" checked={selected.has(creation.id)} onChange={() => toggle(creation.id)}
                                aria-label={`${creation.title} (${getGameDisplayName(creation.game)})`}
                                disabled={selected.size >= MAX_MEMBERS && !selected.has(creation.id)}
                                className="h-5 w-5 shrink-0 accent-[var(--game-color)]" />
                            <Thumbnail creation={creation} />
                            <span className="min-w-0">
                                <span className="block break-words font-medium">{creation.title}</span>
                                <span className="block text-sm text-gray-500 dark:text-gray-300">{getGameDisplayName(creation.game)}</span>
                            </span>
                        </label>
                    ))}
                    {!index.refreshing && !choices.length && (
                        <p className="p-4 text-center">{term || selectedOnly ? 'No matching creations.' : 'No published creations yet.'}</p>
                    )}
                </div>
                {error && <p role="alert" className="text-red-600 dark:text-red-300">{error}</p>}
                {confirmDelete ? (
                    <div className="rounded-lg border border-red-300 p-4">
                        <p className="break-words">Delete the set “{initial.name}”? Your creations will stay on your profile.</p>
                        <div className="mt-3 flex flex-wrap justify-end gap-3">
                            <button type="button" onClick={() => setConfirmDelete(false)}>Keep set</button>
                            <button type="button" className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white"
                                onClick={() => save('delete')}>{busy ? 'Deleting…' : 'Confirm deletion'}</button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center justify-end gap-3">
                        {initial.id && (
                            <button type="button" className="mr-auto text-red-600 dark:text-red-300"
                                onClick={() => setConfirmDelete(true)}>Delete set</button>
                        )}
                        <button type="button" onClick={onClose}>Cancel</button>
                        <button type="submit" className={primaryClass}>{busy ? 'Saving…' : 'Save set'}</button>
                    </div>
                )}
            </fieldset>
        </form>
    );
}

export default function ProfileCreationSets({ ownerId, isOwner, sets = [], onOpenCreation, sharedSetId, onDismissShare }) {
    const [editing, setEditing] = useState(null);
    const [openId, setOpenId] = useState(null);
    const index = useSetCreations(ownerId, sets, { picking: Boolean(isOwner && editing) });
    const visible = index.rows.filter(row => isOwner || row.creations.length);
    const opened = visible.find(row => row.set.id === (openId || sharedSetId));
    const unavailable = sharedSetId && !opened && !index.refreshing && !index.failed;
    if (isOwner && editing) {
        return <SetEditor initial={editing} index={index} onClose={() => setEditing(null)} />;
    }
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h3 className="hidden text-2xl font-bold lg:block">Creation sets</h3>
                {isOwner && (
                    <button type="button" className={`ml-auto ${primaryClass}`} onClick={() => setEditing({ name: '', members: [] })}>
                        <Icon path={ICONS.plus} className="h-5 w-5" /> New set
                    </button>
                )}
            </div>
            {index.loading && <p role="status">Loading sets…</p>}
            {index.failed && (
                <p role="alert">Some creations could not be loaded.{' '}
                    <button type="button" className="underline" onClick={index.refresh}>Try again</button>
                </p>
            )}
            {unavailable && (
                <p role="status" className="rounded-lg bg-gray-200 p-4 text-center dark:bg-gray-800">
                    This shared set is unavailable.{' '}
                    <button type="button" className="underline" onClick={onDismissShare}>Dismiss</button>
                </p>
            )}
            {!unavailable && !visible.length && !index.loading && !index.failed && (
                <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-600">
                    {isOwner ? 'Create a set to group related creations on your profile.' : 'No sets to show yet.'}
                </p>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map(({ set, creations }) => (
                    <CreationSetCard key={set.id} set={set} creations={creations}
                        onOpen={() => setOpenId(set.id)}
                        onEdit={isOwner ? () => setEditing(set) : undefined} />
                ))}
            </div>
            {opened && (
                <CreationSetPopover key={opened.set.id} ownerId={ownerId} set={opened.set}
                    creations={opened.creations} loading={index.loading}
                    onClose={() => {
                        setOpenId(null);
                        if (sharedSetId) onDismissShare();
                    }}
                    onOpenCreation={() => {
                        setOpenId(null);
                        onOpenCreation?.();
                    }} />
            )}
        </div>
    );
}
