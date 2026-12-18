import React, { useEffect, useRef, useState } from 'react';
import { ICONS } from '../../utils/helpers';
import useSetCreations from '../../hooks/useSetCreations';
import MiniCreationCard from '../cards/MiniCreationCard';
import Icon from '../ui/Icon';

function SetRow({ name, creations }) {
    const track = useRef(null);
    const [edges, setEdges] = useState({ left: false, right: false });
    useEffect(() => {
        const node = track.current;
        const update = () => setEdges({
            left: node.scrollLeft > 1,
            right: node.scrollLeft + node.clientWidth < node.scrollWidth - 1,
        });
        update();
        node.addEventListener('scroll', update);
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
        observer?.observe(node);
        return () => {
            node.removeEventListener('scroll', update);
            observer?.disconnect();
        };
    }, [creations.length]);

    const scroll = direction => track.current.scrollBy({
        left: direction * track.current.clientWidth * 0.85,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });

    return (
        <section className="pc-theme-card mt-8 rounded-lg bg-white p-4 shadow-md sm:p-6 dark:bg-gray-800">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-300">More from this set</p>
                    <h3 className="break-words text-2xl font-bold">{name}</h3>
                </div>
                {(edges.left || edges.right) && (
                    <div className="flex shrink-0 gap-2">
                        <button type="button" aria-label={`Previous creations in ${name}`} disabled={!edges.left}
                            className="rounded-full bg-gray-100 p-2 hover:bg-gray-200 disabled:opacity-40 dark:bg-gray-700 dark:hover:bg-gray-600"
                            onClick={() => scroll(-1)}><Icon path={ICONS.chevronLeft} /></button>
                        <button type="button" aria-label={`Next creations in ${name}`} disabled={!edges.right}
                            className="rounded-full bg-gray-100 p-2 hover:bg-gray-200 disabled:opacity-40 dark:bg-gray-700 dark:hover:bg-gray-600"
                            onClick={() => scroll(1)}><Icon path={ICONS.chevronRight} /></button>
                    </div>
                )}
            </div>
            <ul ref={track} aria-label={name} tabIndex={0}
                className="flex snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3">
                {creations.map(creation => (
                    <li key={creation.id} className="w-48 max-w-[80%] shrink-0 snap-start sm:w-56">
                        <MiniCreationCard creation={creation} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function CreationSetRows({ ownerId, currentId, sets }) {
    const matching = sets.filter(set => set.members.some(member => member.id === currentId));
    const { rows, failed, refresh } = useSetCreations(ownerId, matching, { currentId });
    return (
        <>
            {rows.map(({ set, creations }) => creations.length > 0 && (
                <SetRow key={set.id} name={set.name} creations={creations} />
            ))}
            {failed && (
                <p role="status" className="mt-4 text-center">
                    Some set creations could not be loaded.{' '}
                    <button type="button" className="underline" onClick={refresh}>Try again</button>
                </p>
            )}
        </>
    );
}
