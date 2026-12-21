import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
} from "react-router";
import { defineRoutes, NameRoute } from "../src/index.js";

function RootLayout() {
  return (
    <main>
      <h1>Named routes demo</h1>
      <nav>
        <Link to={app.href("home")}>Home</Link>
        {" · "}
        <Link to={app.href("projects")}>Projects</Link>
        {" · "}
        <Link to={app.href("project", { projectId: "42" })}>Project 42</Link>
      </nav>
      <hr />
      <Outlet />
    </main>
  );
}

function Home() {
  return <p>Welcome. Choose a project from the navigation.</p>;
}

function Projects() {
  const navigate = app.useNavigate();
  return (
    <section>
      <h2>Projects</h2>
      <button onClick={() => navigate("project", { projectId: 42 })}>
        Open project 42
      </button>
    </section>
  );
}

function Project() {
  return <h2>Project details</h2>;
}

const app = defineRoutes(
  <NameRoute name="root" path="/" element={<RootLayout />}>
    <NameRoute name="home" index element={<Home />} />
    <NameRoute name="projects" path="projects" element={<Projects />} />
    <NameRoute path="projects">
      <NameRoute name="project" path=":projectId" element={<Project />} />
    </NameRoute>
  </NameRoute>,
);

const router = createBrowserRouter(app.routes);

export function App() {
  return <RouterProvider router={router} />;
}
