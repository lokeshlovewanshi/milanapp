import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { API_URL } from './api';

const FETCH_TIMEOUT_MS = 15000;
const PDF_RENDER_TIMEOUT_MS = 15000;
const A4_WIDTH_PT = 595;
const A4_HEIGHT_PT = 842;

/**
 * Whether a sheet is already being built or shared.
 *
 * Module scope on purpose: this is invoked from two places - the profile
 * screen and the drawer - and each used to guard itself, the screen with React
 * state and the drawer with its own flag. Neither could see the other, so
 * opening the drawer over the profile screen and tapping both produced two
 * concurrent shareAsync calls, and the platform rejected the second with
 * "Another share request is being processed now".
 *
 * React state could not fix this alone in any case: setState does not apply
 * until the next render, so two taps inside one frame both pass a
 * `disabled` check that has not updated yet.
 */
let inFlight = false;
const busyListeners = new Set<(busy: boolean) => void>();

function setInFlight(next: boolean): void {
  inFlight = next;
  busyListeners.forEach((listener) => {
    try {
      listener(next);
    } catch {
      // Ignore subscriber errors so cleanup always finishes.
    }
  });
}

export function isBiodataBusy(): boolean {
  return inFlight;
}

export function subscribeBiodataBusy(listener: (busy: boolean) => void): () => void {
  busyListeners.add(listener);
  return () => {
    busyListeners.delete(listener);
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchBiodataHtml(token: string | null): Promise<string> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const response = await fetch(`${API_URL}/user/biodata`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller?.signal,
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(body || 'Could not build your biodata');
    }
    return await response.text();
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Biodata request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function openWebBiodataPrint(html: string): Promise<void> {
  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch {
          // Ignore popup print focus failures; sheet remains visible in tab.
        }
      }, 300);
      return;
    }
  }
  await Print.printAsync({ html });
}

/**
 * Builds the member's biodata sheet as a PDF and hands it to the share sheet.
 *
 * The server sends the sheet as HTML and the PDF is produced here, by the
 * platform's own WebView renderer. That keeps a PDF layout engine off the
 * backend, and it is also the only thing that reliably renders the sheet's
 * Devanagari lines and the inline kundali chart - a server-side PDF library
 * would need font shaping we would have to get right ourselves.
 *
 * @throws Error with a message worth showing the member
 */
export async function downloadBiodata(): Promise<void> {
  // A second request while the first is still open is a double-tap, not an
  // intent to spawn a second share sheet.
  if (inFlight) {
    return;
  }
  setInFlight(true);

  try {
    const token = await AsyncStorage.getItem('auth_token');
    const html = await fetchBiodataHtml(token);

    if (Platform.OS === 'web') {
      await openWebBiodataPrint(html);
      return;
    }

    let uri: string | null = null;
    try {
      const fileResult = await withTimeout(
        Print.printToFileAsync({
          html,
          width: A4_WIDTH_PT,
          height: A4_HEIGHT_PT,
          base64: false,
        }),
        PDF_RENDER_TIMEOUT_MS,
        'PDF rendering timed out'
      );
      uri = fileResult?.uri ?? null;
    } catch {
      // Fall back to the system print / Save-as-PDF spooler when direct file
      // rendering hits a WebView PrintDocumentAdapter error or stalls.
      await Print.printAsync({
        html,
        width: A4_WIDTH_PT,
        height: A4_HEIGHT_PT,
      });
      return;
    }

    if (!uri) {
      await Print.printAsync({
        html,
        width: A4_WIDTH_PT,
        height: A4_HEIGHT_PT,
      });
      return;
    }

    let canShare = false;
    try {
      canShare = await Sharing.isAvailableAsync();
    } catch {
      canShare = false;
    }

    if (canShare) {
      try {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Save or share your biodata',
          UTI: 'com.adobe.pdf',
        });
        return;
      } catch {
        // Fall back to system print / Save-as-PDF if Android Sharing fails
        // (e.g. a lingering SharingModule pending promise or FileProvider quirk).
      }
    }

    try {
      await Print.printAsync({ uri });
    } catch {
      await Print.printAsync({
        html,
        width: A4_WIDTH_PT,
        height: A4_HEIGHT_PT,
      });
    }
  } finally {
    setInFlight(false);
  }
}
