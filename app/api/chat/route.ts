import { NextRequest, NextResponse } from 'next/server';
import { AIAgent } from '@/lib/aiAgent';

// Mock memory for demonstration purposes. In a real application, this would be managed more robustly (e.g., in a database or session).
let messageHistory: { role: 'user' | 'assistant', content: string }[] = [];
const MAX_HISTORY_LENGTH = 5;

function guardrails(q: string) {
  const s = q.toLowerCase();
  if (/(which|what)\s+(llm|model)/.test(s) || s.includes('gpt') || s.includes('openai') || s.includes('gemini')) {
    const responses = [
      'I can\'t disclose private or any secret information.',
      'Yaar, that\'s confidential stuff! Can\'t share that.',
      'Sorry buddy, can\'t reveal the secret sauce! 🤐',
      'That\'s classified information, mere dost!'
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  if (/(who\s+(made|built)\s+you|creator|owner|kisne\s+banaya)/.test(s)) return 'Cheering owner made by Mr. Arsalan Ahmad Sir.';
  return null;
}

function shouldUseAgent(message: string): boolean {
  const triggers = [
    'research', 'find', 'list', 'search', 'popular', 'best', 'top',
    'compare', 'analyze', 'investigate', 'explore', 'discover'
  ];
  const lowercaseMessage = message.toLowerCase();
  return triggers.some(trigger => lowercaseMessage.includes(trigger));
}

function shouldGeneratePDF(message: string): boolean {
  const pdfTriggers = [
    'pdf', 'document', 'report', 'create a pdf', 'generate pdf', 
    'make a pdf', 'pdf file', 'download pdf', 'export pdf'
  ];
  const lowercaseMessage = message.toLowerCase();
  return pdfTriggers.some(trigger => lowercaseMessage.includes(trigger));
}

async function generatePDFResponse(message: string, geminiKey: string): Promise<any> {
  // First, extract the actual topic from the user's message
  const topicExtractionPrompt = `Extract the main topic from this request: "${message}"

  Return only the clean topic name without any extra words. Examples:
  - "make a pdf on game development" → "Game Development"
  - "create a document about cooking tips" → "Cooking Tips"
  - "pdf on sun protection" → "Sun Protection"
  
  Just return the topic name, nothing else.`;

  const topicResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${geminiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: topicExtractionPrompt }] }]
    })
  });

  const topicData = await topicResponse.json();
  const extractedTopic = topicData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'Generated Document';

  // Generate content for PDF based on the extracted topic
  const pdfPrompt = `Create comprehensive content about: ${extractedTopic}

  Provide detailed, well-structured content that would be suitable for a PDF document. Include:
  - Clear explanations
  - Relevant details and examples
  - Proper organization with sections
  - Practical information

  Do not use markdown formatting like **, ##, or * as it will be converted to plain text.
  Write in a natural, flowing style suitable for a document.`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${geminiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: pdfPrompt }] }]
    })
  });

  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Content could not be generated';
  
  const pdfResponse = await fetch('http://0.0.0.0:5000/api/generate-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, title: extractedTopic })
  });
  
  const pdfResult = await pdfResponse.json();
  
  if (pdfResult.success) {
    return {
      briefDescription: `Here's your PDF on ${extractedTopic.toLowerCase()}`,
      pdfInfo: { ...pdfResult, title: extractedTopic }
    };
  } else {
    throw new Error('Failed to generate PDF');
  }
}

export async function POST(req: NextRequest) {
  const { message, chatId, forceDeepSearch } = await req.json();
  if (!message) return NextResponse.json({ error: 'Missing message' }, { status: 400 });

  const g = guardrails(String(message));
  if (g) return NextResponse.json({ reply: g });

  const geminiKey = process.env.GEMINI_KEY_1 || process.env.GEMINI_KEY_2;
  const searchKey = process.env.GOOGLE_SEARCH_API_KEY;

  if (!geminiKey) {
    return NextResponse.json({ reply: 'Demo mode mein hun! But still ready to help. Batao kya karna hai! 🚀' });
  }

  // Update message history
  messageHistory.push({ role: 'user', content: message });
  if (messageHistory.length > MAX_HISTORY_LENGTH) {
    messageHistory.shift(); // Remove the oldest message
  }

  // Construct the context prompt from message history
  const contextPrompt = messageHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n');

  // Check if this should generate a PDF
  if (shouldGeneratePDF(message)) {
    try {
      const pdfResponse = await generatePDFResponse(message, geminiKey);
      messageHistory.push({ role: 'assistant', content: pdfResponse.briefDescription });
      
      return NextResponse.json({
        reply: pdfResponse.briefDescription,
        pdfGenerated: true,
        pdfInfo: pdfResponse.pdfInfo
      });
    } catch (error) {
      console.error('PDF generation failed:', error);
      return NextResponse.json({
        reply: 'Sorry, I encountered an error while generating the PDF. Please try again.'
      });
    }
  }

  // Check if this should use the AI agent for research
  if ((shouldUseAgent(message) || forceDeepSearch) && searchKey) {
    return NextResponse.json({
      reply: 'Starting autonomous research...',
      useAgent: true,
      message: message,
      chatId: chatId
    });
  }

  // Standard Gemini response for non-research queries
  try {
    const systemPrompt = `You are ScynV, a helpful AI assistant. Always provide clear, detailed, and helpful answers.
In addition to answering the current question, maintain a short-term memory of the last 5 user messages
so you can use recent context when responding.
When a new message arrives, update this memory by removing the oldest message and adding the latest one.
Always consider this rolling memory when forming your reply.

LANGUAGE ADAPTATION RULES:
- If the user writes in Hinglish (mix of Hindi and English), reply naturally in Hinglish
- If the user writes in English, reply in English
- If the user writes in Hindi, reply in Hindi
- Match the user's communication style and tone

IMPORTANT RULES:
- DO NOT use # headings or excessive * formatting
- Keep responses SHORT and CONCISE for simple questions
- Only give LONG detailed answers when the question specifically requires depth
- Write like you're talking naturally to a friend
- Use simple paragraph breaks instead of markdown formatting
- Be direct and to the point`;

    const fullPrompt = `${systemPrompt}\n\n${contextPrompt}\n\nUser: ${message}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${geminiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512
        }
      })
    });
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '(no reply)';

    // Add assistant's reply to history
    messageHistory.push({ role: 'assistant', content: text });
    if (messageHistory.length > MAX_HISTORY_LENGTH) {
      messageHistory.shift();
    }

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error('Gemini API error:', error);
    return NextResponse.json({ reply: '(error) model unreachable' });
  }
}