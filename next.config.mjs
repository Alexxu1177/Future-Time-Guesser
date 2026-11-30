const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default {
  basePath,
  ...(process.env.PAGES_BUILD === "true" && { output: "export" }),
};
