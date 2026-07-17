# orchestra-router contributor instructions

This repository is an original TypeScript routing engine. ECC and gstack are external,
SHA-pinned sources; never copy their implementation trees back into this repository.

Required workflow:

1. Write and run a failing test before production changes.
2. Keep public APIs typed and validate all external JSON at the boundary.
3. Treat command execution and network writes as approval-gated.
4. Never construct shell command strings; spawn fixed programs with argument arrays.
5. Run npm run verify before proposing a pull request.
6. Keep generated host configurations derived from orchestra.manifest.json.
