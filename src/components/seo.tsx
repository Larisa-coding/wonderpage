import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { resolveSeo } from "../../shared/seo";

function setMeta(name: string, content: string, attr: "name" | "property" = "name") {
  let element = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attr, name);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

export function Seo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = resolveSeo(pathname);
    document.title = seo.title;
    setMeta("description", seo.description);
    setMeta("robots", seo.robots ?? "index,follow");
    setMeta("og:title", seo.title, "property");
    setMeta("og:description", seo.description, "property");
    setMeta("og:url", `${window.location.origin}${pathname}`, "property");
    setMeta("og:image", `${window.location.origin}/og.svg`, "property");
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${window.location.origin}${pathname}`);
  }, [pathname]);
  return null;
}
