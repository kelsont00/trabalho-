export const IMAGE_STYLES = ['Photorealistic', 'Cinematic', '3D Render', 'Anime', 'Digital Art', 'Fantasy', 'Minimalist', 'Watercolor', 'Illustration', 'Cyberpunk', 'Product Photography', 'Architecture', 'Portrait', 'Logo Concept'] as const;
export const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:2'] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

/** The image model renders square, landscape or portrait; other ratios use the nearest canvas. */
export function sizeForRatio(ratio: string): '1024x1024' | '1536x1024' | '1024x1536' {
  if (ratio === '9:16') return '1024x1536';
  if (ratio === '16:9' || ratio === '4:3' || ratio === '3:2') return '1536x1024';
  return '1024x1024';
}

export const PLAN_IMAGE_LIMITS = {
  starter: { perRequest: 2, perDay: 10 },
  pro: { perRequest: 4, perDay: 100 },
  enterprise: { perRequest: 4, perDay: 500 },
} as const;
export type PlanName = keyof typeof PLAN_IMAGE_LIMITS;

/** How many images may be made now, given the plan and today's usage. */
export function allowedImageCount(plan: string, requested: number, usedToday: number) {
  const limits = PLAN_IMAGE_LIMITS[(plan in PLAN_IMAGE_LIMITS ? plan : 'starter') as PlanName];
  const wanted = Math.max(1, Math.min(Math.floor(requested) || 1, limits.perRequest));
  return Math.max(0, Math.min(wanted, limits.perDay - usedToday));
}

export function buildImagePrompt(prompt: string, style?: string, ratio?: string) {
  const parts = [prompt.trim()];
  if (style && (IMAGE_STYLES as readonly string[]).includes(style)) parts.push(`Style: ${style}.`);
  if (ratio && ratio !== '1:1') parts.push(`Compose for a ${ratio} aspect ratio.`);
  return parts.join(' ');
}
