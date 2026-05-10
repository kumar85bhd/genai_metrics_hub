Perform a final review and cleanup pass on the integrated application.

IMPORTANT
=========

The application structure and UX are now in the expected state.

Do NOT redesign anything.
Do NOT refactor architecture unnecessarily.
Do NOT change layouts or workflows unless required to fix issues.

This phase is ONLY for:
- validation
- cleanup
- maintainability
- documentation
- stability review

REVIEW REQUIREMENTS
===================

1. BROKEN LINKS / ROUTING
-------------------------

Check for:
- broken navigation links
- invalid routes
- dead sidebar/tab references
- browser refresh issues on nested routes
- incorrect redirects
- broken API paths
- missing assets/icons

Validate all tabs and internal navigation paths.

2. DEAD CODE CLEANUP
--------------------

Identify and safely remove:
- unused components
- unused imports
- unused services
- duplicate temporary integration code
- abandoned mock/test code
- unused styles
- stale routing entries

IMPORTANT:
Do NOT remove anything that may still be intentionally modular or reserved for future LiteLLM office sync.

Be conservative and safe.

3. DOCUMENTATION REVIEW
-----------------------

Ensure:
- important code files are documented appropriately
- integration points are clearly explained
- shared shell responsibilities are understandable
- LiteLLM integration boundaries are clear
- major modules have meaningful comments where needed

Avoid excessive comments/noise.
Focus on maintainability and clarity.

4. README UPDATE
----------------

Update README properly to reflect:
- integrated application structure
- Metrics / LiteLLM / Reporting tabs
- subpath hosting under /genai-metric
- setup instructions
- development instructions
- build instructions
- environment variable guidance
- architecture overview
- LiteLLM integration notes
- future office merge considerations

README should help future maintainers understand:
- why LiteLLM internals were preserved
- modular structure
- integration philosophy

5. FINAL VALIDATION
-------------------

Validate:
- application builds successfully
- no broken imports
- no routing failures
- no missing assets
- no console-breaking errors
- no obvious UI inconsistencies
- favicon/logo works correctly
- dark theme consistency across tabs

EXPECTED RESULT
================

Final result should be:
- stable
- clean
- maintainable
- well documented
- production-like
- easy for future office updates and merges