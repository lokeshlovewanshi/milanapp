import { Alert, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { HelpVideo } from './api';

const YOUTUBE_ID_REGEX =
  /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/)|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/;

/**
 * Extracts a YouTube video ID from common YouTube URL formats (watch, youtu.be, shorts, embed, live).
 */
export function extractYouTubeId(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(YOUTUBE_ID_REGEX);
  return match?.[1] ?? null;
}

/**
 * Returns the explicit thumbnailUrl when supplied, or derives a YouTube thumbnail automatically.
 */
export function getHelpVideoThumbnail(video: HelpVideo): string | null {
  if (video.thumbnailUrl && video.thumbnailUrl.trim().length > 0) {
    return video.thumbnailUrl.trim();
  }
  const ytId = extractYouTubeId(video.videoUrl);
  return ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
}

/**
 * True when the link points to YouTube so the UI can show YouTube branding.
 */
export function isYouTubeVideoUrl(url?: string | null): boolean {
  return Boolean(extractYouTubeId(url) || (url && /youtube\.com|youtu\.be/i.test(url)));
}

/**
 * Picks localized display fields for a HelpVideo entry with graceful English fallback.
 */
export function getLocalizedVideoText(video: HelpVideo, isHindi: boolean) {
  return {
    title: (isHindi && video.titleHi?.trim()) || video.title || '',
    description: (isHindi && video.descriptionHi?.trim()) || video.description || '',
    category: (isHindi && video.categoryHi?.trim()) || video.category || '',
  };
}

/**
 * Opens a tutorial/help video URL using the native app or in-app browser fallback.
 */
export async function openHelpVideoUrl(url?: string | null, isHindi = false): Promise<void> {
  if (!url || typeof url !== 'string') return;
  const cleanUrl = url.trim();
  if (!cleanUrl) return;

  const finalUrl =
    cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')
      ? cleanUrl
      : `https://${cleanUrl}`;

  try {
    await Linking.openURL(finalUrl);
  } catch {
    try {
      await WebBrowser.openBrowserAsync(finalUrl);
    } catch {
      Alert.alert(
        isHindi ? 'वीडियो नहीं खुल सका' : 'Could not open video',
        isHindi
          ? 'कृपया अपने ब्राउज़र या यूट्यूब ऐप की जांच करें।'
          : 'Could not open the video link. Please check your browser or YouTube.'
      );
    }
  }
}
