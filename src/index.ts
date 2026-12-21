import { Children, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { generatePath, useNavigate } from "react-router";
import type { NavigateOptions, RouteObject } from "react-router";

/** A React Router route with an optional globally unique name. */
export type NamedRouteObject = RouteObject & {
  name?: string;
  children?: NamedRouteObject[];
};

export type NamedRouteProps = Omit<NamedRouteObject, "children"> & {
  children?: ReactNode;
};

/** JSX marker used only inside defineRoutes(). */
export function NameRoute(_props: NamedRouteProps): null {
  return null;
}

type AnyRoute = {
  name?: string;
  path?: string;
  index?: boolean;
  children?: readonly AnyRoute[];
};
type JoinRoutePath<Parent extends string, Path extends string> = Path extends ""
  ? Parent extends "" ? "/" : Parent
  : Path extends `/${string}`
  ? Parent extends "" | "/"
    ? Path
    : `${Parent}/${Path extends `/${infer Rest}` ? Rest : Path}`
  : Parent extends "" | "/"
    ? `/${Path}`
    : `${Parent}/${Path}`;
type RouteFullPath<Parent extends string, Item> = Item extends { path: infer P extends string }
  ? JoinRoutePath<Parent, P>
  : Parent extends "" ? "/" : Parent;
type RouteUnion<R, Parent extends string = ""> = R extends readonly (infer Item)[]
  ? Item extends AnyRoute
    ? (Item & { __fullPath: RouteFullPath<Parent, Item> }) |
      (Item extends { children: infer C }
        ? RouteUnion<C, RouteFullPath<Parent, Item>>
        : never)
    : never
  : never;
type RouteNames<R> =
  RouteUnion<R> extends infer Item
    ? Item extends { name: infer N extends string }
      ? N
      : never
    : never;
type FindRoute<R, N extends string> = Extract<RouteUnion<R>, { name: N }>;
type ParamNames<S extends string> = S extends `${infer Head}/${infer Tail}`
  ? ParamNames<Head> | ParamNames<Tail>
  : S extends "*"
    ? "*"
    : S extends `${string}/*`
      ? "*" | ParamNames<S extends `${infer Rest}/*` ? Rest : "">
      : S extends `${string}:${infer Param}?${string}`
        ? Param
        : S extends `${string}:${infer Param}`
          ? Param
          : never;
type OptionalParamNames<S extends string> = S extends `${infer Head}/${infer Tail}`
  ? OptionalParamNames<Head> | OptionalParamNames<Tail>
  : S extends `${string}:${infer Param}?${string}`
    ? Param
    : never;
type RequiredParamNames<S extends string> = Exclude<ParamNames<S>, OptionalParamNames<S>>;
type ParamsForRoute<R, N extends string> = FindRoute<R, N> extends { __fullPath: infer Path extends string }
  ? { [K in RequiredParamNames<Path> & string]: string | number } &
      { [K in OptionalParamNames<Path> & string]?: string | number | null }
  : {};
type ParamsArg<R, N extends RouteNames<R> & string> = FindRoute<R, N> extends {
  __fullPath: infer Path extends string;
}
  ? [RequiredParamNames<Path>] extends [never]
    ? [params?: ParamsForRoute<R, N>]
    : [params: ParamsForRoute<R, N>]
  : [params?: ParamsForRoute<R, N>];

function collect(
  routes: readonly AnyRoute[],
  parentPath = "",
  registry = new Map<string, string>(),
): Map<string, string> {
  for (const route of routes) {
    const path = route.path
      ? `${parentPath.replace(/\/$/, "")}/${route.path.replace(/^\//, "")}`
      : parentPath || "/";
    if (route.name) {
      if (registry.has(route.name))
        throw new Error(`Duplicate route name: "${route.name}"`);
      registry.set(route.name, path || "/");
    }
    if (route.children) collect(route.children, path, registry);
  }
  return registry;
}

function createDefinition<const R extends readonly NamedRouteObject[]>(
  routes: R,
) {
  const registry = collect(routes as readonly AnyRoute[]);
  function href<N extends RouteNames<R> & string>(
    name: N,
    ...args: ParamsArg<R, N>
  ): string {
    const pattern = registry.get(name);
    if (!pattern) throw new Error(`Unknown route name: "${name}"`);
    const params = args[0] ?? {};
    return generatePath(
      pattern,
      Object.fromEntries(
        Object.entries(params).map(([key, value]) => [key, String(value)]),
      ),
    );
  }
  return {
    routes: routes as unknown as RouteObject[],
    href,
    /** Hook returning a navigate function with the same typed name and parameter contract as href. */
    useNavigate() {
      const navigate = useNavigate();
      return <N extends RouteNames<R> & string>(
        name: N,
        ...args: [...ParamsArg<R, N>, options?: NavigateOptions]
      ) => {
        const [params, options] = args;
        return navigate(
          href(
            name,
            ...((params === undefined ? [] : [params]) as unknown as ParamsArg<R, N>),
          ),
          options,
        );
      };
    },
  };
}

function parseRouteElement(
  element: ReactElement<NamedRouteProps>,
): NamedRouteObject {
  const props = element.props;
  const { children, ...routeProps } = props;
  const childElements = Children.toArray(children).filter(isValidElement);
  const parsedChildren = childElements.map((child) => {
    if (child.type !== NameRoute)
      throw new Error(
        "defineRoutes() JSX children must use the named Route component",
      );
    return parseRouteElement(child as ReactElement<NamedRouteProps>);
  });
  return {
    ...routeProps,
    ...(parsedChildren.length ? { children: parsedChildren } : {}),
  } as NamedRouteObject;
}

/** Build named route helpers from either route objects or this package's JSX Route tree. */
export function defineRoutes<const R extends readonly NamedRouteObject[]>(
  routes: R,
): ReturnType<typeof createDefinition<R>>;
export function defineRoutes(routes: ReactElement<NamedRouteProps>): {
  routes: RouteObject[];
  href(name: string, params?: Record<string, string | number>): string;
  useNavigate(): (
    name: string,
    params?: Record<string, string | number>,
    options?: NavigateOptions,
  ) => void;
};
export function defineRoutes(
  routes: readonly NamedRouteObject[] | ReactElement<NamedRouteProps>,
) {
  if (Array.isArray(routes)) return createDefinition(routes);
  return createDefinition([
    parseRouteElement(routes as ReactElement<NamedRouteProps>),
  ] as const) as unknown as {
    routes: RouteObject[];
    href(name: string, params?: Record<string, string | number>): string;
    useNavigate(): (
      name: string,
      params?: Record<string, string | number>,
      options?: NavigateOptions,
    ) => void;
  };
}
