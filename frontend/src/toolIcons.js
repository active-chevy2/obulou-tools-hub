import toolsMeta from "./tools-meta.json";

export const TOOLS = toolsMeta;

export const findTool = (pathname) =>
  TOOLS.find((t) => pathname === t.route || pathname.startsWith(`${t.route}/`));
