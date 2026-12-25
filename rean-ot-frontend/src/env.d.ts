/// <reference types="vite/client" />

declare module "*.vue" {
  import type { DefineComponent } from "vue";

  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}

declare module "emoji-picker-element";

declare module "vite/client" {
  interface ImportMetaEnv {
    readonly VITE_GOOGLE_CLIENT_ID?: string;
  }
}

interface GoogleCredentialResponse {
  credential: string;
}

interface Window {
  __ENV?: { VITE_API_BASE_URL?: string };

  google?: {
    accounts: {
      id: {
        initialize: (config: {
          client_id: string;
          callback: (resp: GoogleCredentialResponse) => void;
        }) => void;
        renderButton: (
          parent: HTMLElement,
          options: {
            theme?: string;
            size?: string;
            width?: number | string;
            text?: string;
            type?: string;
          },
        ) => void;
      };
    };
  };
}
