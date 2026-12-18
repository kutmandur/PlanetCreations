import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { fetchScalableMapIndex } from '../../firebase/scalableIndexService';
import { fetchCreationById } from '../../firebase/creationsService';
import { httpsCallable } from 'firebase/functions';
import ProfileCreationSets from './ProfileCreationSets';
import CreationSetRows from '../creation/CreationSetRows';

vi.mock('../../firebase/creationsService', () => ({ fetchCreationById: vi.fn() }));
vi.mock('./SetSharing', () => ({ SetQrCode: () => null, SetShareButton: () => null }));
vi.mock('../../firebase/config', () => ({ db: {} }));
vi.mock('../../firebase/scalableIndexService', () => ({ fetchScalableMapIndex: vi.fn() }));
vi.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: vi.fn() }));

const zoo = 'planet-zoo';
const coaster = 'planet-coaster-2';
const ref = (id, game = zoo) => ({ id, game });
const set = { id: 'a', revision: 2, name: 'Gardens', members: [ref('z'), ref('c', coaster)] };
const entries = {
    [zoo]: {
        z: { t: 'Zoo', u: 'owner', img: 'https://example.org/zoo.jpg' },
        foreign: { t: 'Someone else', u: 'guest' },
        hidden: { t: 'Hidden', u: 'owner', hidden: true },
    },
    [coaster]: { c: { t: 'Coaster', u: 'owner', img: 'https://example.org/park.jpg' } },
};
const save = vi.fn();
let client;
const show = content => render(
    <QueryClientProvider client={client}><MemoryRouter>{content}</MemoryRouter></QueryClientProvider>
);
beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.clearAllMocks();
    save.mockResolvedValue({ data: { creationSets: [set] } });
    httpsCallable.mockReturnValue(save);
    fetchScalableMapIndex.mockImplementation(async ({ scopeId }) => ({ entries: entries[scopeId] || {} }));
});

