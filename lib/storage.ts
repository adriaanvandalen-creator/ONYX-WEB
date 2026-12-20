import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { env } from "./env";
import { AppError } from "./errors";
import { prisma } from "./prisma";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const PREFIX = "media:";
const DAY = 86_400;

let s3: S3Client | undefined;
const client = () =>
  (s3 ??= new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! },
  }));

function localPath(key: string) {
  if (!/^[\w-]+\/[\w-]+\.(webp|pdf)$/.test(key)) throw new AppError("NOT_FOUND", "File not found.");
  return path.join(path.resolve(env.STORAGE_LOCAL_DIR), key);
}

export async function putObject(key: string, body: Buffer, mime: string) {
  if (env.STORAGE_DRIVER === "s3") {
    await client().send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: body, ContentType: mime }));
  } else {
    const file = localPath(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  }
  return PREFIX + key;
}

export async function getObject(key: string): Promise<Buffer> {
  try {
    if (env.STORAGE_DRIVER === "s3") {
      const res = await client().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return Buffer.from(await res.Body!.transformToByteArray());
    }
    return await readFile(localPath(key));
  } catch {
    throw new AppError("NOT_FOUND", "File not found.");
  }
}

export async function deleteObject(ref: string) {
  if (!ref.startsWith(PREFIX)) return;
  const key = ref.slice(PREFIX.length);
  if (env.STORAGE_DRIVER === "s3") await client().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
  else await rm(localPath(key), { force: true });
}

const signature = (key: string, exp: number) => createHmac("sha256", env.AUTH_SECRET).update(`media|${key}|${exp}`).digest("base64url").slice(0, 32);

/**
 * Turns a stored reference into a URL. Uploads get a signed link that expires
 * 24 to 48 hours out; the expiry snaps to midnight so image caches still work.
 */
export function mediaUrl(ref: string): string;
export function mediaUrl(ref: string | null | undefined): string | null;
export function mediaUrl(ref: string | null | undefined) {
  if (!ref) return null;
  if (!ref.startsWith(PREFIX)) return ref;
  const key = ref.slice(PREFIX.length);
  const exp = (Math.floor(Date.now() / 1000 / DAY) + 2) * DAY;
  return `/api/media/${key}?e=${exp}&s=${signature(key, exp)}`;
}

export function verifyMedia(key: string, exp: number, sig: string) {
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return false;
  const want = Buffer.from(signature(key, exp)), got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Replaces media: references inside editor HTML with signed URLs. */
export const resolveHtmlMedia = (html: string) => html.replace(/src="(media:[\w/.-]+)"/g, (_, ref: string) => `src="${mediaUrl(ref).replace(/&/g, "&amp;")}"`);

const SIGNATURES: [string, (b: Buffer) => boolean][] = [
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/png", (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ["image/webp", (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"],
  ["image/avif", (b) => b.toString("latin1", 4, 12) === "ftypavif"],
];
/** Type from the file's own bytes. The browser's Content-Type is never trusted. */
export const sniffImage = (b: Buffer) => SIGNATURES.find(([, test]) => test(b))?.[0] ?? null;

/**
 * Validates and re-encodes an upload as WebP. Re-encoding drops EXIF (which can
 * hold GPS data) and anything hidden after the image.
 */
export async function storeImage(file: File, opts: { purpose: string; userId?: string; maxWidth?: number }) {
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("VALIDATION", "Images can be up to 8 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  if (!sniffImage(input)) throw new AppError("VALIDATION", "Upload a JPG, PNG, WebP or AVIF image.");
  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: opts.maxWidth ?? 2000, height: 4000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new AppError("VALIDATION", "That image could not be read. Try exporting it again.");
  }
  const key = `${opts.purpose}/${randomUUID()}.webp`;
  const ref = await putObject(key, out.data, "image/webp");
  await prisma.upload.create({ data: { key, purpose: opts.purpose, userId: opts.userId, mime: "image/webp", size: out.data.length, width: out.info.width, height: out.info.height } });
  return { ref, url: mediaUrl(ref), width: out.info.width, height: out.info.height };
}

/** Accept only references this user uploaded, so nobody can attach someone else's private file. */
export async function assertOwnUploads(refs: string[], userId: string) {
  if (!refs.length) return;
  const keys = [...new Set(refs.map((r) => (r.startsWith(PREFIX) ? r.slice(PREFIX.length) : "")))];
  if (keys.includes("") || (await prisma.upload.count({ where: { key: { in: keys }, userId } })) !== keys.length) throw new AppError("VALIDATION", "Upload the image again and retry.");
}
