# DAYMARK Architecture

## Core Principles
- **Simplicity & Calm UX**: Warm ivory/neutral backgrounds, deep forest green accents, zero gamification clutter.
- **Cost Optimisation & AI Independence**: AI is optional, disabled by default (`AI_ENABLED=false`), and only triggered explicitly by the user. All AI keys stay on the backend.
- **Multi-User Isolation**: Every user-owned record carries a `user_id` foreign key and is scoped at the repository layer.

## Backend Layering
`Router (app/api/)` → `Schema (app/schemas/)` → `Service (app/services/)` → `Repository (app/repositories/)` → `Model (app/models/)`

## Abstractions
- **AI Layer (`backend/app/integrations/ai/`)**: Provider-independent interface (`AIProvider`).
- **Storage Layer (`backend/app/integrations/storage/`)**: `StorageBackend` supporting `LocalStorageBackend` initially and `S3StorageBackend` in the future.
- **Digital Wellbeing Boundary**: Isolated service boundary for future native iOS (`FamilyControls`, `DeviceActivity`, `ManagedSettings`) and Android (Usage Access) integrations. No fake browser-level app blocking.
