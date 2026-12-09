import { ApiError } from '@/lib/error';
import { ArticleSchema } from '@/modules/article/article.schema';
import { describe, expect, it } from 'vitest';

const validArticle = {
  title: 'Mengenal Kecemasan pada Mahasiswa',
  summary: 'Ringkasan singkat tentang kecemasan.',
  content: 'Isi artikel lengkap tentang kecemasan dan cara mengelolanya.',
  categoryId: 1,
  ctaText: 'Ikuti Course',
  courseUrl: 'https://course.unpad.ac.id/kesehatan-mental',
};

function expectBadRequest(fn: () => unknown, field?: string) {
  let caught: unknown;
  try {
    fn();
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(ApiError);
  const apiError = caught as ApiError;
  expect(apiError.status).toBe(400);
  expect(apiError.message).toBe('Invalid article data');

  if (field) {
    expect(apiError.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  }
}

describe('ArticleSchema.validateCreateArticle', { tags: ['backend'] }, () => {
  it('ArticleSchema.validateCreateArticle', async () => {
    // 'accepts a valid article and defaults status to DRAFT'
    await (async () => {
      const result = ArticleSchema.validateCreateArticle(validArticle);

      expect(result.status).toBe('DRAFT');
      expect(result.courseUrl).toBe(validArticle.courseUrl);
    })();

    // 'trims whitespace from text fields and courseUrl'
    await (async () => {
      const result = ArticleSchema.validateCreateArticle({
        ...validArticle,
        title: '   Judul Artikel   ',
        courseUrl: '  https://course.unpad.ac.id/a  ',
      });

      expect(result.title).toBe('Judul Artikel');
      expect(result.courseUrl).toBe('https://course.unpad.ac.id/a');
    })();

    // 'accepts null imageUrl'
    await (async () => {
      const result = ArticleSchema.validateCreateArticle({
        ...validArticle,
        imageUrl: null,
      });

      expect(result.imageUrl).toBeNull();
    })();

    // 'rejects an article without courseUrl'
    await (async () => {
      const { courseUrl: _omit, ...withoutCourse } = validArticle;
      void _omit;

      expectBadRequest(
        () => ArticleSchema.validateCreateArticle(withoutCourse),
        'courseUrl',
      );
    })();

    // 'rejects courseUrl with %s' (setiap baris data)
    for (const [rowIndex, row] of [
      ['not a url', 'bukan-url'],
      ['ftp protocol', 'ftp://course.unpad.ac.id/file'],
      ['javascript protocol', 'javascript:alert(1)'],
      ['embedded credentials', 'https://user:pass@course.unpad.ac.id'],
      ['empty string', ''],
    ].entries()) {
      void rowIndex;
      await (async (_label, courseUrl) => {
        expectBadRequest(
          () =>
            ArticleSchema.validateCreateArticle({ ...validArticle, courseUrl }),
          'courseUrl',
        );
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects an empty (whitespace-only) title'
    await (async () => {
      expectBadRequest(
        () =>
          ArticleSchema.validateCreateArticle({
            ...validArticle,
            title: '   ',
          }),
        'title',
      );
    })();

    // 'rejects a title longer than 255 characters'
    await (async () => {
      expectBadRequest(
        () =>
          ArticleSchema.validateCreateArticle({
            ...validArticle,
            title: 'a'.repeat(256),
          }),
        'title',
      );
    })();

    // 'rejects invalid categoryId %s' (setiap baris data)
    for (const [rowIndex, row] of [0, -1, 1.5].entries()) {
      void rowIndex;
      await (async (categoryId) => {
        expectBadRequest(
          () =>
            ArticleSchema.validateCreateArticle({
              ...validArticle,
              categoryId,
            }),
          'categoryId',
        );
      })(...(Array.isArray(row) ? row : [row]));
    }

    // 'rejects an unknown status'
    await (async () => {
      expectBadRequest(
        () =>
          ArticleSchema.validateCreateArticle({
            ...validArticle,
            status: 'ARCHIVED',
          }),
        'status',
      );
    })();

    // 'rejects unknown fields because the schema is strict'
    await (async () => {
      expectBadRequest(() =>
        ArticleSchema.validateCreateArticle({
          ...validArticle,
          authorId: 'injected',
        }),
      );
    })();
  });
});

describe('ArticleSchema.validateUpdateArticle', { tags: ['backend'] }, () => {
  it('ArticleSchema.validateUpdateArticle', async () => {
    // 'accepts a partial update'
    await (async () => {
      const result = ArticleSchema.validateUpdateArticle({
        status: 'PUBLISHED',
      });

      expect(result).toEqual({ status: 'PUBLISHED' });
    })();

    // 'does not add a default status on update'
    await (async () => {
      const result = ArticleSchema.validateUpdateArticle({
        title: 'Judul Baru',
      });

      expect(result.status).toBeUndefined();
    })();

    // 'rejects an empty update body'
    await (async () => {
      expectBadRequest(() => ArticleSchema.validateUpdateArticle({}));
    })();

    // 'still validates courseUrl on update'
    await (async () => {
      expectBadRequest(
        () => ArticleSchema.validateUpdateArticle({ courseUrl: 'bukan-url' }),
        'courseUrl',
      );
    })();
  });
});

describe('ArticleSchema category validation', { tags: ['backend'] }, () => {
  it('ArticleSchema category validation', async () => {
    // 'accepts a category with a null description'
    await (async () => {
      const result = ArticleSchema.validateCreateCategory({
        name: 'Kesehatan Mental',
        description: null,
      });

      expect(result).toEqual({ name: 'Kesehatan Mental', description: null });
    })();

    // 'rejects a category with an empty name'
    await (async () => {
      expectBadRequest(
        () => ArticleSchema.validateCreateCategory({ name: '  ' }),
        'name',
      );
    })();

    // 'rejects a category name longer than 100 characters'
    await (async () => {
      expectBadRequest(
        () => ArticleSchema.validateCreateCategory({ name: 'a'.repeat(101) }),
        'name',
      );
    })();

    // 'rejects an empty category update'
    await (async () => {
      expectBadRequest(() => ArticleSchema.validateUpdateCategory({}));
    })();
  });
});

describe('ArticleSchema.validateId', { tags: ['backend'] }, () => {
  it('ArticleSchema.validateId', async () => {
    // 'parses a positive numeric id'
    await (async () => {
      expect(ArticleSchema.validateId('12')).toBe(12);
    })();

    // 'rejects invalid id %s' (setiap baris data)
    for (const [rowIndex, row] of [
      '0',
      '-1',
      'abc',
      '01',
      '1.5',
      '2147483648',
    ].entries()) {
      void rowIndex;
      await (async (value) => {
        expectBadRequest(() => ArticleSchema.validateId(value));
      })(...(Array.isArray(row) ? row : [row]));
    }
  });
});

describe('ArticleSchema.validateQuery', { tags: ['backend'] }, () => {
  it('ArticleSchema.validateQuery', async () => {
    // 'applies default page and limit'
    await (async () => {
      const result = ArticleSchema.validateQuery(new URLSearchParams());

      expect(result).toMatchObject({ page: 1, limit: 10 });
    })();

    // 'parses categoryId and search'
    await (async () => {
      const result = ArticleSchema.validateQuery(
        new URLSearchParams({ categoryId: '3', search: '  cemas  ' }),
      );

      expect(result).toMatchObject({ categoryId: 3, search: 'cemas' });
    })();

    // 'rejects limit above 100'
    await (async () => {
      expectBadRequest(() =>
        ArticleSchema.validateQuery(new URLSearchParams({ limit: '101' })),
      );
    })();

    // 'ignores the status filter on public queries so drafts cannot be requested'
    await (async () => {
      const result = ArticleSchema.validateQuery(
        new URLSearchParams({ status: 'DRAFT' }),
      );

      expect(result).not.toHaveProperty('status');
    })();

    // 'accepts the status filter on admin queries'
    await (async () => {
      const result = ArticleSchema.validateQuery(
        new URLSearchParams({ status: 'DRAFT' }),
        true,
      );

      expect(result).toMatchObject({ status: 'DRAFT' });
    })();

    // 'rejects an invalid status on admin queries'
    await (async () => {
      expectBadRequest(() =>
        ArticleSchema.validateQuery(
          new URLSearchParams({ status: 'DELETED' }),
          true,
        ),
      );
    })();
  });
});

describe('ArticleSchema author', { tags: ['backend'] }, () => {
  it('accepts a trimmed author, null or no author, and rejects invalid ones', () => {
    expect(
      ArticleSchema.validateCreateArticle({
        ...validArticle,
        author: ' Dr. Rina ',
      }).author,
    ).toBe('Dr. Rina');
    expect(
      ArticleSchema.validateCreateArticle({ ...validArticle, author: null })
        .author,
    ).toBeNull();
    expect(
      ArticleSchema.validateCreateArticle(validArticle).author,
    ).toBeUndefined();

    for (const author of ['ab', 'a'.repeat(101), 123]) {
      expect(() =>
        ArticleSchema.validateCreateArticle({ ...validArticle, author }),
      ).toThrow(expect.objectContaining({ status: 400 }));
    }
  });
});
