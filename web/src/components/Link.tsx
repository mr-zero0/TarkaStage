import type { MouseEvent, ReactNode } from "react";

import { navigate } from "../useAddress";

interface LinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/** A link to another address of this page, followed in place instead of loading the page again. */
export function Link({ href, className, children }: LinkProps) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    // A new tab or a new window is the browser's job.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    navigate(href);
  };

  return (
    <a className={className} href={href} onClick={follow}>
      {children}
    </a>
  );
}
