import React, { useEffect, useState } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, appCheckReady } from '../../firebase/config';

function YouTubeFrame({ videoId, ...props }) {
    const [state, setState] = useState('consent');
    useEffect(() => {
        if (state !== 'checking') return;
        let current = true;
        async function verify() {
            try {
                await appCheckReady;
                if (!current) return;
                const check = httpsCallable(getFunctions(app, 'us-central1'), 'checkYouTubeEmbed', { timeout: 12000 });
                const { data } = await check({ videoId });
                if (current) setState(data?.videoId === videoId && data.canEmbed === true ? 'allowed' : 'external');
            } catch {
                if (current) setState('external');
            }
        }
        verify();
        return () => { current = false; };
    }, [videoId, state]);

    if (state === 'consent') return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-auto bg-black p-2 text-center text-sm text-white">
            <p>By playing, you agree to the <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms</a>.</p>
            <p>YouTube may receive device and playback data and use cookies. <a className="underline" href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></p>
            <button type="button" className="rounded-full bg-white px-4 py-2 font-semibold text-black" onClick={() => setState('checking')}>Agree and play</button>
        </div>
    );

    if (state === 'allowed') return <iframe {...props} />;
    return <div className="flex h-full w-full items-center justify-center bg-black text-white" role="status">
        {state === 'checking' ? 'Checking video…' :
            <a className="underline" href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>}
    </div>;
}

// Remount on ID changes so an earlier decision never authorizes a new video.
export default function CheckedVideoFrame({ src, ...props }) {
    let url;
    try { url = new URL(src); } catch { return null; }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    if (url.hostname === 'player.twitch.tv') return <iframe src={src} {...props} />;
    const id = url.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})$/)?.[1];
    if (!id || !['www.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) return null;
    url.hostname = 'www.youtube-nocookie.com';
    url.searchParams.delete('playlist');
    url.searchParams.delete('list');
    url.searchParams.delete('listType');
    return <YouTubeFrame key={id} videoId={id} src={url.href} {...props} />;
}
