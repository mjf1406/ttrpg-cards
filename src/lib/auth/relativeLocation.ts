/** Relative path+search+hash for post-login redirect (never an absolute URL). */
export function relativeLocationHref(location: {
  pathname: string;
  searchStr: string;
  hash: string;
}): string {
  const hash = location.hash ? `#${location.hash}` : "";
  return `${location.pathname}${location.searchStr}${hash}`;
}
