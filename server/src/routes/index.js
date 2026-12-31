import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";

const v1Router = Router();

v1Router.use("/auth", authRoutes);
v1Router.use("/users", userRoutes);

// Future business routes (workflows, credentials, executions) mount here under /api/v1
// and MUST enforce requireAuthentication → ensureAppUser → requireActiveUser.

export default v1Router;
