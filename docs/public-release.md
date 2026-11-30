# Public release readiness

This checklist governs a release candidate. An authorized owner must explicitly
approve the candidate and destination before publication or sharing history
or customer data. A public snapshot must not include the private Git history.

## Gate

1. Review the complete intended snapshot, untracked and ignored files, all
   intended Git history and reachable references, commit metadata, examples,
   URLs and release artifacts. Scan locally for secrets and sensitive data with
   approved tools and conduct human review without transmitting findings to
   external services. Stop and follow owner-directed rotation/remediation if
   anything is found. Do not assume deleting a current file removes history.
2. Prefer an independently reviewed clean snapshot for a new public repository
   unless the full history is separately approved. Exclude private checkpoint
   history and any internal feeds, paths, metadata or tenant information.
3. Obtain explicit owner decisions on license, copyright and contribution
   rights, third-party notices, branding, support, maintainers, CODEOWNERS and a
   functioning private vulnerability reporting channel. Verify that the
   CODEOWNERS account has the access required for review requests.
4. Verify the PyPI dependency lock with a fresh install and CI in a suitable
   public-like runner. A fresh, cache-disabled install directly from public
   PyPI passed on Windows x64 / Python 3.12.10 on 2026-11-27, followed by all
   Python checks; see [the validation record](testing-troubleshooting.md#local-validation-record).
   This installed public dependencies and built the local project; it did not
   publish or install a public advisor distribution. Hosted runners and CI
   remain unavailable, so runner portability is still unverified. Validate
   action tags, minimal permissions and dependency/secret scanning. A disabled
   private hosted runner is not proof of portability.
5. Review the [active design](plan.md), limitations, operator and analyst
   guidance, lab results and release notes. Confirm no material in the release
   implies that policy validation/deployment or untested tenant flows exist.
6. Obtain owner approval for the candidate and separately for the destination,
   visibility and publication. Record unresolved findings as release blockers.

No license, maintainer identity, clean-history certification or public release
approval is implied by this checklist.
