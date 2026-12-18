import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import QRCode from 'qrcode';
import SharingQrCode from './SharingQrCode';
import { CreationSetPopover } from '../profile/CreationSetCard';

vi.mock('../cards/CreationCard', () => ({ default: () => null }));

vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn(async () => 'data:image/png;base64,qr') } }));

const SHOWCASE_URL = 'https://www.planetcreations.net/showcase/showcase-1';

beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        clearRect() {}, drawImage: vi.fn(), fillText: vi.fn(), measureText: () => ({ width: 10 }),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,composed');
    vi.stubGlobal('Image', class {
        set src(value) { this._src = value; setTimeout(() => this.onload?.()); }
        get src() { return this._src; }
    });
    document.execCommand = vi.fn(() => true);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const setUrl = 'https://www.planetcreations.net/profile/a%2Bb?set=id%26two';
const png = new Blob(['composed'], { type: 'image/png' });

function showSet() {
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(png));
    const createObjectURL = vi.fn(() => 'blob:composed');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', class extends URL {
        static createObjectURL = createObjectURL;
        static revokeObjectURL = revokeObjectURL;
    });
    const set = { id: 'id&two', name: 'Garden' };
    return render(<CreationSetPopover ownerId="a+b" set={set} creations={[{ id: 'z' }]} onClose={vi.fn()} />);
}

test('the banner and clipboard use the same full PlanetCreations PNG including the set name', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { write, writeText } });
    vi.stubGlobal('ClipboardItem', class { constructor(data) { this.data = data; } });
    const { unmount } = showSet();
    const preview = await screen.findByRole('img', { name: 'Sharing QR code for Garden' });
    expect(preview.closest('header')).not.toBeNull();
    expect(preview).toHaveAttribute('src', 'blob:composed');
    expect(URL.createObjectURL).toHaveBeenCalledWith(png);
    expect(QRCode.toDataURL).toHaveBeenCalledWith(setUrl, expect.any(Object));
    const canvas = HTMLCanvasElement.prototype.toBlob.mock.instances[0];
    expect(canvas.width).toBe(1254);
    expect(canvas.getContext('2d').drawImage).toHaveBeenCalledTimes(2);
    expect(canvas.getContext('2d').fillText).toHaveBeenCalledWith('Garden', expect.any(Number), expect.any(Number));
    fireEvent.click(preview);
    expect(await screen.findByText('Image copied!')).toBeVisible();
    expect(write.mock.calls[0][0][0].data['image/png']).toBe(png);
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Share set' })).not.toBeInTheDocument();
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:composed');
});

test('downloads the PNG directly on mobile without copying or opening the native share sheet', async () => {
    const share = vi.fn();
    const write = vi.fn();
    vi.stubGlobal('navigator', { userAgent: 'Mobile', clipboard: { write }, share, canShare: () => true });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    showSet();
    await screen.findByRole('img', { name: 'Sharing QR code for Garden' });
    fireEvent.click(screen.getByRole('button', { name: 'Download QR Code' }));
    expect(click).toHaveBeenCalledOnce();
    expect(click.mock.instances[0].download).toBe('garden-planetcreations-qr.png');
    expect(URL.createObjectURL).toHaveBeenLastCalledWith(png);
    expect(share).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
});

test('keeps the download action available if copying the image fails', async () => {
    vi.stubGlobal('ClipboardItem', class {});
    vi.stubGlobal('navigator', { clipboard: { write: vi.fn().mockRejectedValue(new Error('Denied')) } });
    showSet();
    fireEvent.click(await screen.findByRole('img', { name: 'Sharing QR code for Garden' }));
    expect(await screen.findByText(/Could not copy/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Download QR Code' })).toBeEnabled();
});

test('the Share menu offers direct links and native sharing of the same set URL', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    showSet();
    const toggle = screen.getByRole('button', { name: 'Share' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    for (const name of ['WhatsApp', 'Telegram', 'Facebook', 'X', 'Reddit', 'Bluesky', 'Email']) {
        const target = screen.getByRole('link', { name });
        expect(decodeURIComponent(target.getAttribute('href'))).toContain(setUrl);
    }
    fireEvent.click(screen.getByRole('button', { name: 'More sharing options' }));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: setUrl, title: 'PlanetCreations: Garden' }));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
});

test('keeps link copying available in a desktop dialog without native sharing', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('electronAPI', {});
    showSet();
    const toggle = screen.getByRole('button', { name: 'Share' });
    fireEvent.click(toggle);
    expect(screen.queryByRole('link', { name: 'Email' })).not.toBeInTheDocument();
    expect(screen.queryByText('More sharing options')).not.toBeInTheDocument();
    const dialog = screen.getByRole('dialog');
    let copied;
    document.execCommand = vi.fn(() => { copied = dialog.querySelector('textarea')?.value; return true; });
    const button = screen.getByRole('button', { name: 'Copy Set Link' });
    fireEvent.click(button);
    await screen.findByText('Link copied!');
    expect(writeText).toHaveBeenCalledWith(setUrl);
    expect(copied).toBe(setUrl);
    expect(dialog.querySelector('textarea')).toBeNull();
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(dialog).toBeVisible();
    expect(await screen.findByRole('img', { name: 'Sharing QR code for Garden' })).toBeVisible();
});

test('does not offer sharing for sets without visible creations', () => {
    render(<CreationSetPopover ownerId="owner" set={{ id: 'a', name: 'Garden' }} creations={[]} onClose={vi.fn()} />);
    expect(screen.queryByText('Share')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy QR code as image' })).not.toBeInTheDocument();
});

test('copies the showcase landing page link through the clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<SharingQrCode url={SHOWCASE_URL} name="Jungle" copyLabel="Copy Showcase Link" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Copy Showcase Link' }));

    expect(await screen.findByRole('button', { name: 'Link copied!' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(SHOWCASE_URL);
});

test('falls back to a copy command when the desktop client denies clipboard access', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Write permission denied.', 'NotAllowedError'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    let copiedValue = null;
    document.execCommand = vi.fn(() => { copiedValue = document.activeElement?.value ?? document.querySelector('textarea')?.value; return true; });
    render(<SharingQrCode url={SHOWCASE_URL} name="Jungle" copyLabel="Copy Showcase Link" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Copy Showcase Link' }));

    expect(await screen.findByRole('button', { name: 'Link copied!' })).toBeInTheDocument();
    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(copiedValue).toBe(SHOWCASE_URL);
    expect(document.querySelector('textarea')).toBeNull();
});
