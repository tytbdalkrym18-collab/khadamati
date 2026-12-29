"use strict";

module.exports = async function sitemap(req, res) {
  req.url = "/api/sitemap";
  return require("./_api-handler.js")(req, res);
};

module.exports.config = { maxDuration: 60 };
