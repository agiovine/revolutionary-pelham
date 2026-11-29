const PATH_PREFIX = "/revolutionary-pelham/";
const fs = require("fs");
const path = require("path");

// Minimal, dependency-free JPEG/PNG pixel-size reader (just enough to size
// featured-image captions correctly; see "renderedImageWidth" filter below).
function readImageSize(absPath) {
  const buf = fs.readFileSync(absPath);
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    // PNG: width/height are big-endian uint32s at bytes 16 and 20.
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    // JPEG: walk markers looking for a Start Of Frame segment.
    let offset = 2;
    while (offset < buf.length - 9) {
      if (buf[offset] !== 0xff) { offset++; continue; }
      const marker = buf[offset + 1];
      const isSOF = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
      if (isSOF) {
        return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
      }
      offset += 2 + buf.readUInt16BE(offset + 2);
    }
  }
  return null;
}

module.exports = async function (eleventyConfig) {
  // The site is published at https://agiovine.github.io/revolutionary-pelham/ (a GitHub
  // "project site"), so every root-relative link (/assets/..., /people/...) needs the
  // /revolutionary-pelham/ prefix. HtmlBasePlugin adds it to href/src attributes
  // automatically at build time; templates keep plain "/..." links. If the site later
  // moves to its own domain, change PATH_PREFIX below to "/".
  const { HtmlBasePlugin } = await import("@11ty/eleventy");
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy("admin");
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // The pixel width a featured image will actually render at once capped by
  // max-height (480px in style.css), so its <figcaption> can be sized to
  // match exactly instead of guessing via CSS shrink-to-fit.
  eleventyConfig.addFilter("renderedImageWidth", (imgPath, maxHeight) => {
    if (!imgPath) return null;
    try {
      const abs = path.join(__dirname, "src", imgPath.replace(/^\//, ""));
      const dims = readImageSize(abs);
      if (!dims || !dims.width || !dims.height) return null;
      const cap = maxHeight || 480;
      const scale = dims.height > cap ? cap / dims.height : 1;
      return Math.round(dims.width * scale);
    } catch (e) {
      return null;
    }
  });

  // Find a source-page collection item by its code (S1-S10, Other).
  eleventyConfig.addFilter("findByCode", (items, code) =>
    (items || []).find((i) => i.data.code === code)
  );

  // People whose coverage marks a given source as "Found".
  eleventyConfig.addFilter("foundInSource", (people, code) =>
    (people || []).filter((s) =>
      (s.data.coverage || []).some((cv) => cv.source === code && cv.status === "Found")
    )
  );

  // Person records credited to a given contributor name.
  eleventyConfig.addFilter("contributedBy", (people, name) =>
    (people || []).filter((s) => s.data.contributor === name)
  );

  // True when a string looks like a URL (so we can render it as a link).
  eleventyConfig.addFilter("isUrl", (s) => typeof s === "string" && /^https?:\/\//i.test(s));

  // Person records whose burial cemetery matches a given cemetery name.
  eleventyConfig.addFilter("buriedAt", (people, name) =>
    (people || []).filter((s) => s.data.burial_cemetery === name)
  );

  // Find a cemetery-page item by its name (to link a person's burial place).
  eleventyConfig.addFilter("findCemetery", (cems, name) =>
    (cems || []).find((c) => c.data.name === name)
  );

  // Extract the numeric cemetery ID from a Find a Grave cemetery URL.
  eleventyConfig.addFilter("fgCemeteryId", (url) => {
    const m = (url || "").match(/cemetery\/(\d+)/);
    return m ? m[1] : "";
  });

  // Approximate age range during the Revolutionary War (1775-1783) from a birth year.
  eleventyConfig.addFilter("ageInRevolution", (birth) => {
    const m = String(birth || "").match(/(\d{4})/);
    if (!m) return "";
    const y = parseInt(m[1], 10);
    if (y > 1783) return "";
    const a1 = Math.max(0, 1775 - y);
    const a2 = 1783 - y;
    const approx = /c\.|~|ca\.?/i.test(String(birth)) ? "~" : "";
    return a1 === a2 ? approx + a1 : approx + a1 + "–" + a2;
  });

  const bySurname = (a, b) => {
    const s = (a.data.surname || "").localeCompare(b.data.surname || "");
    return s !== 0 ? s : (a.data.given || "").localeCompare(b.data.given || "");
  };

  // All published person records, A-Z. (Unpublished drafts are excluded in
  // src/people/people.11tydata.js and never reach any collection.)
  eleventyConfig.addCollection("people", (c) =>
    c.getFilteredByGlob("src/people/*.md").sort(bySurname)
  );

  // ---- Roles, events and DAR status --------------------------------------
  const ROLE_GROUPS = require("./src/_data/roleGroups.json").groups;
  const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  eleventyConfig.addFilter("slugify2", slug);

  // People with at least one role in a given event.
  eleventyConfig.addFilter("inEvent", (people, event) =>
    (people || []).filter((p) => (p.data.roles || []).some((r) => r.event === event))
  );

  // People holding any of the given roles in a given event.
  eleventyConfig.addFilter("withRoles", (people, event, roleNames) =>
    (people || []).filter((p) =>
      (p.data.roles || []).some((r) => (event === "*" || r.event === event) && (roleNames || []).includes(r.role))
    )
  );

  // People in an event whose roles there are not in any listed group ("Other roles").
  eleventyConfig.addFilter("withOtherRoles", (people, event) => {
    const known = new Set(
      ROLE_GROUPS.filter((g) => g.event === event || g.event === "*").flatMap((g) => g.roles)
    );
    return (people || []).filter((p) =>
      (p.data.roles || []).some((r) => r.event === event && !known.has(r.role))
    );
  });

  // Role groups that apply to an event (event-specific groups, then the "any event" ones).
  eleventyConfig.addFilter("groupsForEvent", (groups, event) =>
    (groups || []).filter((g) => g.event === event || g.event === "*")
  );

  // A person's role entries for one event (full objects, in entry order).
  eleventyConfig.addFilter("roleEntriesIn", (roles, event) =>
    (roles || []).filter((r) => r.event === event)
  );

  // Roles a person held in one event, as a short readable list.
  eleventyConfig.addFilter("rolesIn", (roles, event) =>
    [...new Set((roles || []).filter((r) => r.event === event).map((r) => r.role))].join(", ")
  );

  // One-line summary under a name in lists: DAR status, then roles by event.
  eleventyConfig.addFilter("personMeta", (d) => {
    const parts = [];
    const byEvent = {};
    (d.roles || []).forEach((r) => {
      if (!r.event || !r.role) return;
      (byEvent[r.event] = byEvent[r.event] || new Set()).add(r.role);
    });
    Object.keys(byEvent).forEach((ev) => parts.push(`${ev}: ${[...byEvent[ev]].join(", ")}`));
    if (d.dar_status && d.dar_status !== "Not yet assessed") parts.unshift(d.dar_status);
    return parts.join(" · ");
  });

  eleventyConfig.addFilter("byDarStatus", (people, status) =>
    (people || []).filter((p) => (p.data.dar_status || "Not yet assessed") === status)
  );

  // Find a person page by its ID (PEL-xxxx), for family and same-as links.
  eleventyConfig.addFilter("findPerson", (people, id) =>
    (people || []).find((p) => String(p.data.id || "").toUpperCase() === String(id || "").toUpperCase())
  );

  // Research-status groups on the browse page.
  eleventyConfig.addFilter("byResearchStatus", (people, status) =>
    (people || []).filter((s) => (s.data.research_status || "Not started") === status)
  );
  const RESEARCH_ANCHORS = {
    "Complete": "research-complete",
    "Under review": "research-under-review",
    "In progress": "research-in-progress",
    "Not started": "research-not-started"
  };
  eleventyConfig.addFilter("researchStatusAnchor", (status) => RESEARCH_ANCHORS[status] || "");
  eleventyConfig.addFilter("darAnchor", (status) => {
    const hit = require("./src/_data/darStatuses.json").find((x) => x.name === status);
    return hit ? hit.anchor : "";
  });

  eleventyConfig.addCollection("cemeteryPages", (c) =>
    c
      .getFilteredByGlob("src/cemeteries/*.md")
      .sort((a, b) => (a.data.name || "").localeCompare(b.data.name || ""))
  );

  // Cemetery pages filtered by status (Current / Historical / ...), for grouped browsing.
  eleventyConfig.addFilter("byCemStatus", (cems, status) =>
    (cems || []).filter((c) => c.data.status === status)
  );

  // Friendlier display labels for cemetery status values.
  // Add new entries here (and a matching group in cemeteries.njk) as new statuses appear.
  const CEM_STATUS_LABELS = {
    Current: "Current Pelham Cemetery",
    Historical: "Historical Pelham Cemetery"
  };
  eleventyConfig.addFilter("cemStatusLabel", (status) => CEM_STATUS_LABELS[status] || status);

  eleventyConfig.addCollection("sourcePages", (c) =>
    c
      .getFilteredByGlob("src/sources/*.md")
      .sort((a, b) => (a.data.order || 0) - (b.data.order || 0))
  );

  eleventyConfig.addCollection("contributorPages", (c) =>
    c
      .getFilteredByGlob("src/contributors/*.md")
      .sort((a, b) => (a.data.name || "").localeCompare(b.data.name || ""))
  );

  eleventyConfig.addFilter("displayName", (d) =>
    `${d.given || ""} ${d.surname || ""}`.trim()
  );

  return {
    pathPrefix: PATH_PREFIX,
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk"
  };
};
