import { getYoutubeThumbnailUrl } from './helpers';
import { TEXT_LIMITS, textLengthError } from './textLimits';

export function creationThumbnail(creation) {
    return creation.imageUrls?.[0] || getYoutubeThumbnailUrl(creation.videoUrls?.[0]);
}

export function coverUrlError(value) {
    const lengthError = textLengthError(value, TEXT_LIMITS.imageUrl, 'Cover image URL');
    if (lengthError || !value.trim()) return lengthError;
    try {
        const url = new URL(value.trim());
        if (/^https?:\/\/[^/\\\s]/i.test(value.trim()) && url.hostname && !url.username && !url.password) return '';
    } catch { /* Show the same guidance for invalid syntax and unsupported schemes. */ }
    return 'Enter a valid HTTP or HTTPS cover image URL without credentials.';
}
