
import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs-extra';

export async function POST(request: NextRequest) {
  try {
    const { url, format, quality = 'best' } = await request.json();

    if (!url || !format) {
      return NextResponse.json({ error: 'URL and format are required' }, { status: 400 });
    }

    // Validate YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)[a-zA-Z0-9_-]+/;
    if (!youtubeRegex.test(url)) {
      return NextResponse.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    // Extract video ID from URL
    let videoId = '';
    if (url.includes('youtube.com/watch?v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || '';
    } else if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
    } else if (url.includes('youtube.com/embed/')) {
      videoId = url.split('embed/')[1]?.split('?')[0] || '';
    }

    if (!videoId) {
      return NextResponse.json({ error: 'Could not extract video ID' }, { status: 400 });
    }

    // Create downloads directory
    const downloadsDir = path.join(process.cwd(), 'public', 'downloads');
    await fs.ensureDir(downloadsDir);

    const timestamp = Date.now();
    const filename = `${videoId}_${timestamp}`;

    // Get quality-specific format selector
    const getVideoFormat = (qual: string) => {
      switch (qual) {
        case '1080': return 'best[height<=1080]/best[height<=720]/best';
        case '720': return 'best[height<=720]/best[height<=480]/best';
        case '480': return 'best[height<=480]/best[height<=360]/best';
        case '360': return 'best[height<=360]/worst';
        default: return 'best';
      }
    };

    const getAudioQuality = (qual: string) => {
      switch (qual) {
        case '256': return '256';
        case '192': return '192';
        case '128': return '128';
        default: return '0'; // Best quality
      }
    };

    const videoFormat = getVideoFormat(quality);
    const audioQuality = getAudioQuality(quality);

    // Multiple download strategies to try
    const downloadStrategies = [
      // Strategy 1: Use cookies and bypass age restriction
      {
        name: 'cookies-bypass',
        args: format === 'mp3' 
          ? [
              '--extract-audio',
              '--audio-format', 'mp3',
              '--audio-quality', audioQuality,
              '--cookies-from-browser', 'chrome',
              '--age-limit', '0',
              '--no-check-certificate',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              url
            ]
          : [
              '-f', videoFormat,
              '--cookies-from-browser', 'chrome',
              '--age-limit', '0',
              '--no-check-certificate',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              '--merge-output-format', 'mp4',
              url
            ]
      },
      // Strategy 2: Use mobile client
      {
        name: 'mobile-client',
        args: format === 'mp3'
          ? [
              '--extract-audio',
              '--audio-format', 'mp3',
              '--audio-quality', audioQuality,
              '--user-agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
              '--no-check-certificate',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              url
            ]
          : [
              '-f', videoFormat,
              '--user-agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
              '--no-check-certificate',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              '--merge-output-format', 'mp4',
              url
            ]
      },
      // Strategy 3: Basic download with specified quality
      {
        name: 'basic-quality',
        args: format === 'mp3'
          ? [
              '--extract-audio',
              '--audio-format', 'mp3',
              '--audio-quality', audioQuality,
              '--no-check-certificate',
              '--ignore-errors',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              url
            ]
          : [
              '-f', videoFormat,
              '--no-check-certificate',
              '--ignore-errors',
              '-o', path.join(downloadsDir, `${filename}.%(ext)s`),
              url
            ]
      }
    ];

    let downloadSuccess = false;
    let videoInfo = { title: `Video ${videoId}`, duration: 'Unknown', thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` };
    let downloadedFile = '';

    // Try to get video info first (with fallback)
    try {
      const infoResult = await tryGetVideoInfo(url, videoId);
      if (infoResult) {
        videoInfo = infoResult;
      }
    } catch (error) {
      console.log('Could not get video info, using fallback');
    }

    // Try each download strategy
    for (const strategy of downloadStrategies) {
      console.log(`Trying download strategy: ${strategy.name}`);
      
      try {
        const success = await tryDownload(strategy.args);
        if (success) {
          console.log(`Download successful with strategy: ${strategy.name}`);
          downloadSuccess = true;
          break;
        }
      } catch (error) {
        console.log(`Strategy ${strategy.name} failed:`, (error as Error).message);
        continue;
      }
    }

    if (!downloadSuccess) {
      return NextResponse.json({ 
        error: 'All download strategies failed. YouTube may have enhanced their protection for this video.',
        suggestion: 'Try a different video or check if the video is available in your region.'
      }, { status: 500 });
    }

    // Find the downloaded file
    const files = await fs.readdir(downloadsDir);
    downloadedFile = files.find(file => 
      file.includes(videoId) && 
      file.includes(timestamp.toString()) &&
      (file.endsWith('.mp3') || file.endsWith('.mp4') || file.endsWith('.webm'))
    ) || '';

    if (!downloadedFile) {
      // Look for any recent file with the video ID
      downloadedFile = files.find(file => 
        file.includes(videoId) && 
        (file.endsWith('.mp3') || file.endsWith('.mp4') || file.endsWith('.webm'))
      ) || '';
    }

    if (!downloadedFile) {
      return NextResponse.json({ error: 'Downloaded file not found' }, { status: 500 });
    }

    const actualFilePath = path.join(downloadsDir, downloadedFile);
    const stats = await fs.stat(actualFilePath);
    const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(1);

    return NextResponse.json({
      success: true,
      videoId,
      title: videoInfo.title,
      format,
      downloadUrl: `/api/download/${downloadedFile}`,
      fileSize: `${fileSizeInMB} MB`,
      duration: videoInfo.duration,
      thumbnail: videoInfo.thumbnail,
      filename: downloadedFile
    });

  } catch (error) {
    console.error('YouTube download error:', error);
    return NextResponse.json({ 
      error: 'Download failed: ' + (error as Error).message,
      details: error instanceof Error ? error.stack : 'Unknown error'
    }, { status: 500 });
  }
}

async function tryGetVideoInfo(url: string, videoId: string): Promise<{ title: string; duration: string; thumbnail: string } | null> {
  return new Promise((resolve) => {
    const infoProcess = spawn('yt-dlp', [
      '--print', '%(title)s|%(duration_string)s|%(thumbnail)s',
      '--no-check-certificate',
      '--ignore-errors',
      url
    ]);

    let infoOutput = '';
    
    infoProcess.stdout.on('data', (data) => {
      infoOutput += data.toString();
    });

    infoProcess.on('close', (code) => {
      if (code === 0 && infoOutput.trim()) {
        const parts = infoOutput.trim().split('|');
        const title = parts[0] || `Video ${videoId}`;
        const duration = parts[1] || 'Unknown';
        const thumbnail = parts[2] || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
        resolve({ title, duration, thumbnail });
      } else {
        resolve(null);
      }
    });

    infoProcess.on('error', () => {
      resolve(null);
    });

    // Timeout after 15 seconds
    setTimeout(() => {
      infoProcess.kill();
      resolve(null);
    }, 15000);
  });
}

async function tryDownload(args: string[]): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const downloadProcess = spawn('yt-dlp', args);
    let errorOutput = '';
    let stdOutput = '';
    
    downloadProcess.stderr.on('data', (data) => {
      const output = data.toString();
      errorOutput += output;
    });

    downloadProcess.stdout.on('data', (data) => {
      const output = data.toString();
      stdOutput += output;
    });

    downloadProcess.on('close', (code) => {
      // Success if exit code is 0 OR if we see download completion
      const downloadCompleted = stdOutput.includes('[download] 100%') || 
                               stdOutput.includes('has already been downloaded');
      
      if (code === 0 || downloadCompleted) {
        resolve(true);
      } else {
        reject(new Error(`Download failed with code ${code}: ${errorOutput}`));
      }
    });

    downloadProcess.on('error', (err) => {
      reject(err);
    });

    // Timeout after 2 minutes
    setTimeout(() => {
      downloadProcess.kill();
      reject(new Error('Download timed out'));
    }, 120000);
  });
}
