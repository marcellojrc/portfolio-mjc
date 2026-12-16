import { uploadPresigned, upload } from '@vercel/blob/client';
import {
  validateFileContentBeforeUpload,
  ALLOWED_IMAGE_EXTENSIONS,
} from './image-validation';
import { slugify } from './utils';

/**
 * Limite seguro (4.4 MB) para fallback via rota de servidor Next.js (/api/admin/upload)
 * abaixo do teto de 4.5 MB das Serverless Functions da Vercel.
 */
export const SERVER_FALLBACK_MAX_BYTES = Math.floor(4.4 * 1024 * 1024);

export interface ApiResponse<T = any> {
  success?: boolean;
  error?: string;
  [key: string]: any;
}

/**
 * Faz o parsing seguro de uma resposta HTTP, inspecionando Content-Type e status code
 * antes de invocar `.json()` ou `.text()`.
 */
export async function parseApiResponse<T = any>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');

  if (!res.ok) {
    if (isJson) {
      try {
        const errorData = await res.json();
        const msg = errorData?.error || errorData?.message || `Erro no pedido (HTTP ${res.status})`;
        throw new Error(msg);
      } catch (jsonErr: unknown) {
        if (jsonErr instanceof Error && !jsonErr.message.includes('JSON')) {
          throw jsonErr;
        }
      }
    }

    const rawText = await res.text().catch(() => '');
    const cleanText = rawText.trim();
    const lowerText = cleanText.toLowerCase();

    if (
      res.status === 413 ||
      lowerText.includes('entity too large') ||
      lowerText.includes('payload too large') ||
      lowerText.includes('function_payload_too_large')
    ) {
      throw new Error(
        'A imagem excede o tamanho máximo permitido pelo servidor (máx. 50MB). Por favor redimensione ou comprima o ficheiro antes de carregar.'
      );
    }

    if (
      res.status === 408 ||
      res.status === 504 ||
      lowerText.includes('gateway timeout') ||
      lowerText.includes('request timeout')
    ) {
      throw new Error(
        'O envio da imagem expirou (timeout). A ligação à internet é lenta ou o ficheiro é muito pesado.'
      );
    }

    if (res.status === 401 || res.status === 403) {
      throw new Error(
        'A sua sessão expirou ou não tem permissões de administrador. Por favor inicie sessão novamente.'
      );
    }

    if (res.status === 429) {
      throw new Error('Demasiados pedidos efetuados. Aguarde um momento antes de tentar novamente.');
    }

    if (res.status >= 500) {
      throw new Error(
        'Ocorreu um erro no servidor ao processar o ficheiro. Tente novamente dentro de instantes.'
      );
    }

    if (cleanText && !cleanText.startsWith('<') && cleanText.length <= 150) {
      throw new Error(cleanText);
    }

    throw new Error(`Erro na comunicação com o servidor (Código HTTP ${res.status}).`);
  }

  if (isJson) {
    try {
      return (await res.json()) as T;
    } catch {
      throw new Error('A resposta do servidor foi corrompida (formato JSON inválido).');
    }
  }

  await res.text().catch(() => '');
  throw new Error(
    `Resposta inesperada do servidor (esperado JSON, recebido ${contentType || 'formato desconhecido'}).`
  );
}

export async function safeFetchJson<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, init);
  return parseApiResponse<T>(res);
}

export interface DirectUploadOptions {
  projectId?: string;
  onProgress?: (percentage: number) => void;
}

export interface DirectUploadResult {
  url: string;
  pathname: string;
  size: number;
  contentType: string;
}

function isHardValidationOrAuthError(status: number | null, msg: string): boolean {
  if (status === 401 || status === 403 || status === 404) return true;
  const lower = msg.toLowerCase();
  return (
    lower.includes('não autenticado') ||
    lower.includes('acesso negado') ||
    lower.includes('permissões de administrador') ||
    lower.includes('svg não são permitidos') ||
    lower.includes('gif não é permitido') ||
    lower.includes('extensão de ficheiro não permitida') ||
    lower.includes('não foi encontrado')
  );
}

async function uploadViaServerRoute(
  file: File,
  options?: DirectUploadOptions
): Promise<DirectUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  if (options?.onProgress) {
    options.onProgress(25);
  }

  const serverData = await safeFetchJson<{
    success: boolean;
    url: string;
    filename?: string;
    error?: string;
  }>('/api/admin/upload', {
    method: 'POST',
    body: formData,
  });

  if (!serverData.success || !serverData.url) {
    throw new Error(serverData.error || 'Falha no upload de ficheiro.');
  }

  if (options?.onProgress) {
    options.onProgress(100);
  }

  return {
    url: serverData.url,
    pathname: serverData.filename || file.name,
    size: file.size,
    contentType: file.type,
  };
}

/**
 * Executa upload resiliente em 3 níveis:
 * 1. Direct Client Upload via URLs Pré-assinadas OIDC (`uploadPresigned`).
 * 2. Negociação automática para Client Token (`upload`) se o servidor sinalizar `BLOB_PREFER_CLIENT_TOKEN`.
 * 3. Fallback transparente para `/api/admin/upload` em desenvolvimento local OU para ficheiros até 4.4MB
 *    caso o upload direto cliente-nuvem falhe por bloqueio transitório de rede/CORS/OIDC.
 */
