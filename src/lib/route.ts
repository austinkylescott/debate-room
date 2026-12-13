// A tiny path router: the app only has a home page and Room pages (and, in dev, /_shapes).
import { ref } from "vue";

export type Route =
  | { name: "home" }
  | { name: "room"; roomId: string }
  | { name: "host-link"; roomId: string; hostSecret: string }
  | { name: "shapes" }
  /** PROTOTYPE (#89), throwaway, dev only. */
  | { name: "prototype-recap-molecule" }
  | { name: "not-found" };

export function parseRoute(pathname: string, hash: string): Route {
  if (pathname === "/") return { name: "home" };
  // The shape vocabulary page, for design work: never in a production build.
  if (import.meta.env.DEV && pathname === "/_shapes") return { name: "shapes" };
  if (import.meta.env.DEV && pathname === "/_prototype/recap-molecule")
    return { name: "prototype-recap-molecule" };
  const room = pathname.match(/^\/r\/([a-z0-9]+)\/?$/);
  if (room) return { name: "room", roomId: room[1] };
  const host = pathname.match(/^\/r\/([a-z0-9]+)\/host\/?$/);
  if (host) return { name: "host-link", roomId: host[1], hostSecret: hash.replace(/^#/, "") };
  return { name: "not-found" };
}

export const route = ref<Route>(parseRoute(location.pathname, location.hash));

window.addEventListener("popstate", () => {
  route.value = parseRoute(location.pathname, location.hash);
});

export function navigate(path: string, { replace = false } = {}) {
  if (replace) history.replaceState(null, "", path);
  else history.pushState(null, "", path);
  route.value = parseRoute(location.pathname, location.hash);
}

export const roomPath = (roomId: string) => `/r/${roomId}`;
export const inviteUrl = (roomId: string) => `${location.origin}${roomPath(roomId)}`;
export const hostUrl = (roomId: string, hostSecret: string) =>
  `${location.origin}${roomPath(roomId)}/host#${hostSecret}`;

/** A link Home: a plain click goes Home in the app; a modified one (new tab, new window) is the browser's. */
export function goHome(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  event.preventDefault();
  if (route.value.name !== "home") navigate("/");
}
