# Pages

The application is a single page. `index.html` supplies the mount element and
`src/app/app-controller.js` builds the layout, so there is no router and no page
module yet.

Add a file here only when the project gains a second view that must keep its own
URL, for example:

- `about.md`-style explainer page (optional, out of the agreed scope).
- `experiment.html` deep link that opens a saved comparison (out of scope).

Do not add a router before that need exists.
