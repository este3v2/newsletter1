import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Project, NewsletterLength, ResearchOutput, WriterOutput } from '../types';
import { getProjects, saveProject, deleteProject as deleteProjectFromStorage } from '../services/storage';
import { useAuth } from './AuthContext';
import { v4 as uuidv4 } from 'uuid';

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  loadProjects: () => void;
  createProject: (title: string) => Project;
  updateProject: (project: Project) => void;
  deleteProject: (id: string) => void;
  setCurrentProject: (project: Project | null) => void;
  updateProjectSetup: (
    id: string,
    inputSources: string,
    voiceSample: string,
    length: NewsletterLength
  ) => void;
  updateProjectResearch: (id: string, research: ResearchOutput) => void;
  updateProjectWriterOutput: (id: string, writerOutput: WriterOutput) => void;
  updateProjectFinalContent: (id: string, subjectLine: string, content: string) => void;
}

const ProjectContext = createContext<ProjectContextType | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);

  const loadProjects = useCallback(() => {
    if (user) {
      const allProjects = getProjects();
      const userProjects = allProjects.filter((p) => p.userId === user.id);
      setProjects(userProjects.sort((a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ));
    } else {
      setProjects([]);
    }
  }, [user]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const createProject = (title: string): Project => {
    if (!user) throw new Error('User must be authenticated');

    const newProject: Project = {
      id: uuidv4(),
      userId: user.id,
      title,
      status: 'draft',
      inputSources: '',
      voiceSample: '',
      length: 'medium',
      research: null,
      writerOutput: null,
      finalSubjectLine: '',
      finalContent: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveProject(newProject);
    loadProjects();
    return newProject;
  };

  const updateProject = (project: Project) => {
    const updated = { ...project, updatedAt: new Date().toISOString() };
    saveProject(updated);
    loadProjects();
    if (currentProject?.id === project.id) {
      setCurrentProject(updated);
    }
  };

  const deleteProject = (id: string) => {
    deleteProjectFromStorage(id);
    loadProjects();
    if (currentProject?.id === id) {
      setCurrentProject(null);
    }
  };

  const updateProjectSetup = (
    id: string,
    inputSources: string,
    voiceSample: string,
    length: NewsletterLength
  ) => {
    const project = projects.find((p) => p.id === id);
    if (project) {
      updateProject({
        ...project,
        inputSources,
        voiceSample,
        length,
      });
    }
  };

  const updateProjectResearch = (id: string, research: ResearchOutput) => {
    const project = projects.find((p) => p.id === id);
    if (project) {
      updateProject({
        ...project,
        research,
        status: 'writing',
      });
    }
  };

  const updateProjectWriterOutput = (id: string, writerOutput: WriterOutput) => {
    const project = projects.find((p) => p.id === id);
    if (project) {
      updateProject({
        ...project,
        writerOutput,
        finalContent: writerOutput.newsletterDraft,
        status: 'review',
      });
    }
  };

  const updateProjectFinalContent = (id: string, subjectLine: string, content: string) => {
    const project = projects.find((p) => p.id === id);
    if (project) {
      updateProject({
        ...project,
        finalSubjectLine: subjectLine,
        finalContent: content,
        status: 'completed',
      });
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        currentProject,
        loadProjects,
        createProject,
        updateProject,
        deleteProject,
        setCurrentProject,
        updateProjectSetup,
        updateProjectResearch,
        updateProjectWriterOutput,
        updateProjectFinalContent,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
}
