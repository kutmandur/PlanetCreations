import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CheckedVideoFrame from './CheckedVideoFrame';

const check = vi.hoisted(() => vi.fn());
vi.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => check }));
vi.mock('../../firebase/config', () => ({ app: {}, appCheckReady: Promise.resolve() }));
const id = 'abcdefghijk';
const frame = (videoId) => <CheckedVideoFrame title="video" src={`https://www.youtube.com/embed/${videoId}`} />;
beforeEach(() => check.mockReset());
const agree = () => fireEvent.click(screen.getByRole('button', {name: 'Agree and play'}));
test('does not contact the backend or load the player before agreement', () => {
    render(frame(id));
    expect(screen.getByRole('link', {name: 'YouTube Terms'})).toHaveAttribute('href', 'https://www.youtube.com/t/terms');
    expect(screen.getByRole('link', {name: 'Privacy Policy'})).toHaveAttribute('href', '/privacy');
    expect(screen.queryByTitle('video')).toBeNull();
    expect(check).not.toHaveBeenCalled();
});

test('loads only approved videos and drops previous approval as soon as the ID changes', async () => {
    check.mockResolvedValueOnce({data: {videoId: id, canEmbed: true}}).mockResolvedValueOnce({data: {videoId: id, canEmbed: true}});
    const view = render(frame(id));
    agree();
    expect(screen.queryByTitle('video')).toBeNull();
    expect(await screen.findByTitle('video')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/' + id);
    view.rerender(frame('differentId'));
    agree();
    expect(screen.queryByTitle('video')).toBeNull();
    expect(await screen.findByRole('link')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=differentId');
});
test('a late approval cannot replace a blocked video', async () => {
    let resolve;
    check.mockImplementationOnce(() => new Promise(r => { resolve = r; })).mockResolvedValueOnce({data: {videoId: 'differentId', canEmbed: false}});
    const view = render(frame(id));
    agree();
    await waitFor(() => expect(check).toHaveBeenCalledWith({videoId: id}));
    view.rerender(frame('differentId'));
    agree();
    await screen.findByRole('link');
    await act(async () => resolve({data: {videoId: id, canEmbed: true}}));
    expect(screen.queryByTitle('video')).toBeNull();
});
test('fails closed on network errors or bad sources, preserving Twitch playback', async () => {
    check.mockRejectedValueOnce(new Error('offline'));
    const view = render(frame(id));
    agree();
    await screen.findByRole('link');
    expect(screen.queryByTitle('video')).toBeNull();
    view.rerender(<CheckedVideoFrame title="video" src="https://example.com/embed/abcdefghijk" />);
    expect(screen.queryByTitle('video')).toBeNull();
    view.rerender(<CheckedVideoFrame title="video" src="https://player.twitch.tv/?channel=test" />);
    expect(screen.getByTitle('video')).toHaveAttribute('src','https://player.twitch.tv/?channel=test');
    expect(check).toHaveBeenCalledTimes(1);
});
