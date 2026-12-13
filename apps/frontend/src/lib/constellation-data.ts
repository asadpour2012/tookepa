// P143k: StarNode — با orbitRadius/orbitAngle/orbitSpeed (برای چرخش)
import { PART1_NODES } from './constellation-data-part1';
import { PART2_NODES } from './constellation-data-part2';
import { PART3_NODES } from './constellation-data-part3';
import { riasecSimilarity } from './riasec-layout';

export type StarNode = {
  id: string;
  label: string;
  position: [number, number, number];
  color: string;
  size: number;
  match: number;
  skills: string[];
  salary: string;
  demand: 'HIGH' | 'MID' | 'LOW';
  riasecCode: string;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  iqLevel: 'LOW' | 'MID' | 'HIGH';
};

export type StarEdge = {
  from: string;
  to: string;
  strength: number;
};

// P143i: ۲۱۰ شغل (۷۰ + ۷۰ + ۷۰)
export const CONSTELLATION_NODES: StarNode[] = [...PART1_NODES, ...PART2_NODES, ...PART3_NODES];

// P143g: اتصالات خودکار بر اساس شباهت RIASEC (حداکثر ۳ اتصال برای هر شغل)
function generateEdges(nodes: StarNode[]): StarEdge[] {
  const edges: StarEdge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const similarities = nodes
      .map((other, j) => ({
        j,
        sim: i === j ? 0 : riasecSimilarity(nodes[i].riasecCode, other.riasecCode),
      }))
      .filter((x) => x.sim > 0.5)
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 3);
    for (const { j, sim } of similarities) {
      if (i < j) {
        edges.push({ from: nodes[i].id, to: nodes[j].id, strength: sim });
      }
    }
  }
  return edges;
}

export const CONSTELLATION_EDGES: StarEdge[] = generateEdges(CONSTELLATION_NODES);