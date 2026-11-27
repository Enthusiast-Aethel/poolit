import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ChamaProvider } from "./context/ChamaContext";
import { ToastProvider } from "./components/Toast";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ChamaProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </ChamaProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
