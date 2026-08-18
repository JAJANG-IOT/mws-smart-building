# MWS Smart Building - HAOS Deployment Workflow

This repository is the source of truth for the MWS Home Assistant project.

## Safety rules

1. Never commit `secrets.yaml`, `.storage/`, databases, logs, or backups.
2. Keep only one active copy of each package inside `/config/packages/`.
3. Use stable production filenames such as `school_schedule_global.yaml` instead of version suffixes.
4. Versioning is handled by Git commits, pull requests, and tags.
5. Before restarting Home Assistant, always run **Check configuration**.
6. Test automation changes in Observer Mode where available before enabling physical outputs.

## Repository to HAOS mapping

| Repository | HAOS |
| --- | --- |
| `packages/` | `/config/packages/` |
| `themes/` | `/config/themes/` |
| `dashboards/` | dashboard YAML location configured in HA |
| `www/mws/` | `/config/www/mws/` |

## Recommended change workflow

1. Create a branch such as `feature/...`, `fix/...`, or `design/...`.
2. Make one logical group of changes.
3. Validate YAML/JavaScript syntax.
4. Open a pull request into `main`.
5. Review the diff.
6. Merge only after the change is ready to deploy.
7. Copy/pull the merged files to HAOS.
8. Run Home Assistant **Check configuration**.
9. Reload the relevant integration/theme when possible; restart only when required.
10. Verify the result and keep Observer Mode enabled during first automation tests where appropriate.

## Commit prefixes

- `feat:` new functionality
- `fix:` bug fix
- `style:` visual-only change
- `refactor:` internal restructuring without intended behavior change
- `docs:` documentation
- `chore:` repository/tooling maintenance

## Production principle

`main` represents the latest reviewed configuration intended for production. Experimental work should remain on feature branches until it has been tested and reviewed.
