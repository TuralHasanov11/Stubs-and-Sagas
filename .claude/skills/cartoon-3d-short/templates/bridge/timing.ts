// PLACEHOLDER. Replace it with the real word timings before the first still:
//   python scripts/caption_video.py align <voice.wav> <voice/script.json> src/videos/<name>/timing.ts
// Captions.tsx stops the render while this list is empty, so a video cannot be made without captions by accident.
export type SWord = { w: string; seg: number; s: number; e: number };
export const SW: SWord[] = [];
export const VOICE_END = 0;
