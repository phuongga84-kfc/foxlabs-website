const base = import.meta.env.VITE_API_URL || "https://api-phuongga84.vercel.app/api";
export function api<T>(
  path: string,
  token?: string | null,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  return fetch(`${base}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  }).then(async (response) => {
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const message = Array.isArray(body.message)
        ? body.message.join(", ")
        : body.message;
      throw new Error(message || "Có lỗi xảy ra. Vui lòng thử lại.");
    }
    const type = response.headers.get("content-type") || "";
    return (
      type.includes("application/json") ? response.json() : response.blob()
    ) as Promise<T>;
  });
}
export { base as API_BASE };
