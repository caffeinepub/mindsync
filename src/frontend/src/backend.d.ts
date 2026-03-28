import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface backendInterface {
    /**
     * / Clears the text for a given session.
     * / Does nothing if the session does not exist.
     */
    clearSession(sessionId: string): Promise<void>;
    /**
     * / Gets the current text for a session.
     * / Returns null if the session does not exist or has no text set.
     */
    getSessionText(sessionId: string): Promise<string | null>;
    /**
     * / Sets the current text for a session.
     * / If the session does not exist, it will be created.
     */
    setSessionText(sessionId: string, content: string): Promise<void>;
}
