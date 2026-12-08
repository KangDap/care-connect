import { Prisma } from '@/generated/prisma/client';
import { ApiError } from '@/lib/error';
import { ArticleService } from '@/modules/article/article.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findArticles: vi.fn(),
  findArticleById: vi.fn(),
  createArticle: vi.fn(),
  updateArticle: vi.fn(),
  deleteArticle: vi.fn(),
  findCategoryById: vi.fn(),
  findCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  countArticlesByCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

vi.mock('@/modules/article/article.repositories', () => mocks);

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Constraint failed', {
    code,
    clientVersion: '7.8.0',
  });

const articleInput = {
  title: 'Mengenal Kecemasan',
  summary: 'Ringkasan',
  content: 'Isi artikel',
  categoryId: 1,
  ctaText: 'Ikuti Course',
  courseUrl: 'https://course.unpad.ac.id/kesehatan-mental',
  status: 'DRAFT' as const,
};

const category = { id: 1, name: 'Kesehatan Mental', description: null };

async function expectApiError(
  promise: Promise<unknown>,
  status: number,
  message?: string,
) {
  const error = await promise.then(
    () => {
      throw new Error('Expected promise to reject');
    },
    (err: unknown) => err,
  );

  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).status).toBe(status);
  if (message) expect((error as ApiError).message).toBe(message);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ArticleService reads', { tags: ['backend'] }, () => {
  it('ArticleService reads', async () => {
    // 'passes the query and publishedOnly flag to the repository'
    await (async () => {
      const query = { page: 1, limit: 10, search: 'cemas' };
      mocks.findArticles.mockResolvedValue({ items: [], total: 0 });

      await ArticleService.getArticles(query, true);

      expect(mocks.findArticles).toHaveBeenCalledWith(query, true);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'defaults publishedOnly to false for admin listing'
    await (async () => {
      const query = { page: 1, limit: 10 };
      mocks.findArticles.mockResolvedValue({ items: [], total: 0 });

      await ArticleService.getArticles(query);

      expect(mocks.findArticles).toHaveBeenCalledWith(query, false);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'returns an article by id'
    await (async () => {
      const article = { id: 5, ...articleInput };
      mocks.findArticleById.mockResolvedValue(article);

      const result = await ArticleService.getArticleById(5, true);

      expect(result).toEqual(article);
      expect(mocks.findArticleById).toHaveBeenCalledWith(5, true);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 404 when the article does not exist or is still a draft for public users'
    await (async () => {
      mocks.findArticleById.mockResolvedValue(null);

      await expectApiError(
        ArticleService.getArticleById(99, true),
        404,
        'Article not found',
      );
    })();
  });
});

describe('ArticleService.createArticle', { tags: ['backend'] }, () => {
  it('ArticleService.createArticle', async () => {
    // 'creates an article when the category exists'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.createArticle.mockResolvedValue({ id: 1, ...articleInput });

      const result = await ArticleService.createArticle(articleInput);

      expect(mocks.findCategoryById).toHaveBeenCalledWith(1);
      expect(mocks.createArticle).toHaveBeenCalledWith(articleInput);
      expect(result).toMatchObject({
        id: 1,
        courseUrl: articleInput.courseUrl,
      });
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 404 and does not write when the category does not exist'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(null);

      await expectApiError(
        ArticleService.createArticle(articleInput),
        404,
        'Article category not found',
      );
      expect(mocks.createArticle).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 409 when the category is deleted between validation and write (P2003)'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.createArticle.mockRejectedValue(prismaError('P2003'));

      await expectApiError(
        ArticleService.createArticle(articleInput),
        409,
        'Article category no longer exists',
      );
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'rethrows unknown (non-Prisma) errors unchanged'
    await (async () => {
      const unexpected = new Error('Database connection lost');
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.createArticle.mockRejectedValue(unexpected);

      await expect(ArticleService.createArticle(articleInput)).rejects.toBe(
        unexpected,
      );
    })();
  });
});

describe('ArticleService.updateArticle', { tags: ['backend'] }, () => {
  it('ArticleService.updateArticle', async () => {
    // 'skips the category check when categoryId is not being changed'
    await (async () => {
      mocks.updateArticle.mockResolvedValue({ id: 1, title: 'Baru' });

      await ArticleService.updateArticle(1, { title: 'Baru' });

      expect(mocks.findCategoryById).not.toHaveBeenCalled();
      expect(mocks.updateArticle).toHaveBeenCalledWith(1, { title: 'Baru' });
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'checks the new category when categoryId changes'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(null);

      await expectApiError(
        ArticleService.updateArticle(1, { categoryId: 7 }),
        404,
        'Article category not found',
      );
      expect(mocks.findCategoryById).toHaveBeenCalledWith(7);
      expect(mocks.updateArticle).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'publishes an article'
    await (async () => {
      mocks.updateArticle.mockResolvedValue({ id: 1, status: 'PUBLISHED' });

      const result = await ArticleService.updateArticle(1, {
        status: 'PUBLISHED',
      });

      expect(result).toMatchObject({ status: 'PUBLISHED' });
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 404 when the article does not exist (P2025)'
    await (async () => {
      mocks.updateArticle.mockRejectedValue(prismaError('P2025'));

      await expectApiError(
        ArticleService.updateArticle(999, { title: 'Baru' }),
        404,
        'Article or category not found',
      );
    })();
  });
});

describe('ArticleService.deleteArticle', { tags: ['backend'] }, () => {
  it('ArticleService.deleteArticle', async () => {
    // 'deletes an article and returns its id'
    await (async () => {
      mocks.deleteArticle.mockResolvedValue({ id: 3 });

      const result = await ArticleService.deleteArticle(3);

      expect(result).toEqual({ id: 3 });
      expect(mocks.deleteArticle).toHaveBeenCalledWith(3);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 404 when deleting a missing article (P2025)'
    await (async () => {
      mocks.deleteArticle.mockRejectedValue(prismaError('P2025'));

      await expectApiError(ArticleService.deleteArticle(999), 404);
    })();
  });
});

describe('ArticleService categories', { tags: ['backend'] }, () => {
  it('ArticleService categories', async () => {
    // 'returns all categories'
    await (async () => {
      mocks.findCategories.mockResolvedValue([category]);

      await expect(ArticleService.getCategories()).resolves.toEqual([category]);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 409 when creating a duplicate category name (P2002)'
    await (async () => {
      mocks.createCategory.mockRejectedValue(prismaError('P2002'));

      await expectApiError(
        ArticleService.createCategory({ name: 'Kesehatan Mental' }),
        409,
        'Article category name already exists',
      );
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 409 when renaming to an existing category name (P2002)'
    await (async () => {
      mocks.updateCategory.mockRejectedValue(prismaError('P2002'));

      await expectApiError(
        ArticleService.updateCategory(2, { name: 'Kesehatan Mental' }),
        409,
      );
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'deletes an unused category'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.countArticlesByCategory.mockResolvedValue(0);
      mocks.deleteCategory.mockResolvedValue(category);

      const result = await ArticleService.deleteCategory(1);

      expect(result).toEqual({ id: 1 });
      expect(mocks.deleteCategory).toHaveBeenCalledWith(1);
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 404 when deleting a missing category'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(null);

      await expectApiError(
        ArticleService.deleteCategory(99),
        404,
        'Article category not found',
      );
      expect(mocks.deleteCategory).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'refuses to delete a category that still has articles'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.countArticlesByCategory.mockResolvedValue(2);

      await expectApiError(
        ArticleService.deleteCategory(1),
        409,
        'Category is still used by articles. Reassign or delete those articles first.',
      );
      expect(mocks.deleteCategory).not.toHaveBeenCalled();
    })();

    // --- isolasi seperti test terpisah ---
    vi.clearAllMocks();
    await (async () => {
      vi.clearAllMocks();
    })();
    // 'throws 409 when an article is attached right before delete (P2003)'
    await (async () => {
      mocks.findCategoryById.mockResolvedValue(category);
      mocks.countArticlesByCategory.mockResolvedValue(0);
      mocks.deleteCategory.mockRejectedValue(prismaError('P2003'));

      await expectApiError(
        ArticleService.deleteCategory(1),
        409,
        'Category is still used by articles. Reassign or delete those articles first.',
      );
    })();
  });
});
