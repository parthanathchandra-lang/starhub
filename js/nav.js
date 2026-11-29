// js/nav.js - Dependency-free, accessible navigation renderer with subpath & active-state support
(() => {
  const scriptEl = document.currentScript;

  function normalizePath(pathname) {
    if (!pathname) return "/";
    return pathname.endsWith("/") ? pathname : `${pathname}/`;
  }

  function resolveBasePrefix() {
    if (!scriptEl || !scriptEl.src) return "";
    try {
      const parentUrl = new URL("..", scriptEl.src);
      return parentUrl.pathname.replace(/\/$/, "");
    } catch {
      return "";
    }
  }

  function resolveManifestUrl() {
    if (!scriptEl || !scriptEl.src) return "/data/nav.json";
    try {
      return new URL("../data/nav.json", scriptEl.src).href;
    } catch {
      return "/data/nav.json";
    }
  }

  function buildLink(route, basePrefix, currentPath, prefixText = "") {
    const href =
      basePrefix && !route.url.startsWith(`${basePrefix}/`) && route.url !== basePrefix
        ? `${basePrefix}${route.url}`
        : route.url;

    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = `${prefixText}${route.name}`;
    if (route.description) {
      anchor.title = route.description;
    }

    const normHref = normalizePath(new URL(href, window.location.origin).pathname);

    if (currentPath === normHref) {
      anchor.setAttribute("aria-current", "page");
      anchor.classList.add("is-active");
    } else if (route.url !== "/" && currentPath.startsWith(normHref)) {
      anchor.classList.add("is-ancestor");
    }

    return anchor;
  }

  function buildList(items, listClass, basePrefix, currentPath, prefixText = "") {
    const ul = document.createElement("ul");
    ul.className = listClass;

    for (const item of items) {
      const li = document.createElement("li");
      li.appendChild(buildLink(item, basePrefix, currentPath, prefixText));
      ul.appendChild(li);
    }

    return ul;
  }

  async function renderNavigation() {
    const nav = document.getElementById("main-nav");
    if (!nav || typeof fetch !== "function") return;

    let routes;
    try {
      const response = await fetch(resolveManifestUrl(), { cache: "no-cache" });
      if (!response.ok) return;
      routes = await response.json();
      if (!Array.isArray(routes) || routes.length === 0) return;
    } catch {
      return;
    }

    const basePrefix = resolveBasePrefix();
    const currentPath = normalizePath(window.location.pathname);

    nav.replaceChildren();

    const primaryRoutes = routes.filter((r) => r.showInUI);
    if (primaryRoutes.length > 0) {
      nav.appendChild(buildList(primaryRoutes, "nav-primary", basePrefix, currentPath));
    }

    const activeSection = primaryRoutes.find((r) => {
      if (r.url === "/") return false;
      const target = normalizePath(`${basePrefix}${r.url}`);
      return currentPath.startsWith(target);
    });

    const parentKey = activeSection ? activeSection.url : "/";
    const childRoutes = routes.filter((r) => !r.showInUI && r.parent === parentKey);

    if (childRoutes.length > 0) {
      nav.appendChild(
        buildList(childRoutes, "nav-secondary", basePrefix, currentPath, "↳ ")
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderNavigation, { once: true });
  } else {
    renderNavigation();
  }
})();
