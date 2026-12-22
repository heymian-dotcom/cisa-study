import { Mp3Encoder } from '@breezystack/lamejs';

/** 24 kHz mono 16-bit PCM to a small MP3 that every phone can play. */
export function mp3(pcm) {
  const samples = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + (pcm.length & ~1)));
  const coder = new Mp3Encoder(1, 24_000, 64), parts = [];
  for (let i = 0; i < samples.length; i += 1152) parts.push(Buffer.from(coder.encodeBuffer(samples.subarray(i, i + 1152))));
  parts.push(Buffer.from(coder.flush()));
  return Buffer.concat(parts);
}
