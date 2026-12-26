export const DEFAULT_LAYA_ENDPOINT = "http://127.0.0.1:8000/predict";
/**
 * True when a URL can only reach the machine this code runs on. Names under .localhost do not
 * count: browsers pin them to loopback, but Node asks the system resolver.
 */
export function isLoopbackUrl(url) {
    let host;
    try {
        // The same base that fetch uses for a relative URL.
        host = new URL(url, globalThis.document?.baseURI).hostname;
    }
    catch {
        return false;
    }
    return host === "localhost" || host === "[::1]" || /^127(\.\d{1,3}){3}$/.test(host);
}
export class LayaAdapter {
    endpoint;
    redirect;
    constructor(endpoint = DEFAULT_LAYA_ENDPOINT, redirect = "follow") {
        this.redirect = redirect;
        this.endpoint = endpoint;
    }
    async predict(request, timeoutMs = 500) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const resp = await fetch(this.endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(request),
                redirect: this.redirect,
                signal: controller.signal,
            });
            if (!resp.ok) {
                clearTimeout(timer);
                return null;
            }
            const data = (await resp.json());
            clearTimeout(timer);
            return data;
        }
        catch {
            clearTimeout(timer);
            return null;
        }
    }
}
//# sourceMappingURL=laya-adapter.js.map