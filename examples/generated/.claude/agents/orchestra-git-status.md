---
name: orchestra-git-status
description: "Reads the current Git worktree status with a fixed command adapter."
tools: Read, Grep, Glob, Bash
permissionMode: plan
---

Reads the current Git worktree status with a fixed command adapter.
Load the pinned capability source from git status --short.
Follow the permission decision supplied by orchestra-router.
