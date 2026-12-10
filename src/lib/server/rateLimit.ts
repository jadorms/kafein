/**
 * Small in-memory fixed-window rate limiter.
 *
 * It is intentionally dependency-free and process-local: good enough for a
 * single-instance deployment and to blunt online guessing/brute-force attempts.
 * If the app is ever scaled horizontally this should move to a shared store.
 */

type Bucket = {
	count: number;
	resetAt: number;
};

const buckets = new Map<string, Bucket>();
const SWEEP_THRESHOLD = 5_000;

export type RateLimitResult = {
	allowed: boolean;
	remaining: number;
	retryAfterSeconds: number;
};

function sweep(now: number): void {
	if (buckets.size < SWEEP_THRESHOLD) return;

	for (const [key, bucket] of buckets) {
		if (now >= bucket.resetAt) buckets.delete(key);
	}
}

/**
 * Record an attempt for `key`. Returns whether the attempt is allowed.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
	const now = Date.now();
	sweep(now);

	const bucket = buckets.get(key);

	if (!bucket || now >= bucket.resetAt) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
	}

	if (bucket.count >= limit) {
		return {
			allowed: false,
			remaining: 0,
			retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
		};
	}

	bucket.count += 1;

	return {
		allowed: true,
		remaining: Math.max(0, limit - bucket.count),
		retryAfterSeconds: 0
	};
}

/** Clear the counter for `key` (for example after a successful sign-in). */
export function resetRateLimit(key: string): void {
	buckets.delete(key);
}

export function formatRetryAfter(seconds: number): string {
	if (seconds <= 60) return `${seconds} second${seconds === 1 ? '' : 's'}`;

	const minutes = Math.ceil(seconds / 60);
	return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}
