import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as blobClient from '@vercel/blob/client';
import { uploadAssetDirectly, uploadMultipleAssets } from '@/lib/api-client';

vi.mock('@vercel/blob/client', () => ({
  uploadPresigned: vi.fn(),
  upload: vi.fn(),
}));

function createValidJpegFile(name = 'render.jpg', sizeBytes = 1024): File {
  const bytes = new Uint8Array(Math.max(sizeBytes, 16));
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xe0;
  return new File([bytes], name, { type: 'image/jpeg' });
}

describe('Resiliência de Upload de Imagens (3 Níveis + Multi-Upload)', () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = (globalThis as any).window;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as any).window;
    } else {
      (globalThis as any).window = originalWindow;
    }
  });

  it('executa fallback para /api/admin/upload mesmo quando o probe devolve mensagem de erro em português', async () => {
    (globalThis as any).window = {
      location: { hostname: 'localhost' },
    };

    vi.mocked(blobClient.uploadPresigned).mockRejectedValueOnce(
      new Error('Failed to retrieve the presigned URL')
    );

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/admin/upload/token')) {
        return new Response(
          JSON.stringify({ error: 'Erro ao emitir token OIDC no ambiente local.' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/admin/upload')) {
        return new Response(
          JSON.stringify({
            success: true,
            url: '/images/uploads/render-123.jpg',
            filename: 'render-123.jpg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    globalThis.fetch = fetchMock as any;

    const file = createValidJpegFile('fachada-principal.jpg', 2048);
    const result = await uploadAssetDirectly(file);

    expect(result.url).toBe('/images/uploads/render-123.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('alterna automaticamente para upload() com Client Token quando o servidor devolve BLOB_PREFER_CLIENT_TOKEN', async () => {
    (globalThis as any).window = {
      location: { hostname: 'marcellojrc.vercel.app' },
    };

    vi.mocked(blobClient.uploadPresigned).mockRejectedValueOnce(
      new Error('Failed to retrieve the presigned URL')
    );

    vi.mocked(blobClient.upload).mockResolvedValueOnce({
      url: 'https://store.public.blob.vercel-storage.com/projects/fachada-rw.jpg',
      downloadUrl: 'https://store.public.blob.vercel-storage.com/projects/fachada-rw.jpg',
      pathname: 'projects/fachada-rw.jpg',
      contentType: 'image/jpeg',
      contentDisposition: 'inline',
      etag: '"mock-etag-1"',
    });

    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          code: 'BLOB_PREFER_CLIENT_TOKEN',
          error: 'Usar handleUpload com BLOB_READ_WRITE_TOKEN.',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      );
    }) as any;

    const file = createValidJpegFile('fachada-rw.jpg', 4096);
    const result = await uploadAssetDirectly(file);

    expect(blobClient.upload).toHaveBeenCalledTimes(1);
    expect(result.url).toBe(
      'https://store.public.blob.vercel-storage.com/projects/fachada-rw.jpg'
    );
  });

  it('usa fallback seguro no servidor (/api/admin/upload) para imagens até 4.4MB caso o upload direto falhe em produção', async () => {
    (globalThis as any).window = {
      location: { hostname: 'marcellojrc.vercel.app' },
    };

    vi.mocked(blobClient.uploadPresigned).mockRejectedValueOnce(
      new Error('BlobError: CORS or network error while contacting presigned endpoint')
    );

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/admin/upload/token')) {
        return new Response(
          JSON.stringify({ error: 'Falha temporária ao assinar URL OIDC.' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/admin/upload')) {
        return new Response(
          JSON.stringify({
            success: true,
            url: 'https://store.public.blob.vercel-storage.com/server-put-render.jpg',
            filename: 'server-put-render.jpg',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as any;

    const file = createValidJpegFile('render-3mb.jpg', 3 * 1024 * 1024);
    const result = await uploadAssetDirectly(file);

    expect(result.url).toBe(
      'https://store.public.blob.vercel-storage.com/server-put-render.jpg'
    );
  });

  it('uploadMultipleAssets carrega vários ficheiros em lote com progresso individual', async () => {
    vi.mocked(blobClient.uploadPresigned).mockImplementation(async (pathname) => ({
      url: `https://store.public.blob.vercel-storage.com/${pathname}`,
      downloadUrl: `https://store.public.blob.vercel-storage.com/${pathname}`,
      pathname,
      contentType: 'image/jpeg',
      contentDisposition: 'inline',
      etag: '"mock-etag-2"',
    }));

    const files = [
      createValidJpegFile('planta-01.jpg', 1024),
      createValidJpegFile('corte-02.jpg', 1024),
      createValidJpegFile('render-03.jpg', 1024),
    ];

    const progressEvents: Array<{ index: number; pct: number }> = [];
    const results = await uploadMultipleAssets(files, {
      onFileProgress: (index, pct) => {
        progressEvents.push({ index, pct });
      },
    });

    expect(results).toHaveLength(3);
    expect(results.every((r) => r.success)).toBe(true);
    expect(results[0].result?.url).toContain('planta-01.jpg');
    expect(results[1].result?.url).toContain('corte-02.jpg');
    expect(results[2].result?.url).toContain('render-03.jpg');
    expect(progressEvents.some((e) => e.pct === 100)).toBe(true);
  });
});
