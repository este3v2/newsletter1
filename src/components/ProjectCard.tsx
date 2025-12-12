import { Link } from 'react-router-dom';
import type { Project, ProjectStatus } from '../types';

interface ProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
}

const statusConfig: Record<ProjectStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  researching: { label: 'Researching', color: 'bg-yellow-100 text-yellow-800' },
  writing: { label: 'Writing', color: 'bg-blue-100 text-blue-800' },
  review: { label: 'In Review', color: 'bg-purple-100 text-purple-800' },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800' },
};

export default function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const status = statusConfig[project.status];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${project.title}"?`)) {
      onDelete(project.id);
    }
  };

  return (
    <Link
      to={`/project/${project.id}`}
      className="block bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md hover:border-indigo-300 transition-all duration-200"
    >
      <div className="p-5">
        <div className="flex justify-between items-start">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">{project.title}</h3>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}
          >
            {status.label}
          </span>
        </div>

        <p className="mt-2 text-sm text-gray-500 line-clamp-2">
          {project.inputSources
            ? project.inputSources.slice(0, 100) + (project.inputSources.length > 100 ? '...' : '')
            : 'No sources added yet'}
        </p>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-gray-400">Updated {formatDate(project.updatedAt)}</span>

          <button
            onClick={handleDelete}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
            title="Delete project"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        </div>
      </div>
    </Link>
  );
}
