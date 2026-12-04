// Theme-aware SVG cover art for research projects that have no live UI to
// screenshot. Keyed by the exact `name` used in src/constants/index.js so
// project cards can do: const Cover = PROJECT_COVERS[project.name].
import GrabPhisherCover from "./GrabPhisherCover";
import CrickSpeakCover from "./CrickSpeakCover";
import QuantumCryptoCover from "./QuantumCryptoCover";
import IotSoilCover from "./IotSoilCover";
import KnowledgeGraphCover from "./KnowledgeGraphCover";

export { GrabPhisherCover, CrickSpeakCover, QuantumCryptoCover, IotSoilCover, KnowledgeGraphCover };

export const PROJECT_COVERS = {
  GrabPhisher: GrabPhisherCover,
  CrickSpeakAI: CrickSpeakCover,
  "Quantum-Resistant Cryptography": QuantumCryptoCover,
  "IoT Soil Testing & Crop Recommender": IotSoilCover,
  "LTTS Knowledge Graph": KnowledgeGraphCover,
};
