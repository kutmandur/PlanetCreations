import React, { useLayoutEffect, useId, useRef, useState } from 'react';
import { ICONS } from '../../utils/helpers';
import { coverUrlError, creationThumbnail } from '../../utils/creationSetCover';
import Icon from '../ui/Icon';
import CreationCard from '../cards/CreationCard';
import { SetQrCode, SetShareButton } from './SetSharing';
import { buildSetShareUrl } from '../../utils/overlayQr';

// Resolve member covers from visible index data only. A deleted or hidden member
// cannot leave its previous image on a public set card.
export function SetArtwork({ set, creations, preview = false }) {
    const [failed, setFailed] = useState(() => new Set());
    const custom = set.coverUrl && !coverUrlError(set.coverUrl) ? set.coverUrl.trim() : '';
    const chosen = creations.find(creation => creation.id === set.coverCreationId);
    const preferred = custom || (chosen && creationThumbnail(chosen));
    const src = preferred && !failed.has(preferred) ? preferred :
        creations.map(creationThumbnail).find(url => url && !failed.has(url));
    return (
        <>
            {src ? (
                <img key={src} src={src} alt="" loading={preview ? 'eager' : 'lazy'} referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={() => setFailed(previous => new Set(previous).add(src))} />
            ) : (
                <span className="absolute inset-0 grid place-items-center bg-linear-to-br from-white/10 to-black/30">
                    <Icon path={ICONS.image} className="h-16 w-16 text-white/40" />
                </span>
            )}
            <span className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-black/10" />
            {preview && custom && failed.has(custom) && (
                <span role="status" className="absolute top-2 left-2 rounded bg-black/75 px-2 py-1 text-xs text-white">
                    Could not load this image. Check the link.
                </span>
            )}
        </>
    );
}

const countLabel = count => `${count} ${count === 1 ? 'creation' : 'creations'}`;

export default function CreationSetCard({ set, creations, onOpen, onEdit }) {
    return (
        <article className="relative min-w-0">
            <button type="button" aria-haspopup="dialog" aria-label={`${set.name}, ${countLabel(creations.length)}`}
                className="game-bg group relative flex aspect-video min-h-44 w-full items-end overflow-hidden rounded-xl p-4 text-left text-white shadow-md transition hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2"
                onClick={onOpen}>
                <SetArtwork set={set} creations={creations} />
                <span className="absolute top-3 left-3 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                    {countLabel(creations.length)}
                </span>
                <span className="relative line-clamp-2 text-xl font-bold wrap-anywhere drop-shadow-md">{set.name}</span>
            </button>
            {onEdit && (
                <button type="button" aria-label={`Edit ${set.name}`} onClick={onEdit}
                    className="absolute top-3 right-3 rounded-full bg-black/65 p-2 text-white backdrop-blur-sm hover:bg-black/85">
                    <Icon path={ICONS.pencil} className="h-5 w-5" />
                </button>
            )}
        </article>
    );
}

export function CreationSetPopover({ ownerId, set, creations, onClose, onOpenCreation, loading }) {
    const shareUrl = creations.length ? buildSetShareUrl(ownerId, set.id) : null;
    const dialog = useRef(null);
    const title = useId();
    useLayoutEffect(() => {
        const element = dialog.current;
        // A modal dialog supplies focus containment and restores the invoking
        // card on close, even inside the horizontally scrolling profile.
        if (element.showModal) element.showModal();
        else element.open = true;
        return () => element.close?.();
    }, []);

    return (
        <dialog ref={dialog} aria-labelledby={title} onCancel={onClose}
            onClick={event => { if (event.target === event.currentTarget) onClose(); }}
            className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden rounded-2xl bg-gray-100 p-0 text-gray-900 shadow-2xl backdrop:bg-black/70 dark:bg-gray-900 dark:text-gray-100">
            <button type="button" aria-label="Close set" onClick={onClose}
                className="absolute top-3 right-5 z-10 rounded-full bg-black/65 p-2 text-white shadow hover:bg-black/85">
                <Icon path={ICONS.xMark} />
            </button>
            <div className="max-h-[92dvh] overflow-y-auto overscroll-contain">
                <header className="game-bg relative flex min-h-44 items-end gap-3 pt-16 pr-5 pb-5 pl-4 text-white sm:min-h-60 sm:gap-6 sm:pr-6 sm:pb-6 sm:pl-8">
                    <div className="absolute inset-0 overflow-hidden">
                        <SetArtwork set={set} creations={creations} />
                    </div>
                    {shareUrl && <SetShareButton url={shareUrl} name={set.name} />}
                    <div className="relative min-w-0 flex-1 drop-shadow-md">
                        <h2 id={title} className="text-2xl font-bold wrap-anywhere sm:text-4xl">{set.name}</h2>
                        <p className="mt-1 text-sm font-medium">{countLabel(creations.length)}</p>
                    </div>
                    {shareUrl && <SetQrCode key={set.name} url={shareUrl} name={set.name} />}
                </header>
                <div className="grid grid-cols-1 gap-5 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3"
                    onClick={event => {
                        if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                            onOpenCreation?.();
                        }
                    }}>
                    {creations.map(creation => <CreationCard key={creation.id} creation={creation} indexOnly />)}
                    {!creations.length && (
                        <p className="col-span-full py-6 text-center">{loading ? 'Loading creations…' : 'No visible creations in this set.'}</p>
                    )}
                </div>
            </div>
        </dialog>
    );
}
