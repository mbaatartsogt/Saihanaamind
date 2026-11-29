import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { installMongolianZodErrors } from "@volt/shared";
import App from "./App";
import "./styles/globals.css";

installMongolianZodErrors();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
