// Production: the web server forwards /api and /media to the backend
// (nginx.conf for Docker, vercel.json rewrites for Vercel), so the app
// talks to its own origin and needs no CORS.
export const environment = {
  production: true,
  apiUrl: '/api',
  mediaBaseUrl: '',
};
