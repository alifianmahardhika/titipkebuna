import app from "./app";

// Bun menjalankan default export { port, fetch } sebagai server HTTP.
export default {
  port: 8787,
  fetch: app.fetch,
};

console.log("API dev server: http://localhost:8787");
