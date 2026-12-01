import { useSyncExternalStore } from 'react';
import { ttsService } from './ttsService';

/** true mientras suena el audio lanzado con esa clave; sirve para que el botón pase a «Detener». */
export function useTtsPlaying(key: string): boolean {
  return useSyncExternalStore(ttsService.subscribe, () => ttsService.getPlayingKey() === key, () => false);
}

/** Clave del audio que suena ahora en cualquier parte de la app. */
export function useTtsPlayingKey(): string | null {
  return useSyncExternalStore(ttsService.subscribe, ttsService.getPlayingKey, () => null);
}
