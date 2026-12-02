---
applyTo: ".github/workflows/**"
---
- Default permissions: contents: read. Add id-token: write only to jobs that sign in to Azure with OIDC.
- Use the current major versions of actions. Don't invent commit SHAs.
- Never echo secrets, tokens or certificate material. Don't use pull_request_target.
- Future deployment jobs must run on windows-latest. Policy creation must use the simulation environment; promotion must use the enforcement environment, with required reviewers. Neither workflow is implemented.
