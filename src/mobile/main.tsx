import React from "react";
import ReactDOM from "react-dom/client";
import { MobileApp } from "./MobileApp";
import "./mobile.css";

const root = document.getElementById("root")!;

// Never run inside another site's frame: it could overlay the page and trick
// taps (GitHub Pages can't send the header that blocks framing).
let framed = true;
try { framed = window.top !== window.self; } catch { /* cross-origin parent */ }

if (framed) {
  root.textContent = "Open Many Produce in its own tab.";
} else {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <MobileApp />
    </React.StrictMode>,
  );
}
