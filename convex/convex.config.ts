import { defineApp } from "convex/server";
import aggregate from "@convex-dev/aggregate/convex.config.js";
import migrations from "@convex-dev/migrations/convex.config.js";
import polar from "@convex-dev/polar/convex.config";
import rateLimiter from "@convex-dev/rate-limiter/convex.config";

const app = defineApp();
app.use(rateLimiter);
app.use(polar);
app.use(migrations);
app.use(aggregate, { name: "usageByKind" });
app.use(aggregate, { name: "usageByDownloadOs" });
app.use(aggregate, { name: "githubClones" });

export default app;
