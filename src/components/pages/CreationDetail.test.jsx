import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CreationDetail from './CreationDetail';
import { getDoc, getDocs } from 'firebase/firestore';

vi.mock('../../firebase/config', () => ({ db: {}, auth: {} }));
vi.mock('../../contexts/BlockingContext', () => ({
    useUserBlocks: () => ({ isBlocked: () => false }),
}));
vi.mock('../ui/ContentReportButton', () => ({ default: () => <button>Report Creation</button> }));
vi.mock('firebase/functions', () => ({
    getFunctions: () => null,
    httpsCallable: () => vi.fn().mockResolvedValue({ data: {} }),
}));
vi.mock('firebase/firestore', async importOriginal => ({
    ...await importOriginal(),
    doc: (...parts) => ({ path: parts.slice(1).join('/') }),
    getDocs: vi.fn(),
    getDoc: vi.fn().mockResolvedValue({ exists: () => false }),
    onSnapshot: (reference, options, callback) => {
        if (reference.path === 'creations/example') {
            callback({ id: 'example', exists: () => true, metadata: { fromCache: false },
                data: () => ({ name: 'Example park', title: 'Example park', game: 'Planet Coaster 2',
                    userId: 'creator', username: 'Creator', description: 'A park description', tags: [] }) });
        }
        return () => {};
    },
}));

describe('CreationDetail opening', () => {
    it('reads only the creator profile to resolve a set from the existing home index', async () => {
        window.matchMedia = vi.fn(() => ({ matches: false }));
        const game = 'planet-coaster-2';
        const client = new QueryClient();
        client.setQueryData(['searchIndex', game], [{ id: 'other', game, userId: 'creator', title: 'Other park' }]);
        getDoc.mockClear().mockResolvedValueOnce({ exists: () => true, data: () => ({
            username: 'Creator',
            creationSets: [{ id: 'parks', name: 'Parks', members: [{ id: 'example', game }, { id: 'other', game }] }],
        }) });
        render(<QueryClientProvider client={client}>
            <MemoryRouter><CreationDetail creationIdOverride="example" setModalMessage={vi.fn()} /></MemoryRouter>
        </QueryClientProvider>);
        expect(await screen.findByRole('heading', { name: 'Other park' })).toBeInTheDocument();
        expect(getDoc.mock.calls.map(([ref]) => ref.path)).toEqual(['profiles/creator']);
        expect(getDocs).not.toHaveBeenCalled();
        expect(client.getQueryData(['creation', 'other'])).toBeUndefined();
    });

    it.each([undefined, { clients: { desktop: { remoteInstall: true, displayName: 'Desktop' } } }])(
        'opens a creation with profile %j after Direct Install removal', async userProfile => {
            window.matchMedia = vi.fn(() => ({ matches: false }));
            window.scrollTo = vi.fn();
            render(<QueryClientProvider client={new QueryClient()}>
                <MemoryRouter><CreationDetail creationIdOverride="example" userProfile={userProfile}
                    setModalMessage={vi.fn()} setConfirmation={vi.fn()} setExternalLink={vi.fn()} />
                </MemoryRouter>
            </QueryClientProvider>);
            expect(await screen.findByRole('heading', { name: 'Example park' })).toBeInTheDocument();
            expect(screen.getByText('A park description')).toBeInTheDocument();
            expect(screen.queryByText(/direct install/i)).not.toBeInTheDocument();
        },
    );
});
