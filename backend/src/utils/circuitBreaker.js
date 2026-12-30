class CircuitBreaker {
  constructor(name, { failureThreshold = 4, cooldownMs = 30000 } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.cooldownMs = cooldownMs;
    this.failures = 0;
    this.openUntil = 0;
  }

  isOpen() {
    return Date.now() < this.openUntil;
  }

  recordSuccess() {
    this.failures = 0;
    this.openUntil = 0;
  }

  recordFailure() {
    this.failures += 1;
    if (this.failures >= this.failureThreshold) {
      this.openUntil = Date.now() + this.cooldownMs;
    }
  }

  status() {
    return {
      name: this.name,
      state: this.isOpen() ? 'OPEN' : 'CLOSED',
      failures: this.failures,
      openUntil: this.openUntil ? new Date(this.openUntil).toISOString() : null,
    };
  }
}

module.exports = CircuitBreaker;
