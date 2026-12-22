# IotEcommerce

## WebRTC call relay configuration

Group calls use public STUN by default. To support restricted networks, configure a TURN REST-compatible relay on the API. Set `WorkspaceTurn__Urls__0` to the relay address, for example `turns:turn.example.com:5349?transport=tcp`. Supply the matching `WorkspaceTurn__SharedSecret` through server secret storage. Use at least 32 random bytes.

The authenticated hub sends a temporary relay credential only to admitted call participants. `WorkspaceTurn__LifetimeSeconds` defaults to 3600 and is bounded to 300–14400 seconds. Size the lifetime for your calls. Do not put the shared secret in browser settings or mobile builds. Rotate any credentials distributed in previous releases.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.1.4.

## Development server

To start a local development server, run:

```bash
npm start
```

Use the project start script instead of a global `ng serve` command. It starts the
Angular/Vite server with the request-header allowance required while older
localhost authentication cookies are being migrated to their API-only scope.
Once the server is running, open your browser and navigate to
`http://localhost:4200/`. The application automatically reloads when source
files change.

The dev-server configuration disables Vite dependency prebundling (`prebundle:
false`). Excluding only `@angular/ssr` was insufficient: the same `fetchModule`
transport timeout also occurred for `deps_ssr/@angular_router.js`. Disabling
prebundling avoids that dependency-cache loading path while keeping server
rendering enabled. This setting affects the development server only; production
build settings are unchanged. Development bundles may be larger as a result.
After changing this setting, stop and restart the development server; an already
failed SSR module runner needs a fresh process. If old cache errors persist, stop
the server, run `npm run ng -- cache clean`, and then run `npm start`.
Run one development server per checkout to avoid sharing and invalidating the
same Angular cache across processes.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Prista app single sign-on

My Apps uses the shared PristaTech SSO ticket flow. See [app SSO setup and integration contract](../../docs/prista-app-sso.md) for Maintenance setup, per-app registration, session revocation, and rollout requirements.
