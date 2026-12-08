import {
  ARTICLE_CATEGORIES_HREF,
  ARTICLE_MANAGEMENT_HREF,
  parseArticleManagementTab,
} from '@/app/dashboard/admin/articles/article-management-tabs';
import { describe, expect, it } from 'vitest';

describe('article management tabs', { tags: ['frontend'] }, () => {
  it('article management tabs', async () => {
    // 'opens the categories tab only for tab=categories'
    await (async () => {
      expect(parseArticleManagementTab('categories')).toBe('categories');
    })();

    // 'falls back to the articles tab for %s' (setiap baris data)
    for (const [rowIndex, row] of [
      null,
      undefined,
      '',
      'articles',
      'CATEGORIES',
      'unknown',
    ].entries()) {
      void rowIndex;
      await (async (value) => {
        expect(parseArticleManagementTab(value)).toBe('articles');
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'links the categories tab inside Article Management'
    await (async () => {
      expect(ARTICLE_MANAGEMENT_HREF).toBe('/dashboard/admin/articles');
      expect(ARTICLE_CATEGORIES_HREF).toBe(
        '/dashboard/admin/articles?tab=categories',
      );
    })();
  });
});
