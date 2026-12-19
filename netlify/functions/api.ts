import app from "../../server/app";

export default (req: Request) => app.fetch(req);

export const config = { path: "/api/*" };
