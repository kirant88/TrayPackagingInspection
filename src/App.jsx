// src/App.js
import React from "react";
import TrayPackaging from "./components/TrayPackaging";

import "./app.css";

const App = ({ toggleTheme, mode }) => {
  return <TrayPackaging toggleTheme={toggleTheme} mode={mode} />;
};

export default App;
