---
applyTo: ".github/workflows/**"
---
- Default permissions: contents: read. Add id-token: write only to jobs that sign in to Azure with OIDC.
- Use the current major versions of actions. Don't invent commit SHAs.
- Never echo secrets, tokens or certificate material. Don't use pull_request_target.
- Deployment jobs run on windows-latest. Policy creation uses the simulation environment; promotion uses the enforcement environment, which has required reviewers.
