import { ValidationPipe } from '@nestjs/common';
import { PaginationDto } from './pagination.dto';

describe('PaginationDto', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
  const parse = (query: Record<string, string>) =>
    pipe.transform(query, { type: 'query', metatype: PaginationDto });

  it('usa page 1 y limit 10 por defecto', async () => {
    await expect(parse({})).resolves.toMatchObject({ page: 1, limit: 10 });
  });

  it('convierte los valores de la query a números', async () => {
    await expect(parse({ page: '2', limit: '5' })).resolves.toMatchObject({
      page: 2,
      limit: 5,
    });
  });

  it.each([{ page: '0' }, { limit: '-1' }, { page: 'abc' }, { limit: '1.5' }])(
    'rechaza %o',
    async (query) => {
      await expect(parse(query)).rejects.toThrow();
    },
  );
});
