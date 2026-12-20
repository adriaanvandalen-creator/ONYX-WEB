/* eslint-disable @next/next/no-img-element -- next/og draws plain HTML tags. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { MIN_AGE } from "@/lib/age";
import { formatDate } from "@/lib/format";
import { PALETTE } from "@/lib/palette";
import { prisma } from "@/lib/prisma";
import { SHARE_CARDS } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { getObject } from "@/lib/storage";

export const dynamic = "force-dynamic";
const W = 1200, H = 630;
const asset = (...p: string[]) => readFile(path.join(process.cwd(), ...p));

/** Reads an uploaded picture or one of the site's own photos. */
async function picture(ref: string | null | undefined, fallback: string): Promise<Buffer> {
  try {
    if (ref?.startsWith("media:")) return await getObject(ref.slice(6));
    const own = ref?.match(/^\/photos\/([\w-]+)\.webp$/)?.[1];
    if (own) return await asset("public", "photos", `${own}.webp`);
  } catch { /* A missing file must not cost the share image. */ }
  return asset("public", "photos", `${fallback}.webp`);
}
// WhatsApp skips previews over roughly 600 KB, so everything goes out as JPEG.
const jpeg = (b: Buffer | ArrayBuffer) => sharp(b).resize(W, H, { fit: "cover" }).flatten({ background: PALETTE.void }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();

async function card(title: string, line: string, photo: Buffer) {
  const [bg, logo, anton, barlow] = await Promise.all([jpeg(photo), sharp(await asset("public", "brand", "logo.png")).resize({ height: 130 }).png().toBuffer(), asset("assets", "fonts", "anton-latin-400-normal.woff"), asset("assets", "fonts", "barlow-latin-500-normal.woff")]);
  const png = await new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", fontFamily: "Barlow", color: PALETTE.white }}>
        <img src={`data:image/jpeg;base64,${bg.toString("base64")}`} alt="" width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, backgroundImage: `linear-gradient(to bottom, rgba(${PALETTE.voidRgb},0.45), rgba(${PALETTE.voidRgb},0.05) 35%, rgba(${PALETTE.voidRgb},0.92))` }} />
        <img src={`data:image/png;base64,${logo.toString("base64")}`} alt="" height={130} style={{ position: "absolute", top: 44, left: 52 }} />
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 54, display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Anton", fontSize: title.length > 40 ? 66 : title.length > 22 ? 86 : 120, lineHeight: 1.08, textTransform: "uppercase" }}>{title}</div>
          <div style={{ fontSize: 32, marginTop: 16, color: PALETTE.text }}>{line}</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: [{ name: "Anton", data: anton, weight: 400 }, { name: "Barlow", data: barlow, weight: 500 }] },
  ).arrayBuffer();
  return jpeg(png);
}

/** Share images: /og/home, /og/packages and so on, and /og/news/<slug>. The text always comes from the site, never from the address. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [key, slug] = (await params).path;
  const { general, seo } = await getSettings();
  let body: Buffer;
  if (key === "news" && slug) {
    const post = await prisma.newsPost.findFirst({ where: { slug, status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: new Date() } }, select: { title: true, coverUrl: true, publishedAt: true } });
    if (!post) return new Response("Not found", { status: 404 });
    body = await card(post.title, `${general.serverName} news, ${formatDate(post.publishedAt!)}`, await picture(post.coverUrl, "johannesburg-dawn"));
  } else if (seo.ogImage) {
    if (/^https:\/\//.test(seo.ogImage)) return Response.redirect(seo.ogImage, 302);
    body = await jpeg(await picture(seo.ogImage, "cars-red-wall"));
  } else {
    const page = Object.hasOwn(SHARE_CARDS, key) ? SHARE_CARDS[key] : null;
    body = await card(page?.title ?? general.serverName, `${page ? `${general.serverName}, ` : ""}${general.heroFact} (${MIN_AGE}+)`, await picture(null, page?.photo ?? "cars-red-wall"));
  }
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" } });
}
