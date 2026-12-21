import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { defineRoutes, NameRoute } from "./index.js";

const app = defineRoutes([
  {
    path: "/orgs/:orgId",
    children: [
      {
        path: "projects/:projectId",
        children: [
          { name: "project", index: true },
          { name: "activity", path: "activity" },
        ],
      },
      { name: "org", index: true },
      { name: "search", path: "search/:term?" },
      { name: "files", path: "files/*" },
    ],
  },
] as const);
declare const typedNavigate: ReturnType<typeof app.useNavigate>;

// These calls are intentionally checked by `tsc` as well as serving as API examples.
app.href("project", { orgId: "acme", projectId: 42 });
app.href("activity", { orgId: "acme", projectId: 42 });
app.href("org", { orgId: "acme" });
app.href("search", { orgId: "acme" });
app.href("search", { orgId: "acme", term: "open" });
app.href("files", { orgId: "acme", "*": "reports/q1.csv" });
if (false) {
  // @ts-expect-error inherited orgId is required
  app.href("project", { projectId: 42 });
  // @ts-expect-error projectId is required
  app.href("project", { orgId: "acme" });
  // @ts-expect-error route names are inferred from the tree
  app.href("missing");
  typedNavigate("project", { orgId: "acme", projectId: 42 }, { replace: true });
}

describe("defineRoutes href", () => {
  it("builds paths from nested route segments and inherited parameters", () => {
    expect(app.href("project", { orgId: "acme", projectId: 42 })).toBe(
      "/orgs/acme/projects/42",
    );
    expect(
      app.href("activity", { orgId: "acme", projectId: "42" }),
    ).toBe("/orgs/acme/projects/42/activity");
  });

  it("supports optional parameters and splats", () => {
    expect(app.href("search", { orgId: "acme" })).toBe("/orgs/acme/search");
    expect(app.href("search", { orgId: "acme", term: "open" })).toBe(
      "/orgs/acme/search/open",
    );
    expect(app.href("files", { orgId: "acme", "*": "reports/q1.csv" })).toBe(
      "/orgs/acme/files/reports/q1.csv",
    );
  });

  it("rejects duplicate names", () => {
    expect(() =>
      defineRoutes([
        { name: "same", path: "one" },
        { name: "same", path: "two" },
      ]),
    ).toThrow('Duplicate route name: "same"');
  });

  it("parses the exported JSX route marker", () => {
    const jsxApp = defineRoutes(
      createElement(
        NameRoute,
        { path: "auth", element: null },
        createElement(NameRoute, {
          name: "login",
          path: "login",
          element: null,
        }),
      ),
    );
    expect(jsxApp.href("login")).toBe("/auth/login");
    expect(jsxApp.routes).toHaveLength(1);
  });
});
