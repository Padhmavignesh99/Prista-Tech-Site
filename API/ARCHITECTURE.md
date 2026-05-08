# API Clean Architecture (Onion/Hexagonal Style)

This solution keeps the same behavior and workflow, but is now split into separate projects by layer:

- `API.Domain`
  - Core business entities and domain models (`Entities`).

- `API.Application`
  - Service interfaces/ports (`Abstractions`).
  - Request/response contracts (`DTOs`).
  - Mapping logic (`Mappings`).
  - Application DI entry (`Composition`).

- `API.Infrastructure`
  - EF Core context, seeders, and migrations (`Persistence`, `Migrations`).
  - Security option models (`Security`).
  - Adapter/service implementations (`Services`).
  - Infrastructure DI entry (`Composition`).

- `API` (WebApi / Presentation)
  - Controllers (`Presentation/Controllers`).
  - HTTP middleware wiring (`Presentation/Composition`).
  - Composition root in `Program.cs`.

## Security Posture Preserved

Security settings and behavior were retained:

- JWT authentication and validation.
- Identity password and lockout policies.
- Role-based authorization policy (`AdminOnly`).
- CORS policy split by environment.
- Global rate limiting.
- Security headers middleware.
- HSTS/HTTPS environment behavior.

## Notes

- Business logic and endpoint workflows are unchanged.
- Existing namespaces were intentionally preserved to avoid behavior regressions while improving structure.
