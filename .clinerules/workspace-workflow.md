# Workspace Editing and Voice Workflow

## Workspace boundaries

- Treat dictated text as a task request, not as a terminal command to execute verbatim.
- Read the current Git status before editing and preserve unrelated or pre-existing changes.
- Keep edits and file operations inside the opened `jarvis` workspace.
- Ask before deleting files, changing dependencies, accessing secrets, or running commands outside this workspace.
- Keep any future authentication changes explicit; do not imply this client-only dashboard authenticates users.
- Keep persona artwork original and abstract; do not add unlicensed character portraits.

## Validation

- Run `npm run lint` and `npm run build` from the workspace root when validating code changes.
- These commands are finite. Do not start a persistent Vite server or browser-check loop unless the user specifically asks for a temporary visual preview.
- Do not install packages unless a dependency manifest changed or validation reports a missing dependency.

## Cline permissions and voice entry

Workspace rules guide Cline but do not grant or restrict extension permissions. In Cline's Auto Approve settings, enable only:

- **Read project files**
- **Edit project files**
- **Execute safe commands** (optional; Cline classifies commands and this is not a fixed command allowlist)

Leave **Read all files**, **Edit all files**, **Execute all commands**, **YOLO mode**, and unneeded browser/MCP permissions disabled. Review the Source Control diff and use checkpoints before accepting larger edits.

For voice entry on Windows, focus the Cline task prompt, press **Win+H**, dictate the request, review the transcription, and submit it. The Jarvis web app's microphone currently sends speech to its chat assistant; it does not dispatch tasks to Cline or execute local terminal commands.
