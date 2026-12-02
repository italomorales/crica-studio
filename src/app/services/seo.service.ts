import { Injectable, inject, effect } from '@angular/core';
import { language, translate } from './language';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import type { Product } from '../data/models';
import { productPath } from './product-url';
import { publicSiteUrl } from './site-market';
import { siteTitle } from './seo-title';
import { blogArticleUrl } from './blog-seo-url';

const SITE_URL = publicSiteUrl();

type PageSeo = {
    title: string;
    description: string;
    path: string;
    indexable?: boolean;
};

const DEFAULT_PAGE: PageSeo = {
    title: 'Canecas e Bottons Personalizados | Crica Studio',
    description:
        'Conheça canecas e bottons personalizados da Crica Studio para pessoas, empresas, eventos e pedidos em quantidade.',
    path: '/loja',
};

const PAGES: Record<string, PageSeo> = {
    '/': {
        title: 'Canecas e Bottons Personalizados | Crica Studio',
        description: 'Descubra presentes personalizados, histórias que inspiram, vitrines e fornecedores para dar forma às suas ideias. Conheça o universo Crica Studio.',
        path: '/',
    },
    '/loja': DEFAULT_PAGE,
    '/fornecedores': {
        title: 'Máquinas de Bottons e Canecas para Personalizar | Crica Studio',
        description:
            'Confira indicações de canecas para personalizar, máquinas de fazer bottons e materiais para sua produção.',
        path: '/fornecedores',
    },
    '/vitrine': {
        title: 'Vitrines da Crica Studio — Produtos Personalizados | Crica Studio',
        description:
            'Encontre os produtos personalizados da Crica Studio nas plataformas parceiras de sua preferência.',
        path: '/vitrine',
    },
    '/login': {
        title: 'Entrar | Crica Studio',
        description: 'Acesso à administração da Crica Studio.',
        path: '/login',
        indexable: false,
    },
};

@Injectable({ providedIn: 'root' })
export class SeoService {
    private readonly router = inject(Router);
    private readonly title = inject(Title);
    private readonly meta = inject(Meta);
    private product?: Product;

    constructor() {
        effect(() => {
            language();
            this.update(this.router.url);
        });
        this.update(this.router.url);
        this.router.events
            .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
            .subscribe((event) => this.update(event.urlAfterRedirects));
    }

    setBlog(
        title: string,
        description: string,
        path: string,
        image?: string,
        versions?: Record<string, { slug: string; status: string }>,
        schema?: Record<string, unknown>,
    ) {
        this.apply({ title: siteTitle(title), description, path }, image);
        this.setProperty('og:type', versions ? 'article' : 'website');
        document.querySelectorAll('link[data-blog-alternate]').forEach((e) => e.remove());
        for (const [locale, v] of Object.entries(versions || {}))
            if (v.status === 'published') {
                const link = document.createElement('link');
                link.rel = 'alternate';
                link.hreflang = locale;
                link.href = blogArticleUrl('/blog/' + locale + '/' + v.slug, SITE_URL);
                link.dataset['blogAlternate'] = 'true';
                document.head.append(link);
            }
        document.getElementById('blog-article-schema')?.remove();
        if (schema) {
            const script = document.createElement('script');
            script.id = 'blog-article-schema';
            script.type = 'application/ld+json';
            script.textContent = JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Article',
                ...schema,
                mainEntityOfPage: blogArticleUrl(path, SITE_URL),
            });
            document.head.append(script);
        }
    }
    setProduct(product: Product) {
        this.product = product;
        const page: PageSeo = {
            title: `${product.name} | Crica Studio`,
            description: product.fullDescription || product.description,
            path: productPath(product),
        };
        this.apply(page, product.images[0]);
    }

    private update(url: string) {
        const path = '/' + url.split(/[?#]/)[0].replace(/^\/+/, '');
        if (!path.startsWith('/blog/')) {
            document.getElementById('blog-article-schema')?.remove();
            document.querySelectorAll('link[data-blog-alternate]').forEach((e) => e.remove());
        }
        document.documentElement.lang =
            path.startsWith('/admin') || path === '/login'
                ? 'pt-BR'
                : language() === 'pt'
                  ? 'pt-BR'
                  : language();
        if (this.product && path === productPath(this.product)) {
            this.setProduct(this.product);
            return;
        }
        this.product = undefined;
        const page = path.startsWith('/admin')
            ? {
                  title: 'Administração | Crica Studio',
                  description: 'Área administrativa da Crica Studio.',
                  path,
                  indexable: false,
              }
            : path.startsWith('/blog')
              ? {
                    title: 'Crica News | Crica Studio',
                    description: 'Inspiração e histórias da Crica Studio.',
                    path,
                    indexable: url.includes('preview=1') ? false : true,
                }
              : (PAGES[path] ?? { title: 'Página não encontrada | Crica Studio', description: 'Esta página não foi encontrada.', path, indexable: false });
        this.apply(
            page.indexable === false
                ? page
                : {
                      ...page,
                      title: translate(page.title.split(' | ')[0]) + ' | Crica Studio',
                      description: translate(page.description),
                  },
        );
    }

    private apply(page: PageSeo, image?: string) {
        // Do not change metadata for preview URLs: they are not public articles.
        const canonical = page.indexable === false ? SITE_URL + page.path : blogArticleUrl(page.path, SITE_URL);
        const robots = page.indexable === false ? 'noindex,nofollow' : 'index,follow';

        this.title.setTitle(page.title);
        this.setName('description', page.description);
        this.setName('robots', robots);
        this.setProperty('og:type', 'website');
        this.setProperty(
            'og:locale',
            language() === 'pt' ? 'pt_BR' : language() === 'en' ? 'en_US' : 'es_ES',
        );
        this.setProperty('og:site_name', 'Crica Studio');
        this.setProperty('og:title', page.title);
        this.setProperty('og:description', page.description);
        this.setProperty('og:url', canonical);
        this.setProperty(
            'og:image',
            image?.startsWith('http') ? image : `${SITE_URL}${image || '/assets/home-atelier-canecas-bottons-v3.webp'}`,
        );
        this.setName('twitter:card', 'summary_large_image');

        let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (!link) {
            link = document.createElement('link');
            link.rel = 'canonical';
            document.head.append(link);
        }
        link.href = canonical;
    }

    private setName(name: string, content: string) {
        this.meta.updateTag({ name, content }, `name='${name}'`);
    }

    private setProperty(property: string, content: string) {
        this.meta.updateTag({ property, content }, `property='${property}'`);
    }
}
