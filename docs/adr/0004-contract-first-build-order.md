# Build order: data contract, then screens on mock data, then backend

The backend could be built first, or both parts at once. Instead the data contract (`docs/api-contract.md`, `frontend/src/types.ts`) was written first, then every screen was built against a mock of it, and the backend comes last and must fit the contract without frontend changes. Building the screens on mock data finds missing or wrong data early, while it is still cheap to change, and the frontend never waits for the backend.

**Consequences:** the mock (`frontend/src/mocks`) must follow the contract exactly, and the contract changes only with Kim's approval and a change log entry. The backend's technology ([ADR 0010](0010-node-typescript-postgresql-backend.md)) can change without touching the contract.
