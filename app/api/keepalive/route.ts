import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { BUCKET, s3 } from "@/lib/s3";

// Called once a day by Vercel Schedules (see vercel.json) so the Neon project
// always shows recent activity. Vercel sends "Authorization: Bearer <CRON_SECRET>".
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, MaxKeys: 1 }));
    return Response.json({ ok: true, bucket: BUCKET, reachable: (result.KeyCount ?? 0) > 0, at: new Date().toISOString() });
  } catch (error) {
    console.error("Keepalive failed", error);
    return Response.json({ ok: false }, { status: 502 });
  }
}
