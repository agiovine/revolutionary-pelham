// Directory data for every person record in src/people/.
// A record is only built and listed when "Show on public site" (published) is checked,
// so you can add drafts one by one and publish each when it is ready.
module.exports = {
  layout: "person.njk",
  tags: ["person"],
  eleventyComputed: {
    title: (data) => `${data.given || ""} ${data.surname || ""}`.trim(),
    permalink: (data) => (data.published ? `/people/${data.page.fileSlug}/` : false),
    eleventyExcludeFromCollections: (data) => !data.published
  }
};
