---
applyTo: "**/*.ps1,**/*.psm1"
---
- Use PowerShell 7 unless a module requires Windows PowerShell 5.1; if it does, say so at the top of the script. Start every script with Set-StrictMode -Version Latest and $ErrorActionPreference = 'Stop'.
- Splat parameters from hashtables. Never build commands from strings or use Invoke-Expression.
- No PowerShell bridge or custom MCP runtime exists; do not introduce one.
- Only deploy/ may call New-DlpCompliancePolicy, New-DlpComplianceRule or Set-DlpCompliancePolicy. New policies always use -Mode TestWithoutNotifications.
- No ops/inventory/ scripts are implemented. Any future approved inventory scripts must be run manually by admins, not by MCP; their scope is limited to starting and exporting SharePoint Advanced Management reports and reading Exchange permissions.
- Load certificates as objects at run time. Never write PFX files, passwords or tokens to disk or output.
- Write Pester 5 tests for every script, and mock every tenant cmdlet.
