export default function robots() {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/products"],
      disallow: ["/admin", "/dashboard", "/cart", "/api"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}