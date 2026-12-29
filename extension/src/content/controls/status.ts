// The status of the controlled video, which the popup asks for; the frame with the video answers.
//   1. Status     the request, and the answer: the video's playback and details
//   2. Playback   time, speed, volume and whether it is muted or paused, read on every request
//   3. Details    the video's site and title, read on every request, and its cover, kept once it is a thumbnail
//   4. Start      startStatus


import { getActive } from './active-video.ts';
import { getSite } from './site.ts';
import type { Player } from './players/player.ts';
import type { Cover, Details, GetStatusMessage, Playback, Status } from '../../shared/messages.ts';


// ==== 1. Status ====

const onMessage = (message: GetStatusMessage, sender: chrome.runtime.MessageSender, sendResponse: (status: Status) => void) => {
    if (message.msg != 'get_status') return;
    const active = getActive();
    if (active) sendResponse({
        playback: getPlayback(active.player, active.video),
        details: getDetails(active.video)
    });
};


// ==== 2. Playback ====

const getPlayback = (player: Player, video: HTMLVideoElement): Playback => ({
    time: player.getTime(),
    duration: player.getDuration(),
    speed: player.getSpeed(),
    volume: player.getVolume(),
    muted: video.muted,
    paused: video.paused
});


// ==== 3. Details ====

const COVER_WIDTH = 640; // px of a captured frame: the cover is about 330 px wide, drawn at twice that on high-density screens

// the widest of the artwork the page gives the browser's media controls, by the sizes it declares ("96x96 128x128")
const getArtwork = () => {
    const widest = (image: MediaImage) => Math.max(0, ...(image.sizes ?? '').split(' ').map((size) => parseInt(size) || 0));
    const artwork = [...navigator.mediaSession.metadata?.artwork ?? []];
    return artwork.sort((a, b) => widest(b) - widest(a))[0]?.src;
};

// sampled across the frame; a protected video, such as Netflix's, is drawn all black
const isBlack = (pixels: Uint8ClampedArray) => {
    for (let i = 0; i < pixels.length; i += 4 * 97) {
        if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 30) return false;
    }
    return true;
};

// the video's current frame as a JPEG; null without a frame, or when the browser keeps it unreadable, as for a
// video from another site
const captureFrame = (video: HTMLVideoElement) => {
    if (!video.videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;

    const canvas = document.createElement('canvas');
    canvas.width = COVER_WIDTH;
    canvas.height = Math.round(COVER_WIDTH * video.videoHeight / video.videoWidth);
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    try {
        if (isBlack(context.getImageData(0, 0, canvas.width, canvas.height).data)) return null;
    } catch {
        return null;
    }
    return canvas.toDataURL('image/jpeg', 0.8);
};

const readCover = (video: HTMLVideoElement, site_icon: string): Cover => {
    const thumbnail = getArtwork() || video.poster || captureFrame(video);
    return thumbnail
        ? { src: thumbnail, kind: 'thumbnail' }
        : { src: site_icon, kind: 'site-icon' };
};

// each video's thumbnail, with the source and media session metadata it was read from, as a site may name the next
// video without changing the source; kept only once the video has a frame, since until then the poster can still be
// the last video's
const thumbnails = new WeakMap<HTMLVideoElement, { source: string; metadata: MediaMetadata | null; cover: Cover }>();

const getCover = (video: HTMLVideoElement, site_icon: string) => {
    const metadata = navigator.mediaSession.metadata;
    const kept = thumbnails.get(video);
    if (kept?.source == video.currentSrc && kept.metadata === metadata) return kept.cover;

    const cover = readCover(video, site_icon);
    if (cover.kind == 'thumbnail' && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        thumbnails.set(video, {
            source: video.currentSrc,
            metadata,
            cover
        });
    }
    return cover;
};

const getDetails = (video: HTMLVideoElement): Details => {
    const site = getSite();
    return {
        site: site.name,
        title: navigator.mediaSession.metadata?.title || document.title || site.name,
        cover: getCover(video, site.icon)
    };
};


// ==== 4. Start ====

export const startStatus = () => chrome.runtime.onMessage.addListener(onMessage);
