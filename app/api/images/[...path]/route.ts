import { GetObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";

// Streams images from the private Neon S3-compatible bucket so the bucket
// credentials never reach the browser. Usage: /api/images/product_images/<file>
export const runtime = "nodejs";

const s3 = new S3Client({
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  region: process.env.AWS_REGION,
  forcePathStyle: true,
});

const BUCKET = process.env.S3_BUCKET ?? "altraders";
const ALLOWED_PREFIXES = ["general/", "product_images/"];
const ROUTE_PREFIX = "/api/images/";

export async function GET(request: Request) {
  // Derive the key from the raw URL so filenames with spaces, "(", "&" etc.
  // are decoded exactly once.
  const { pathname } = new URL(request.url);
  let key: string;
  try {
    key = decodeURIComponent(pathname.slice(ROUTE_PREFIX.length));
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  if (
    key.includes("..") ||
    !ALLOWED_PREFIXES.some((prefix) => key.startsWith(prefix))
  ) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const object = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
    if (!object.Body) return new Response("Not found", { status: 404 });

    return new Response(object.Body.transformToWebStream(), {
      headers: {
        "Content-Type": object.ContentType ?? "application/octet-stream",
        ...(object.ContentLength ? { "Content-Length": String(object.ContentLength) } : {}),
        ...(object.ETag ? { ETag: object.ETag } : {}),
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    if (error instanceof S3ServiceException && (error.name === "NoSuchKey" || error.$metadata.httpStatusCode === 404)) {
      return new Response("Not found", { status: 404 });
    }
    console.error("Image proxy error", key, error);
    return new Response("Failed to load image", { status: 502 });
  }
}
