# Repository Guidelines

## Project Structure

- `src/pages/` contains route-level pages, including `homePage/`.
- `src/components/` contains reusable UI and interactive components such as `Playground`.
- `src/router/routes.config.tsx` is the single route table. `src/router/routes.tsx` renders it with `useRoutes` and `Suspense`.
- `src/store/` contains Zustand stores.
- `src/styles/global.less` contains global Less styles. `src/styles/tailwind.css` is the Tailwind entry point.
- `src/test/` contains Vitest setup. Static assets belong in `src/assets/` or `public/` when they must be served by URL.

## Development Commands

Use `pnpm install` to install dependencies. Use `pnpm dev` for the Vite development server, `pnpm build` for the TypeScript and production build, `pnpm lint` for Oxlint, `pnpm test` for a single Vitest run, `pnpm test:watch` for watch mode, and `pnpm preview` to preview the production bundle.

## Styling and Naming

Use TypeScript, React function components, two-space indentation, single quotes, and no semicolons. Use Tailwind utility classes for component layout and presentation. Put shared selectors and design tokens in `global.less`. Pixel values are processed by `postcss-pxtorem`; preserve one-pixel borders where needed. Use PascalCase for components, camelCase for hooks and functions, and descriptive route and store names.

## React and LeaferJS

Keep route pages in `src/pages/` and load them with `React.lazy` in the route table. Wrap asynchronous route rendering in `Suspense`. Do not bind Leafer instances or elements to reactive state. Create Leafer instances in a dedicated hook under `src/hooks/`, and always destroy the instance in the hook cleanup function. Keep canvas dimensions responsive and provide visible sample content for development.

## Testing and Contributions

Name tests with `.test.ts` or `.test.tsx`, place them beside the code they cover, and test user-visible behavior with Testing Library. Run lint, tests, and build before submitting changes. Use concise imperative commit subjects such as `feat: add canvas page` or `fix: clean up leafer instance`. Pull requests should describe the change, list validation commands, link an issue when applicable, and include screenshots for visual updates.

## Documentation

Use the official LeaferJS documentation for API details: https://www.leaferjs.com/ui/guide/
