# Offline schema snapshots

The versioned, machine-readable Agent Plugins and Microsoft schemas in this directory come from the official endpoints in [platform config](../config/platforms.json). They make validation independent of external services. Update deliberately with `node scripts/update-schemas.mjs`, review any changed contracts, and run all three environment validations. The validators for configurations without a published JSON schema cover the fields this project emits.
