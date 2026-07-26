/** @type {import('next').NextConfig} */
const nextConfig = {
  // better-sqlite3 ships a native binary and pdf-parse relies on Node APIs —
  // both need to stay external to the server bundle rather than get webpacked.
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3", "pdf-parse"],
    // Case pages mutate constantly (uploads, timeline generation, chat) and
    // must reflect that on the very next navigation. Both staletimes matter:
    // `dynamic` alone isn't enough — a route visited via router.push (e.g.
    // right after creating a case) leaves a "full" prefetch cache entry that
    // gets reused for the `static` window regardless of the dynamic setting.
    staleTimes: { dynamic: 0, static: 0 },
  },
};

export default nextConfig;
