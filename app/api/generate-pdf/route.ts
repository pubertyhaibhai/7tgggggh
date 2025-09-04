import { NextRequest, NextResponse } from 'next/server';
import { jsPDF } from 'jspdf';

export async function POST(req: NextRequest) {
  try {
    const { content, title: providedTitle } = await req.json(); // Renamed title to providedTitle to avoid conflict

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    // Use provided title or extract from content as fallback
    const title = providedTitle || (() => {
      const sentences = content.split(/[.!?]+/).filter((s: string) => s.trim().length > 0);
      if (sentences.length === 0) return 'Generated Document';
      let extractedTitle = sentences[0].trim();
      extractedTitle = extractedTitle.replace(/^(here are|here is|this is|these are|the following|below are|let me|i will)/i, '').trim();
      if (extractedTitle.length > 60) {
        extractedTitle = extractedTitle.substring(0, 60).replace(/\s+\w*$/, '');
      }
      extractedTitle = extractedTitle.charAt(0).toUpperCase() + extractedTitle.slice(1);
      return extractedTitle || 'Generated Document';
    })();


    // Create new PDF document
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;
    const maxLineWidth = pageWidth - 2 * margin;

    // Add title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    const titleLines = doc.splitTextToSize(title, maxLineWidth);
    let yPosition = margin + 10;

    titleLines.forEach((line: string) => {
      doc.text(line, margin, yPosition);
      yPosition += 8;
    });

    yPosition += 10; // Add space after title

    // Add content
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    // Clean content - remove markdown formatting
    const cleanContent = content
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1') // Remove italic
      .replace(/#{1,6}\s/g, '') // Remove headers
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1') // Remove code blocks
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links, keep text
      .trim();

    const contentLines = doc.splitTextToSize(cleanContent, maxLineWidth);

    contentLines.forEach((line: string) => {
      if (yPosition > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(line, margin, yPosition);
      yPosition += 6;
    });

    // Generate PDF buffer
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));

    // Generate filename
    const timestamp = Date.now();
    const filename = `${title?.replace(/[^a-zA-Z0-9]/g, '_') || 'document'}_${timestamp}.pdf`;

    // Save to public/downloads directory
    const fs = require('fs');
    const path = require('path');
    const downloadsDir = path.join(process.cwd(), 'public', 'downloads');

    // Ensure downloads directory exists
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }

    const filePath = path.join(downloadsDir, filename);
    fs.writeFileSync(filePath, pdfBuffer);

    return NextResponse.json({
      success: true,
      filename,
      downloadUrl: `/api/download/${filename}`,
      title: title
    });

  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}