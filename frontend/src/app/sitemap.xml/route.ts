import { seoSitemap } from "@/lib/catalog";

export function GET(request: Request) {
  return seoSitemap(new URL(request.url).search);
}
