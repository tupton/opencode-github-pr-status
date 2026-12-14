# GitHub PR Status

Shows the current branch's pull request in the OpenCode terminal.

## Language

**Pull request indicator**:
The prompt-footer display of the current branch's pull request number and status color. The branch is read from the session's directory, or on the home screen before the first message, from the TUI's location. It is empty when there is no pull request to display.

**Last known pull request**:
The most recently retrieved pull request for a branch when a subsequent refresh fails. It remains eligible for display and opening only while that branch is known to be current.
