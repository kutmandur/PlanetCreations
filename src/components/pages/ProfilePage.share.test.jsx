import React from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { getDocs } from 'firebase/firestore';
import { fetchScalableMapIndex } from '../../firebase/scalableIndexService';
import ProfilePage from './ProfilePage';

// The canvas and clipboard are exercised separately in SharingQrCode.test.jsx.
vi.mock('../profile/SetSharing', () => ({ SetQrCode: () => null, SetShareButton: () => null }));
vi.mock('../../firebase/config', () => ({ db: {}, auth: {} }));
vi.mock('../../firebase/scalableIndexService', () => ({ fetchScalableMapIndex: vi.fn() }));
vi.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: vi.fn() }));
vi.mock('firebase/firestore', async importOriginal => ({
    ...await importOriginal(),
    doc: (_, ...parts) => parts.join('/'),
    collection: (_, ...parts) => parts.join('/'),
    query: vi.fn(),
    getDocs: vi.fn(async () => ({ docs: [] })),
    onSnapshot: (ref, receive) => {
        if (ref === 'profiles/owner') {
            const members = [{ id: 'z', game: 'planet-zoo' }];
            receive({ exists: () => true, data: () => ({ username: 'Owner', creationSets: [
                { id: 'first', name: 'Other', members },
                { id: 'second', name: 'Renamed gardens', members },
            ] }) });
        } else receive({ docs: [] });
        return () => {};
    },
}));

function CurrentRoute() {
    const { pathname, search } = useLocation();
    return <output data-testid="url">{pathname + search}</output>;
}

function openProfile(id) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={['/profile/owner?ref=home&set=' + id]}>
                <CurrentRoute />
                <Routes>
                    <Route path="/profile/:userId" element={<ProfilePage />} />
                    <Route path="/creation/:creationId" element={<div>Detail</div>} />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    fetchScalableMapIndex.mockResolvedValue({ entries: { z: { t: 'Zoo', u: 'owner' } } });
});

afterEach(() => vi.unstubAllGlobals());

it('opens the linked set by ID as a guest and defers full creations until their tab is selected', async () => {
    openProfile('second');
    const dialog = await screen.findByRole('dialog', { name: 'Renamed gardens' });
    expect(within(dialog).getByRole('link')).toHaveAttribute('href', '/creation/z');
    expect(fetchScalableMapIndex).toHaveBeenCalledTimes(1);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close set' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent(/^\/profile\/owner\?ref=home$/);
    expect(screen.getByRole('button', { name: 'Sets' })).toHaveAttribute('aria-pressed', 'true');
    expect(getDocs).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Creations' }));
    await waitFor(() => expect(getDocs).toHaveBeenCalledTimes(1));
});

it('follows a creation link from a shared set without redirecting back to the profile', async () => {
    openProfile('second');
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('link'));
    expect(screen.getByTestId('url')).toHaveTextContent('/creation/z');
});

it('reports deleted sets without selecting a different set', async () => {
    openProfile('deleted');
    fireEvent.click(await screen.findByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent(/^\/profile\/owner\?ref=home$/);
    expect(getDocs).not.toHaveBeenCalled();
});
