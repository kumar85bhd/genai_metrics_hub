import fs from 'fs';
import path from 'path';

export interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  status: string;
  decision_rationale?: string;
}

export interface ArchitectureDecision {
  id: string;
  title: string;
  decision: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
}

export interface RoadmapData {
  implemented: RoadmapItem[];
  in_progress: RoadmapItem[];
  todo: RoadmapItem[];
  future_plan: RoadmapItem[];
  rejected: RoadmapItem[];
  architecture_decisions: ArchitectureDecision[];
}

export function loadRoadmap(): RoadmapData {
  const filePath = path.join(process.cwd(), 'docs', 'platform-roadmap.json');
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to load roadmap:', err);
    return {
      implemented: [],
      in_progress: [],
      todo: [],
      future_plan: [],
      rejected: [],
      architecture_decisions: []
    };
  }
}

export function saveRoadmap(data: RoadmapData): void {
  const filePath = path.join(process.cwd(), 'docs', 'platform-roadmap.json');
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function validateUniqueId(data: RoadmapData, id: string): boolean {
  const allItems = [
    ...data.implemented,
    ...data.in_progress,
    ...data.todo,
    ...data.future_plan,
    ...data.rejected
  ];
  if (allItems.find(item => item.id === id)) return false;
  if (data.architecture_decisions.find(item => item.id === id)) return false;
  return true;
}
