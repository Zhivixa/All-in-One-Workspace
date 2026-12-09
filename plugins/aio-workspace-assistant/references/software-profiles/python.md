# Python

Inspect pyproject.toml, supported Python versions, lockfiles/requirements, package manager, virtual environment, project layout and existing lint/test scripts. Preserve the environment and dependency tool (pip, uv, Poetry or other approved tools). Do not globally install packages or choose a web framework without a reason.

Follow existing style and PEP 8 as appropriate; use clear modules, type hints where valuable, explicit interfaces/contracts and context managers for resources. Choose sync or async based on actual workload and library support; avoid blocking an event loop. Validate at trust boundaries and use appropriate exceptions and structured logging without exposing data. Prefer standard library where sufficient; use pinned/locked dependencies when the project supports them. Validate config and environment settings; choose frameworks such as FastAPI, Django or Flask only according to requirements. Use parameterized data access or the approved ORM.

Use the existing formatter/linter/type-checker (e.g. Ruff, Black, mypy, Pyright), and unittest/pytest as applicable. Assess unit, integration, regression and end-to-end coverage. Run the repository's real checks in its compatible environment; distinguish lint, type check, test, build/package and runtime result. Do not claim execution without evidence. Do not add test files without approved scope.

References: https://docs.python.org/3/ ; https://peps.python.org/pep-0008/
