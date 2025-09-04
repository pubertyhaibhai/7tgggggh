import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const prompt = searchParams.get('prompt') || 'Generated Image';

  // Create a simple SVG placeholder
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="#2d1b69"/>
      <rect x="50" y="50" width="412" height="412" fill="#6b1b5c" rx="20"/>
      <text x="256" y="200" font-family="Arial, sans-serif" font-size="20" fill="#d78ac5" text-anchor="middle">🎨</text>
      <text x="256" y="240" font-family="Arial, sans-serif" font-size="14" fill="#d78ac5" text-anchor="middle">Image Generated</text>
      <text x="256" y="280" font-family="Arial, sans-serif" font-size="12" fill="#a855f7" text-anchor="middle">${prompt.length > 30 ? prompt.substring(0, 30) + '...' : prompt}</text>
    </svg>
  `;

  return new NextResponse(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}