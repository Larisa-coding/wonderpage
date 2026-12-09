export class HttpError extends Error {
  readonly fields?: Record<string, string>;

  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500 | 501 | 503,
    readonly code: string,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.fields = fields;
  }
}

type Readable = {
  req: {
    header: (name: string) => string | undefined;
    text: () => Promise<string>;
    formData: () => Promise<FormData>;
  };
};

export async function readJson(c: Readable): Promise<unknown> {
  const declared = Number(c.req.header("content-length") || 0);
  if (declared > 200_000) throw new HttpError(413, "too_large", "Слишком большой запрос.");
  const text = await c.req.text();
  if (text.length > 200_000) throw new HttpError(413, "too_large", "Слишком большой запрос.");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HttpError(400, "json", "Не удалось прочитать данные.");
  }
}

function isUpload(value: unknown): value is { name: string; arrayBuffer: () => Promise<ArrayBuffer> } {
  if (!value || typeof value !== "object") return false;
  const file = value as { name?: unknown; arrayBuffer?: unknown };
  return typeof file.name === "string" && typeof file.arrayBuffer === "function";
}

export async function readUpload(c: Readable): Promise<{ bytes: Uint8Array; name: string; role: string }> {
  const declared = Number(c.req.header("content-length") || 0);
  if (declared > 26 * 1024 * 1024) throw new HttpError(413, "too_large", "Файл слишком большой.");
  const form = await c.req.formData();
  const file = form.get("file");
  if (!isUpload(file)) throw new HttpError(400, "file", "Файл не пришёл.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > 26 * 1024 * 1024) throw new HttpError(413, "too_large", "Файл слишком большой.");
  return { bytes, name: file.name || "file", role: String(form.get("role") ?? "") };
}
