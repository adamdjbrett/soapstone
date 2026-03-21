import { DateTime } from "luxon";
import pluginRss from "@11ty/eleventy-plugin-rss";

const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export default function(eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPassthroughCopy({ "static": "/" });
  eleventyConfig.addPassthroughCopy({ "fonts": "fonts" });

  const getPostItems = (collectionApi) =>
    collectionApi
      .getFilteredByGlob("content/posts/*.{md,njk,html}")
      .filter((item) => item.data.draft !== true)
      .sort((a, b) => b.date - a.date);

  eleventyConfig.addFilter("readableDate", (value, format = "dd LLL yyyy") => {
    const date = toDate(value);
    if (!date) return "";
    return DateTime.fromJSDate(date, { zone: "utc" }).toFormat(format);
  });
  eleventyConfig.addFilter("htmlDateString", (value) => {
    const date = toDate(value);
    if (!date) return "";
    return DateTime.fromJSDate(date, { zone: "utc" }).toFormat("yyyy-LL-dd");
  });
  eleventyConfig.addFilter("isoDate", (value) => {
    const date = toDate(value) || new Date();
    return DateTime.fromJSDate(date, { zone: "utc" }).toUTC().toISO();
  });
  eleventyConfig.addFilter("currentYear", () => DateTime.now().toFormat("yyyy"));
  eleventyConfig.addFilter("slugify", (value) => String(value || "").toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-"));
  eleventyConfig.addFilter("absoluteUrl", (url, base = "http://localhost:8080") => {
    if (!url) return base;
    return new URL(url, base).toString();
  });

  eleventyConfig.addCollection("posts", (collectionApi) => getPostItems(collectionApi));

  eleventyConfig.addCollection("postsByYear", (collectionApi) => {
    const grouped = new Map();
    for (const post of getPostItems(collectionApi)) {
      const year = DateTime.fromJSDate(post.date, { zone: "utc" }).toFormat("yyyy");
      if (!grouped.has(year)) {
        grouped.set(year, []);
      }
      grouped.get(year).push(post);
    }
    return Array.from(grouped, ([year, posts]) => ({ year, posts }));
  });

  eleventyConfig.addCollection("tagList", (collectionApi) => {
    const tags = new Set();
    for (const item of getPostItems(collectionApi)) {
      for (const tag of item.data.tags || []) {
        if (["all", "posts"].includes(tag)) continue;
        tags.add(tag);
      }
    }
    return [...tags].sort((a, b) => a.localeCompare(b));
  });
  return {
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html"],
    dir: { input: "content", includes: "../_includes", data: "../_data", output: "_site" }
  };
}
