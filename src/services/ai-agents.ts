// AI Agent services for Research and Writer functionality

import type { ResearchOutput, WriterOutput, NewsletterLength } from '../types';
import { getApiConfig } from './storage';

interface ResearchRequest {
  sources: string;
  projectTitle: string;
}

interface WriterRequest {
  research: ResearchOutput;
  voiceSample: string;
  targetLength: NewsletterLength;
  projectTitle: string;
}

// Mock delay to simulate API call
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Check if real API is configured
function isApiConfigured(): boolean {
  const config = getApiConfig();
  return config.isConfigured && config.apiKey.length > 0;
}

// Generate mock research output for demo purposes
async function generateMockResearch(request: ResearchRequest): Promise<ResearchOutput> {
  await delay(2000); // Simulate processing time

  return {
    trendingTopics: [
      'AI-powered content creation tools are seeing 300% growth in adoption',
      'Newsletter monetization strategies shifting toward paid subscriptions',
      'Personalization becoming key differentiator for newsletter retention',
      'Video and audio integration trending in email newsletters',
    ],
    contentGaps: [
      'Limited coverage of practical implementation guides',
      'Lack of comparison between different newsletter platforms',
      'Missing insights on audience segmentation strategies',
      'No clear guidance on optimal sending frequency',
    ],
    suggestedAngles: [
      `"The Contrarian Take" - Challenge common assumptions about ${request.projectTitle.toLowerCase()}`,
      '"Behind the Numbers" - Deep data analysis with actionable insights',
      '"The Practitioner\'s Guide" - Step-by-step implementation focused',
      '"Future Forward" - Predictions and emerging trends to watch',
    ],
    generatedAt: new Date().toISOString(),
  };
}

// Generate mock writer output for demo purposes
async function generateMockWriterOutput(request: WriterRequest): Promise<WriterOutput> {
  await delay(3000); // Simulate processing time

  const lengthGuide = {
    short: '~500 words',
    medium: '~1000 words',
    'deep-dive': '~2000 words',
  };

  const mainTakeaway = `The key insight from our research: ${request.research.trendingTopics[0]}`;

  const draft = `# ${request.projectTitle}

${mainTakeaway}

## What's Happening

${request.research.trendingTopics.map((t) => `- ${t}`).join('\n')}

## The Gap We're Filling

Based on our analysis, here's what the conversation is missing:

${request.research.contentGaps.map((g) => `- ${g}`).join('\n')}

## Our Take

${request.research.suggestedAngles[0]}

This week, we're diving deep into the trends that matter most to you. Here's what you need to know:

### Key Insight #1

The landscape is shifting rapidly. Early adopters are already seeing significant advantages by implementing these strategies. The question isn't whether to adapt, but how quickly you can move.

### Key Insight #2

Data shows that personalization isn't just nice-to-have anymore - it's table stakes. Readers expect content tailored to their interests, delivered at times that work for them.

### What This Means For You

1. **Start experimenting now** - Don't wait for the perfect strategy
2. **Focus on retention** - New subscribers are great, but keeping them is better
3. **Measure what matters** - Open rates aren't everything; look at engagement depth

## Action Items

- [ ] Review your current content strategy against these trends
- [ ] Identify one area for immediate improvement
- [ ] Set up tracking for engagement metrics

---

*Want to go deeper? Reply to this email with your biggest challenge.*

*Target length: ${lengthGuide[request.targetLength]}*
`;

  return {
    subjectLines: [
      `${request.projectTitle}: The Trends You Can't Ignore`,
      `What Everyone's Missing About ${request.projectTitle}`,
      `Your Weekly ${request.projectTitle} Briefing: Key Insights Inside`,
    ],
    selectedSubjectIndex: null,
    newsletterDraft: draft,
    mainTakeaway,
    generatedAt: new Date().toISOString(),
  };
}

// Call Claude API for research
async function callClaudeForResearch(request: ResearchRequest): Promise<ResearchOutput> {
  const config = getApiConfig();

  const systemPrompt = `You are a research analyst helping newsletter creators identify key trends and content opportunities.
Analyze the provided sources and extract:
1. Trending topics (4-5 bullet points)
2. Content gaps - what's missing from current coverage (4-5 points)
3. Suggested angles - unique perspectives to explore (3-4 points)

Respond in JSON format:
{
  "trendingTopics": ["topic 1", "topic 2", ...],
  "contentGaps": ["gap 1", "gap 2", ...],
  "suggestedAngles": ["angle 1", "angle 2", ...]
}`;

  const userPrompt = `Project: ${request.projectTitle}

Sources and notes to analyze:
${request.sources}

Please analyze these sources and provide research insights.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.content[0].text;

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      trendingTopics: parsed.trendingTopics || [],
      contentGaps: parsed.contentGaps || [],
      suggestedAngles: parsed.suggestedAngles || [],
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Claude API error:', error);
    throw error;
  }
}

// Call Claude API for writing
async function callClaudeForWriting(request: WriterRequest): Promise<WriterOutput> {
  const config = getApiConfig();

  const lengthGuide = {
    short: '400-600 words',
    medium: '800-1200 words',
    'deep-dive': '1500-2500 words',
  };

  const systemPrompt = `You are an expert newsletter writer. Your task is to write a compelling newsletter based on research insights while matching the author's voice and style.

Guidelines:
- Match the tone and style from the voice sample provided
- Create engaging, scannable content with clear sections
- Include actionable takeaways
- Use markdown formatting
- Target length: ${lengthGuide[request.targetLength]}

Respond in JSON format:
{
  "subjectLines": ["option 1", "option 2", "option 3"],
  "mainTakeaway": "A one-sentence summary of the key insight",
  "newsletterDraft": "The full newsletter content in markdown"
}`;

  const userPrompt = `Project: ${request.projectTitle}

Research findings:
- Trending Topics: ${request.research.trendingTopics.join('; ')}
- Content Gaps: ${request.research.contentGaps.join('; ')}
- Suggested Angles: ${request.research.suggestedAngles.join('; ')}

Voice sample to match:
${request.voiceSample}

Please write the newsletter with 3 subject line options.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.content[0].text;

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      subjectLines: parsed.subjectLines || [],
      selectedSubjectIndex: null,
      newsletterDraft: parsed.newsletterDraft || '',
      mainTakeaway: parsed.mainTakeaway || '',
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Claude API error:', error);
    throw error;
  }
}

// Public API
export async function runResearchAgent(request: ResearchRequest): Promise<ResearchOutput> {
  if (isApiConfigured()) {
    return callClaudeForResearch(request);
  }
  return generateMockResearch(request);
}

export async function runWriterAgent(request: WriterRequest): Promise<WriterOutput> {
  if (isApiConfigured()) {
    return callClaudeForWriting(request);
  }
  return generateMockWriterOutput(request);
}
