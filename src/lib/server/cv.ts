import { env } from '$env/dynamic/private';

/**
 * Computer-vision bridge for the SCG photo step.
 *
 * The YOLO model itself is not bundled with this repository. Point
 * CV_SERVICE_URL at an inference service (for example a small Python
 * `ultralytics`/ONNX server) that accepts:
 *
 *   POST { image: string (data URL), confidence: number, iou: number, imgsz: number }
 *
 * and answers with either `{ detections: [...] }`, `{ results: [...] }` or a
 * bare array. Each detection needs a `label`/`class` and a `confidence`, and
 * may include a `box`/`bbox` of [x1, y1, x2, y2].
 *
 * When no service is configured the API reports `available: false` instead of
 * inventing detections, so the manual form keeps working.
 */

export type CvDetection = {
	label: string;
	confidence: number;
	box?: number[];
};

export type CvProperties = {
	mold: boolean;
	foreignMaterials: string[];
	coffeeGrounds: boolean;
};

export type CvSuggestions = {
	contamination: string[];
	materials: string[];
};

export type CvAnalysis = {
	available: boolean;
	model: string;
	detections: CvDetection[];
	properties: CvProperties;
	suggestions: CvSuggestions;
	reason?: string;
};

type CacheEntry = { expiresAt: number; value: CvAnalysis };

const cache = new Map<string, CacheEntry>();

function numberFromEnv(value: string | undefined, fallback: number): number {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : fallback;
}

function config() {
	return {
		serviceUrl: env.CV_SERVICE_URL?.replace(/\/+$/, '') ?? '',
		model: env.CV_MODEL_NAME ?? 'YOLOv26m',
		confidence: numberFromEnv(env.CV_CONFIDENCE, 0.35),
		iou: numberFromEnv(env.CV_IOU, 0.45),
		imageSize: Math.round(numberFromEnv(env.CV_IMAGE_SIZE, 640)),
		cacheTtlSeconds: numberFromEnv(env.CV_CACHE_TTL_SECONDS, 600)
	};
}

export function cvIsConfigured(): boolean {
	return config().serviceUrl.length > 0;
}

export function getCvStatus() {
	const cfg = config();
	return {
		configured: cfg.serviceUrl.length > 0,
		model: cfg.model,
		confidence: cfg.confidence,
		iou: cfg.iou,
		imageSize: cfg.imageSize,
		cacheTtlSeconds: cfg.cacheTtlSeconds
	};
}

async function sha256(value: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, '0'))
		.join('');
}

function emptyAnalysis(reason?: string): CvAnalysis {
	const cfg = config();
	return {
		available: false,
		model: cfg.model,
		detections: [],
		properties: { mold: false, foreignMaterials: [], coffeeGrounds: false },
		suggestions: { contamination: [], materials: [] },
		reason
	};
}

function asDetectionArray(payload: unknown): CvDetection[] {
	if (Array.isArray(payload)) return payload as CvDetection[];
	if (!payload || typeof payload !== 'object') return [];

	const record = payload as Record<string, unknown>;
	const candidates = record.detections ?? record.results ?? record.predictions;
	return Array.isArray(candidates) ? (candidates as CvDetection[]) : [];
}

function normalizeDetection(raw: unknown): CvDetection | null {
	if (!raw || typeof raw !== 'object') return null;
	const record = raw as Record<string, unknown>;
	const label = String(record.label ?? record.class ?? record.name ?? '').trim();
	const confidence = Number(record.confidence ?? record.score ?? 0);

	if (!label || !Number.isFinite(confidence)) return null;

	const box = record.box ?? record.bbox ?? record.xyxy;
	return {
		label,
		confidence: Math.max(0, Math.min(1, confidence)),
		...(Array.isArray(box) ? { box: box.map(Number) } : {})
	};
}

function deriveProperties(detections: CvDetection[]) {
	const labels = detections.map((detection) => detection.label.toLowerCase());

	const mold = labels.some((label) => label.includes('mold') || label.includes('mould'));
	const coffeeGrounds = labels.some(
		(label) => label.includes('coffee') || label.includes('ground') || label.includes('scg')
	);

	const foreign = new Set<string>();
	for (const [index, label] of labels.entries()) {
		if (/plastic|metal|glass|stone|paper|foreign|contamin|trash|waste/.test(label)) {
			foreign.add(detections[index].label);
		}
	}

	const materials: string[] = [];
	if (labels.some((label) => label.includes('sawdust'))) materials.push('Sawdust');
	if (labels.some((label) => label.includes('paper'))) materials.push('Paper Pulp');

	const contamination: string[] = [];
	if (mold) contamination.push('Mold');
	if (foreign.size > 0) contamination.push('Foreign Materials');

	return {
		properties: {
			mold,
			foreignMaterials: [...foreign],
			coffeeGrounds
		} satisfies CvProperties,
		suggestions: {
			contamination,
			materials
		} satisfies CvSuggestions
	};
}

export async function analyzeScgImage(imageDataUrl: string): Promise<CvAnalysis> {
	const cfg = config();

	if (!cfg.serviceUrl) {
		return emptyAnalysis(
			'Computer vision is not configured. Set CV_SERVICE_URL to a YOLO inference endpoint to enable photo analysis.'
		);
	}

	const cacheKey = `${cfg.model}:${cfg.confidence}:${cfg.iou}:${await sha256(imageDataUrl)}`;
	const cached = cache.get(cacheKey);
	if (cached && cached.expiresAt > Date.now()) {
		return cached.value;
	}

	try {
		const response = await fetch(`${cfg.serviceUrl}/predict`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				image: imageDataUrl,
				confidence: cfg.confidence,
				iou: cfg.iou,
				imgsz: cfg.imageSize
			}),
			signal: AbortSignal.timeout(20_000)
		});

		if (!response.ok) {
			return emptyAnalysis(
				`The computer vision service responded with ${response.status}. Check CV_SERVICE_URL.`
			);
		}

		const payload = await response.json();
		const detections = asDetectionArray(payload)
			.map(normalizeDetection)
			.filter((detection): detection is CvDetection => detection !== null)
			.sort((a, b) => b.confidence - a.confidence);

		const { properties, suggestions } = deriveProperties(detections);

		const analysis: CvAnalysis = {
			available: true,
			model: String((payload as Record<string, unknown>)?.model ?? cfg.model),
			detections,
			properties,
			suggestions
		};

		if (cfg.cacheTtlSeconds > 0) {
			cache.set(cacheKey, {
				expiresAt: Date.now() + cfg.cacheTtlSeconds * 1000,
				value: analysis
			});
		}

		return analysis;
	} catch (error) {
		console.error('Computer vision request failed:', error);
		return emptyAnalysis(
			'The computer vision service could not be reached. Check CV_SERVICE_URL and try again.'
		);
	}
}
