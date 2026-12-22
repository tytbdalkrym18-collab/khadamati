"use strict";

const handler = require("./_api-handler.js");

module.exports = async function router(req, res) {
  const rawPath = String((req.query && req.query.__kh_path) || "").replace(/^\/+/, "");
  const query = { ...(req.query || {}) };
  delete query.__kh_path;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) value.forEach((item) => search.append(key, String(item)));
    else if (value !== undefined) search.append(key, String(value));
  }
  const path = `/api/${decodeURIComponent(rawPath)}`;
  req.url = `${path}${search.toString() ? `?${search.toString()}` : ""}`;
  req.query = query;
  return handler(req, res);
};

module.exports.config = { maxDuration: 60 };
