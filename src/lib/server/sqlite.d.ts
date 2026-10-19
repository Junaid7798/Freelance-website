declare module 'node:sqlite' {
  type Input = string | number | bigint | null | Uint8Array;
  type Output = string | number | bigint | null | Uint8Array;
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): {
      get(...parameters: Input[]): Record<string, Output> | undefined;
      all(...parameters: Input[]): Record<string, Output>[];
      run(...parameters: Input[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    };
    close(): void;
  }
}
