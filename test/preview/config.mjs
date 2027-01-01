// Shows the results of the plugin in the browser: npm run preview
// A server is needed, because YouTube does not play videos in pages opened as a file.
import liteYoutube from "../../eleventy.js";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(liteYoutube);
  eleventyConfig.setServerOptions({ showAllHosts: false });
  return { dir: { input: "test/preview", output: "test/preview/_site" } };
}
