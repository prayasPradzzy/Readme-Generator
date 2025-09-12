import React, { useState } from 'react';
import { Github, Eye, Lock, Download, Copy, Check, AlertCircle, Loader2, Star, GitFork } from 'lucide-react';

const ReadmeGenerator = () => {
  const [activeTab, setActiveTab] = useState('public');
  const [repoUrl, setRepoUrl] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const API_BASE_URL = 'https://readme-generator-byte.onrender.com/api';

  const validateRepoUrl = (url) => {
    const githubRepoRegex = /^https?:\/\/github\.com\/[^\/]+\/[^\/]+\/?$/;
    return githubRepoRegex.test(url);
  };

  const handleGenerate = async () => {
    if (!repoUrl.trim()) {
      setError('Please enter a repository URL');
      return;
    }

    if (!validateRepoUrl(repoUrl)) {
      setError('Please enter a valid GitHub repository URL (e.g., https://github.com/owner/repo)');
      return;
    }

    if (activeTab === 'private' && !githubToken.trim()) {
      setError('Please enter your GitHub token for private repositories');
      return;
    }

    setIsLoading(true);
    setError('');
    setResult(null);

    try {
      const endpoint = activeTab === 'public' ? '/generate-readme/public' : '/generate-readme/private';
      const payload = {
        repoUrl: repoUrl.trim(),
        ...(activeTab === 'private' && { githubToken: githubToken.trim() })
      };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate README');
      }

      setResult(data);
    } catch (err) {
      setError(err.message || 'An error occurred while generating README');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (result?.readme) {
      try {
        await navigator.clipboard.writeText(result.readme);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy to clipboard:', err);
      }
    }
  };

  const downloadReadme = () => {
    if (result?.readme) {
      const blob = new Blob([result.readme], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'README.md';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Github className="w-12 h-12 text-blue-400" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              README Generator
            </h1>
          </div>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Generate professional README.md files for your GitHub repositories using AI-powered content generation
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center mb-8">
          <div className="bg-gray-800/50 rounded-lg p-1 backdrop-blur-sm">
            <button
              onClick={() => setActiveTab('public')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all ${
                activeTab === 'public'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
              }`}
            >
              <Eye className="w-4 h-4" />
              Public Repositories
            </button>
            <button
              onClick={() => setActiveTab('private')}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-all ${
                activeTab === 'private'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
              }`}
            >
              <Lock className="w-4 h-4" />
              Private Repositories
            </button>
          </div>
        </div>

        {/* Input Form */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="bg-gray-800/30 rounded-xl p-8 backdrop-blur-sm border border-gray-700/50">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Repository URL
                </label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repository-name"
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {activeTab === 'private' && (
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">
                    GitHub Personal Access Token
                  </label>
                  <input
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />
                  <p className="text-sm text-gray-400 mt-2">
                    Create a token at{' '}
                    <a
                      href="https://github.com/settings/tokens"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 underline"
                    >
                      github.com/settings/tokens
                    </a>{' '}
                    with repo access
                  </p>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className={`w-full py-4 rounded-lg font-semibold text-lg transition-all ${
                  isLoading
                    ? 'bg-gray-600 cursor-not-allowed'
                    : activeTab === 'public'
                    ? 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                    : 'bg-purple-600 hover:bg-purple-700 active:scale-95'
                } shadow-lg`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating README...
                  </span>
                ) : (
                  'Generate README'
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <span className="text-red-200">{error}</span>
              </div>
            </div>
          </div>
        )}

        {/* Result Display */}
        {result && (
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Repository Info */}
            <div className="bg-gray-800/30 rounded-xl p-6 backdrop-blur-sm border border-gray-700/50">
              <h2 className="text-2xl font-bold mb-4 text-blue-400">Repository Information</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-lg">{result.repository.name}</h3>
                  <p className="text-gray-300 mb-2">{result.repository.description}</p>
                  <p className="text-sm text-gray-400">Primary Language: {result.repository.language}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4" />
                      {result.repository.stars} stars
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-4 h-4" />
                      {result.repository.forks} forks
                    </span>
                  </div>
                  <p className="text-sm text-gray-400">License: {result.repository.license}</p>
                  {result.repository.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {result.repository.topics.map((topic, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-blue-600/20 text-blue-300 text-xs rounded-full"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Generated README */}
            <div className="bg-gray-800/30 rounded-xl backdrop-blur-sm border border-gray-700/50 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-gray-700/50">
                <h2 className="text-2xl font-bold text-green-400">Generated README.md</h2>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                  <button
                    onClick={downloadReadme}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              </div>
              <div className="p-6">
                <pre className="whitespace-pre-wrap text-sm text-gray-300 font-mono leading-relaxed max-h-96 overflow-y-auto bg-gray-900/50 rounded-lg p-4">
                  {result.readme}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-16 text-gray-400">
          <p>Built with React, Express.js, GitHub API, and Google Gemini AI</p>
        </div>
      </div>
    </div>
  );
};

export default ReadmeGenerator;