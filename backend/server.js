const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper function to fetch repository data from GitHub API
async function fetchRepositoryData(owner, repo, token = null) {
  try {
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'README-Generator'
    };
    
    if (token) {
      headers['Authorization'] = `token ${token}`;
    }

    // Fetch repository basic info
    const repoResponse = await axios.get(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    const repoData = repoResponse.data;

    // Fetch repository contents to understand project structure
    let contents = [];
    try {
      const contentsResponse = await axios.get(`https://api.github.com/repos/${owner}/${repo}/contents`, { headers });
      contents = contentsResponse.data;
    } catch (error) {
      console.log('Could not fetch contents:', error.message);
    }

    // Fetch languages
    let languages = {};
    try {
      const languagesResponse = await axios.get(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers });
      languages = languagesResponse.data;
    } catch (error) {
      console.log('Could not fetch languages:', error.message);
    }

    // Fetch package.json if it exists (for Node.js projects)
    let packageJson = null;
    try {
      const packageResponse = await axios.get(`https://api.github.com/repos/${owner}/${repo}/contents/package.json`, { headers });
      if (packageResponse.data.content) {
        const content = Buffer.from(packageResponse.data.content, 'base64').toString();
        packageJson = JSON.parse(content);
      }
    } catch (error) {
      // package.json doesn't exist or couldn't be fetched
    }

    return {
      name: repoData.name,
      fullName: repoData.full_name,
      description: repoData.description || '',
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      language: repoData.language,
      languages: languages,
      topics: repoData.topics || [],
      license: repoData.license ? repoData.license.name : 'No License',
      homepage: repoData.homepage,
      cloneUrl: repoData.clone_url,
      contents: contents,
      packageJson: packageJson,
      createdAt: repoData.created_at,
      updatedAt: repoData.updated_at
    };
  } catch (error) {
    if (error.response?.status === 404) {
      throw new Error('Repository not found. Please check the repository URL.');
    } else if (error.response?.status === 401) {
      throw new Error('Unauthorized. Please check your GitHub token.');
    } else if (error.response?.status === 403) {
      throw new Error('Forbidden. Rate limit exceeded or repository is private.');
    }
    throw new Error(`GitHub API Error: ${error.message}`);
  }
}

// Helper function to generate README content using Gemini AI
async function generateReadmeContent(repoData) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `
    Based on the following GitHub repository data, generate a comprehensive README.md content:

    Repository Name: ${repoData.name}
    Description: ${repoData.description}
    Primary Language: ${repoData.language}
    Languages Used: ${Object.keys(repoData.languages).join(', ')}
    Topics/Tags: ${repoData.topics.join(', ')}
    Stars: ${repoData.stars}
    License: ${repoData.license}
    Homepage: ${repoData.homepage || 'N/A'}
    
    Files in repository: ${repoData.contents.map(file => file.name).join(', ')}
    
    ${repoData.packageJson ? `Package.json dependencies: ${Object.keys(repoData.packageJson.dependencies || {}).join(', ')}` : ''}
    
    Please generate a professional README.md with the following sections:
    1. A compelling project title and description
    2. Key features (infer from the language, dependencies, and file structure)
    3. Installation instructions
    4. Usage examples
    5. Tech stack
    6. Project structure
    7. Contributing guidelines
    8. License information
    
    Make it engaging and professional. Use proper markdown formatting.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    throw new Error(`Gemini AI Error: ${error.message}`);
  }
}

// Route to generate README for public repositories
app.post('/api/generate-readme/public', async (req, res) => {
  try {
    const { repoUrl } = req.body;
    
    if (!repoUrl) {
      return res.status(400).json({ error: 'Repository URL is required' });
    }

    // Extract owner and repo from URL
    const urlMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (!urlMatch) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL' });
    }

    const [, owner, repo] = urlMatch;

    // Fetch repository data
    const repoData = await fetchRepositoryData(owner, repo.replace('.git', ''));
    
    // Generate README content
    const readmeContent = await generateReadmeContent(repoData);

    res.json({
      success: true,
      repository: repoData,
      readme: readmeContent
    });

  } catch (error) {
    console.error('Error generating README:', error);
    res.status(500).json({ 
      error: error.message || 'An error occurred while generating README' 
    });
  }
});

// Route to generate README for private repositories
app.post('/api/generate-readme/private', async (req, res) => {
  try {
    const { repoUrl, githubToken } = req.body;
    
    if (!repoUrl || !githubToken) {
      return res.status(400).json({ error: 'Repository URL and GitHub token are required' });
    }

    // Extract owner and repo from URL
    const urlMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (!urlMatch) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL' });
    }

    const [, owner, repo] = urlMatch;

    // Fetch repository data with authentication
    const repoData = await fetchRepositoryData(owner, repo.replace('.git', ''), githubToken);
    
    // Generate README content
    const readmeContent = await generateReadmeContent(repoData);

    res.json({
      success: true,
      repository: repoData,
      readme: readmeContent
    });

  } catch (error) {
    console.error('Error generating README:', error);
    res.status(500).json({ 
      error: error.message || 'An error occurred while generating README' 
    });
  }
});

// Route to validate GitHub token
app.post('/api/validate-token', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: 'GitHub token is required' });
    }

    // Test the token by fetching user info
    const response = await axios.get('https://api.github.com/user', {
      headers: {
        'Authorization': `token ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    res.json({
      valid: true,
      user: response.data.login
    });

  } catch (error) {
    res.status(401).json({
      valid: false,
      error: 'Invalid GitHub token'
    });
  }
});

// Health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'README Generator API is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;