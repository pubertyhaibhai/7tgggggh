
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const imageGeminiKey = process.env.IMAGE_GEMINI_API_KEY;

    if (!imageGeminiKey) {
      return NextResponse.json({ error: 'Image generation service not available. Please set IMAGE_GEMINI_API_KEY environment variable.' }, { status: 503 });
    }

    // Use the correct Gemini model for text generation to enhance the prompt
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${imageGeminiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Enhance this image prompt for better AI generation: "${prompt}". Make it more detailed and artistic while keeping the core concept. Return only the enhanced prompt, nothing else.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 200
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `HTTP ${response.status}: Failed to enhance prompt`);
    }

    const data = await response.json();
    const enhancedPrompt = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || prompt;

    // Use a real image generation service - Pollinations AI (free)
    const imageResponse = await fetch('https://image.pollinations.ai/prompt/' + encodeURIComponent(enhancedPrompt), {
      method: 'GET',
    });

    if (!imageResponse.ok) {
      throw new Error('Failed to generate image');
    }

    // Get the image as blob and convert to base64
    const imageBlob = await imageResponse.blob();
    const arrayBuffer = await imageBlob.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    
    // Return as data URL
    const imageUrl = `data:image/png;base64,${base64}`;

    return NextResponse.json({
      success: true,
      imageUrl,
      prompt,
      enhancedPrompt,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('Image generation error:', error);

    // Parse the request again to get the prompt for fallback
    const body = await req.json().catch(() => ({ prompt: 'Generated Image' }));
    const fallbackPrompt = body.prompt || 'Generated Image';
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      prompt: fallbackPrompt,
      timestamp: Date.now()
    });
  }
}
