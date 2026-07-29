export function isRouteActive(route: string, currentUrl: string): boolean {
    return currentUrl === route || currentUrl.startsWith(route + '/') || currentUrl.startsWith(route + '?');
}