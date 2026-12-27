// The status of the controlled video, which the popup asks for; the frame with the video answers.
//   1. Status     the request, and the answer: the video's playback and details
//   2. Playback   time, speed, volume and whether it is muted or paused, read on every request
//   3. Details    the video's site, title and cover, read once per video source and media session metadata
//   4. Start      startStatus


import { getActive } from './active-video.ts';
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

// the tab's page: this frame's, or the top frame's for a video in an iframe
const getPageOrigin = () => location.ancestorOrigins[location.ancestorOrigins.length - 1] ?? location.origin;

const getSite = () => new URL(getPageOrigin()).hostname.replace(/^www\./, '');

// the icon the page declares; an iframe cannot read the top page's, so it takes the site's /favicon.ico
const getSiteIcon = () => {
    const declared = window == top ? document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href : null;
    return declared || getPageOrigin() + '/favicon.ico';
};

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

const getCover = (video: HTMLVideoElement): Cover => {
    const thumbnail = getArtwork() || video.poster || captureFrame(video);
    return thumbnail
        ? { src: thumbnail, kind: 'thumbnail' }
        : { src: getSiteIcon(), kind: 'site-icon' };
};

const readDetails = (video: HTMLVideoElement): Details => {
    const site = getSite();
    return {
        site,
        title: navigator.mediaSession.metadata?.title || document.title || site,
        cover: getCover(video)
    };
};

// each video's details, with the source and media session metadata they were read from, as a site may name the
// next video without changing the source; kept only once the video has a frame, so a cover read before it can be
// captured is read again
const details_read = new WeakMap<HTMLVideoElement, { source: string; metadata: MediaMetadata | null; details: Details }>();

const getDetails = (video: HTMLVideoElement) => {
    const metadata = navigator.mediaSession.metadata;
    const read = details_read.get(video);
    if (read?.source == video.currentSrc && read.metadata === metadata) return read.details;

    const details = readDetails(video);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        details_read.set(video, {
            source: video.currentSrc,
            metadata,
            details
        });
    }
    return details;
};


// ==== 4. Start ====

export const startStatus = () => chrome.runtime.onMessage.addListener(onMessage);
