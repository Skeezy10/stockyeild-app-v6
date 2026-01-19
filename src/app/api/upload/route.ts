import { NextRequest, NextResponse } from 'next/server';
import { getManualAdapter } from '@/lib/adapters/ManualAdapter';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as 'grid' | 'saleyard';
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }
    
    if (!type || !['grid', 'saleyard'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type. Must be "grid" or "saleyard"' },
        { status: 400 }
      );
    }
    
    // Read file content
    const content = await file.text();
    
    // Parse CSV
    const adapter = getManualAdapter();
    const parsed = await adapter.parseCSV(content, type);
    
    // Check for errors
    if (parsed.errors.length > 0) {
      return NextResponse.json({
        success: false,
        errors: parsed.errors,
        warnings: parsed.warnings,
      }, { status: 400 });
    }
    
    // Process the upload
    const prices = await adapter.processUpload(parsed);
    
    return NextResponse.json({
      success: true,
      message: `Successfully processed ${prices.length} price records`,
      recordsProcessed: prices.length,
      warnings: parsed.warnings,
      prices: prices.slice(0, 5), // Return first 5 as preview
    });
    
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to process upload' },
      { status: 500 }
    );
  }
}
