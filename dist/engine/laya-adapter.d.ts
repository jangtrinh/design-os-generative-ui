export interface LayaPredictRequest {
    state: string;
    questions: Record<string, {
        type: "choice" | "score" | "noul";
        instructions: string;
        criteria?: Record<string, string> | string[];
    }>;
}
export interface LayaPredictResponse {
    answers: Record<string, {
        choice?: string;
        confidence?: number;
        score?: number;
        truth_probability?: number;
        probabilities?: Record<string, number>;
    }>;
}
export declare const DEFAULT_LAYA_ENDPOINT = "http://127.0.0.1:8000/predict";
/**
 * True when a URL can only reach the machine this code runs on. Names under .localhost do not
 * count: browsers pin them to loopback, but Node asks the system resolver.
 */
export declare function isLoopbackUrl(url: string): boolean;
export declare class LayaAdapter {
    private endpoint;
    private redirect;
    constructor(endpoint?: string, redirect?: RequestRedirect);
    predict(request: LayaPredictRequest, timeoutMs?: number): Promise<LayaPredictResponse | null>;
}
//# sourceMappingURL=laya-adapter.d.ts.map