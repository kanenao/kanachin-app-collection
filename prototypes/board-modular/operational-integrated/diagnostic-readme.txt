REVIEW ONLY - READ-ONLY DIAGNOSTIC DRAFT - NOT AN INSTALLER
Do not use on the real server until reviewed and provided to the operator.
Version 2: for a locally restricted PowerShell policy, the CMD verifies the
three included scripts by SHA-256, checks that no Windows group policy is
configured, then uses an execution-policy option only for the diagnostic
PowerShell processes. It never changes the machine or user execution policy,
never unblocks files, and stops if a managed policy or file mismatch is found.
This archive contains no update binaries or keys. The CMD runs two read-only
checks against the server folder selected using its existing start.cmd or
start-board.cmd. Extract this archive to a NEW separate folder, never over
the existing server folder. Cancel the selection to exit without changes. No task/service/process stops, ACL
modification, registry edits, secret values, or data writes are performed.
The output is a limited summary of hashes/booleans/counts. It does not prove
ownership, effective ACL, exact autostart identity, or writer exit. Zero
matching processes is not proof of stopped service. Missing public key
fingerprint is expected until separately trusted key provisioning.
