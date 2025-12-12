import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjects } from '../contexts/ProjectContext';
import { runResearchAgent, runWriterAgent } from '../services/ai-agents';
import type { Project, NewsletterLength } from '../types';
import { getProject, saveProject } from '../services/storage';

type Tab = 'setup' | 'research' | 'write' | 'review';

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { loadProjects } = useProjects();

  const [project, setProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('setup');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [inputSources, setInputSources] = useState('');
  const [voiceSample, setVoiceSample] = useState('');
  const [length, setLength] = useState<NewsletterLength>('medium');
  const [editedContent, setEditedContent] = useState('');
  const [selectedSubjectIndex, setSelectedSubjectIndex] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (id) {
      const p = getProject(id);
      if (p) {
        setProject(p);
        setInputSources(p.inputSources);
        setVoiceSample(p.voiceSample);
        setLength(p.length);
        setEditedContent(p.finalContent || p.writerOutput?.newsletterDraft || '');
        setSelectedSubjectIndex(p.writerOutput?.selectedSubjectIndex ?? null);

        // Set initial tab based on project status
        if (p.status === 'completed' || p.status === 'review') {
          setActiveTab('review');
        } else if (p.writerOutput) {
          setActiveTab('write');
        } else if (p.research) {
          setActiveTab('research');
        } else {
          setActiveTab('setup');
        }
      } else {
        navigate('/');
      }
    }
  }, [id, navigate]);

  const updateAndSaveProject = (updates: Partial<Project>) => {
    if (!project) return;
    const updated = { ...project, ...updates, updatedAt: new Date().toISOString() };
    saveProject(updated);
    setProject(updated);
    loadProjects();
  };

  const handleSaveSetup = () => {
    updateAndSaveProject({
      inputSources,
      voiceSample,
      length,
    });
  };

  const handleRunResearch = async () => {
    if (!project) return;

    setIsLoading(true);
    setLoadingMessage('Analyzing sources and identifying trends...');
    setError(null);

    try {
      const research = await runResearchAgent({
        sources: inputSources,
        projectTitle: project.title,
      });

      updateAndSaveProject({
        inputSources,
        voiceSample,
        length,
        research,
        status: 'writing',
      });

      setActiveTab('research');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Research failed. Please try again.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleRunWriter = async () => {
    if (!project?.research) return;

    setIsLoading(true);
    setLoadingMessage('Crafting your newsletter draft...');
    setError(null);

    try {
      const writerOutput = await runWriterAgent({
        research: project.research,
        voiceSample: voiceSample || 'Write in a friendly, conversational tone.',
        targetLength: length,
        projectTitle: project.title,
      });

      updateAndSaveProject({
        writerOutput,
        finalContent: writerOutput.newsletterDraft,
        status: 'review',
      });

      setEditedContent(writerOutput.newsletterDraft);
      setActiveTab('write');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Writing failed. Please try again.');
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSelectSubject = (index: number) => {
    setSelectedSubjectIndex(index);
    if (project?.writerOutput) {
      updateAndSaveProject({
        writerOutput: { ...project.writerOutput, selectedSubjectIndex: index },
        finalSubjectLine: project.writerOutput.subjectLines[index],
      });
    }
  };

  const handleSaveContent = () => {
    updateAndSaveProject({
      finalContent: editedContent,
    });
    setIsEditing(false);
  };

  const handleMarkComplete = () => {
    const subjectLine =
      selectedSubjectIndex !== null && project?.writerOutput
        ? project.writerOutput.subjectLines[selectedSubjectIndex]
        : project?.writerOutput?.subjectLines[0] || '';

    updateAndSaveProject({
      status: 'completed',
      finalSubjectLine: subjectLine,
      finalContent: editedContent,
    });
  };

  const handleCopyToClipboard = async () => {
    const text = `Subject: ${project?.finalSubjectLine || project?.writerOutput?.subjectLines[0] || ''}\n\n${editedContent}`;
    await navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const handleDownloadMarkdown = () => {
    const content = `# ${project?.finalSubjectLine || project?.writerOutput?.subjectLines[0] || ''}\n\n${editedContent}`;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project?.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!project) {
    return (
      <Layout>
        <LoadingSpinner message="Loading project..." />
      </Layout>
    );
  }

  const tabs = [
    { id: 'setup' as Tab, label: 'Setup', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
    { id: 'research' as Tab, label: 'Research', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z', disabled: !project.research },
    { id: 'write' as Tab, label: 'Write', icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z', disabled: !project.writerOutput },
    { id: 'review' as Tab, label: 'Review & Export', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', disabled: !project.writerOutput },
  ];

  return (
    <Layout>
      {/* Breadcrumb */}
      <div className="mb-6">
        <nav className="flex items-center space-x-2 text-sm">
          <Link to="/" className="text-gray-500 hover:text-gray-700">
            Dashboard
          </Link>
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
          <span className="text-gray-900 font-medium">{project.title}</span>
        </nav>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
        <p className="mt-1 text-sm text-gray-500">
          Status: <span className="capitalize">{project.status.replace('-', ' ')}</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveTab(tab.id)}
              disabled={tab.disabled}
              className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600'
                  : tab.disabled
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <svg
                className={`w-5 h-5 mr-2 ${
                  activeTab === tab.id ? 'text-indigo-500' : tab.disabled ? 'text-gray-300' : 'text-gray-400'
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
              </svg>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Error message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="mb-6 p-8 bg-white rounded-lg shadow-sm border border-gray-200">
          <LoadingSpinner message={loadingMessage} />
        </div>
      )}

      {/* Tab content */}
      {!isLoading && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          {/* Setup Tab */}
          {activeTab === 'setup' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Input Sources
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Paste URLs, notes, or any content you want to use as source material.
                </p>
                <textarea
                  value={inputSources}
                  onChange={(e) => setInputSources(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="https://example.com/article&#10;&#10;Key points to cover:&#10;- Topic 1&#10;- Topic 2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Voice Sample
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Paste a sample of your writing to help match your style and tone.
                </p>
                <textarea
                  value={voiceSample}
                  onChange={(e) => setVoiceSample(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Paste a paragraph or two from your previous newsletters..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Length
                </label>
                <div className="flex gap-3">
                  {(['short', 'medium', 'deep-dive'] as NewsletterLength[]).map((option) => (
                    <button
                      key={option}
                      onClick={() => setLength(option)}
                      className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        length === option
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                          : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {option === 'short' && 'Short (~500 words)'}
                      {option === 'medium' && 'Medium (~1000 words)'}
                      {option === 'deep-dive' && 'Deep-dive (~2000 words)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleSaveSetup}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Save Draft
                </button>
                <button
                  onClick={handleRunResearch}
                  disabled={!inputSources.trim()}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Run Research
                </button>
              </div>
            </div>
          )}

          {/* Research Tab */}
          {activeTab === 'research' && project.research && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Trending Topics</h3>
                <ul className="space-y-2">
                  {project.research.trendingTopics.map((topic, i) => (
                    <li key={i} className="flex items-start">
                      <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-green-100 text-green-600 rounded-full text-xs font-medium mr-3">
                        {i + 1}
                      </span>
                      <span className="text-gray-700">{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Content Gaps</h3>
                <ul className="space-y-2">
                  {project.research.contentGaps.map((gap, i) => (
                    <li key={i} className="flex items-start">
                      <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-yellow-100 text-yellow-600 rounded-full text-xs font-medium mr-3">
                        !
                      </span>
                      <span className="text-gray-700">{gap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Suggested Angles</h3>
                <ul className="space-y-2">
                  {project.research.suggestedAngles.map((angle, i) => (
                    <li key={i} className="flex items-start">
                      <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-indigo-100 text-indigo-600 rounded-full text-xs font-medium mr-3">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-gray-700">{angle}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  onClick={handleRunWriter}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors"
                >
                  Use This Research to Draft
                </button>
              </div>
            </div>
          )}

          {/* Write Tab */}
          {activeTab === 'write' && project.writerOutput && (
            <div className="space-y-6">
              {/* Subject lines */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Subject Line Options</h3>
                <div className="space-y-2">
                  {project.writerOutput.subjectLines.map((subject, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectSubject(i)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        selectedSubjectIndex === i
                          ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-500'
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center">
                        <div
                          className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${
                            selectedSubjectIndex === i ? 'border-indigo-600 bg-indigo-600' : 'border-gray-300'
                          }`}
                        >
                          {selectedSubjectIndex === i && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                        <span className="font-medium text-gray-900">{subject}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Main takeaway */}
              {project.writerOutput.mainTakeaway && (
                <div className="p-4 bg-indigo-50 rounded-lg">
                  <h4 className="text-sm font-medium text-indigo-900 mb-1">Main Takeaway</h4>
                  <p className="text-indigo-700">{project.writerOutput.mainTakeaway}</p>
                </div>
              )}

              {/* Newsletter content */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">Newsletter Draft</h3>
                  <button
                    onClick={() => setActiveTab('review')}
                    className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Edit & Export
                  </button>
                </div>
                <div className="prose max-w-none p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="markdown-content">
                    <ReactMarkdown>{project.writerOutput.newsletterDraft}</ReactMarkdown>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  onClick={() => setActiveTab('review')}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors"
                >
                  Continue to Review & Export
                </button>
              </div>
            </div>
          )}

          {/* Review & Export Tab */}
          {activeTab === 'review' && project.writerOutput && (
            <div className="space-y-6">
              {/* Selected subject line */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Subject Line</h3>
                <p className="p-3 bg-gray-50 rounded-lg border border-gray-200 font-medium">
                  {selectedSubjectIndex !== null
                    ? project.writerOutput.subjectLines[selectedSubjectIndex]
                    : project.writerOutput.subjectLines[0]}
                </p>
              </div>

              {/* Editable content */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-700">Newsletter Content</h3>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    {isEditing ? 'Preview' : 'Edit'}
                  </button>
                </div>

                {isEditing ? (
                  <div>
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      rows={20}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                    />
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={handleSaveContent}
                        className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="prose max-w-none p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-[500px] overflow-y-auto">
                    <div className="markdown-content">
                      <ReactMarkdown>{editedContent}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>

              {/* Export actions */}
              <div className="pt-4 border-t border-gray-200">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Export Options</h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleCopyToClipboard}
                    className="inline-flex items-center px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-medium rounded-lg shadow-sm transition-colors"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    Copy to Clipboard
                  </button>
                  <button
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium rounded-lg shadow-sm transition-colors"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download .md
                  </button>
                  {project.status !== 'completed' && (
                    <button
                      onClick={handleMarkComplete}
                      className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg shadow-sm transition-colors"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Mark as Complete
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
