/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    api: import("./lib/api.server").ServerApi;
  }
}

interface ImportMetaEnv {
  readonly API_URL?: string;
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_META_PIXEL_ID?: string;
  readonly PUBLIC_GTM_ID?: string;
}
