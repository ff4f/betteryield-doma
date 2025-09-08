/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DOMA_GRAPHQL_URL: string;
  readonly VITE_DOMA_API_BASE: string;
  readonly VITE_DOMA_CHAIN_ID: string;
  readonly VITE_DOMA_RPC: string;
  readonly VITE_DOMA_EXPLORER_BASE: string;
  readonly VITE_DOMA_API_KEY?: string;
  readonly VITE_DOMA_API_KEY_HEADER_NAME?: string;
  readonly VITE_DOMA_API_KEY_PREFIX?: string;
  readonly VITE_USE_MOCKS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  ethereum?: {
    request: (args: { method: string; params?: any[] }) => Promise<any>;
    on: (event: string, callback: (data: any) => void) => void;
    removeListener: (event: string, callback: (data: any) => void) => void;
  };
}