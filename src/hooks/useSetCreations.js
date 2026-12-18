import { useCallback } from 'react';
import { useQueries } from '@tanstack/react-query';
import { searchIndexQuery } from '../firebase/searchIndexService';
import useGames from './useGames';

// All sets on a page share one observer per relevant game. Filtering in select
// keeps the homepage cache complete, even when the editor fetches it first.
export default function useSetCreations(ownerId, sets, { currentId, picking = false } = {}) {
    const games = useGames();
    const required = new Map();
    for (const set of sets) {
        for (const { id, game } of set.members) {
            if (id === currentId) continue;
            if (!required.has(game)) required.set(game, new Set());
            required.get(game).add(id);
        }
    }
    const selectOwned = useCallback(entries => entries.filter(creation =>
        creation.userId === ownerId && !creation.moderationWithheld
    ), [ownerId]);
    const results = useQueries({
        queries: games.filter(game => picking || required.has(game.id)).map(({ id }) => ({
            ...searchIndexQuery(id),
            select: selectOwned,
            // A newly published member can be missing from an otherwise fresh
            // index. Refresh once on mount, never fetch individual creations.
            refetchOnMount: query => {
                const ids = required.get(id);
                if (!ids || !query.state.data) return true;
                const cached = new Set(query.state.data.map(entry => entry.id));
                return [...ids].some(key => !cached.has(key)) ? 'always' : true;
            },
        })),
    });
    const byId = new Map();
    for (const { data } of results) {
        for (const creation of data || []) {
            if (creation.id !== currentId) byId.set(creation.id, creation);
        }
    }
    const rows = sets.map(set => ({
        set,
        creations: set.members.map(member => byId.get(member.id))
            .filter((creation, i) => creation && creation.game === set.members[i].game),
    }));
    return {
        rows,
        byId,
        loading: results.some(result => result.isLoading),
        refreshing: results.some(result => result.isFetching),
        failed: results.some(result => result.isError),
        refresh: () => Promise.all(results.map(result => result.refetch({ cancelRefetch: false }))),
    };
}
