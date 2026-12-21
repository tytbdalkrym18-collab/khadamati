module.exports = async function handler(req, res) {
  const pathname = String(req.url || "").split("?")[0];
  if (pathname === "/api/time-organizer/ask") {
    return require("./time-organizer/ask.js")(req, res);
  }
  const { handler: apiHandler } = await import("../netlify/functions/api.mjs");
  const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
  const result = await apiHandler({
    path: String(req.url || "").split("?")[0],
    httpMethod: req.method,
    headers: req.headers,
    queryStringParameters: req.query || {},
    body,
  });
  const status = result.statusCode || 200;
  if (typeof res.status === "function") res.status(status);
  else res.statusCode = status;
  const headers = result.headers || {};
  const hasType = Object.keys(headers).some((key) => key.toLowerCase() === "content-type");
  if (!hasType) res.setHeader("content-type", "application/json; charset=utf-8");
  for (const [key, value] of Object.entries(headers)) {
    if (value !== undefined) res.setHeader(key, value);
  }
  if (typeof res.send === "function") res.send(result.body || "");
  else res.end(result.body || "");
};
