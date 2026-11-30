---
applyTo: "**/*.ps1,**/*.psm1"
---
- Use PowerShell 7 unless a module requires Windows PowerShell 5.1; if it does, say so at the top of the script. Start every script with Set-StrictMode -Version Latest and $ErrorActionPreference = 'Stop'.
- Splat parameters from hashtables. Never build commands from strings or use Invoke-Expression.
- The bridge host script (mcp-server/src/purview_dlp_advisor/pwsh/host.ps1) runs only allowlisted read cmdlets.
- Only deploy/ may call New-DlpCompliancePolicy, New-DlpComplianceRule or Set-DlpCompliancePolicy. New policies always use -Mode TestWithoutNotifications.
- Admins run the ops/inventory/ scripts by hand. They may start and export SharePoint Advanced Management reports and read Exchange permissions, and nothing else.
- Load certificates as objects at run time. Never write PFX files, passwords or tokens to disk or output.
- Write Pester 5 tests for every script, and mock every tenant cmdlet.
