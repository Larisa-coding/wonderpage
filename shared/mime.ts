export const FILE_LIMITS = {
  photo: 8 * 1024 * 1024,
  brand: 4 * 1024 * 1024,
  audio: 12 * 1024 * 1024,
  video: 24 * 1024 * 1024,
  maxFiles: 12,
  maxPageMedia: 24,
} as const;

export type FileRole = "photo" | "video" | "audio" | "brand";

const ROLES: FileRole[] = ["photo", "video", "audio", "brand"];

export function isFileRole(value: string): value is FileRole {
  return (ROLES as string[]).includes(value);
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[offset + index] !== signature[index]) return false;
  }
  return true;
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = "";
  for (let index = 0; index < length; index += 1) out += String.fromCharCode(bytes[start + index] ?? 0);
  return out;
}

export function sniffMime(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x41, 0x56, 0x45], 8)) return "audio/wav";
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return "video/webm";
  if (startsWith(bytes, [0x49, 0x44, 0x33])) return "audio/mpeg";
  if (bytes.length > 2 && bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0) return "audio/mpeg";
  if (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brand = ascii(bytes, 8, 4);
    if (brand === "M4A " || brand.startsWith("M4A") || brand === "M4B ") return "audio/mp4";
    return "video/mp4";
  }
  return null;
}

export function mimeAllowedForRole(mime: string, role: FileRole): boolean {
  if (role === "photo" || role === "brand") return mime === "image/jpeg" || mime === "image/png" || mime === "image/webp";
  if (role === "video") return mime === "video/mp4" || mime === "video/webm";
  return mime === "audio/mpeg" || mime === "audio/wav" || mime === "audio/mp4" || mime === "video/webm";
}

export function limitForRole(role: FileRole): number {
  return FILE_LIMITS[role];
}

export function roleForMime(mime: string): FileRole | null {
  if (mime === "image/jpeg" || mime === "image/png" || mime === "image/webp") return "photo";
  if (mime === "video/mp4" || mime === "video/webm") return "video";
  if (mime === "audio/mpeg" || mime === "audio/wav" || mime === "audio/mp4") return "audio";
  return null;
}
