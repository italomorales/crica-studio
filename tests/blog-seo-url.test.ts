import test from 'node:test';
import assert from 'node:assert/strict';
import { blogArticleUrl } from '../src/app/services/blog-seo-url.ts';

test('selects one preferred public origin per article language on both domains', () => {
    for (const origin of ['https://www.cricastudio.com', 'https://www.cricastudio.com.br']) {
        assert.equal(blogArticleUrl('/blog/pt/historia', origin), 'https://www.cricastudio.com.br/blog/pt/historia');
        assert.equal(blogArticleUrl('/blog/en/story', origin), 'https://www.cricastudio.com/blog/en/story');
        assert.equal(blogArticleUrl('/blog/es/historia', origin), 'https://www.cricastudio.com/blog/es/historia');
        for (const path of ['/', '/loja/chaveiro', '/fornecedores', '/blog', '/blog/fr/article'])
            assert.equal(blogArticleUrl(path, origin), origin + path);
    }
});
