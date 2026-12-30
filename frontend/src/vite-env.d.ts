/// <reference types="vite/client" />

interface AndroidCastBridge {
  isAndroid: () => boolean;
  isTv: () => boolean;
  openVideoOnReceiver: (url: string, title: string) => void;
}

interface Window {
  AndroidCast?: AndroidCastBridge;
}
