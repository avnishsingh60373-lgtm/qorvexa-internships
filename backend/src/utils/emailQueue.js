const { sendEmail } = require('../services/email');

const DEFAULT_CONCURRENCY = 3;
const DEFAULT_MAX_RETRIES = 2;
const MAX_QUEUE_SIZE = 2000;

class EmailQueue {
  constructor({ concurrency = DEFAULT_CONCURRENCY, maxRetries = DEFAULT_MAX_RETRIES } = {}) {
    this.concurrency = concurrency;
    this.maxRetries = maxRetries;
    this.queue = [];
    this.active = 0;
    this.processed = 0;
    this.sent = 0;
    this.failed = 0;
    this.retried = 0;
  }

  enqueue(mailOptions, { retries = this.maxRetries } = {}) {
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      return false;
    }
    this.queue.push({ mailOptions, attemptsLeft: retries + 1 });
    this._drain();
    return true;
  }

  _drain() {
    while (this.active < this.concurrency && this.queue.length > 0) {
      const job = this.queue.shift();
      this.active += 1;
      this._runJob(job).finally(() => {
        this.active -= 1;
        this._drain();
      });
    }
  }

  async _runJob(job) {
    try {
      const result = await sendEmail(job.mailOptions);
      if (result && (result.sent || result.dev)) {
        this.sent += 1;
        this.processed += 1;
        return;
      }
      throw new Error(result?.error || 'Email transport returned not-sent');
    } catch (err) {
      job.attemptsLeft -= 1;
      if (job.attemptsLeft > 0) {
        this.retried += 1;
        const delayMs = 800 * Math.pow(2, this.maxRetries - job.attemptsLeft);
        const timer = setTimeout(() => {
          this.queue.push(job);
          this._drain();
        }, delayMs);
        timer.unref?.();
      } else {
        this.failed += 1;
        this.processed += 1;
        console.warn('[EmailQueue] Job dropped after retries:', err?.message || 'unknown error');
      }
    }
  }

  stats() {
    return {
      queued: this.queue.length,
      active: this.active,
      processed: this.processed,
      sent: this.sent,
      retried: this.retried,
      failed: this.failed,
    };
  }
}

const emailQueue = new EmailQueue();

function enqueueEmail(mailOptions, opts) {
  return emailQueue.enqueue(mailOptions, opts);
}

function getEmailQueueStats() {
  return emailQueue.stats();
}

module.exports = { EmailQueue, emailQueue, enqueueEmail, getEmailQueueStats };
