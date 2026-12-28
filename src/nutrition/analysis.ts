/** Shape of the server's POST /api/analyze answer. The AI only names foods; it never supplies numbers. */
export type QuestionTopic =
  | 'cooking_method'
  | 'oil_fat'
  | 'portion'
  | 'sauce'
  | 'hidden_ingredients'
  | 'ate_all';

export type DetectedItem = {
  nameEn: string;
  nameAr?: string;
  confidence: 'high' | 'medium' | 'low';
  /** visible = seen in the photo; inferred = probably present but not visible. */
  evidence: 'visible' | 'inferred';
  /** Relative hint only. Weights are never read from the photo. */
  portionHint: 'small' | 'medium' | 'large' | 'unknown';
  isCompositeDish: boolean;
  /** Only for a described (spoken) meal: grams worked out from the quantity the user said, e.g. "2 eggs". Editable in review. */
  grams?: number;
};

export type Uncertainty = { topic: QuestionTopic; itemNameEn?: string };

export type MealAnalysis = {
  imageQuality: 'clear' | 'unclear' | 'not_food';
  items: DetectedItem[];
  uncertainties: Uncertainty[];
};

export type AnalyzeResponse = { provider: string; analysis: MealAnalysis };

export type ServerErrorCode =
  | 'CONSENT_REQUIRED'
  | 'QUOTA_EXHAUSTED'
  | 'RATE_LIMITED'
  | 'LOCAL_RATE_LIMIT'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'AUTH_FAILED'
  | 'NO_KEY'
  | 'NO_MODEL'
  | 'MODEL_NOT_FOUND'
  | 'BAD_REQUEST'
  | 'BAD_MODEL_OUTPUT'
  | 'UPSTREAM_UNAVAILABLE'
  | 'IMAGE_TOO_LARGE'
  | 'BAD_IMAGE'
  | 'BAD_MIME'
  | 'BAD_AUDIO'
  | 'AUDIO_TOO_LARGE'
  | 'BAD_JSON'
  | 'INTERNAL';

/** `manualEntry` = the app should offer manual meal entry instead of retrying. */
export type ServerError = {
  error: { code: ServerErrorCode; message: string; retryAfterSec?: number; manualEntry?: boolean };
};
