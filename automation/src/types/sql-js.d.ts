declare module "sql.js" {
  type SqlJsConfig = {
    locateFile?: (file: string) => string;
  };

  type SqlJsStatic = {
    Database: new (data?: Uint8Array) => SqlJsDatabase;
  };

  type SqlJsDatabase = {
    exec: (sql: string) => unknown[];
    run: (sql: string, params?: unknown[]) => void;
    export: () => Uint8Array;
    close: () => void;
  };

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
}
