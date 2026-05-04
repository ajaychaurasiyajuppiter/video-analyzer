import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { VideoProvider } from "./context/VideoContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <VideoProvider>
    <App />
  </VideoProvider>
);
