// Type declarations for sqlite3 and sqlite (optional native modules)
// Patient data is stored in Google Cloud Healthcare FHIR API;
// these are only used for an optional local cache in dev mode.

declare module 'sqlite3' {
  const sqlite3: {
    Database: any;
    verbose(): void;
    OPEN_READONLY: number;
    OPEN_READWRITE: number;
    OPEN_CREATE: number;
    SQLITE_OPEN_SHAREDCACHE: number;
  };
  export default sqlite3;
}

declare module 'sqlite' {
  export function open(options: { filename: string; driver: any }): Promise<any>;
  export interface OpenOptions {
    filename: string;
    driver: any;
  }
}
