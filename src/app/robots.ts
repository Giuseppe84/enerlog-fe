import type { MetadataRoute } from "next";

// Portale interno: nessun crawler deve percorrerlo
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}