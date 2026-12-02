const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default {
  basePath,
  // Hide the Next.js badge that `npm run dev` shows in the corner of the page.
  devIndicators: false,
  ...(process.env.PAGES_BUILD === "true" && { output: "export" }),
};
