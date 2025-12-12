// LocalStorage persistence service

import type { User, Project, ApiConfig } from '../types';

const STORAGE_KEYS = {
  USER: 'newslettergen_user',
  PROJECTS: 'newslettergen_projects',
  API_CONFIG: 'newslettergen_api_config',
} as const;

// User persistence
export function saveUser(user: User): void {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

export function getUser(): User | null {
  const data = localStorage.getItem(STORAGE_KEYS.USER);
  return data ? JSON.parse(data) : null;
}

export function clearUser(): void {
  localStorage.removeItem(STORAGE_KEYS.USER);
}

// Projects persistence
export function getProjects(): Project[] {
  const data = localStorage.getItem(STORAGE_KEYS.PROJECTS);
  return data ? JSON.parse(data) : [];
}

export function saveProjects(projects: Project[]): void {
  localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
}

export function getProject(id: string): Project | undefined {
  const projects = getProjects();
  return projects.find((p) => p.id === id);
}

export function saveProject(project: Project): void {
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === project.id);

  if (index >= 0) {
    projects[index] = project;
  } else {
    projects.push(project);
  }

  saveProjects(projects);
}

export function deleteProject(id: string): void {
  const projects = getProjects();
  const filtered = projects.filter((p) => p.id !== id);
  saveProjects(filtered);
}

// API configuration persistence
export function getApiConfig(): ApiConfig {
  const data = localStorage.getItem(STORAGE_KEYS.API_CONFIG);
  if (data) {
    return JSON.parse(data);
  }
  return { apiKey: '', isConfigured: false };
}

export function saveApiConfig(config: ApiConfig): void {
  localStorage.setItem(STORAGE_KEYS.API_CONFIG, JSON.stringify(config));
}

export function clearApiConfig(): void {
  localStorage.removeItem(STORAGE_KEYS.API_CONFIG);
}
