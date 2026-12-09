export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export async function apiSend(path: string, method = "GET", body?: unknown): Promise<unknown> {
  const headers: Record<string, string> = {};
  const csrf = readCookie("wp_csrf");
  if (csrf && method !== "GET" && method !== "HEAD") headers["x-csrf-token"] = csrf;
  if (body !== undefined) headers["content-type"] = "application/json";
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network", "Сервер не ответил. Ничего не сохранено.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const record = data && typeof data === "object" ? (data as { error?: string; message?: string; fields?: Record<string, string> | null }) : {};
    throw new ApiError(response.status, record.error ?? "error", record.message ?? "Запрос не выполнен.", record.fields ?? undefined);
  }
  return data;
}

export function uploadFile(path: string, file: File, role: string, token: string, onProgress: (ratio: number) => void): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", path);
    xhr.withCredentials = true;
    if (token) xhr.setRequestHeader("x-upload-token", token);
    const csrf = readCookie("wp_csrf");
    if (csrf) xhr.setRequestHeader("x-csrf-token", csrf);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = JSON.parse(xhr.responseText) as unknown;
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }
      const record = data && typeof data === "object" ? (data as { error?: string; message?: string }) : {};
      reject(new ApiError(xhr.status, record.error ?? "upload", record.message ?? "Файл не загрузился."));
    };
    xhr.onerror = () => reject(new ApiError(0, "network", "Файл не загрузился. Заявка при этом могла сохраниться."));
    const form = new FormData();
    form.set("file", file);
    form.set("role", role);
    xhr.send(form);
  });
}

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
