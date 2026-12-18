import React, { useEffect, useId, useRef, useState } from 'react';
import { ICONS } from '../../utils/helpers';
import Icon from '../ui/Icon';
import { composeSharingQrCanvas, copyShareLink, downloadQrPng } from '../ui/SharingQrCode';

function shareTargets(url, title) {
    const link = encodeURIComponent(url);
    const text = encodeURIComponent(title.toWellFormed());
    const message = `${text}%0A${link}`;
    const targets = [
        ['WhatsApp', `https://wa.me/?text=${message}`],
        ['Telegram', `https://t.me/share/url?url=${link}&text=${text}`],
        ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${link}`],
        ['X', `https://twitter.com/intent/tweet?text=${text}&url=${link}`],
        ['Reddit', `https://www.reddit.com/submit?url=${link}&title=${text}`],
        ['Bluesky', `https://bsky.app/intent/compose?text=${message}`],
    ];
    // The desktop client's external link handler only allows HTTP(S).
    if (!window.electronAPI) targets.push(['Email', `mailto:?subject=${text}&body=${link}`]);
    return targets;
}

const optionClass = 'flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-gray-100 focus-visible:bg-gray-100 dark:hover:bg-gray-700 dark:focus-visible:bg-gray-700';

export function SetShareButton({ url, name }) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState('');
    const group = useRef(null);
    const trigger = useRef(null);
    const optionsId = useId();
    const title = `PlanetCreations: ${name}`;

    useEffect(() => {
        if (!open) return;
        const dismiss = event => {
            if (!group.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', dismiss);
        document.addEventListener('focusin', dismiss);
        return () => {
            document.removeEventListener('pointerdown', dismiss);
            document.removeEventListener('focusin', dismiss);
        };
    }, [open]);

    const share = async () => {
        try {
            await navigator.share({ title, text: `Check out "${name}" on PlanetCreations!`, url });
            setOpen(false);
        } catch (error) {
            if (error.name !== 'AbortError') setMessage('Could not share. Try copying the link.');
        }
    };

    const copy = async () => {
        const copied = await copyShareLink(url, group.current);
        setMessage(copied ? 'Link copied!' : url);
    };

    return (
        <div ref={group} className="absolute top-3 left-3 z-20 text-sm font-semibold"
            onKeyDown={event => {
                if (open && event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                    trigger.current.focus();
                }
            }}>
            <button type="button" ref={trigger} aria-expanded={open} aria-controls={open ? optionsId : undefined}
                onClick={() => { setOpen(!open); setMessage(''); }}
                className="flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-white backdrop-blur-sm hover:bg-black/85">
                <Icon path={ICONS.share} className="h-5 w-5" /> Share
            </button>
            {open && (
                <div id={optionsId} role="group" aria-label="Share set"
                    className="mt-2 w-72 max-w-[calc(100vw-3rem)] rounded-xl bg-white p-2 text-gray-900 shadow-xl ring-1 ring-black/10 dark:bg-gray-800 dark:text-white">
                    <button type="button" onClick={copy} className={`${optionClass} w-full`}>
                        <Icon path={ICONS.copy} className="h-5 w-5" /> Copy Set Link
                    </button>
                    {typeof navigator.share === 'function' && (
                        <button type="button" onClick={share} className={`${optionClass} w-full`}>
                            <Icon path={ICONS.share} className="h-5 w-5" /> More sharing options
                        </button>
                    )}
                    {message && <p role="status" className="select-all px-3 py-1 text-xs wrap-anywhere">{message}</p>}
                    <div className="mt-1 grid grid-cols-2 border-t border-gray-200 pt-1 dark:border-gray-600">
                        {shareTargets(url, title).map(([label, href]) => (
                            <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                                className={optionClass} onClick={() => setOpen(false)}>{label}</a>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function SetQrCode({ url, name }) {
    const [image, setImage] = useState(null);
    const [error, setError] = useState(false);
    const [feedback, setFeedback] = useState('');
    const timer = useRef(null);

    useEffect(() => {
        let cancelled = false;
        let src;
        // Encode in advance so the clipboard write runs during the click,
        // including in browsers that require transient user activation.
        async function prepare() {
            try {
                const canvas = await composeSharingQrCanvas(url, name);
                if (cancelled) return;
                const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                if (!png) throw new Error('PNG encoding failed');
                if (cancelled) return;
                src = URL.createObjectURL(png);
                setImage({ src, png });
            } catch {
                if (!cancelled) setError(true);
            }
        }
        prepare();
        return () => {
            cancelled = true;
            clearTimeout(timer.current);
            if (src) URL.revokeObjectURL(src);
        };
    }, [url, name]);

    const copyImage = async () => {
        try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': image.png })]);
            setFeedback('Image copied!');
        } catch {
            setFeedback('Could not copy. Use the download button.');
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setFeedback(''), 2800);
    };

    if (error) return <p role="status" className="relative w-28 shrink-0 rounded-lg bg-black/70 p-2 text-sm">QR code unavailable.</p>;
    return (
        <div className="relative aspect-square w-32 shrink-0 min-[380px]:w-36 sm:w-48 lg:w-52">
            <button type="button" title="Copy QR code as image" aria-label="Copy QR code as image"
                disabled={!image} onClick={copyImage}
                className="block size-full rounded-[15%] drop-shadow-lg transition-transform motion-safe:hover:scale-[1.025] focus-visible:outline-offset-4 disabled:animate-pulse disabled:bg-white/30">
                {image && <img src={image.src} alt={`Sharing QR code for ${name}`} className="size-full" />}
            </button>
            <button type="button" title="Download QR Code" aria-label="Download QR Code" disabled={!image}
                onClick={event => downloadQrPng(image.png, name, event.currentTarget.parentElement)}
                className="absolute -right-2 -bottom-2 grid size-9 place-items-center rounded-full bg-gray-900 text-white shadow-md ring-2 ring-white after:absolute after:-inset-1.5 hover:bg-gray-700 focus-visible:outline-offset-4 disabled:opacity-50">
                <Icon path={ICONS.download} className="h-5 w-5" strokeWidth={2} />
            </button>
            <span role="status" className={feedback ? 'pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-lg bg-black/90 p-2 text-center text-xs font-semibold text-white' : 'sr-only'}>
                {feedback}
            </span>
        </div>
    );
}
