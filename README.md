# @mani1124/react-router-named-routes

Build URLs and navigate by route name with React Router. Define a route tree once, assign names to the routes you want to address, and use `href()` or a typed `useNavigate()` helper throughout your app. Nested route paths are combined automatically.

## Installation

```sh
pnpm add @mani1124/react-router-named-routes
```

The package uses React and React Router. Import `createBrowserRouter`, `Link`, and `RouterProvider` from `react-router` as usual.

## Route object API

The route object API preserves literal route names in TypeScript, providing autocomplete and checking required path parameters.

```tsx
import { createBrowserRouter, Link, RouterProvider } from "react-router";
import { defineRoutes } from "@mani1124/react-router-named-routes";

function ProjectPage() {
  return <h1>Project</h1>;
}

const app = defineRoutes([
  {
    path: "/",
    children: [
      { name: "home", index: true, element: <h1>Home</h1> },
      {
        path: "projects",
        children: [
          { name: "project", path: ":projectId", element: <ProjectPage /> },
        ],
      },
    ],
  },
]);

const router = createBrowserRouter(app.routes);

function Navigation() {
  const navigate = app.useNavigate();

  return (
    <>
      <Link to={app.href("home")}>Home</Link>
      <Link to={app.href("project", { projectId: 42 })}>Project 42</Link>
      <button onClick={() => navigate("project", { projectId: 42 })}>
        Open project 42
      </button>
    </>
  );
}

export function App() {
  return <RouterProvider router={router} />;
}
```

`app.href("project", { projectId: 42 })` returns `/projects/42`. Parameters from ancestor paths are included too, so if `:orgId` is on a parent route, the named child route requires both `orgId` and its own parameters. Required parameters must be supplied; optional parameters such as `:tab?` can be omitted. React Router splats use the `"*"` parameter key. Parameter values may be strings or numbers.

`app.useNavigate()` is a hook and must be called while rendering a component under a React Router provider. It returns a function that takes a route name, its parameters, and optionally React Router `NavigateOptions`:

```tsx
const navigate = app.useNavigate();
navigate("project", { projectId: 42 }, { replace: true });
```

## JSX route API

For JSX route trees, use the exported `NameRoute` marker inside `defineRoutes()`. `defineRoutes()` reads the tree and returns standard React Router route objects.

```tsx
import { createBrowserRouter } from "react-router";
import { defineRoutes, NameRoute } from "@mani1124/react-router-named-routes";

const app = defineRoutes(
  <NameRoute path="auth" element={<AuthLayout />}>
    <NameRoute name="login" path="login" element={<Login />} />
    <NameRoute name="signup" path="signup" element={<Signup />} />
    <NameRoute name="resetPassword" path="reset-password" element={<ResetPassword />} />
  </NameRoute>,
);

const router = createBrowserRouter(app.routes);
app.href("resetPassword"); // "/auth/reset-password"
```

Only this package's `NameRoute` component can be used as a child in the JSX definition tree. The JSX overload accepts route names as strings, so TypeScript cannot infer a literal route-name union or validate each route's parameters. Use the route object API when those checks and autocomplete are needed.

## Demo

Run the included Vite demo from the repository root:

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite. The demo shows home, projects, and Project 42 links, plus programmatic navigation. Its entry point is [`examples/main.tsx`](examples/main.tsx), served from [`index.html`](index.html); the JSX route example is in [`examples/basic.tsx`](examples/basic.tsx).

Run the type checks and tests with:

```sh
pnpm typecheck
pnpm test
```
