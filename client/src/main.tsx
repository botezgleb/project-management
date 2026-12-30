import "@fontsource-variable/onest";
import "@/shared/styles/theme.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "@/app/App";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { RealtimeProvider } from "@/features/realtime/RealtimeProvider";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <AuthProvider>
      <RealtimeProvider>
        <StrictMode>
          <App />
        </StrictMode>
      </RealtimeProvider>
    </AuthProvider>
  </BrowserRouter>,
);
