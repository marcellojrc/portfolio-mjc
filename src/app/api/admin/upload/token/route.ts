import {
  handleUpload,
  handleUploadPresigned,
  type HandleUploadBody,
  type HandleUploadPresignedBody,
} from '@vercel/blob/client';
import { issueSignedToken } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { getSession, requireRoles } from '@/lib/auth';
import { prisma } from '@/lib/db';
import {
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
} from '@/lib/image-validation';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Chave pública dummy exigida apenas pelo construtor interno de handleUploadPresigned
// quando BLOB_WEBHOOK_PUBLIC_KEY não está definida; nunca ativamos callback webhook com chave dummy.
const DUMMY_WEBHOOK_PUBLIC_KEY =
  '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA0000000000000000000000000000000000000000000=\n-----END PUBLIC KEY-----';

async function logCompletedUpload(
  blob: { url: string; pathname: string },
  tokenPayload?: string | null,
  fallbackUserId?: string
): Promise<void> {
  try {
    let userId = fallbackUserId;
    if (tokenPayload) {
      try {
        const parsed = JSON.parse(tokenPayload) as { userId?: string };
        if (parsed.userId) userId = parsed.userId;
      } catch {
        // fallback
      }
    }

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'ASSET_UPLOADED_DIRECT',
        details: `Upload direto para Vercel Blob concluído: ${blob.pathname} (${blob.url})`,
      },
    });
  } catch (logErr) {
    console.warn('Aviso: Falha ao registar ActivityLog em onUploadCompleted:', logErr);
  }
}

