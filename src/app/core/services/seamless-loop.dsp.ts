/**
 * Pure PCM DSP utility that builds a sample-accurate, click-free, phase-locked
 * seamless loop buffer from a decoded audio track.
 *
 * Output buffer layout:
 *   [0 .. introLen)            Original audio from trimStart up to (loopStart + period),
 *                              with a micro anti-click fade-in at sample 0.
 *   [introLen .. introLen + P) Exact P-sample loop region:
 *     - First X samples: raised-cosine crossfade from (loopStart + P + k) into (loopStart + k).
 *     - Remaining (P - X) samples: untouched original audio from (loopStart + X) to (loopStart + P).
 *
 * Because (introLen - 1) and (introLen + P - 1) both equal src[S + P - 1] and
 * (introLen) equals src[S + P] (since w(0) = 0), BOTH the intro->loop entry AND
 * the loopEnd->loopStart wrap are consecutive samples from the original recording:
 * zero click, zero encoder silence gap, and full natural reverb tail over beat 1.
 */

export interface SeamlessLoopSpec {
  /** Leading encoder-padding silence to trim from the decoded track (seconds). */
  readonly trimStartSec: number;
  /** Source offset where the crossfade overlap begins (seconds, >= trimStartSec). */
  readonly loopStartSec: number;
  /** Exact musical loop period in seconds. */
  readonly periodSec: number;
  /** Duration of the raised-cosine phase-locked crossfade window (seconds). */
  readonly crossfadeSec: number;
  /** Short anti-click fade-in applied at the trimmed start (seconds). */
  readonly introFadeInSec?: number;
}

export interface SeamlessLoopResult {
  readonly channels: readonly Float32Array[];
  readonly totalSamples: number;
  readonly loopStartSample: number;
  readonly loopEndSample: number;
  readonly loopStartSec: number;
  readonly loopEndSec: number;
}

const DEFAULT_INTRO_FADE_IN_SEC = 0.004;

export function buildSeamlessLoopChannels(
  sourceChannels: readonly Float32Array[],
  sampleRate: number,
  spec: SeamlessLoopSpec
): SeamlessLoopResult {
  if (sourceChannels.length === 0 || sampleRate <= 0) {
    return {
      channels: [],
      totalSamples: 0,
      loopStartSample: 0,
      loopEndSample: 0,
      loopStartSec: 0,
      loopEndSec: 0,
    };
  }

  const srcLen = sourceChannels[0].length;
  const trimStart = clampInt(Math.round(spec.trimStartSec * sampleRate), 0, Math.max(0, srcLen - 1));
  const S = clampInt(Math.round(spec.loopStartSec * sampleRate), trimStart, Math.max(0, srcLen - 1));
  const P = Math.round(spec.periodSec * sampleRate);
  const X = Math.max(0, Math.round(spec.crossfadeSec * sampleRate));

  // Graceful fallback if the audio file is shorter than the configured loop spec
  if (P <= 0 || S + P + X > srcLen || X >= P) {
    const fallbackLen = Math.max(0, srcLen - trimStart);
    const channels = sourceChannels.map((src) => {
      const out = new Float32Array(fallbackLen);
      out.set(src.subarray(trimStart, trimStart + fallbackLen), 0);
      applyIntroFadeIn(out, Math.round((spec.introFadeInSec ?? DEFAULT_INTRO_FADE_IN_SEC) * sampleRate));
      return out;
    });
    return {
      channels,
      totalSamples: fallbackLen,
      loopStartSample: 0,
      loopEndSample: fallbackLen,
      loopStartSec: 0,
      loopEndSec: fallbackLen / sampleRate,
    };
  }

  const introLen = S + P - trimStart;
  const totalSamples = introLen + P;
  const introFadeSamples = Math.min(
    introLen,
    Math.max(0, Math.round((spec.introFadeInSec ?? DEFAULT_INTRO_FADE_IN_SEC) * sampleRate))
  );

  // Precompute raised-cosine crossfade weights once for all channels
  const fadeWeights = new Float32Array(X);
  for (let k = 0; k < X; k++) {
    fadeWeights[k] = 0.5 * (1 - Math.cos((Math.PI * k) / X));
  }

  const channels = sourceChannels.map((src) => {
    const out = new Float32Array(totalSamples);

    // 1. Intro head: untouched original audio from trimStart up to (S + P)
    out.set(src.subarray(trimStart, S + P), 0);
    applyIntroFadeIn(out, introFadeSamples);

    // 2. Loop crossfade segment: morphs repeat-2 tail (S + P + k) into repeat-1 (S + k)
    for (let k = 0; k < X; k++) {
      const w = fadeWeights[k];
      out[introLen + k] = (1 - w) * src[S + P + k] + w * src[S + k];
    }

    // 3. Steady loop segment: untouched original audio from (S + X) to (S + P)
    out.set(src.subarray(S + X, S + P), introLen + X);

    return out;
  });

  return {
    channels,
    totalSamples,
    loopStartSample: introLen,
    loopEndSample: totalSamples,
    loopStartSec: introLen / sampleRate,
    loopEndSec: totalSamples / sampleRate,
  };
}

function applyIntroFadeIn(buffer: Float32Array, fadeSamples: number): void {
  const limit = Math.min(fadeSamples, buffer.length);
  for (let i = 0; i < limit; i++) {
    const w = 0.5 * (1 - Math.cos((Math.PI * i) / limit));
    buffer[i] *= w;
  }
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
