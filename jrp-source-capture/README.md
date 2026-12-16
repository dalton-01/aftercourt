# Judgment Recover Pro - public source capture

This is a retrieval utility, not an exported Wix project or a finished clone. It captures the public source of five known pages, directly linked Wix-hosted CSS and JS, and 13 identified image URLs. No private account access, form submissions, or client documents are requested.

## Windows

1. Extract this ZIP and open the folder in VS Code.
2. Open Terminal > New Terminal.
3. Run `python capture.py` (or `py capture.py`). Python 3 is required; no extra packages.
4. Inspect `captured-site/capture-report.json` for successes and errors. Zip the captured-site folder for the rebuild.

The URL list was collected from the published site on December 16, 2026. Live retrieval was not possible in the authoring environment. Image filenames are descriptive; check the report's content_type field because Wix may return a format different from the URL extension. If possible, use original high-resolution files from Wix Media Manager for the new website instead of these resized references.

## Scope

- Pages: home, case intake, booking, file-share public shell, members public shell.
- `linked/` contains only directly referenced Wix-hosted JS/CSS and preloaded modules; dynamically loaded code, nested dependencies, fonts, and authenticated functionality may not be present.
- Captured pages keep original URLs and are not a self-contained offline website. The downloaded Wix runtime is useful for reference, not as a portable backend.
- Do not send login cookies, tokens, private files, contact submissions, or actual case data with the captured reference package.
- For visual fidelity, also capture desktop and mobile screenshots of the public pages. If using browser DevTools, open a logged-out public session.

## Rebuild requirements

Rebuild the public pages in clean HTML/CSS/JS or a web framework. Implement secure server-side intake, file uploads, authentication and role-based access before collecting real data. Review marketing claims, fee disclosures and privacy wording before launch. Export the company's own original content and assets only where authorized.