/**
 * Endpoint de Autorização e Emissão de Tokens/URLs Pré-assinadas para Direct Client Upload (Vercel Blob).
 *
 * Corrige:
 * 1. Webhook `blob.upload-completed` enviado pelos servidores da Vercel sem cookie de sessão (não bloqueia com 401).
 * 2. Deteção inteligente OIDC (`BLOB_STORE_ID`) vs Client Token (`BLOB_READ_WRITE_TOKEN`) via `BLOB_PREFER_CLIENT_TOKEN`.
 * 3. Omissão segura de callback webhook quando `BLOB_WEBHOOK_PUBLIC_KEY` real não existe.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: {
    type?: string;
    payload?: {
      pathname?: string;
      clientPayload?: string | null;
      multipart?: boolean;
      blob?: { url: string; pathname: string };
      tokenPayload?: string | null;
    };
  };

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corpo JSON inválido.' }, { status: 400 });
  }

  // 1. Callback de conclusão enviado diretamente pelos servidores do Vercel Blob (sem cookie do browser)
  if (rawBody.type === 'blob.upload-completed') {
    try {
      if (process.env.BLOB_WEBHOOK_PUBLIC_KEY) {
        const jsonResponse = await handleUploadPresigned({
          body: rawBody as HandleUploadPresignedBody,
          request,
          webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY,
          getSignedToken: async () => {
            throw new Error('Operação getSignedToken não permitida no callback upload-completed.');
          },
          onUploadCompleted: async ({ blob, tokenPayload }) => {
            await logCompletedUpload(blob, tokenPayload);
          },
        });
        return NextResponse.json(jsonResponse);
      }

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const jsonResponse = await handleUpload({
          body: rawBody as HandleUploadBody,
          request,
          onBeforeGenerateToken: async () => {
            throw new Error('Operação onBeforeGenerateToken não permitida no callback.');
          },
          onUploadCompleted: async ({ blob, tokenPayload }) => {
            await logCompletedUpload(blob, tokenPayload);
          },
        });
        return NextResponse.json(jsonResponse);
      }

      return NextResponse.json({ type: rawBody.type, response: 'ok' });
    } catch (callbackErr) {
      const msg =
        callbackErr instanceof Error ? callbackErr.message : 'Assinatura de webhook inválida.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  // 2. Todos os pedidos de emissão de token/URL exigem sessão autenticada e RBAC (ADMIN ou EDITOR)
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Não autenticado. Inicie sessão para continuar.' },
      { status: 401 }
    );
  }

  const authError = requireRoles(session, ['ADMIN', 'EDITOR']);
  if (authError) return authError;

  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const hasOidcStore = Boolean(process.env.BLOB_STORE_ID);
  const hasRwToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const hasBlobConfig = hasOidcStore || hasRwToken;

  if (isProduction && !hasBlobConfig) {
    return NextResponse.json(
      {
        code: 'BLOB_NOT_CONFIGURED_PROD',
        error:
          'Armazenamento Vercel Blob não configurado em ambiente de produção. Verifique as credenciais do Blob Store.',
      },
      { status: 500 }
    );
  }

  if (!isProduction && !hasBlobConfig) {
    return NextResponse.json(
      {
        code: 'BLOB_NOT_CONFIGURED_LOCAL',
        error: 'BLOB_NOT_CONFIGURED_LOCAL',
        message: 'Vercel Blob não configurado localmente. Utilizar armazenamento em disco local.',
      },
      { status: 501 }
    );
  }

  try {
    const validateAssetAndProject = async (
      pathname: string,
      clientPayload: string | null
    ): Promise<{ projectId: string | null }> => {
      const cleanPath = (pathname || '').toLowerCase();
      const dotIndex = cleanPath.lastIndexOf('.');
      const ext = dotIndex !== -1 ? cleanPath.slice(dotIndex) : '';

      if (cleanPath.endsWith('.svg') || cleanPath.includes('.svg.') || ext === '.svg') {
        throw new Error(
          'Ficheiros SVG não são permitidos no CMS. Formatos aceites: JPG, PNG, WebP ou AVIF.'
        );
      }

      if (cleanPath.endsWith('.gif') || ext === '.gif') {
        throw new Error('Formato GIF não é permitido. Formatos aceites: JPG, PNG, WebP ou AVIF.');
      }

      if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
        throw new Error(
          'Extensão de ficheiro não permitida. Apenas JPG, PNG, WebP e AVIF são aceites.'
        );
      }

      let projectId: string | null = null;
      if (clientPayload) {
        try {
          const parsed = JSON.parse(clientPayload) as { projectId?: string };
          if (parsed.projectId) {
            projectId = parsed.projectId;
            const project = await prisma.project.findUnique({
              where: { id: projectId },
              select: { id: true },
            });

            if (!project) {
              throw new Error(`O projeto especificado (ID "${projectId}") não foi encontrado.`);
            }
          }
        } catch (err: unknown) {
          if (err instanceof Error && err.message.includes('não foi encontrado')) {
            throw err;
          }
        }
      }

      return { projectId };
    };

    // 3. FLUXO MODERNO VERCEL BLOB: URL Pré-assinada (OIDC / Vercel Signed URLs)
    if (rawBody.type === 'blob.generate-presigned-url') {
      // Se não há BLOB_STORE_ID (OIDC), mas existe BLOB_READ_WRITE_TOKEN, instruir o cliente a usar upload() com Client Token
      if (!hasOidcStore && hasRwToken) {
        return NextResponse.json(
          {
            code: 'BLOB_PREFER_CLIENT_TOKEN',
            error:
              'Este ambiente está configurado com BLOB_READ_WRITE_TOKEN. A alternar para Client Token.',
          },
          { status: 409 }
        );
      }

      const realWebhookKey = process.env.BLOB_WEBHOOK_PUBLIC_KEY;
      const hasRealWebhookKey =
        Boolean(realWebhookKey) && realWebhookKey !== DUMMY_WEBHOOK_PUBLIC_KEY;

      const jsonResponse = await handleUploadPresigned({
        body: rawBody as HandleUploadPresignedBody,
        request,
        webhookPublicKey: realWebhookKey || DUMMY_WEBHOOK_PUBLIC_KEY,
        getSignedToken: async (pathname: string, clientPayload: string | null) => {
          const { projectId } = await validateAssetAndProject(pathname, clientPayload);

          const token = await issueSignedToken({
            pathname,
            operations: ['put'],
            allowedContentTypes: [...ALLOWED_IMAGE_MIME_TYPES],
            maximumSizeInBytes: MAX_IMAGE_SIZE_BYTES,
            validUntil: Date.now() + 60 * 60 * 1000,
          });

          return {
            token,
            urlOptions: {
              allowedContentTypes: [...ALLOWED_IMAGE_MIME_TYPES],
              maximumSizeInBytes: MAX_IMAGE_SIZE_BYTES,
              validUntil: Date.now() + 10 * 60 * 1000,
              addRandomSuffix: true,
              allowOverwrite: false,
              cacheControlMaxAge: 30 * 24 * 60 * 60,
              tokenPayload: JSON.stringify({
                userId: session.userId,
                userRole: session.role,
                projectId,
              }),
            },
          };
        },
        ...(hasRealWebhookKey
          ? {
              onUploadCompleted: async ({ blob, tokenPayload }) => {
                await logCompletedUpload(blob, tokenPayload, session.userId);
              },
            }
          : {}),
      });

      return NextResponse.json(jsonResponse);
    }

    // 4. FLUXO CLIENT TOKEN: HMAC a partir de BLOB_READ_WRITE_TOKEN
    if (rawBody.type === 'blob.generate-client-token') {
      if (!hasRwToken) {
        return NextResponse.json(
          {
            code: 'BLOB_PREFER_PRESIGNED',
            error:
              'A infraestrutura Vercel Blob deste projeto utiliza Vercel Signed URLs (OIDC). O cliente deve utilizar uploadPresigned.',
          },
          { status: 400 }
        );
      }

      const isLocalRequest =
        request.url.includes('localhost') || request.url.includes('127.0.0.1');

      const jsonResponse = await handleUpload({
        body: rawBody as HandleUploadBody,
        request,
        onBeforeGenerateToken: async (pathname: string, clientPayload: string | null) => {
          const { projectId } = await validateAssetAndProject(pathname, clientPayload);

          return {
            allowedContentTypes: [...ALLOWED_IMAGE_MIME_TYPES],
            maximumSizeInBytes: MAX_IMAGE_SIZE_BYTES,
            addRandomSuffix: true,
            tokenPayload: JSON.stringify({
              userId: session.userId,
              userRole: session.role,
              projectId,
            }),
          };
        },
        ...(!isLocalRequest
          ? {
              onUploadCompleted: async ({ blob, tokenPayload }) => {
                await logCompletedUpload(blob, tokenPayload, session.userId);
              },
            }
          : {}),
      });

      return NextResponse.json(jsonResponse);
    }

    return NextResponse.json({ error: 'Tipo de evento não suportado.' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro ao processar token de upload.';
    console.error('Erro no endpoint de token de upload:', message);

    // Se issueSignedToken falhar por ausência de OIDC ativo mas houver BLOB_READ_WRITE_TOKEN, permitir fallback para Client Token
    if (
      hasRwToken &&
      (message.toLowerCase().includes('oidc') ||
        message.toLowerCase().includes('credentials') ||
        message.toLowerCase().includes('unauthorized'))
    ) {
      return NextResponse.json(
        {
          code: 'BLOB_PREFER_CLIENT_TOKEN',
          error: message,
        },
        { status: 409 }
      );
    }

    const status = message.includes('não foi encontrado') ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
