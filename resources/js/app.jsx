import "../css/app.css";
import "./bootstrap";

import { createInertiaApp } from "@inertiajs/react";
import { resolvePageComponent } from "laravel-vite-plugin/inertia-helpers";
import { createRoot } from "react-dom/client";

const appName = import.meta.env.VITE_APP_NAME || "Nusaluxe";

const pageScript = document.querySelector('script[data-page="app"]');
const appEl = document.getElementById("app");

let initialPage = undefined;
if (pageScript) {
    initialPage = JSON.parse(pageScript.textContent);
} else if (appEl?.dataset?.page) {
    initialPage = JSON.parse(appEl.dataset.page);
}

createInertiaApp({
    page: initialPage,
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob("./Pages/**/*.jsx"),
        ),
    setup({ el, App, props }) {
        const target =
            el ||
            document.getElementById("app") ||
            document.body.appendChild(
                Object.assign(document.createElement("div"), { id: "app" }),
            );
        createRoot(target).render(<App {...props} />);
    },
    progress: {
        color: "#B89352",
    },
});
