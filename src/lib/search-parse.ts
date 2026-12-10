// @ts-nocheck -- ported from the original app; database rows are loosely typed there
import type { SearchResult } from "@/lib/types";

export function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseGoogleResults(html: string): SearchResult[] {
  const results: SearchResult[] = [];
  const matches = html.matchAll(/<a href="(\/url\?q=|)(https?:\/\/[^&"]+)"[^>]*>[\s\S]{0,1800}?<h3[^>]*>([\s\S]*?)<\/h3>/gi);

  for (const match of matches) {
    const url = decodeURIComponent(match[2]);
    if (!url.startsWith("https://") && !url.startsWith("http://")) continue;
    const start = match.index || 0;
    const context = html.slice(start, start + 2500);
    const snippetMatch = context.match(/<div[^>]*>([^<]{40,700})<\/div>/i);
    const result = {
      title: decodeHtml(match[3]),
      url,
      snippet: decodeHtml(snippetMatch?.[1] || "Sem descrição disponível."),
    };
    if (!results.some((item) => item.url === result.url)) results.push(result);
    if (results.length >= 8) break;
  }

  return results;
}

export function parseGoogleImages(html: string): { url: string; alt: string }[] {
  const images: { url: string; alt: string }[] = [];
  const matches = html.matchAll(/<img[^>]+src="(https:\/\/encrypted-tbn[^\"]+)"[^>]*>/gi);
  for (const match of matches) {
    const tag = match[0];
    const altMatch = tag.match(/alt="([^"]*)"/i);
    const url = match[1].replace(/&amp;/g, "&");
    if (!images.some((image) => image.url === url)) {
      images.push({ url, alt: decodeHtml(altMatch?.[1] || "Imagem relacionada") });
    }
    if (images.length >= 8) break;
  }
  return images;
}

