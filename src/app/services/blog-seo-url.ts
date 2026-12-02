/** Preferred public URL for a published article; this never navigates the visitor. */
export function blogArticleUrl(path: string, siteUrl: string): string {
    const locale = /^\/blog\/(pt|en|es)\/[^/]+$/.exec(path)?.[1];
    if (!locale) return siteUrl + path;
    const site = locale === 'pt' ? 'https://www.cricastudio.com.br' : 'https://www.cricastudio.com';
    return site + path;
}
