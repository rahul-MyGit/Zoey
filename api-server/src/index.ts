/*!
 * Notice for reused portions of the Zoey services and web app
 *
 * MIT License
 *
 * Copyright (c) 2026 Suksham Sharma
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 * associated documentation files (the "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
 * following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial
 * portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
 * LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
 * EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
 * USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

import express from "express";
import cors from "cors";
import apiRouter from "./api/routes/index";
import systemConfig from "./platform/config/index";
import { assertConfig } from "./platform/config/validate";
import { failInterruptedActions } from "./domain/actions/claim";
import { setupGracefulShutdown } from "./platform/utils/gracefulShutdown";

assertConfig();

const app = express();

app.use(express.json());
app.use(cors());
app.use("/api/v1", apiRouter);

failInterruptedActions()
  .then((count) => {
    if (count) console.warn(`[API] ${count} interrupted action(s) marked failed`);
  })
  .catch((err) => console.error("[API] Could not check for interrupted actions:", err));

const server = app.listen(systemConfig.PORT, () => {
  console.log(`[API] Server running on port ${systemConfig.PORT}`);
});

setupGracefulShutdown(server);
