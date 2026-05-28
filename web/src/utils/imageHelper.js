import { API_BASE_URL } from "@/utils/config";

export function getImageUrl(path) {
  if (!path) return undefined;
  if (path.startsWith("http")) return path;
  return `${API_BASE_URL}${path}`;
}
