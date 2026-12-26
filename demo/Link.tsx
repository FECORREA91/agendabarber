import type { AnchorHTMLAttributes } from "react";

/** Reemplazo de next/link: GitHub Pages no tiene servidor, así que las rutas van después de "#". */
export default function Link({ href = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href.startsWith("/") ? `#${href}` : href} {...props} />;
}
