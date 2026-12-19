import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/app.css";
import "./styles/demo.css";
import "./styles/visitor.css";
import "./styles/map.css";
import "./styles/guide.css";

// No StrictMode: it would start the intro (and its music) twice in development.
createRoot(document.getElementById("root")!).render(<App />);