export async function uploadAssetDirectly(
  file: File,
  options?: DirectUploadOptions
): Promise<DirectUploadResult> {
  const validation = await validateFileContentBeforeUpload(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Ficheiro inválido.');
  }

  const rawName = file.name.replace(/\.[^/.]+$/, '');
  const cleanBase = slugify(rawName || 'upload');
  const dotIndex = file.name.lastIndexOf('.');
  const ext = dotIndex !== -1 ? file.name.slice(dotIndex).toLowerCase() : '.jpg';

  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
    throw new Error('Extensão de ficheiro não permitida. Apenas JPG, PNG, WebP e AVIF são aceites.');
  }

  const pathname = `projects/${cleanBase}${ext}`;
  const clientPayload = JSON.stringify({ projectId: options?.projectId || null });
  const useMultipart = file.size > 5 * 1024 * 1024;

  try {
    // NÍVEL 1: Direct Client Upload via Presigned URL (OIDC / BLOB_STORE_ID)
    const blob = await uploadPresigned(pathname, file, {
      access: 'public',
      handleUploadUrl: '/api/admin/upload/token',
      clientPayload,
      multipart: useMultipart,
      onUploadProgress: ({ percentage }) => {
        options?.onProgress?.(Math.round(percentage));
      },
    });

    return {
      url: blob.url,
      pathname: blob.pathname,
      size: file.size,
      contentType: blob.contentType || file.type,
    };
  } catch (err: unknown) {
    const rawSdkError = err instanceof Error ? err.message : String(err);
    let probedError = rawSdkError;
    let probedCode: string | null = null;
    let probedStatus: number | null = null;

    // Inspecionar causa exata no endpoint de token SEM perder rawSdkError
    if (
      rawSdkError.includes('Failed to retrieve') ||
      rawSdkError.includes('BlobError') ||
      rawSdkError.includes('network') ||
      rawSdkError.includes('presigned')
    ) {
      try {
        const probeRes = await fetch('/api/admin/upload/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'blob.generate-presigned-url',
            payload: {
              pathname,
              clientPayload,
              multipart: useMultipart,
            },
          }),
        });
        probedStatus = probeRes.status;
        const probeData = (await probeRes.json().catch(() => null)) as {
          code?: string;
          error?: string;
          message?: string;
        } | null;

        if (probeData?.code) probedCode = probeData.code;
        if (probeData?.error || probeData?.message) {
          probedError = probeData.error || probeData.message || rawSdkError;
        }
      } catch {
        // mantém rawSdkError caso o probe de rede falhe
      }
    }

    // Nunca fazer fallback se o erro for de autenticação, permissões ou formato inválido
    if (isHardValidationOrAuthError(probedStatus, probedError)) {
      throw new Error(probedError);
    }

    // NÍVEL 2: Alternância automática para Client Token (BLOB_READ_WRITE_TOKEN)
    if (probedCode === 'BLOB_PREFER_CLIENT_TOKEN' || probedStatus === 409) {
      try {
        const blob = await upload(pathname, file, {
          access: 'public',
          handleUploadUrl: '/api/admin/upload/token',
          clientPayload,
          multipart: useMultipart,
          onUploadProgress: ({ percentage }) => {
            options?.onProgress?.(Math.round(percentage));
          },
        });

        return {
          url: blob.url,
          pathname: blob.pathname,
          size: file.size,
          contentType: blob.contentType || file.type,
        };
      } catch (clientTokenErr: unknown) {
        probedError =
          clientTokenErr instanceof Error ? clientTokenErr.message : String(clientTokenErr);
        if (isHardValidationOrAuthError(null, probedError)) {
          throw new Error(probedError);
        }
      }
    }

    // NÍVEL 3: Fallback seguro via servidor (/api/admin/upload):
    // - Sempre disponível em ambiente de desenvolvimento local (localhost / 127.0.0.1)
    // - Disponível em produção como rede de segurança para imagens até 4.4 MB (usa put() no servidor)
    const isLocalDev =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    if (isLocalDev || file.size <= SERVER_FALLBACK_MAX_BYTES) {
      try {
        return await uploadViaServerRoute(file, options);
      } catch (fallbackErr: unknown) {
        const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
        throw new Error(fbMsg);
      }
    }

    throw new Error(`Falha no upload direto para o Vercel Blob: ${probedError}`);
  }
}

export interface MultiUploadOptions {
  projectId?: string;
  concurrency?: number;
  onFileProgress?: (index: number, percentage: number) => void;
  onFileComplete?: (index: number, outcome: MultiUploadItemResult) => void;
}

export interface MultiUploadItemResult {
  file: File;
  index: number;
  success: boolean;
  result?: DirectUploadResult;
  error?: string;
}

/**
 * Carrega múltiplos ficheiros de imagem com concorrência controlada (padrão: 3 simultâneos),
 * reportando progresso individual por ficheiro sem abortar o lote inteiro se 1 ficheiro falhar.
 */
export async function uploadMultipleAssets(
  files: File[],
  options?: MultiUploadOptions
): Promise<MultiUploadItemResult[]> {
  const concurrency = Math.max(1, Math.min(options?.concurrency ?? 3, 5));
  const results: MultiUploadItemResult[] = new Array(files.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < files.length) {
      const currentIndex = nextIndex++;
      const file = files[currentIndex];

      try {
        const uploaded = await uploadAssetDirectly(file, {
          projectId: options?.projectId,
          onProgress: (pct) => {
            options?.onFileProgress?.(currentIndex, pct);
          },
        });
        options?.onFileProgress?.(currentIndex, 100);
        const outcome: MultiUploadItemResult = {
          file,
          index: currentIndex,
          success: true,
          result: uploaded,
        };
        results[currentIndex] = outcome;
        options?.onFileComplete?.(currentIndex, outcome);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Erro ao carregar imagem.';
        const outcome: MultiUploadItemResult = {
          file,
          index: currentIndex,
          success: false,
          error: msg,
        };
        results[currentIndex] = outcome;
        options?.onFileComplete?.(currentIndex, outcome);
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, files.length) }, () => worker());
  await Promise.all(workers);
  return results;
}
