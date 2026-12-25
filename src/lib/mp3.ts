const KBPS_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const KBPS_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const RATES = [44100, 48000, 32000];

type Frame = { size: number; seconds: number; headerEnd: number };

/** Reads the MP3 (MPEG Layer III) frame header at `i`, or returns null if there isn't one. */
function readFrame(data: Uint8Array, i: number): Frame | null {
  if (i + 4 > data.length || data[i] !== 0xff || (data[i + 1] & 0xe0) !== 0xe0) return null;
  const version = (data[i + 1] >> 3) & 3; // 3 is MPEG 1, 2 is MPEG 2, 0 is MPEG 2.5
  const layer = (data[i + 1] >> 1) & 3;
  const bitrate = data[i + 2] >> 4;
  const rateIndex = (data[i + 2] >> 2) & 3;
  if (version === 1 || layer !== 1 || bitrate === 0 || bitrate === 15 || rateIndex === 3) return null;

  const v1 = version === 3;
  const rate = RATES[rateIndex] / (v1 ? 1 : version === 2 ? 2 : 4);
  const kbps = (v1 ? KBPS_V1 : KBPS_V2)[bitrate];
  const padding = (data[i + 2] >> 1) & 1;
  const mono = data[i + 3] >> 6 === 3;
  return {
    size: Math.floor(((v1 ? 144 : 72) * kbps * 1000) / rate) + padding,
    seconds: (v1 ? 1152 : 576) / rate,
    headerEnd: i + 4 + (v1 ? (mono ? 17 : 32) : mono ? 9 : 17),
  };
}

const isInfoFrame = (data: Uint8Array, at: number) => {
  const tag = String.fromCharCode(...data.subarray(at, at + 4));
  return tag === "Xing" || tag === "Info";
};

/**
 * Cuts an MP3 to its first `maxSeconds` without re-encoding it. It copies whole
 * frames, and leaves out tags and the frame that states the old length.
 */
export function trimMp3(data: Uint8Array, maxSeconds: number): Uint8Array {
  const kept: Uint8Array[] = [];
  let seconds = 0;
  let i = 0;
  while (i < data.length) {
    const frame = readFrame(data, i);
    if (!frame) {
      i++;
      continue;
    }
    const end = i + frame.size;
    // Two matching bytes can turn up inside a tag, so a frame must lead to another or end the file.
    const real = kept.length > 0 || end === data.length || readFrame(data, end) !== null;
    if (!real || end > data.length) {
      i++;
      continue;
    }
    if (!isInfoFrame(data, frame.headerEnd)) {
      if (seconds + frame.seconds > maxSeconds) break;
      kept.push(data.subarray(i, end));
      seconds += frame.seconds;
    }
    i = end;
  }

  const out = new Uint8Array(kept.reduce((n, f) => n + f.length, 0));
  let at = 0;
  for (const f of kept) {
    out.set(f, at);
    at += f.length;
  }
  return out;
}
