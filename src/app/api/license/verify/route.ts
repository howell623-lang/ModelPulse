import { NextRequest, NextResponse } from 'next/server';
import { verifyLicenseKey } from '../../../../lib/license.ts';

interface VerifyRequestBody {
  licenseKey?: string;
  instanceName?: string;
  instanceId?: string;
}

export async function POST(request: NextRequest) {
  let body: VerifyRequestBody = {};
  try {
    body = (await request.json()) as VerifyRequestBody;
  } catch {
    return NextResponse.json(
      { valid: false, status: 'invalid', message: '请求格式错误' },
      { status: 400 },
    );
  }

  const rawKey = typeof body.licenseKey === 'string' ? body.licenseKey : '';
  const result = await verifyLicenseKey(rawKey, body.instanceName, body.instanceId);
  return NextResponse.json(result.body, { status: result.statusCode });
}
