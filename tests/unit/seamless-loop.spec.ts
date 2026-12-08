import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeamlessLoopChannels,
  SeamlessLoopSpec,
} from '../../src/app/core/services/seamless-loop.dsp';

describe('SeamlessLoopDSP', () => {
  const SR = 1000; // 1 kHz synthetic rate for exact sample assertions

  function makePeriodicSine(durationSec: number, freqHz: number, leadSilenceSec: number): Float32Array {
    const total = Math.round(durationSec * SR);
    const silence = Math.round(leadSilenceSec * SR);
    const data = new Float32Array(total);
    for (let i = silence; i < total; i++) {
      data[i] = Math.sin((2 * Math.PI * freqHz * (i - silence)) / SR);
    }
    return data;
  }

  it('trims leading silence, preserves exact period, and keeps loop boundaries click-free', () => {
    // 10 Hz sine has exact integer cycles in 4.000 s (40 cycles), with 0.05 s leading silence
    const src = makePeriodicSine(6, 10, 0.05);
    const spec: SeamlessLoopSpec = {
      trimStartSec: 0.05,
      loopStartSec: 0.25,
      periodSec: 4,
      crossfadeSec: 0.5,
      introFadeInSec: 0.01,
    };

    const res = buildSeamlessLoopChannels([src], SR, spec);
    assert.equal(res.channels.length, 1);

    const out = res.channels[0];
    const loopLenSamples = res.loopEndSample - res.loopStartSample;
    assert.equal(loopLenSamples, 4000);
    assert.ok(Math.abs(res.loopEndSec - res.loopStartSec - 4) < 1e-12);

    // Sample 0 must be muted to 0 by the anti-click fade-in
    assert.equal(out[0], 0);

    // Adjacent samples across intro -> loop entry must match consecutive original samples
    const maxStepInSine = (2 * Math.PI * 10) / SR + 1e-4;
    const introToLoopJump = Math.abs(out[res.loopStartSample] - out[res.loopStartSample - 1]);
    assert.ok(introToLoopJump <= maxStepInSine, `intro->loop jump too large: ${introToLoopJump}`);

    // Adjacent samples across loopEnd -> loopStart wrap must match consecutive original samples
    const wrapJump = Math.abs(out[res.loopStartSample] - out[res.loopEndSample - 1]);
    assert.ok(wrapJump <= maxStepInSine, `loop wrap jump too large: ${wrapJump}`);

    // Inside a pure periodic wave, raised-cosine blend must match exact sine values
    const midXfade = res.loopStartSample + 250;
    const expectedMid = src[250 + 250];
    assert.ok(Math.abs(out[midXfade] - expectedMid) < 1e-5);
  });

  it('blends repeat-2 tail into repeat-1 smoothly across the crossfade window', () => {
    // Build a track where repeat 1 has amplitude 0.5 and repeat 2 has amplitude 0.9 (simulating reverb tail)
    const total = 6000;
    const src = new Float32Array(total);
    src.fill(0.5, 0, 4000);
    src.fill(0.9, 4000, 6000);

    const res = buildSeamlessLoopChannels([src], SR, {
      trimStartSec: 0,
      loopStartSec: 0.2,
      periodSec: 4,
      crossfadeSec: 0.4,
      introFadeInSec: 0,
    });

    const out = res.channels[0];
    // Right at loopStart (k=0, w=0), must equal repeat-2 tail (0.9), matching sample before loopStart (src[4199]=0.9)
    assert.ok(Math.abs(out[res.loopStartSample] - 0.9) < 1e-5);
    assert.ok(Math.abs(out[res.loopEndSample - 1] - 0.9) < 1e-5);

    // Halfway through crossfade (k=200, w=0.5), must equal midpoint 0.7
    assert.ok(Math.abs(out[res.loopStartSample + 200] - 0.7) < 1e-4);

    // After crossfade (k=400), must equal repeat-1 steady level 0.5
    assert.ok(Math.abs(out[res.loopStartSample + 400] - 0.5) < 1e-5);
  });

  it('falls back safely without throwing when source audio is shorter than the loop spec', () => {
    const shortSrc = new Float32Array(500).fill(0.25);
    const res = buildSeamlessLoopChannels([shortSrc], SR, {
      trimStartSec: 0.05,
      loopStartSec: 0.2,
      periodSec: 12,
      crossfadeSec: 0.4,
    });

    assert.equal(res.totalSamples, 450);
    assert.equal(res.loopStartSample, 0);
    assert.equal(res.loopEndSample, 450);
    assert.equal(res.channels[0][0], 0);
  });
});
