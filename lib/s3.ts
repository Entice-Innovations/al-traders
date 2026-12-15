import { S3Client } from "@aws-sdk/client-s3";

// Neon S3-compatible storage. Credentials come from AWS_* env vars.
export const s3 = new S3Client({
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  region: process.env.AWS_REGION,
  forcePathStyle: true,
});

export const BUCKET = process.env.S3_BUCKET ?? "altraders";
