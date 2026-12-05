BLAUGUST WEBSITE — DEVELOPMENT BUILD 0.1

LOCAL PREVIEW ONLY. No live website changes have been made.
Extract the ZIP to a new folder, for example Downloads\Blaugust\DEV01.
Double-click index.html to view the website. Internet access is not required.
Use the sidebar to explore the nine proposed pages; on narrow screens use Menu.

TEXT EDITOR
Double-click editor.html. Choose a page or site-wide text, and edit the fields.
Choose Export content.js. The browser may download it to Downloads or ask where
to save it. Replace content.js in the extracted website folder with the exported
file (make sure the filename is exactly content.js, not content (1).js).
Refresh index.html. Your changes should appear. If the editor was already open,
reload it to load the saved file. No HTML editing required.

STRUCTURE
index.html, style.css and site.js provide the website layout and navigation.
content.js holds the editable text and optional external links.
editor.html and editor.js form the local editing utility.

This build uses original, lightweight CSS inspired by HTML5 UP Editorial rather
than the actual template files, which could not be downloaded in the build
 environment. No external scripts, images or fonts are used. The nine sections
are hash-based views within one HTML page, not independent HTML files. Separate
pages can be introduced later if search indexing requires them. A noindex meta
 tag is included for this development preview; remove it before production.

The existing recent posts widget, forum system and Discord invitation are not
connected. Empty links deliberately display a configuration placeholder. The
editor allows entering a verified URL for each, but does not implement embeds.
No production branding, final text, live deployment or editor authentication
is included. The editor is local only; do not publish it as an administration
interface. Keep the existing website, CNAME and feeds untouched during testing.
