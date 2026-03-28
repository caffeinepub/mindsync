import { useEffect, useState } from "react";
import PerformerPage from "./pages/PerformerPage";
import SpectatorPage from "./pages/SpectatorPage";

function getRoute(): string {
  const hash = window.location.hash;
  if (hash === "#/view" || hash.startsWith("#/view")) return "/view";
  return "/";
}

export default function App() {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const handler = () => setRoute(getRoute());
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  if (route === "/view") return <PerformerPage />;
  return <SpectatorPage />;
}
