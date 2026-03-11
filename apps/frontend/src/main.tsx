/**
 * Точка входа приложения Avangard
 *
 * Монтирует React-приложение в DOM-элемент #root.
 * Подключает глобальные стили (Tailwind CSS + кастомная тема).
 *
 * @module main
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
