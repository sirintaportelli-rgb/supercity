import { useState } from "react";
import STEMCityCreator from "./STEMCityCreator";
import STEMCityTerrain from "./STEMCityTerrain";

export default function STEMCityApp() {
  const [config, setConfig] = useState(null);

  if (!config) {
    return <STEMCityCreator onLaunch={(cfg) => setConfig(cfg)} />;
  }

  return <STEMCityTerrain config={config} />;
}
