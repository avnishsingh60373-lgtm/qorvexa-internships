/**
 * Compact, zero-dependency Bloom filter using a Uint8Array bitset
 * and double hashing (FNV-1a + salted DJB2/Murmur-style finalizer).
 *
 * Guarantee: zero false negatives for items added via `add()`.
 * False positives occur at approximately `falsePositiveRate` when itemCount <= expectedItems.
 */
class BloomFilter {
  constructor({ expectedItems = 10000, falsePositiveRate = 0.01 } = {}) {
    const n = Math.max(64, Number(expectedItems) || 10000);
    const p = Math.min(0.2, Math.max(0.0001, Number(falsePositiveRate) || 0.01));

    const bitCount = Math.ceil((-n * Math.log(p)) / (Math.LN2 * Math.LN2));
    const hashCount = Math.max(2, Math.min(12, Math.round((bitCount / n) * Math.LN2)));

    this.expectedItems = n;
    this.bitCount = bitCount;
    this.hashCount = hashCount;
    this.byteSize = Math.ceil(bitCount / 8);
    this.bits = new Uint8Array(this.byteSize);
    this.itemCount = 0;
  }

  _hash1(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  _hash2(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i += 1) {
      h = ((h << 5) + h) ^ str.charCodeAt(i);
      h = Math.imul(h, 0x27d4eb2d);
    }
    // Ensure odd/non-zero step for full cycle across bitCount
    return ((h >>> 0) | 1) >>> 0;
  }

  _normalize(value) {
    return String(value ?? '').trim();
  }

  add(value) {
    const key = this._normalize(value);
    if (!key) return;
    const h1 = this._hash1(key);
    const h2 = this._hash2(key);
    for (let i = 0; i < this.hashCount; i += 1) {
      const bit = (h1 + Math.imul(i, h2)) >>> 0;
      const idx = bit % this.bitCount;
      this.bits[idx >> 3] |= 1 << (idx & 7);
    }
    this.itemCount += 1;
  }

  has(value) {
    const key = this._normalize(value);
    if (!key) return false;
    const h1 = this._hash1(key);
    const h2 = this._hash2(key);
    for (let i = 0; i < this.hashCount; i += 1) {
      const bit = (h1 + Math.imul(i, h2)) >>> 0;
      const idx = bit % this.bitCount;
      if ((this.bits[idx >> 3] & (1 << (idx & 7))) === 0) {
        return false;
      }
    }
    return true;
  }

  clear() {
    this.bits.fill(0);
    this.itemCount = 0;
  }

  stats() {
    return {
      expectedItems: this.expectedItems,
      itemCount: this.itemCount,
      bitCount: this.bitCount,
      hashCount: this.hashCount,
      memoryKB: Number((this.byteSize / 1024).toFixed(2)),
    };
  }
}

module.exports = { BloomFilter };
