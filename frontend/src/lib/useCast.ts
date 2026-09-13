/**
 * Hook para integrar o Google Cast (Chromecast) com o player.
 * Permite enviar vídeos diretamente para uma TV via Chromecast.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

interface CastState {
  available: boolean;
  connected: boolean;
  deviceName: string | null;
  casting: boolean;
}

// Extend window for Cast SDK types
declare global {
  interface Window {
    __onGCastApiAvailable?: (isAvailable: boolean) => void;
    cast?: {
      framework: {
        CastContext: {
          getInstance: () => CastContext;
        };
        CastContextEventType: { SESSION_STATE_CHANGED: string };
        SessionState: {
          SESSION_STARTED: string;
          SESSION_RESUMED: string;
          SESSION_ENDED: string;
        };
        RemotePlayerEventType: { ANY_CHANGE: string };
        RemotePlayer: new () => RemotePlayer;
        RemotePlayerController: new (player: RemotePlayer) => RemotePlayerController;
      };
    };
    chrome?: {
      cast: {
        media: {
          MediaInfo: new (contentId: string, contentType: string) => MediaInfo;
          GenericMediaMetadata: new () => GenericMediaMetadata;
          LoadRequest: new (mediaInfo: MediaInfo) => LoadRequest;
        };
        AutoJoinPolicy: { ORIGIN_SCOPED: string };
      };
    };
  }
}

interface CastContext {
  setOptions: (options: Record<string, unknown>) => void;
  requestSession: () => Promise<void>;
  getCurrentSession: () => CastSession | null;
  addEventListener: (type: string, listener: (event: { sessionState: string }) => void) => void;
  removeEventListener: (type: string, listener: (event: { sessionState: string }) => void) => void;
}

interface CastSession {
  loadMedia: (request: LoadRequest) => Promise<void>;
  getSessionObj: () => { receiver: { friendlyName: string } };
  endSession: (stopCasting: boolean) => void;
}

interface MediaInfo {
  metadata: GenericMediaMetadata | null;
}

interface GenericMediaMetadata {
  title: string;
  subtitle: string;
  images: Array<{ url: string }>;
}

interface LoadRequest {
  autoplay: boolean;
  currentTime: number;
}

interface RemotePlayer {
  isConnected: boolean;
}

interface RemotePlayerController {
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

const CAST_APP_ID = 'CC1AD845'; // Default media receiver

export function useCast() {
  const [state, setState] = useState<CastState>({
    available: false,
    connected: false,
    deviceName: null,
    casting: false,
  });

  const contextRef = useRef<CastContext | null>(null);
  const listenerRef = useRef<((event: { sessionState: string }) => void) | null>(null);

  useEffect(() => {
    const initCast = (isAvailable: boolean) => {
      if (!isAvailable || !window.cast || !window.chrome?.cast) return;

      const context = window.cast.framework.CastContext.getInstance();
      context.setOptions({
        receiverApplicationId: CAST_APP_ID,
        autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
      });

      contextRef.current = context;

      const onSessionStateChanged = (event: { sessionState: string }) => {
        const fw = window.cast!.framework;
        const session = context.getCurrentSession();

        if (
          event.sessionState === fw.SessionState.SESSION_STARTED ||
          event.sessionState === fw.SessionState.SESSION_RESUMED
        ) {
          setState({
            available: true,
            connected: true,
            deviceName: session?.getSessionObj()?.receiver?.friendlyName ?? 'TV',
            casting: false,
          });
        } else if (event.sessionState === fw.SessionState.SESSION_ENDED) {
          setState((prev) => ({
            ...prev,
            connected: false,
            deviceName: null,
            casting: false,
          }));
        }
      };

      listenerRef.current = onSessionStateChanged;
      context.addEventListener(
        window.cast.framework.CastContextEventType.SESSION_STATE_CHANGED,
        onSessionStateChanged,
      );

      setState((prev) => ({ ...prev, available: true }));
    };

    // The Cast SDK calls this when ready
    window.__onGCastApiAvailable = initCast;

    // If already loaded
    if (window.cast?.framework) {
      initCast(true);
    }

    return () => {
      if (contextRef.current && listenerRef.current && window.cast) {
        contextRef.current.removeEventListener(
          window.cast.framework.CastContextEventType.SESSION_STATE_CHANGED,
          listenerRef.current,
        );
      }
    };
  }, []);

  const requestSession = useCallback(async () => {
    if (!contextRef.current) return;
    try {
      await contextRef.current.requestSession();
    } catch {
      // User cancelled or error
    }
  }, []);

  const castMedia = useCallback(
    async (url: string, title: string, subtitle?: string, posterUrl?: string) => {
      const session = contextRef.current?.getCurrentSession();
      if (!session || !window.chrome?.cast) return;

      const mediaInfo = new window.chrome.cast.media.MediaInfo(url, 'video/mp4');
      const metadata = new window.chrome.cast.media.GenericMediaMetadata();
      metadata.title = title;
      metadata.subtitle = subtitle ?? '';
      if (posterUrl) {
        metadata.images = [{ url: posterUrl }];
      }
      mediaInfo.metadata = metadata;

      const request = new window.chrome.cast.media.LoadRequest(mediaInfo);
      request.autoplay = true;
      request.currentTime = 0;

      setState((prev) => ({ ...prev, casting: true }));

      try {
        await session.loadMedia(request);
      } catch {
        setState((prev) => ({ ...prev, casting: false }));
      }
    },
    [],
  );

  const stopCasting = useCallback(() => {
    const session = contextRef.current?.getCurrentSession();
    if (session) {
      session.endSession(true);
    }
  }, []);

  return { ...state, requestSession, castMedia, stopCasting };
}