it('offers only owned public creations across games, retaining choices through searches', async () => {
    show(<ProfileCreationSets isOwner ownerId="owner" />);
    expect(fetchScalableMapIndex).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('New set'));
    const name = screen.getByRole('textbox', { name: 'Set name' });
    expect(name).toHaveAttribute('maxlength', '80');
    expect(name).toHaveAccessibleDescription(/0 \/ 80 characters/);
    const title = 'a'.repeat(78) + '🎢';
    fireEvent.change(name, { target: { value: title } });
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Zoo (Planet Zoo)' }));
    expect(screen.queryByText('Someone else')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'coast' } });
    expect(screen.queryByRole('checkbox', { name: 'Zoo (Planet Zoo)' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Zoo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Coaster (Planet Coaster 2)' }));
    fireEvent.click(screen.getByText('Save set'));
    await waitFor(() => expect(httpsCallable).toHaveBeenCalledWith(expect.anything(), 'saveCreationSet'));
    expect(save).toHaveBeenCalledWith({ action: 'create', name: title, creationIds: ['z', 'c'] });
    expect(client.getQueryData(['searchIndex', zoo]).map(item => item.id)).toEqual(['z', 'foreign']);
});

it('keeps a draft when validation or saving fails and preserves unlisted members', async () => {
    const original = { ...set, name: 'a'.repeat(81), members: [...set.members, ref('absent')] };
    show(<ProfileCreationSets isOwner ownerId="owner" sets={[original]} />);
    fireEvent.click(screen.getByRole('button', { name: /Edit / }));
    fireEvent.click(screen.getByText('Save set'));
    expect(screen.getByRole('alert')).toHaveTextContent('80 characters or fewer');
    expect(save).not.toHaveBeenCalled();
    const name = screen.getByRole('textbox');
    fireEvent.change(name, { target: { value: 'New name' } });
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Zoo (Planet Zoo)' }));
    save.mockRejectedValueOnce(new Error('This set changed.'));
    fireEvent.click(screen.getByText('Save set'));
    expect(await screen.findByRole('alert')).toHaveTextContent('This set changed.');
    expect(name).toHaveValue('New name');
    expect(save).toHaveBeenCalledWith({ action: 'update', name: 'New name', setId: 'a', revision: 2, creationIds: ['c', 'absent'] });
});

it('confirms set deletion independently of its creations', async () => {
    show(<ProfileCreationSets isOwner ownerId="owner" sets={[set]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Gardens' }));
    fireEvent.click(screen.getByText('Delete set'));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Confirm deletion'));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ action: 'delete', setId: 'a', revision: 2 }));
});

it('supports a member cover without reordering the set and clears it on removal', async () => {
    show(<ProfileCreationSets isOwner ownerId="owner" sets={[{ ...set, coverUrl: 'https://example.org/old.jpg' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Gardens' }));
    const select = screen.getByRole('combobox', { name: 'Cover image' });
    await screen.findByRole('option', { name: 'Coaster' });
    fireEvent.change(select, { target: { value: 'member:c' } });
    expect(screen.getByRole('group', { name: 'Cover preview' }).querySelector('img')).toHaveAttribute('src', 'https://example.org/park.jpg');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Coaster (Planet Coaster 2)' }));
    expect(select).toHaveValue('auto');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Coaster (Planet Coaster 2)' }));
    fireEvent.change(select, { target: { value: 'member:c' } });
    fireEvent.click(screen.getByText('Save set'));
    await waitFor(() => expect(save).toHaveBeenCalledWith({
        action: 'update', name: 'Gardens', setId: 'a', revision: 2, creationIds: ['z', 'c'], coverCreationId: 'c',
    }));
});

it('rejects unsafe, credentialed and oversized cover URLs and accepts a URL at the limit', async () => {
    show(<ProfileCreationSets isOwner ownerId="owner" sets={[set]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Gardens' }));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'url' } });
    const url = screen.getByRole('textbox', { name: 'Cover image URL' });
    const valid = 'https://example.org/'.padEnd(2048, 'a');
    expect(url).toHaveAttribute('maxlength', '2048');
    expect(url).toHaveAccessibleDescription('0 / 2048 characters');
    for (const value of ['javascript:alert(1)', 'https://user:pass@example.org/a', valid + 'x']) {
        fireEvent.change(url, { target: { value } });
        fireEvent.click(screen.getByText('Save set'));
        expect(screen.getByRole('alert')).toHaveTextContent(/cover image URL/i);
        expect(url).toHaveValue(value);
        expect(save).not.toHaveBeenCalled();
    }
    fireEvent.change(url, { target: { value: valid } });
    fireEvent.click(screen.getByText('Save set'));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ coverUrl: valid })));
});

it('uses the same cover in the card and dialog, falling back to a visible member on error', async () => {
    const coverUrl = 'https://example.org/cover.jpg';
    show(<ProfileCreationSets ownerId="owner" sets={[{ ...set, coverUrl }]} />);
    const card = await screen.findByRole('button', { name: 'Gardens, 2 creations' });
    expect(card.querySelector('img')).toHaveAttribute('src', coverUrl);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(card);
    const dialog = screen.getByRole('dialog', { name: 'Gardens' });
    expect(within(dialog).getByRole('heading', { name: 'Gardens' })).toBeVisible();
    expect(dialog.querySelector('header img')).toHaveAttribute('src', coverUrl);
    fireEvent.error(dialog.querySelector('header img'));
    expect(dialog.querySelector('header img')).toHaveAttribute('src', 'https://example.org/zoo.jpg');
    fireEvent.error(dialog.querySelector('header img'));
    expect(dialog.querySelector('header img')).toHaveAttribute('src', 'https://example.org/park.jpg');
    for (const link of within(dialog).getAllByRole('link')) {
        fireEvent.mouseEnter(link);
        fireEvent.touchStart(link);
    }
    expect(fetchCreationById).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close set' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('uses the selected indexed image on the set card and closes when opening a creation', async () => {
    const onOpenCreation = vi.fn();
    show(<ProfileCreationSets ownerId="owner" sets={[{ ...set, coverCreationId: 'c' }]} onOpenCreation={onOpenCreation} />);
    const card = await screen.findByRole('button', { name: 'Gardens, 2 creations' });
    expect(card.querySelector('img')).toHaveAttribute('src', 'https://example.org/park.jpg');
    fireEvent.click(card);
    fireEvent.click(screen.getAllByRole('link')[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onOpenCreation).toHaveBeenCalledOnce();
});

it('visitors can open folders but have no write controls, and see only owned public items', async () => {
    const members = [...set.members, ref('hidden'), ref('foreign'), ref('absent')];
    show(<ProfileCreationSets ownerId="owner" sets={[{ ...set, members }]} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Gardens, 2 creations' }));
    expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(['/creation/z', '/creation/c']);
    expect(screen.queryByText('New set')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Edit Gardens')).not.toBeInTheDocument();
    expect(fetchScalableMapIndex).toHaveBeenCalledTimes(2);
});

it('uses one index for two matching rows and skips unrelated games, current and unavailable entries', async () => {
    const second = { id: 'second', name: 'Second', members: [...set.members, ref('unknown'), ref('hidden'), ref('foreign')] };
    const third = { id: 'third', name: 'Other', members: [ref('unused', 'planet-coaster')] };
    client.setQueryData(['searchIndex', zoo], []);
    show(<CreationSetRows currentId="c" ownerId="owner" sets={[set, second, third]} />);
    await screen.findByRole('list', { name: 'Gardens' });
    const list = screen.getByRole('list', { name: 'Second' });
    expect(list).toHaveClass('overflow-x-auto');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual(['/creation/z', '/creation/z']);
    expect(fetchScalableMapIndex).toHaveBeenCalledTimes(1);
    expect(fetchScalableMapIndex).toHaveBeenCalledWith(expect.objectContaining({ scopeId: zoo }));
});

it('does no index reads for unrelated and single-member sets', () => {
    show(<CreationSetRows currentId="only" ownerId="owner" sets={[set, { id: 'only', name: 'Solo', members: [ref('only')] }]} />);
    expect(screen.queryByText('More from this set')).not.toBeInTheDocument();
    expect(fetchScalableMapIndex).not.toHaveBeenCalled();
});
