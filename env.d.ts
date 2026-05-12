declare module '@env' {
  export const API_BASE_URL: string;
  export const SOCKET_URL: string;
  export const STRIPE_PUBLISHABLE_KEY: string;
  export const MAPS_API_KEY: string;
  export const ENV: 'development' | 'staging' | 'production';
}
