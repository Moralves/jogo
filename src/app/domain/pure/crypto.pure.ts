export interface LetterFrequency {
  readonly letter: string;
  readonly count: number;
  readonly percent: number;
}

export interface OtpValidationResult {
  readonly valid: boolean;
  readonly reason: 'OK' | 'KEY_REUSED' | 'KEY_LENGTH_MISMATCH' | 'NON_BINARY_INPUT' | 'LOW_ENTROPY';
  readonly ciphertextBits: string;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function normalizeLetters(text: string): string {
  return text.toUpperCase().replace(/[^A-Z ]/g, '');
}

/**
 * Pure rotor-based substitution decryption inspired by electromechanical cipher machines.
 * Each letter position i uses rotor offset rotors[i % rotors.length] to shift backward.
 */
export function applyRotorDecryption(ciphertext: string, rotors: readonly [number, number, number]): string {
  const normalized = normalizeLetters(ciphertext);
  let letterIndex = 0;
  let result = '';

  for (const char of normalized) {
    if (char === ' ') {
      result += ' ';
      continue;
    }

    const alphaIdx = ALPHABET.indexOf(char);
    if (alphaIdx === -1) {
      continue;
    }

    const shift = ((rotors[letterIndex % 3] % 26) + 26) % 26;
    const decodedIdx = (alphaIdx - shift + 26) % 26;
    result += ALPHABET[decodedIdx];
    letterIndex += 1;
  }

  return result;
}

/**
 * Pure inverse encryption helper (useful for generating verified ciphertexts & unit tests).
 */
export function applyRotorEncryption(plaintext: string, rotors: readonly [number, number, number]): string {
  const normalized = normalizeLetters(plaintext);
  let letterIndex = 0;
  let result = '';

  for (const char of normalized) {
    if (char === ' ') {
      result += ' ';
      continue;
    }

    const alphaIdx = ALPHABET.indexOf(char);
    if (alphaIdx === -1) {
      continue;
    }

    const shift = ((rotors[letterIndex % 3] % 26) + 26) % 26;
    const encodedIdx = (alphaIdx + shift) % 26;
    result += ALPHABET[encodedIdx];
    letterIndex += 1;
  }

  return result;
}

/**
 * Computes sorted letter frequency statistics (immutable array) for cryptanalysis display.
 */
export function computeLetterFrequencies(text: string, topN = 6): readonly LetterFrequency[] {
  const onlyLetters = text.toUpperCase().replace(/[^A-Z]/g, '');
  if (onlyLetters.length === 0) {
    return [];
  }

  const counts = new Map<string, number>();
  for (const ch of onlyLetters) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([letter, count]) => ({
      letter,
      count,
      percent: Math.round((count / onlyLetters.length) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter))
    .slice(0, topN);
}

export function isBinaryString(value: string): boolean {
  return value.length > 0 && /^[01]+$/.test(value);
}

/**
 * Pure bitwise XOR on two binary strings (repeating shorter key if needed to show real vulnerability).
 */
export function xorBinaryStrings(messageBits: string, keyBits: string): string {
  if (!isBinaryString(messageBits) || !isBinaryString(keyBits)) {
    return '';
  }

  let output = '';
  for (let i = 0; i < messageBits.length; i += 1) {
    const mBit = messageBits[i] === '1' ? 1 : 0;
    const kBit = keyBits[i % keyBits.length] === '1' ? 1 : 0;
    output += String(mBit ^ kBit);
  }
  return output;
}

/**
 * Validates whether a One-Time Pad transmission satisfies Claude Shannon's (1949) perfect secrecy rules:
 * 1. Key must never be reused.
 * 2. Key length must be at least equal to message length.
 * 3. Key must not be trivial constant bits (all 0s or all 1s).
 */
export function validateOneTimePad(
  messageBits: string,
  keyBits: string,
  reusedKey: boolean
): OtpValidationResult {
  if (!isBinaryString(messageBits) || !isBinaryString(keyBits)) {
    return { valid: false, reason: 'NON_BINARY_INPUT', ciphertextBits: '' };
  }

  const ciphertextBits = xorBinaryStrings(messageBits, keyBits);

  if (reusedKey) {
    return { valid: false, reason: 'KEY_REUSED', ciphertextBits };
  }

  if (keyBits.length < messageBits.length) {
    return { valid: false, reason: 'KEY_LENGTH_MISMATCH', ciphertextBits };
  }

  const hasZero = keyBits.includes('0');
  const hasOne = keyBits.includes('1');
  if (!hasZero || !hasOne) {
    return { valid: false, reason: 'LOW_ENTROPY', ciphertextBits };
  }

  return { valid: true, reason: 'OK', ciphertextBits };
}
